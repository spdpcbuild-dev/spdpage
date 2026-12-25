import dozzleProxyHandler from "./proxy";

const widget = {
  api: "{url}/{endpoint}",
  proxyHandler: dozzleProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
