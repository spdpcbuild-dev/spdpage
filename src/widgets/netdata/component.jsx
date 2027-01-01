import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { useAppearance } from "spdpage/context";
import { useNetdata } from "spdpage/extended/netdata-client";

import { trafficDisplayUnit, trafficDisplayValue } from "spdpage/extended/netdata-units";
import useText from "spdpage/text";
import { compactNetdataFields } from "spdpage/extended/netdata";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const locale = useText().language;
  const { appearance } = useAppearance();
  const fields = compactNetdataFields(widget.fields, widget.netdataTrafficUnit);
  const { data: netdataData, error: netdataError } = useWidgetAPI(widget, "info");
  const every = Number(appearance?.hostsEvery);
  const trafficEnabled = fields.some((field) => ["rx", "tx"].includes(field));
  const refresh = Number.isInteger(every) && every >= 1 && every <= 10 ? every * 1000 : trafficEnabled ? 5000 : 30_000;
  const { data: summary } = useNetdata(
    fields.some((field) => ["cpu", "ram", "rx", "tx"].includes(field)) ? widget : null,
    "summary",
    {},
    refresh,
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
          if (Number.isFinite(reading))
            value = `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(reading)}%`;
          else if (summary) return null;
        } else if (field === "rx" || field === "tx") {
          const reading = summary?.[field];
          if (Number.isFinite(reading)) {
            const unit = trafficDisplayUnit(widget.netdataTrafficUnit, reading);
            value = `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(trafficDisplayValue(reading, unit))} ${unit}`;
          }
        } else return null;
        return <Block key={field} label={`netdata.${field}`} value={value} />;
      })}
    </Container>
  );
}
