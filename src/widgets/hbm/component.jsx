import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["passed", "warning", "failed", "alarms", "hosts", "queued", "schedules"];
const DEFAULT_FIELDS = ["passed", "warning", "failed", "alarms"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary");

  if (error) return <Container service={service} error={error} />;

  return (
    <Container service={service}>
      {FIELDS.map((field) => (
        <Block
          key={field}
          label={`hbm.${field}`}
          metricRaw={Number.isSafeInteger(data?.[field]) && data[field] >= 0 ? data[field] : null}
          // an older HBM does not send every number
          value={data && (data[field] === undefined ? "-" : t("common.number", { value: data[field] }))}
        />
      ))}
    </Container>
  );
}
