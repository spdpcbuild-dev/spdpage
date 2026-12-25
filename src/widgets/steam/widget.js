import steamProxyHandler from "./proxy";

const widget = {
  api: "https://api.steampowered.com/{endpoint}",
  proxyHandler: steamProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
