import WebSocket from "ws";

import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { formatApiCall, sanitizeErrorURL } from "utils/proxy/api-helpers";
import credentialedProxyHandler from "utils/proxy/handlers/credentialed";
import validateWidgetData from "utils/proxy/validate-widget-data";
import widgets from "widgets/widgets";

const logger = createLogger("truenasProxyHandler");
const WS_TIMEOUT_MS = 10000;

function waitForEvent(ws, handler, { event = "message", parseJson = true, privateResponse = false } = {}) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("TrueNAS websocket wait timed out"));
    }, WS_TIMEOUT_MS);

    const handleEvent = (payload) => {
      try {
        let parsed = payload;
        if (parseJson) {
          if (Buffer.isBuffer(payload)) {
            parsed = JSON.parse(payload.toString());
          } else if (typeof payload === "string") {
            parsed = JSON.parse(payload);
          }
        }
        const handlerResult = handler(parsed);
        if (handlerResult !== undefined) {
          cleanup();
          if (handlerResult instanceof Error) {
            reject(handlerResult);
          } else {
            resolve(handlerResult);
          }
        }
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    const handleError = (err) => {
      cleanup();
      if (!privateResponse) logger.error("TrueNAS websocket error: %s", err?.message ?? err);
      reject(err);
    };

    const handleClose = () => {
      cleanup();
      logger.debug("TrueNAS websocket connection closed unexpectedly");
      reject(new Error("TrueNAS websocket closed the connection"));
    };

    function cleanup() {
      clearTimeout(timeout);
      ws.off(event, handleEvent);
      ws.off("error", handleError);
      ws.off("close", handleClose);
    }

    ws.on(event, handleEvent);
    ws.on("error", handleError);
    ws.on("close", handleClose);
  });
}

let nextId = 1;
async function sendMethod(ws, method, params = [], privateResponse = false) {
  const id = nextId++;
  const payload = { jsonrpc: "2.0", id, method, params };
  ws.send(JSON.stringify(payload));

  return waitForEvent(
    ws,
    (message) => {
      if (message?.id !== id) return undefined;
      if (message?.error) {
        return new Error(message.error?.message || JSON.stringify(message.error));
      }
      return message?.result ?? message;
    },
    { privateResponse },
  );
}

async function authenticate(ws, widget, privateResponse) {
  if (widget?.key) {
    try {
      const apiKeyResult = await sendMethod(ws, "auth.login_with_api_key", [widget.key], privateResponse);
      if (apiKeyResult === true) return;
      logger.warn("TrueNAS API key authentication failed, falling back to username/password when available.");
    } catch (err) {
      if (!privateResponse) logger.error("TrueNAS API key authentication failed: %s", err?.message ?? err);
    }
  }

  if (widget?.username && widget?.password) {
    const loginResult = await sendMethod(ws, "auth.login", [widget.username, widget.password], privateResponse);
    if (loginResult === true) return;
    logger.warn("TrueNAS username/password authentication failed.");
  }

  throw new Error("TrueNAS authentication failed");
}

export default async function truenasProxyHandler(req, res, map) {
  const { group, service, endpoint, index } = req.query;
  if (!group || !service) {
    logger.debug("Invalid or missing service '%s' or group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);

  if (!widget) {
    logger.debug("Invalid or missing widget for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  if (!endpoint) {
    return res.status(204).end();
  }

  const version = Number(widget.version ?? 1);
  const privateResponse = endpoint === "disk";
  if (endpoint === "disk" && !(version >= 2))
    return res.status(400).json({ error: "Disk details require TrueNAS widget version 2" });
  if (Number.isNaN(version) || version < 2) {
    // Use legacy REST proxy for version 1
    return credentialedProxyHandler(req, res, map);
  }

  const mappingEntry = Object.values(widgets[widget.type].mappings).find((mapping) => mapping.endpoint === endpoint);
  const wsMethod = mappingEntry?.wsMethod;

  if (!wsMethod) {
    logger.debug("Missing wsMethod mapping for TrueNAS endpoint %s", endpoint);
    return res.status(500).json({ error: "Missing wsMethod mapping." });
  }

  try {
    let data;
    const wsUrl = new URL(formatApiCall(widgets[widget.type].wsAPI, { ...widget }));
    const useSecure = wsUrl.protocol === "https:" || Boolean(widget.key); // API key requires secure connection
    wsUrl.protocol = useSecure ? "wss:" : "ws:";
    const ws = new WebSocket(wsUrl, { rejectUnauthorized: false, handshakeTimeout: WS_TIMEOUT_MS });
    // Socket errors can arrive after waitForEvent removes its listener.
    ws.on("error", (err) => {
      if (!privateResponse) logger.debug("TrueNAS websocket error: %s", err?.message ?? err);
    });
    try {
      await waitForEvent(ws, () => true, { event: "open", parseJson: false, privateResponse }); // wait for open
      await authenticate(ws, widget, privateResponse);
      data = await sendMethod(ws, wsMethod, [], privateResponse);
    } finally {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      } else {
        ws.terminate();
      }
    }

    // disk.query includes serials, internal paths and identifiers in raw responses.
    // Never use the generic validator/error path (which logs and returns raw payloads).
    if (privateResponse) {
      if (!Array.isArray(data) || typeof map !== "function")
        return res.status(502).json({ error: "Invalid disk details" });
      return res.status(200).json(map(data));
    }

    if (!validateWidgetData(widget, endpoint, data)) {
      return res.status(500).json({ error: { message: "Invalid data", url: sanitizeErrorURL(widget.url), data } });
    }

    if (map) data = map(data);

    return res.status(200).json(data);
  } catch (err) {
    if (privateResponse) {
      logger.warn("TrueNAS disk details unavailable");
      return res.status(502).json({ error: "Disk details unavailable" });
    }
    if (err?.status) {
      return res.status(err.status).json({ error: err.message });
    }
    logger.error("Websocket call for TrueNAS failed: %s", err?.message ?? err);
    return res.status(500).json({ error: err?.message ?? "TrueNAS websocket call failed" });
  }
}
