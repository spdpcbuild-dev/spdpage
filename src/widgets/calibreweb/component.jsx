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
        <Block label="calibreweb.books" />
        <Block label="calibreweb.authors" />
        <Block label="calibreweb.categories" />
        <Block label="calibreweb.series" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="calibreweb.books"
        metricRaw={data.books ?? null}
        value={t("common.number", { value: data.books })}
      />
      <Block
        label="calibreweb.authors"
        metricRaw={data.authors ?? null}
        value={t("common.number", { value: data.authors })}
      />
      <Block
        label="calibreweb.categories"
        metricRaw={data.categories ?? null}
        value={t("common.number", { value: data.categories })}
      />
      <Block
        label="calibreweb.series"
        metricRaw={data.series ?? null}
        value={t("common.number", { value: data.series })}
      />
    </Container>
  );
}
