import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

const widget = {
  api: "{url}/api/v1/{endpoint}",
  proxyHandler: credentialedProxyHandler, // sends the key as X-API-Key

  mappings: {
    devices: { endpoint: "monitoring/devices" },
    summary: {
      endpoint: "monitoring/summary",
      validate: ["total", "online"],
    },
  },
};

export default widget;
