import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { useMemo } from "react";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;
  const { data: nextcloudData, error: nextcloudError } = useWidgetAPI(widget, "serverinfo");

  // Support for deprecated fields (cpuload, memoryusage)
  const [showCpuLoad, showMemoryUsage] = useMemo(() => {
    // Only when they are asked for
    const asked = widget.fields ?? [];
    return [asked.includes("cpuload"), asked.includes("memoryusage")];
  }, [widget.fields]);

  if (nextcloudError) {
    return <Container service={service} error={nextcloudError} />;
  }

  if (!nextcloudData) {
    return (
      <Container service={service}>
        {showCpuLoad && <Block label="nextcloud.cpuload" />}
        {showMemoryUsage && <Block label="nextcloud.memoryusage" />}
        <Block label="nextcloud.freespace" />
        <Block label="nextcloud.activeusers" />
        <Block label="nextcloud.numfiles" />
        <Block label="nextcloud.numshares" />
      </Container>
    );
  }

  const { nextcloud: nextcloudInfo, activeUsers } = nextcloudData.ocs.data;
  const memoryUsage =
    100 *
    ((parseFloat(nextcloudInfo.system.mem_total) - parseFloat(nextcloudInfo.system.mem_free)) /
      parseFloat(nextcloudInfo.system.mem_total));

  return (
    <Container service={service}>
      {showCpuLoad && (
        <Block
          label="nextcloud.cpuload"
          value={t("common.percent", { value: nextcloudInfo.system.cpuload[0] })}
          highlightValue={nextcloudInfo.system.cpuload[0]}
        />
      )}
      {showMemoryUsage && (
        <Block
          label="nextcloud.memoryusage"
          value={t("common.percent", { value: memoryUsage })}
          highlightValue={memoryUsage}
        />
      )}
      <Block
        label="nextcloud.freespace"
        value={t("common.bbytes", { value: nextcloudInfo.system.freespace, maximumFractionDigits: 1 })}
        highlightValue={nextcloudInfo.system.freespace}
      />
      <Block label="nextcloud.activeusers" value={t("common.number", { value: activeUsers.last24hours })} />
      <Block label="nextcloud.numfiles" value={t("common.number", { value: nextcloudInfo.storage.num_files })} />
      <Block label="nextcloud.numshares" value={t("common.number", { value: nextcloudInfo.shares.num_shares })} />
    </Container>
  );
}
