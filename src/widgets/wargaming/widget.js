import wargamingProxyHandler from "./proxy";

const widget = {
  api: "https://api.worldoftanks.eu/{endpoint}",
  proxyHandler: wargamingProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
