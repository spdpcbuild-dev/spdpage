import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { usePeanutSession } from "spdpage/extended/peanut-view";

import { selectedPeanutCharts } from "spdpage/extended/peanut-charts";
import {
  compactPeanutFields,
  peanutFieldById,
  peanutRawValue,
  peanutReading,
  selectedCompactPeanutFields,
} from "spdpage/extended/peanut-fields";
import useText from "spdpage/text";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { widget } = service;
  const { t } = useTranslation();
  const text = useText();
  const { value: session, shared } = usePeanutSession(widget);
  const charted = shared && selectedPeanutCharts(widget.peanutCharts).length > 0;
  const result = useWidgetAPI(widget, charted ? "" : "devices");
  const upsData = charted ? session.reading : result.data;
  const upsError = upsData?.error || result.error;

  if (upsError) return <Container service={service} error={upsError} />;

  const enabled = new Set(selectedCompactPeanutFields(widget.fields));
  const status = (value) =>
    ({ OL: t("peanut.online"), OB: t("peanut.on_battery"), LB: t("peanut.low_battery") })[value] ?? value;

  return (
    <Container service={service}>
      {compactPeanutFields
        .filter(([id]) => enabled.has(id))
        .flatMap(([id, name]) => {
          const field = peanutFieldById[name];
          const value = upsData ? peanutReading(upsData, field, text.language, status) : undefined;
          // A missing model-specific measurement is not a zero or an empty tile.
          if (value === null) return [];
          const raw = upsData && field.unit !== "status" ? peanutRawValue(upsData, field) : undefined;
          return [
            <Block
              key={id}
              label={`peanut.${id}`}
              value={value}
              highlightValue={raw == null ? undefined : Number(raw)}
            />,
          ];
        })}
    </Container>
  );
}
