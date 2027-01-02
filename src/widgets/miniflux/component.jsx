import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { count } from "spdpage/extended/knowledge-data";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data: minifluxData, error: minifluxError } = useWidgetAPI(widget, "counters");

  if (minifluxError) {
    return <Container service={service} error={minifluxError} />;
  }

  if (!minifluxData) {
    return (
      <Container service={service}>
        <Block label="miniflux.unread" />
        <Block label="miniflux.read" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="miniflux.unread"
        metricRaw={count(minifluxData.unread)}
        value={t("common.number", { value: minifluxData.unread })}
      />
      <Block
        label="miniflux.read"
        metricRaw={count(minifluxData.read)}
        value={t("common.number", { value: minifluxData.read })}
      />
    </Container>
  );
}
