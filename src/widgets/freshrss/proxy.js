import { createHash } from "crypto";

import cache from "memory-cache";

import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { formatApiCall } from "utils/proxy/api-helpers";
import { httpProxy } from "utils/proxy/http";
import widgets from "widgets/widgets";

const proxyName = "freshrssProxyHandler";
const sessionTokenCacheKey = `${proxyName}__sessionToken`;
const logger = createLogger(proxyName);
export function cacheIdentity(widget, group, service, index) {
  return createHash("sha256")
    .update(JSON.stringify([widget.url, widget.username, widget.password, group, service, index]))
    .digest("hex");
}

async function login(widget, service) {
  const endpoint = "accounts/ClientLogin";
  const api = widgets?.[widget.type]?.api;
  const loginUrl = new URL(formatApiCall(api, { endpoint, ...widget }));
  const headers = { "Content-Type": "application/x-www-form-urlencoded" };

  const [, , data] = await httpProxy(loginUrl, {
    method: "POST",
    body: new URLSearchParams({
      Email: widget.username,
      Passwd: widget.password,
    }).toString(),
    headers,
  });

  try {
    const [, token] = data
      .toString()
      .split("\n")
      .find((line) => line.startsWith("Auth="))
      .split("=");
    cache.put(`${sessionTokenCacheKey}.${service}`, token);
    return { token };
  } catch (e) {
    logger.error("Unable to login to FreshRSS API: %s", e);
  }

  return { token: false };
}

async function apiCall(widget, endpoint, service) {
  const key = `${sessionTokenCacheKey}.${service}`;
  const headers = {
    Authorization: `GoogleLogin auth=${cache.get(key)}`,
  };
  const url = new URL(formatApiCall(widgets[widget.type].api, { endpoint, ...widget }));
  const method = "GET";

  let [status, contentType, data, responseHeaders] = await httpProxy(url, {
    method,
    headers,
  });

  if (status === 401) {
    logger.debug("FreshRSS API rejected the request, attempting to obtain new session token");
    const { token } = await login(widget, service);
    headers.Authorization = `GoogleLogin auth=${token}`;

    // retry the request, now with the new session token
    [status, contentType, data, responseHeaders] = await httpProxy(url, {
      method,
      headers,
    });
  }

  if (status !== 200) {
    logger.error("FreshRSS API status %d", status);
    return { status, contentType, data: null, responseHeaders };
  }

  return { status, contentType, data: JSON.parse(data.toString()), responseHeaders };
}

export default async function freshrssProxyHandler(req, res) {
  const { group, service, index } = req.query;

  if (!group || !service) {
    logger.debug("Invalid or missing service '%s' or group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);
  if (!widget) {
    logger.debug("Invalid or missing widget for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const identity = cacheIdentity(widget, group, service, index);
  if (!cache.get(`${sessionTokenCacheKey}.${identity}`)) {
    await login(widget, identity);
  }

  const { data: subscriptionData } = await apiCall(widget, "reader/api/0/subscription/list", identity);
  const { data: unreadCountData } = await apiCall(widget, "reader/api/0/unread-count", identity);

  return res.status(200).send({
    subscriptions: Array.isArray(subscriptionData?.subscriptions) ? subscriptionData.subscriptions.length : undefined,
    unread: unreadCountData?.max,
  });
}
