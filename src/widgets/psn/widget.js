import psnProxyHandler from "./proxy";

const widget = {
  api: "https://m.np.playstation.com/api/{endpoint}",
  proxyHandler: psnProxyHandler,

  mappings: {
    summary: { endpoint: "summary" },
  },
};

export default widget;
