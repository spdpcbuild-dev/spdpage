import pulseProxyHandler from "./proxy";

const widget = {
  api: "{url}/{endpoint}",
  proxyHandler: pulseProxyHandler,

  mappings: {
    resources: {
      endpoint: "api/resources",
    },
    summary: {
      endpoint: "api/state/summary",
    },
  },
};

export default widget;
