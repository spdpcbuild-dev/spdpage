import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const { data: infoData, error: infoError } = useWidgetAPI(widget, "system_info");
  const { data: storageData, error: storageError } = useWidgetAPI(widget, "system_storage");
  const { data: utilizationData, error: utilizationError } = useWidgetAPI(widget, "utilization");

  if (storageError || infoError || utilizationError) {
    return <Container service={service} error={storageError ?? infoError ?? utilizationError} />;
  }

  if (!storageData || !infoData || !utilizationData) {
    return (
      <Container service={service}>
        <Block label="diskstation.uptime" />
        <Block label="diskstation.volumeAvailable" />
        <Block label="resources.cpu" />
        <Block label="resources.mem" />
      </Container>
    );
  }

  // uptime info
  const [hour, minutes, seconds] = infoData.data.up_time.split(":");
  const days = Math.floor(hour / 24);
  const uptime = `${t("common.number", { value: days })} ${t("diskstation.days")}`;

  // storage info
  const volume = widget.volume
    ? storageData.data.vol_info?.find((vol) => vol.name === widget.volume)
    : storageData.data.vol_info?.[0];
  const usedBytes = parseFloat(volume?.used_size);
  const totalBytes = parseFloat(volume?.total_size);
  const freeBytes = totalBytes - usedBytes;

  // utilization info
  const { cpu, memory } = utilizationData.data;
  const cpuLoad = parseFloat(cpu.user_load) + parseFloat(cpu.system_load);
  const memoryUsage = memory.real_usage
    ? parseFloat(memory.real_usage)
    : 100 - (100 * (parseFloat(memory.avail_real) + parseFloat(memory.cached))) / parseFloat(memory.total_real);

  const actual = (value) =>
    typeof value === "number" || (typeof value === "string" && value.trim() !== "") ? Number(value) : NaN;
  const actualFree = actual(volume?.total_size) - actual(volume?.used_size);
  const actualCPU = actual(cpu.user_load) + actual(cpu.system_load);
  const actualMem =
    memory.real_usage != null && memory.real_usage !== ""
      ? actual(memory.real_usage)
      : 100 - (100 * (actual(memory.avail_real) + actual(memory.cached))) / actual(memory.total_real);
  const percentReading = (value) => (Number.isFinite(value) && value >= 0 && value <= 100 ? value : null);
  return (
    <Container service={service}>
      <Block
        label="diskstation.uptime"
        value={uptime}
        metricRaw={
          [hour, minutes, seconds].every((part) => /^\d+$/.test(part))
            ? Number(hour) * 3600 + Number(minutes) * 60 + Number(seconds)
            : null
        }
      />
      <Block
        label="diskstation.volumeAvailable"
        metricRaw={Number.isFinite(actualFree) && actualFree >= 0 ? actualFree : null}
        value={t("common.bbytes", { value: freeBytes, maximumFractionDigits: 1 })}
      />
      <Block
        label="resources.cpu"
        metricRaw={percentReading(actualCPU)}
        value={t("common.percent", { value: cpuLoad })}
      />
      <Block
        label="resources.mem"
        metricRaw={percentReading(actualMem)}
        value={t("common.percent", { value: memoryUsage })}
      />
    </Container>
  );
}
