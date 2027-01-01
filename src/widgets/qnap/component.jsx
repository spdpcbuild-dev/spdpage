/* eslint no-underscore-dangle: ["error", { "allow": ["_text", "_cdata"] }] */

import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation("common");

  const { widget } = service;

  const { data: statusData, error: statusError } = useWidgetAPI(widget, "status");

  if (statusError) {
    return <Container service={service} error={statusError} />;
  }

  if (!statusData) {
    return (
      <Container service={service}>
        <Block label="qnap.cpuUsage" />
        <Block label="qnap.memUsage" />
        <Block label="qnap.systemTempC" />
        <Block label={widget.volume ? "qnap.volumeUsage" : "qnap.poolUsage"} />
      </Container>
    );
  }

  const cpuUsage = statusData.system.cpu_usage._cdata.replace(" %", "");
  const totalMemory = statusData.system.total_memory._cdata;
  const freeMemory = statusData.system.free_memory._cdata;
  const systemTempC = statusData.system.sys_tempc._text;
  let volumeTotalSize = 0;
  let volumeFreeSize = 0;
  let validVolume = true;

  if (Array.isArray(statusData.volume.volumeUseList.volumeUse)) {
    if (widget.volume) {
      const volumeSelected = statusData.volume.volumeList.volume.find((vl) => vl.volumeLabel._cdata === widget.volume);
      const volumeUse = volumeSelected
        ? statusData.volume.volumeUseList.volumeUse.find(
            (vu) => vu.volumeValue?._cdata === volumeSelected.volumeValue?._cdata,
          )
        : undefined;
      if (volumeSelected && volumeUse) {
        volumeTotalSize = volumeUse.total_size._cdata;
        volumeFreeSize = volumeUse.free_size._cdata;
      } else {
        validVolume = false;
      }
    } else {
      statusData.volume.volumeUseList.volumeUse.forEach((volume) => {
        volumeTotalSize += parseInt(volume.total_size._cdata, 10);
        volumeFreeSize += parseInt(volume.free_size._cdata, 10);
      });
    }
  } else {
    volumeTotalSize = statusData.volume.volumeUseList.volumeUse.total_size._cdata;
    volumeFreeSize = statusData.volume.volumeUseList.volumeUse.free_size._cdata;
  }

  const bounded = (value) => (Number.isFinite(value) && value >= 0 && value <= 100 ? value : null);
  const actual = (value) =>
    typeof value === "number" || (typeof value === "string" && value.trim() !== "") ? Number(value) : NaN;
  const memoryPercent = (1 - actual(freeMemory) / actual(totalMemory)) * 100;
  const rawVolumes = Array.isArray(statusData.volume.volumeUseList.volumeUse)
    ? statusData.volume.volumeUseList.volumeUse
    : [statusData.volume.volumeUseList.volumeUse];
  const chosen =
    Array.isArray(statusData.volume.volumeUseList.volumeUse) && widget.volume
      ? rawVolumes.filter((entry) => {
          const selected = statusData.volume.volumeList.volume.find(
            (item) => item.volumeLabel?._cdata === widget.volume,
          );
          return selected?.volumeValue?._cdata != null && entry.volumeValue?._cdata === selected.volumeValue._cdata;
        })
      : rawVolumes;
  const validReadings =
    chosen.length > 0 &&
    chosen.every((entry) => {
      const total = actual(entry?.total_size?._cdata);
      const free = actual(entry?.free_size?._cdata);
      return Number.isFinite(total) && total > 0 && Number.isFinite(free) && free >= 0 && free <= total;
    });
  const volumePercent = validReadings
    ? 100 *
      (1 -
        chosen.reduce((sum, entry) => sum + actual(entry.free_size._cdata), 0) /
          chosen.reduce((sum, entry) => sum + actual(entry.total_size._cdata), 0))
    : NaN;
  return (
    <Container service={service}>
      <Block
        label="qnap.cpuUsage"
        metricRaw={bounded(actual(cpuUsage))}
        value={t("common.percent", { value: cpuUsage })}
      />
      <Block
        label="qnap.memUsage"
        metricRaw={bounded(memoryPercent)}
        value={t("common.percent", { value: (((totalMemory - freeMemory) / totalMemory) * 100).toFixed(0) })}
      />
      <Block
        label="qnap.systemTempC"
        metricRaw={Number.isFinite(actual(systemTempC)) ? actual(systemTempC) : null}
        value={t("common.number", { value: systemTempC, maximumFractionDigits: 1, style: "unit", unit: "celsius" })}
      />
      <Block
        label={widget.volume ? "qnap.volumeUsage" : "qnap.poolUsage"}
        metricRaw={validVolume ? bounded(volumePercent) : null}
        value={
          validVolume
            ? t("common.percent", { value: (((volumeTotalSize - volumeFreeSize) / volumeTotalSize) * 100).toFixed(0) })
            : t("qnap.invalid")
        }
      />
    </Container>
  );
}
