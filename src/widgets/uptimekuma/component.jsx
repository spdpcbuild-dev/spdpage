import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { kumaData } from "spdpage/extended/kuma-data";
import useWidgetAPI from "utils/proxy/use-widget-api";

const counts = ["up", "down", "pending", "maintenance", "unknown"];
const defaults = ["up", "down", "uptime"];

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const { data: statusData, error: statusError } = useWidgetAPI(widget, "status_page");
  const { data: heartbeatData, error: heartbeatError } = useWidgetAPI(widget, "heartbeat");
  if (statusError || heartbeatError) return <Container service={service} error={statusError ?? heartbeatError} />;

  const ready = Boolean(statusData && heartbeatData?.heartbeatList && typeof heartbeatData.heartbeatList === "object");
  const result = ready ? kumaData(statusData, heartbeatData, widget) : null;
  const count = result?.incidents.length ?? 0;
  // Default UX: incident tile appears only when there is an active incident. Explicit selections are preserved.
  const fields = widget.fields ?? [...defaults, ...(count ? ["incident"] : [])];
  const shown = { ...service, widget: { ...widget, fields } };
  return (
    <Container service={shown}>
      {[
        ...counts.map((key) => (
          <Block
            key={key}
            label={`uptimekuma.${key}`}
            value={ready ? t("common.number", { value: result.summary[key] }) : undefined}
          />
        )),
        <Block
          key="uptime"
          label="uptimekuma.uptime"
          value={
            ready
              ? result.summary.uptime == null
                ? "—"
                : t("common.percent", { value: result.summary.uptime.toFixed(1) })
              : undefined
          }
          highlightValue={result?.summary.uptime}
        />,
        <Block
          key="incident"
          label="uptimekuma.incident"
          value={ready ? (count ? t("common.number", { value: count }) : t("uptimekuma.noIncident")) : undefined}
        />,
      ]}
    </Container>
  );
}
