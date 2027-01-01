import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { count, watchCounts } from "spdpage/extended/knowledge-data";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data, error } = useWidgetAPI(widget, "info");

  if (error) {
    return <Container service={service} error={error} />;
  }

  if (!data) {
    return (
      <Container service={service}>
        <Block label="changedetectionio.diffsDetected" />
        <Block label="changedetectionio.totalObserved" />
      </Container>
    );
  }

  const counts = Object.hasOwn(data, "totalObserved") ? data : watchCounts(data);
  const { totalObserved, diffsDetected } = counts ?? {};
  return (
    <Container service={service}>
      <Block
        label="changedetectionio.diffsDetected"
        metricRaw={count(diffsDetected)}
        value={t("common.number", { value: diffsDetected })}
      />
      <Block
        label="changedetectionio.totalObserved"
        metricRaw={count(totalObserved)}
        value={t("common.number", { value: totalObserved })}
      />
    </Container>
  );
}
