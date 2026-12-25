import gogProxyHandler from "./proxy";

const widget = {
  api: "https://www.gog.com/u/{endpoint}",
  proxyHandler: gogProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
