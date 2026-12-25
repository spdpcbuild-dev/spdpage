import rustdeskProxyHandler from "./proxy";

const widget = {
  api: "{url}/{endpoint}",
  proxyHandler: rustdeskProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
