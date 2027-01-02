import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

export const fritzboxDefaultFields = ["connectionStatus", "uptime", "maxDown", "maxUp"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, fritzboxDefaultFields);
  const { widget } = service;
  const { data: fritzboxData, error: fritzboxError } = useWidgetAPI(widget, "status");

  if (fritzboxError) {
    return <Container service={service} error={fritzboxError} />;
  }

  if (!fritzboxData) {
    return (
      <Container service={service}>
        <Block label="fritzbox.connectionStatus" />
        <Block label="fritzbox.uptime" />
        <Block label="fritzbox.maxDown" />
        <Block label="fritzbox.maxUp" />
        <Block label="fritzbox.down" />
        <Block label="fritzbox.up" />
        <Block label="fritzbox.received" />
        <Block label="fritzbox.sent" />
        <Block label="fritzbox.externalIPAddress" />
        <Block label="fritzbox.externalIPv6Address" />
        <Block label="fritzbox.externalIPv6Prefix" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block label="fritzbox.connectionStatus" value={t(`fritzbox.connectionStatus${fritzboxData.connectionStatus}`)} />
      <Block
        label="fritzbox.uptime"
        metricRaw={fritzboxData.metricReadings?.uptime ?? null}
        value={t("common.duration", { value: fritzboxData.uptime })}
      />
      <Block
        label="fritzbox.maxDown"
        value={t("common.byterate", { value: fritzboxData.maxDown / 8, decimals: 1 })}
        highlightValue={fritzboxData.maxDown / 8}
        metricRaw={Number.isFinite(fritzboxData.metricReadings?.maxDown) ? fritzboxData.metricReadings.maxDown / 8 : null}
      />
      <Block
        label="fritzbox.maxUp"
        value={t("common.byterate", { value: fritzboxData.maxUp / 8, decimals: 1 })}
        highlightValue={fritzboxData.maxUp / 8}
        metricRaw={Number.isFinite(fritzboxData.metricReadings?.maxUp) ? fritzboxData.metricReadings.maxUp / 8 : null}
      />
      <Block
        label="fritzbox.down"
        value={t("common.byterate", { value: fritzboxData.down, decimals: 1 })}
        highlightValue={fritzboxData.down}
        metricRaw={fritzboxData.metricReadings?.down ?? null}
      />
      <Block
        label="fritzbox.up"
        value={t("common.byterate", { value: fritzboxData.up, decimals: 1 })}
        highlightValue={fritzboxData.up}
        metricRaw={fritzboxData.metricReadings?.up ?? null}
      />
      <Block
        label="fritzbox.received"
        value={t("common.bytes", { value: fritzboxData.received })}
        highlightValue={fritzboxData.received}
        metricRaw={fritzboxData.metricReadings?.received ?? null}
      />
      <Block
        label="fritzbox.sent"
        value={t("common.bytes", { value: fritzboxData.sent })}
        highlightValue={fritzboxData.sent}
        metricRaw={fritzboxData.metricReadings?.sent ?? null}
      />
      <Block label="fritzbox.externalIPAddress" value={fritzboxData.externalIPAddress} />
      <Block label="fritzbox.externalIPv6Address" value={fritzboxData.externalIPv6Address} />
      <Block label="fritzbox.externalIPv6Prefix" value={fritzboxData.externalIPv6Prefix} />
    </Container>
  );
}
