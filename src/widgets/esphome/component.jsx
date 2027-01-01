import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DEFAULT_FIELDS = ["online", "offline", "offline_alt", "total"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();

  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { widget } = service;
  const { data: resultData, error: resultError } = useWidgetAPI(widget);

  if (resultError) {
    return <Container service={service} error={resultError} />;
  }

  if (!resultData) {
    return (
      <Container service={service}>
        <Block label="esphome.online" />
        <Block label="esphome.offline" />
        <Block label="esphome.offline_alt" />
        <Block label="esphome.unknown" />
        <Block label="esphome.total" />
      </Container>
    );
  }

  const total = Object.keys(resultData).length;
  const online = Object.entries(resultData).filter(([, v]) => v === true).length;
  const notOnline = Object.entries(resultData).filter(([, v]) => v !== true).length;
  const offline = Object.entries(resultData).filter(([, v]) => v === false).length;
  const unknown = Object.entries(resultData).filter(([, v]) => v === null).length;

  const validStatuses =
    typeof resultData === "object" &&
    !Array.isArray(resultData) &&
    Object.values(resultData).every((status) => status === true || status === false || status === null);

  return (
    <Container service={service}>
      <Block
        label="esphome.online"
        metricRaw={validStatuses ? online : null}
        value={t("common.number", { value: online })}
      />
      <Block
        label="esphome.offline"
        metricRaw={validStatuses ? offline : null}
        value={t("common.number", { value: offline })}
      />
      <Block
        label="esphome.offline_alt"
        metricRaw={validStatuses ? notOnline : null}
        value={t("common.number", { value: notOnline })}
      />
      <Block
        label="esphome.unknown"
        metricRaw={validStatuses ? unknown : null}
        value={t("common.number", { value: unknown })}
      />
      <Block
        label="esphome.total"
        metricRaw={validStatuses ? total : null}
        value={t("common.number", { value: total })}
      />
    </Container>
  );
}
