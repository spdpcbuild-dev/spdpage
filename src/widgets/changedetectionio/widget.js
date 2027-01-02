import { watchCounts } from "spdpage/extended/knowledge-data";
import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

const widget = {
  api: "{url}/api/v1/{endpoint}",
  proxyHandler: credentialedProxyHandler,

  mappings: {
    info: {
      method: "GET",
      endpoint: "watch",
      map: watchCounts,
    },
  },
};

export default widget;
