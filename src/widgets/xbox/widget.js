import xboxProxyHandler from "./proxy";

const widget = {
  api: "https://xbl.io/{endpoint}",
  proxyHandler: xboxProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
