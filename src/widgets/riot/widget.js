import riotProxyHandler from "./proxy";

const widget = {
  api: "https://developer.riotgames.com/{endpoint}",
  proxyHandler: riotProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
