import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const { userEmail, repositoryId } = widget;
  const includePR =
    typeof userEmail === "string" &&
    userEmail.trim().length > 0 &&
    typeof repositoryId === "string" &&
    repositoryId.trim().length > 0;
  const { data: prData, error: prError } = useWidgetAPI(widget, includePR ? "pr" : null);
  const { data: pipelineData, error: pipelineError } = useWidgetAPI(widget, "pipeline");

  if (pipelineError || (includePR && (prError || (prData?.errorCode !== undefined && prData.errorCode !== null)))) {
    let finalError = pipelineError ?? prError;
    if (includePR && prData?.errorCode !== undefined && prData.errorCode !== null) {
      // pr call failed possibly with more specific message
      finalError = { message: prData?.message ?? "Error communicating with Azure API" };
    }
    return <Container service={service} error={finalError} />;
  }

  if (!pipelineData || !Array.isArray(pipelineData.value) || (includePR && !prData)) {
    return (
      <Container service={service}>
        <Block label="azuredevops.result" />
        <Block label="azuredevops.totalPrs" />
        <Block label="azuredevops.myPrs" />
        <Block label="azuredevops.approved" />
      </Container>
    );
  }

  const latest = pipelineData.value[0];
  const knownPRs =
    Array.isArray(prData?.value) && prData.value.every((item) => typeof item?.createdBy?.uniqueName === "string");
  const mine =
    includePR && knownPRs
      ? prData.value.filter((item) => item.createdBy.uniqueName.toLowerCase() === userEmail.toLowerCase())
      : null;
  const approved =
    mine && mine.every((item) => Array.isArray(item.reviewers))
      ? mine.filter((item) => item.reviewers.some((reviewer) => [5, 10].includes(reviewer?.vote))).length
      : null;
  const total = Number.isFinite(prData?.count) ? prData.count : null;
  const count = (value) => (Number.isFinite(value) ? t("common.number", { value }) : null);

  return (
    <Container service={service}>
      {latest?.result ? (
        <Block label="azuredevops.result" value={t(`azuredevops.${latest.result.toString()}`)} />
      ) : (
        <Block
          label="azuredevops.status"
          value={latest?.status ? t(`azuredevops.${latest.status.toString()}`) : null}
        />
      )}
      {includePR && <Block label="azuredevops.totalPrs" value={count(total)} metricRaw={total} />}
      {includePR && <Block label="azuredevops.myPrs" value={count(mine?.length)} metricRaw={mine?.length ?? null} />}
      {includePR && <Block label="azuredevops.approved" value={count(approved)} metricRaw={approved} />}
    </Container>
  );
}
