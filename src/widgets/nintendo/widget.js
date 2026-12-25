import nintendoProxyHandler from "./proxy";

const widget = {
  api: "{url}/{endpoint}",
  proxyHandler: nintendoProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
