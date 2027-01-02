import gotifyProxyHandler from "./proxy";

const widget = {
  api: "{url}/{endpoint}",
  proxyHandler: gotifyProxyHandler,

  mappings: {
    application: {
      endpoint: "application",
    },
    client: {
      endpoint: "client",
    },
    message: {
      endpoint: "message",
    },
  },
};

export default widget;
