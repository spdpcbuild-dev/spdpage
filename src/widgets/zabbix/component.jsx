import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const PriorityUnclassified = "0";
const PriorityInformation = "1";
const PriorityWarning = "2";
const PriorityAverage = "3";
const PriorityHigh = "4";
const PriorityDisaster = "5";
const DEFAULT_FIELDS = ["warning", "average", "high", "disaster"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { widget } = service;

  const { data: zabbixData, error: zabbixError } = useWidgetAPI(widget, "trigger");

  if (zabbixError) {
    return <Container service={service} error={zabbixError} />;
  }

  if (!Array.isArray(zabbixData)) {
    return (
      <Container service={service}>
        <Block label="zabbix.unclassified" />
        <Block label="zabbix.information" />
        <Block label="zabbix.warning" />
        <Block label="zabbix.average" />
        <Block label="zabbix.high" />
        <Block label="zabbix.disaster" />
      </Container>
    );
  }

  const validPriorities = zabbixData.every(
    (item) => typeof item?.priority === "string" && /^[0-5]$/.test(item.priority),
  );
  const unclassified = zabbixData.filter((item) => item?.priority === PriorityUnclassified).length;
  const information = zabbixData.filter((item) => item?.priority === PriorityInformation).length;
  const warning = zabbixData.filter((item) => item?.priority === PriorityWarning).length;
  const average = zabbixData.filter((item) => item?.priority === PriorityAverage).length;
  const high = zabbixData.filter((item) => item?.priority === PriorityHigh).length;
  const disaster = zabbixData.filter((item) => item?.priority === PriorityDisaster).length;

  return (
    <Container service={service}>
      <Block
        label="zabbix.unclassified"
        metricRaw={validPriorities ? unclassified : null}
        value={t("common.number", { value: unclassified })}
      />
      <Block
        label="zabbix.information"
        metricRaw={validPriorities ? information : null}
        value={t("common.number", { value: information })}
      />
      <Block
        label="zabbix.warning"
        metricRaw={validPriorities ? warning : null}
        value={t("common.number", { value: warning })}
      />
      <Block
        label="zabbix.average"
        metricRaw={validPriorities ? average : null}
        value={t("common.number", { value: average })}
      />
      <Block
        label="zabbix.high"
        metricRaw={validPriorities ? high : null}
        value={t("common.number", { value: high })}
      />
      <Block
        label="zabbix.disaster"
        metricRaw={validPriorities ? disaster : null}
        value={t("common.number", { value: disaster })}
      />
    </Container>
  );
}
