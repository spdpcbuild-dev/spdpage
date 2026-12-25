import battlenetProxyHandler from "./proxy";

const widget = {
  api: "https://eu.api.blizzard.com/{endpoint}",
  proxyHandler: battlenetProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
