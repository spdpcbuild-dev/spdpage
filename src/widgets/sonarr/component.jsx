import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import Watched from "spdpage/components/watched";

import QueueEntry from "../../components/widgets/queue/queueEntry";

import { stuckAttention } from "spdpage/extended/stuck";
import { missingFromStatistics } from "spdpage/missing-statistics";
import { SELDOM, useReadTimes } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

function getProgress(sizeLeft, size) {
  if (!Number.isFinite(size) || size <= 0) return 0;
  return Math.min(100, Math.max(0, (1 - sizeLeft / size) * 100));
}

function formatDownloadState(downloadState) {
  switch (downloadState) {
    case "importBlocked":
      return "import blocked";
    case "importPending":
      return "import pending";
    case "failedPending":
      return "failed pending";
    default:
      return downloadState;
  }
}

function getActivity(status, trackedDownloadState) {
  const completedStates = ["importBlocked", "importPending", "importing", "failedPending"];
  const downloadState =
    status === "completed" && completedStates.includes(trackedDownloadState)
      ? trackedDownloadState
      : (status ?? trackedDownloadState);

  return formatDownloadState(downloadState);
}

function getTitle(queueEntry, seriesData) {
  let title = "";
  const seriesTitle = seriesData.find((entry) => entry.id === queueEntry.seriesId)?.title;
  if (seriesTitle) title += `${seriesTitle}: `;
  const { episodeTitle } = queueEntry;
  if (episodeTitle) title += episodeTitle;
  if (title === "") return null;
  return title;
}

const withRecords = (data) => Number.isFinite(data?.totalRecords);

export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} service={service} />;
}

const DEFAULT_FIELDS = ["wanted", "queued", "series"];

function MonitoredComponent({ service: configuredService }) {
  const service =
    configuredService.widget.fields == null ? withWidgetFields(configuredService, DEFAULT_FIELDS) : configuredService;
  const { t } = useTranslation();
  const { widget } = service;

  const { watch, lastSuccess } = useReadTimes(["wanted/missing", "queue", "series", "queue/details"]);

  const wanted = useWidgetAPI(widget, "wanted/missing", undefined, watch("wanted/missing", withRecords));
  const queued = useWidgetAPI(widget, "queue", undefined, watch("queue", withRecords));
  const series = useWidgetAPI(widget, "series", undefined, watch("series", Array.isArray, SELDOM));
  const details = useWidgetAPI(widget, "queue/details", undefined, watch("queue/details", Array.isArray));
  const answers = [
    [wanted, withRecords],
    [queued, withRecords],
    [series, Array.isArray],
    [details, Array.isArray],
  ];

  const missing = missingFromStatistics(series.data, "episodeCount", "episodeFileCount");

  return (
    <Watched
      type="Sonarr"
      widget={widget}
      answers={answers}
      lastSuccess={lastSuccess}
      attention={[stuckAttention(details.data)]}
    >
      {(ready) =>
        ready ? (
          <>
            <Container service={service}>
              <Block label="sonarr.wanted" value={t("common.number", { value: wanted.data.totalRecords })} />
              <Block label="sonarr.missing" value={missing === null ? "-" : t("common.number", { value: missing })} />
              <Block label="sonarr.queued" value={t("common.number", { value: queued.data.totalRecords })} />
              <Block label="sonarr.series" value={t("common.number", { value: series.data.length })} />
            </Container>
            {widget.enableQueue &&
              details.data.map((queueEntry) => (
                <QueueEntry
                  progress={getProgress(queueEntry.sizeLeft, queueEntry.size)}
                  timeLeft={queueEntry.timeLeft}
                  title={getTitle(queueEntry, series.data) ?? t("sonarr.unknown")}
                  activity={getActivity(queueEntry.status, queueEntry.trackedDownloadState)}
                  key={`${queueEntry.seriesId}-${queueEntry.episodeId}`}
                />
              ))}
          </>
        ) : (
          <Container service={service}>
            <Block label="sonarr.wanted" />
            <Block label="sonarr.missing" />
            <Block label="sonarr.queued" />
            <Block label="sonarr.series" />
          </Container>
        )
      }
    </Watched>
  );
}
