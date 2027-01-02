import truenasProxyHandler from "./proxy";

import { asJson, jsonArrayFilter } from "utils/proxy/api-helpers";

const widget = {
  api: "{url}/api/v2.0/{endpoint}",
  wsAPI: "{url}/api/current",
  proxyHandler: truenasProxyHandler,

  mappings: {
    disks: {
      endpoint: "disk",
      wsMethod: "disk.query",
      map: (data) => {
        const list = Array.isArray(data) ? data : asJson(data);
        if (!Array.isArray(list)) return null;
        return list
          .filter((disk) => typeof disk?.name === "string" && /^[a-zA-Z0-9._-]+$/.test(disk.name))
          .map((disk) => ({
            name: disk.name,
            model: typeof disk.model === "string" ? disk.model : null,
            type: ["HDD", "SSD", "UNKNOWN"].includes(disk.type) ? disk.type : null,
            size: Number.isFinite(disk.size) && disk.size >= 0 ? disk.size : null,
          }));
      },
    },
    alerts: {
      endpoint: "alert/list",
      wsMethod: "alert.list",
      map: (data) => {
        if (Array.isArray(data)) {
          return { pending: data.filter((item) => item?.dismissed === false).length };
        }
        return { pending: jsonArrayFilter(data, (item) => item?.dismissed === false).length };
      },
    },
    status: {
      endpoint: "system/info",
      wsMethod: "system.info",
      validate: ["loadavg", "uptime_seconds"],
    },
    pools: {
      endpoint: "pool",
      wsMethod: "pool.query",
      map: (data) => {
        const list = Array.isArray(data) ? data : asJson(data);
        return list.map((entry) => ({
          id: entry.name,
          name: entry.name,
          healthy: entry.healthy,
        }));
      },
    },
    dataset: {
      endpoint: "pool/dataset",
      wsMethod: "pool.dataset.query",
    },
  },
};

export default widget;
