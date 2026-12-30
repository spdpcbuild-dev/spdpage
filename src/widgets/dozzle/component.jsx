import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { Rows } from "spdpage/extended/rows";

import { useBasic } from "spdpage/extended/full";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["running", "stopped", "unhealthy", "updates", "total"];
const DEFAULT_FIELDS = ["running", "stopped", "unhealthy", "updates"];
const kinds = { unhealthy: "bad", restarting: "bad", dead: "bad", paused: "wait", stopped: "off" };

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const basic = useBasic();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 30000 });
  if (error) return <Container service={service} error={error} />;
  if (data?.problem) {
    return (
      <div className="gaming">
        <p className="gaming-note">{t(`dozzle.problem_${data.problem}`)}</p>
      </div>
    );
  }

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const lists = !basic && data?.troubled && (service.widget.list ?? "all") !== "none";
  const place = (item) => (data.several ? item.host : null);
  const short = (image) =>
    String(image ?? "")
      .replace(/@sha256:.*$/, "")
      .replace(/^.*\//, "");
  return (
    <div className="gaming">
      <Container service={service}>
        {FIELDS.map((field) => (
          <Block key={field} label={`dozzle.${field}`} value={data && number(data.numbers[field])} />
        ))}
      </Container>
      {lists && (
        <>
          <Rows
            title={t("dozzle.troubled")}
            empty={t("dozzle.well")}
            rows={data.troubled.map((item) => ({
              id: item.id,
              name: item.name,
              dot: kinds[item.reason],
              note: [place(item), item.since > "1970" && t("common.relativeDate", { value: item.since })]
                .filter(Boolean)
                .join(" · "),
              detail: t(`dozzle.${{ unhealthy: "sick", stopped: "halted" }[item.reason] ?? item.reason}`),
            }))}
          />
          <Rows
            title={t("dozzle.updates")}
            rows={data.updates.map((item) => ({
              id: item.id,
              name: item.name,
              dot: "wait",
              note: [place(item), short(item.image)].filter(Boolean).join(" · "),
              detail: item.to && [item.from, item.to].filter(Boolean).join(" → "),
            }))}
          />
          {service.widget.list !== "attention" && (
            <Rows
              title={t("dozzle.busy")}
              rows={data.busy.map((item) => ({
                id: item.id,
                name: item.name,
                note: [
                  place(item),
                  item.memory > 0 &&
                    `RAM ${t("common.bytes", { value: item.memory, maximumFractionDigits: 1, binary: true })}`,
                ]
                  .filter(Boolean)
                  .join(" · "),
                detail: `CPU ${t("common.percent", { value: item.cpu, maximumFractionDigits: 1 })}`,
              }))}
            />
          )}
        </>
      )}
    </div>
  );
}
