import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { useMemo } from "react";

import useWidgetAPI from "utils/proxy/use-widget-api";

const HOUR = 3_600_000;
const short = (version) => String(version).split(".").slice(0, 3).join(".");

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;
  const { data: nextcloudData, error: nextcloudError } = useWidgetAPI(widget, "serverinfo");

  // Numbers that stand on the tile only when they are asked for
  const wants = (name) => Boolean(widget.fields?.some((field) => field.split(".").pop() === name));
  const asksUpdates = wants("newversion") || wants("appupdates");
  // Nextcloud asks its application store for these, so they are read apart and once an hour.
  const { data: updates, error: updatesError } = useWidgetAPI(widget, asksUpdates ? "updates" : "", {
    refreshInterval: HOUR,
  });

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
        {wants("users") && <Block label="nextcloud.users" />}
        {wants("activenow") && <Block label="nextcloud.activenow" />}
        {wants("sharelinks") && <Block label="nextcloud.sharelinks" />}
        {wants("openlinks") && <Block label="nextcloud.openlinks" />}
        {wants("dbsize") && <Block label="nextcloud.dbsize" />}
        {wants("newversion") && <Block label="nextcloud.newversion" />}
        {wants("appupdates") && <Block label="nextcloud.appupdates" />}
      </Container>
    );
  }

  const { nextcloud: nextcloudInfo, activeUsers, server } = nextcloudData.ocs.data;
  const memoryUsage =
    100 *
    ((parseFloat(nextcloudInfo.system.mem_total) - parseFloat(nextcloudInfo.system.mem_free)) /
      parseFloat(nextcloudInfo.system.mem_total));

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : null);
  const databaseSize = Number(server?.database?.size); // -1 when Nextcloud cannot tell
  const system = updates?.ocs?.data?.nextcloud?.system;
  // Empty while it is being read, a dash when it did not come.
  const ofSystem = (value) => (system ? value(system) : updatesError ? null : undefined);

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
      {wants("users") && <Block label="nextcloud.users" value={number(nextcloudInfo.storage?.num_users)} />}
      {wants("activenow") && <Block label="nextcloud.activenow" value={number(activeUsers.last5minutes)} />}
      {wants("sharelinks") && (
        <Block label="nextcloud.sharelinks" value={number(nextcloudInfo.shares?.num_shares_link)} />
      )}
      {wants("openlinks") && (
        <Block label="nextcloud.openlinks" value={number(nextcloudInfo.shares?.num_shares_link_no_password)} />
      )}
      {wants("dbsize") && (
        <Block
          label="nextcloud.dbsize"
          value={databaseSize > 0 ? t("common.bbytes", { value: databaseSize, maximumFractionDigits: 1 }) : null}
        />
      )}
      {wants("newversion") && (
        <Block
          label="nextcloud.newversion"
          value={ofSystem(({ version, update }) =>
            [version, update?.available && update.available_version].filter(Boolean).map(short).join(" → "),
          )}
        />
      )}
      {wants("appupdates") && (
        <Block
          label="nextcloud.appupdates"
          value={ofSystem(({ apps }) => number(apps?.num_updates_available))}
          highlightValue={system?.apps?.num_updates_available}
        />
      )}
    </Container>
  );
}
