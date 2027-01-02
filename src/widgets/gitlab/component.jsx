import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;

  const { data: gitlabCounts, error: gitlabCountsError } = useWidgetAPI(widget, "counts");

  if (gitlabCountsError) {
    return <Container service={service} error={gitlabCountsError} />;
  }

  if (!gitlabCounts) {
    return (
      <Container service={service}>
        <Block label="gitlab.groups" />
        <Block label="gitlab.issues" />
        <Block label="gitlab.merges" />
        <Block label="gitlab.projects" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="gitlab.groups"
        value={
          Number.isFinite(gitlabCounts.groups_count) ? t("common.number", { value: gitlabCounts.groups_count }) : null
        }
        metricRaw={gitlabCounts.groups_count ?? null}
      />
      <Block
        label="gitlab.issues"
        value={
          Number.isFinite(gitlabCounts.issues_count) ? t("common.number", { value: gitlabCounts.issues_count }) : null
        }
        metricRaw={gitlabCounts.issues_count ?? null}
      />
      <Block
        label="gitlab.merges"
        value={
          Number.isFinite(gitlabCounts.merge_requests_count)
            ? t("common.number", { value: gitlabCounts.merge_requests_count })
            : null
        }
        metricRaw={gitlabCounts.merge_requests_count ?? null}
      />
      <Block
        label="gitlab.projects"
        value={
          Number.isFinite(gitlabCounts.projects_count)
            ? t("common.number", { value: gitlabCounts.projects_count })
            : null
        }
        metricRaw={gitlabCounts.projects_count ?? null}
      />
    </Container>
  );
}
