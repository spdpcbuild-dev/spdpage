import { useTranslation } from "next-i18next/pages";

import Block from "../../components/services/widget/block";
import Container from "../../components/services/widget/container";
import useWidgetAPI from "../../utils/proxy/use-widget-api";
import withWidgetFields from "../../utils/widget-fields";

const DEFAULT_FIELDS = ["connectedAp", "activeUser", "alerts", "connectedGateways"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();

  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { widget } = service;

  const { data: omadaData, error: omadaAPIError } = useWidgetAPI(widget, "info", {
    refreshInterval: 5000,
  });

  if (omadaAPIError) {
    return <Container service={service} error={omadaAPIError} />;
  }

  if (!omadaData) {
    return (
      <Container service={service}>
        <Block label="omada.connectedAp" />
        <Block label="omada.activeUser" />
        <Block label="omada.alerts" />
        <Block label="omada.connectedGateways" />
        <Block label="omada.connectedSwitches" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="omada.connectedAp"
        value={t("common.number", { value: omadaData.connectedAp })}
        metricRaw={omadaData.connectedAp ?? null}
      />
      <Block
        label="omada.activeUser"
        value={t("common.number", { value: omadaData.activeUser })}
        metricRaw={omadaData.activeUser ?? null}
      />
      <Block
        label="omada.alerts"
        value={t("common.number", { value: omadaData.alerts })}
        metricRaw={omadaData.alerts ?? null}
      />
      <Block
        label="omada.connectedGateways"
        value={t("common.number", { value: omadaData.connectedGateways })}
        metricRaw={omadaData.connectedGateways ?? null}
      />
      <Block
        label="omada.connectedSwitches"
        value={t("common.number", { value: omadaData.connectedSwitches })}
        metricRaw={omadaData.connectedSwitches ?? null}
      />
    </Container>
  );
}
