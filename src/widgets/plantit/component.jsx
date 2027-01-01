import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { count } from "spdpage/extended/knowledge-data";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data: plantitData, error: plantitError } = useWidgetAPI(widget, "plantit");

  if (plantitError) {
    return <Container service={service} error={plantitError} />;
  }

  if (!plantitData) {
    return (
      <Container service={service}>
        <Block label="plantit.events" />
        <Block label="plantit.plants" />
        <Block label="plantit.photos" />
        <Block label="plantit.species" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="plantit.events"
        metricRaw={count(plantitData.diaryEntryCount)}
        value={t("common.number", { value: plantitData.diaryEntryCount })}
      />
      <Block
        label="plantit.plants"
        metricRaw={count(plantitData.plantCount)}
        value={t("common.number", { value: plantitData.plantCount })}
      />
      <Block
        label="plantit.photos"
        metricRaw={count(plantitData.imageCount)}
        value={t("common.number", { value: plantitData.imageCount })}
      />
      <Block
        label="plantit.species"
        metricRaw={count(plantitData.botanicalInfoCount)}
        value={t("common.number", { value: plantitData.botanicalInfoCount })}
      />
    </Container>
  );
}
