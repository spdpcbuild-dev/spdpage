import retroachievementsProxyHandler from "./proxy";

const widget = {
  api: "https://retroachievements.org/API/{endpoint}",
  proxyHandler: retroachievementsProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
