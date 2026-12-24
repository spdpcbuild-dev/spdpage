import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

const widget = {
  api: "{url}/api/{endpoint}",
  proxyHandler: credentialedProxyHandler, // sends the key as X-API-Key

  mappings: {
    summary: {
      endpoint: "widget/homepage",
      validate: ["passed", "failed"],
    },
  },
};

export default widget;
