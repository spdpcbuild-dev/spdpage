import credentialedProxyHandler from "utils/proxy/handlers/credentialed";

const widget = {
  api: "{url}/{site}/check_mk/api/1.0/{endpoint}",
  proxyHandler: credentialedProxyHandler,

  mappings: {
    host_details: {
      endpoint: "domain-types/host/collections/all?columns=name&columns=state&columns=plugin_output&columns=last_check",
    },
    service_details: {
      endpoint:
        "domain-types/service/collections/all?columns=host_name&columns=description&columns=state&columns=plugin_output&columns=last_check",
    },
    services_info: {
      endpoint: "domain-types/service/collections/all",
      params: ["columns", "query"],
    },
    hosts_info: {
      endpoint: "domain-types/host/collections/all",
      params: ["columns", "query"],
    },
  },
};

export default widget;
