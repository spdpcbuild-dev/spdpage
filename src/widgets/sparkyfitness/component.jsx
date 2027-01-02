import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;
  const { data, error } = useWidgetAPI(widget, "stats");

  if (error) {
    return <Container service={service} error={error} />;
  }

  if (!data) {
    return (
      <Container service={service}>
        <Block label="sparkyfitness.eaten" />
        <Block label="sparkyfitness.burned" />
        <Block label="sparkyfitness.remaining" />
        <Block label="sparkyfitness.steps" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        field="sparkyfitness.eaten"
        metricRaw={typeof data.eaten === "number" && Number.isFinite(data.eaten) && data.eaten >= 0 ? data.eaten : null}
        label={t("sparkyfitness.eaten", "Eaten")}
        value={t("common.number", { value: data.eaten })}
      />
      <Block
        field="sparkyfitness.burned"
        metricRaw={
          typeof data.burned === "number" && Number.isFinite(data.burned) && data.burned >= 0 ? data.burned : null
        }
        label={t("sparkyfitness.burned", "Burned")}
        value={t("common.number", { value: data.burned })}
      />
      <Block
        field="sparkyfitness.remaining"
        metricRaw={typeof data.remaining === "number" && Number.isFinite(data.remaining) ? data.remaining : null}
        label={t("sparkyfitness.remaining", "Remaining")}
        value={t("common.number", { value: data.remaining })}
      />
      <Block
        field="sparkyfitness.steps"
        metricRaw={typeof data.steps === "number" && Number.isFinite(data.steps) && data.steps >= 0 ? data.steps : null}
        label={t("sparkyfitness.steps", "Steps")}
        value={t("common.number", { value: data.steps })}
      />
    </Container>
  );
}
