import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import Watched from "spdpage/components/watched";

import QueueEntry from "../../components/widgets/queue/queueEntry";

import { isStuck } from "spdpage/extended/stuck";
import { SELDOM, useReadTimes } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";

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

const withCount = (data) => Number.isFinite(data?.totalCount);
const withMovies = (data) => Array.isArray(data?.all);

export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} service={service} />;
}

function MonitoredComponent({ service }) {
  const { t } = useTranslation();
  const { widget } = service;

  const { watch, lastSuccess } = useReadTimes(["movie", "queue/status", "queue/details"]);

  const movies = useWidgetAPI(widget, "movie", undefined, watch("movie", withMovies, SELDOM));
  const queued = useWidgetAPI(widget, "queue/status", undefined, watch("queue/status", withCount));
  const details = useWidgetAPI(widget, "queue/details", undefined, watch("queue/details", Array.isArray));
  const answers = [
    [movies, withMovies],
    [queued, withCount],
    [details, Array.isArray],
  ];

  return (
    <Watched
      type="Radarr"
      widget={widget}
      answers={answers}
      lastSuccess={lastSuccess}
      attention={[details.data?.some(isStuck) && { about: "downloads", text: "attentionStuck" }]}
    >
      {(ready) =>
        ready ? (
          <>
            <Container service={service}>
              <Block label="radarr.wanted" value={t("common.number", { value: movies.data.wanted })} />
              <Block label="radarr.missing" value={t("common.number", { value: movies.data.missing })} />
              <Block label="radarr.queued" value={t("common.number", { value: queued.data.totalCount })} />
              <Block label="radarr.movies" value={t("common.number", { value: movies.data.have })} />
            </Container>
            {widget.enableQueue &&
              details.data.map((queueEntry) => (
                <QueueEntry
                  progress={getProgress(queueEntry.sizeLeft, queueEntry.size)}
                  timeLeft={queueEntry.timeLeft}
                  title={movies.data.all.find((entry) => entry.id === queueEntry.movieId)?.title ?? t("radarr.unknown")}
                  activity={getActivity(queueEntry.status, queueEntry.trackedDownloadState)}
                  key={`${queueEntry.movieId}-${queueEntry.sizeLeft}`}
                />
              ))}
          </>
        ) : (
          <Container service={service}>
            <Block label="radarr.wanted" />
            <Block label="radarr.missing" />
            <Block label="radarr.queued" />
            <Block label="radarr.movies" />
          </Container>
        )
      }
    </Watched>
  );
}
