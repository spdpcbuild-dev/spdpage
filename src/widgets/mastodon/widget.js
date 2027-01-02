import { asJson } from "utils/proxy/api-helpers";
import genericProxyHandler from "utils/proxy/handlers/generic";

const widget = {
  api: "{url}/api/v1/{endpoint}",
  proxyHandler: genericProxyHandler,

  mappings: {
    instance: {
      endpoint: "instance",
      map: (data) => {
        const { stats } = asJson(data) ?? {};
        return stats && typeof stats === "object"
          ? {
              stats: {
                user_count: stats.user_count,
                status_count: stats.status_count,
                domain_count: stats.domain_count,
              },
            }
          : {};
      },
    },
  },
};

export default widget;
