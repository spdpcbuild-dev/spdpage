import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { count } from "spdpage/extended/knowledge-data";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const version = widget.version ?? 1;
  const { data, error } = useWidgetAPI(widget, version === 1 ? "statisticsv1" : "statisticsv2");

  if (error) {
    return <Container service={service} error={error} />;
  }

  if (!data) {
    return (
      <Container service={service}>
        <Block label="mealie.recipes" />
        <Block label="mealie.users" />
        <Block label="mealie.categories" />
        <Block label="mealie.tags" />
      </Container>
    );
  }
  return (
    <Container service={service}>
      <Block
        label="mealie.recipes"
        metricRaw={count(data.totalRecipes)}
        value={t("common.number", { value: data.totalRecipes })}
      />
      <Block
        label="mealie.users"
        metricRaw={count(data.totalUsers)}
        value={t("common.number", { value: data.totalUsers })}
      />
      <Block
        label="mealie.categories"
        metricRaw={count(data.totalCategories)}
        value={t("common.number", { value: data.totalCategories })}
      />
      <Block
        label="mealie.tags"
        metricRaw={count(data.totalTags)}
        value={t("common.number", { value: data.totalTags })}
      />
    </Container>
  );
}
