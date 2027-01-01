import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import Watched from "spdpage/components/watched";

import { missingFromStatistics } from "spdpage/missing-statistics";
import { SELDOM, useReadTimes } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const withRecords = (data) => Number.isFinite(data?.totalRecords);
const withCount = (data) => Number.isFinite(data?.totalCount);

export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} service={service} />;
}

const DEFAULT_FIELDS = ["wanted", "queued", "artists"];

function MonitoredComponent({ service: configuredService }) {
  const service =
    configuredService.widget.fields == null ? withWidgetFields(configuredService, DEFAULT_FIELDS) : configuredService;
  const { t } = useTranslation();

  const { widget } = service;

  const { watch, lastSuccess } = useReadTimes(["artist", "wanted/missing", "queue/status"]);

  const artists = useWidgetAPI(widget, "artist", undefined, watch("artist", Array.isArray, SELDOM));
  const wanted = useWidgetAPI(widget, "wanted/missing", undefined, watch("wanted/missing", withRecords));
  const queued = useWidgetAPI(widget, "queue/status", undefined, watch("queue/status", withCount));
  const answers = [
    [artists, Array.isArray],
    [wanted, withRecords],
    [queued, withCount],
  ];

  const missing = missingFromStatistics(artists.data, "trackCount", "trackFileCount");

  return (
    <Watched
      type="Lidarr"
      widget={widget}
      answers={answers}
      lastSuccess={lastSuccess}
      attention={[(queued.data?.errors || queued.data?.warnings) && { about: "downloads", text: "attentionStuck" }]}
    >
      {(ready) =>
        ready ? (
          <Container service={service}>
            <Block label="lidarr.wanted" value={t("common.number", { value: wanted.data.totalRecords })} />
            <Block label="lidarr.missing" value={missing === null ? "-" : t("common.number", { value: missing })} />
            <Block label="lidarr.queued" value={t("common.number", { value: queued.data.totalCount })} />
            <Block label="lidarr.artists" value={t("common.number", { value: artists.data.length })} />
          </Container>
        ) : (
          <Container service={service}>
            <Block label="lidarr.wanted" />
            <Block label="lidarr.missing" />
            <Block label="lidarr.queued" />
            <Block label="lidarr.artists" />
          </Container>
        )
      }
    </Watched>
  );
}
