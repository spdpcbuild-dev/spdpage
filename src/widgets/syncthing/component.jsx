import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data: connectionData, error: connectionError } = useWidgetAPI(widget, "connections");
  const { data: completionData, error: completionError } = useWidgetAPI(widget, "completion");
  const { data: errorData, error: errorError } = useWidgetAPI(widget, "error");

  if (connectionError || completionError || errorError) {
    return <Container service={service} error={connectionError ?? completionError ?? errorError} />;
  }

  if (!connectionData || !completionData || !errorData) {
    return (
      <Container service={service}>
        <Block label="syncthing.connected" />
        <Block label="syncthing.synced" />
        <Block label="syncthing.errors" />
        <Block label="syncthing.storage" />
      </Container>
    );
  }

  const connections = Object.values(connectionData.connections ?? {});
  const connectionCount = connections.filter((c) => c?.connected).length;
  const observedConnections =
    connectionData.connections &&
    typeof connectionData.connections === "object" &&
    !Array.isArray(connectionData.connections) &&
    connections.every((c) => typeof c?.connected === "boolean")
      ? connectionCount
      : null;

  return (
    <Container service={service}>
      <Block
        label="syncthing.connected"
        metricRaw={observedConnections}
        value={`${t("common.number", { value: connectionCount })} / ${t("common.number", { value: connections.length })}`}
      />
      <Block
        label="syncthing.synced"
        metricRaw={completionData.completion}
        value={t("common.percent", { value: completionData.completion })}
      />
      <Block
        label="syncthing.errors"
        metricRaw={Array.isArray(errorData.errors) ? errorData.errors.length : errorData.errors === null ? 0 : null}
        value={t("common.number", { value: errorData.errors ? errorData.errors.length : 0 })}
      />
      <Block
        label="syncthing.storage"
        metricRaw={completionData.globalBytes}
        value={t("common.bytes", { value: completionData.globalBytes, maximumFractionDigits: 1, binary: true })}
      />
    </Container>
  );
}
