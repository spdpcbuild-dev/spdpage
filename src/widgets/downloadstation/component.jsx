import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const { data: listData, error: listError } = useWidgetAPI(widget, "list");

  if (listError) {
    return <Container service={service} error={listError} />;
  }

  const tasks = listData?.data?.tasks;
  if (!tasks) {
    return (
      <Container service={service}>
        <Block label="downloadstation.leech" />
        <Block label="downloadstation.download" />
        <Block label="downloadstation.seed" />
        <Block label="downloadstation.upload" />
      </Container>
    );
  }

  const rateDl = tasks.reduce((acc, task) => acc + (task?.additional?.transfer?.speed_download ?? 0), 0);
  const rateUl = tasks.reduce((acc, task) => acc + (task?.additional?.transfer?.speed_upload ?? 0), 0);
  const completed = tasks.filter((task) => task?.additional?.transfer?.size_downloaded === task?.size)?.length || 0;
  const leech = tasks.length - completed || 0;

  // The compact widget uses zero fallback for missing transfer data. Do not chart it as a measurement.
  const completeSizesAvailable =
    Array.isArray(tasks) &&
    tasks.every((task) => Number.isFinite(task?.size) && Number.isFinite(task?.additional?.transfer?.size_downloaded));
  const downloadSpeedAvailable =
    Array.isArray(tasks) && tasks.every((task) => Number.isFinite(task?.additional?.transfer?.speed_download));
  const uploadSpeedAvailable =
    Array.isArray(tasks) && tasks.every((task) => Number.isFinite(task?.additional?.transfer?.speed_upload));

  return (
    <Container service={service}>
      <Block
        label="downloadstation.leech"
        metricRaw={completeSizesAvailable ? leech : null}
        value={t("common.number", { value: leech })}
      />
      <Block
        label="downloadstation.download"
        metricRaw={downloadSpeedAvailable ? rateDl : null}
        value={t("common.byterate", { value: rateDl })}
        highlightValue={rateDl}
      />
      <Block
        label="downloadstation.seed"
        metricRaw={completeSizesAvailable ? completed : null}
        value={t("common.number", { value: completed })}
      />
      <Block
        label="downloadstation.upload"
        metricRaw={uploadSpeedAvailable ? rateUl : null}
        value={t("common.byterate", { value: rateUl })}
        highlightValue={rateUl}
      />
    </Container>
  );
}
