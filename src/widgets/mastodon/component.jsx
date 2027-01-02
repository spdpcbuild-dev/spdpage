import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data: statsData, error: statsError } = useWidgetAPI(widget, "instance");

  if (statsError) {
    return <Container service={service} error={statsError} />;
  }

  if (!statsData?.stats) {
    return (
      <Container service={service}>
        <Block label="mastodon.user_count" />
        <Block label="mastodon.status_count" />
        <Block label="mastodon.domain_count" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="mastodon.user_count"
        value={
          Number.isFinite(statsData.stats.user_count) ? t("common.number", { value: statsData.stats.user_count }) : null
        }
        metricRaw={statsData.stats.user_count ?? null}
      />
      <Block
        label="mastodon.status_count"
        value={
          Number.isFinite(statsData.stats.status_count)
            ? t("common.number", { value: statsData.stats.status_count })
            : null
        }
        metricRaw={statsData.stats.status_count ?? null}
      />
      <Block
        label="mastodon.domain_count"
        value={
          Number.isFinite(statsData.stats.domain_count)
            ? t("common.number", { value: statsData.stats.domain_count })
            : null
        }
        metricRaw={statsData.stats.domain_count ?? null}
      />
    </Container>
  );
}
