import { feedCounts } from "spdpage/extended/knowledge-data";
import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

const widget = {
  api: "{url}/v1/{endpoint}",
  proxyHandler: credentialedProxyHandler,

  mappings: {
    counters: {
      endpoint: "feeds/counters",
      map: feedCounts,
    },
  },
};

export default widget;
