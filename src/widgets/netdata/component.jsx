import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { useNetdata } from "spdpage/extended/netdata-client";

import { compactNetdataFields } from "spdpage/extended/netdata";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const fields = compactNetdataFields(widget.fields);
  const { data: netdataData, error: netdataError } = useWidgetAPI(widget, "info");
  const { data: summary } = useNetdata(
    fields.some((field) => ["cpu", "ram"].includes(field)) ? widget : null,
    "summary",
    {},
    30_000,
  );
  if (netdataError) return <Container service={service} error={netdataError} />;
  return (
    <Container service={{ ...service, widget: { ...widget, fields } }}>
      {fields.map((field) => {
        let value;
        if (field === "warnings" || field === "criticals") {
          const reading = netdataData?.alarms?.[field === "warnings" ? "warning" : "critical"];
          value = Number.isFinite(reading) ? t("common.number", { value: reading }) : undefined;
        } else if (field === "cpu" || field === "ram") {
          const reading = summary?.[field];
          if (Number.isFinite(reading)) value = `${reading.toFixed(1)}%`;
          else if (summary) return null;
        } else return null;
        return <Block key={field} label={`netdata.${field}`} value={value} />;
      })}
    </Container>
  );
}
