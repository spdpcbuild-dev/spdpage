import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import WidgetHealth from "spdpage/components/widget-health";

import { CHECK, useWidgetAttention } from "spdpage/attention";
import { portainerState, widgetState } from "spdpage/diagnostics";
import { isExtended } from "spdpage/extended/kinds";
import { useReadTimes, useWidgetMonitor } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DOCKER_FIELDS = ["running", "stopped", "total"];
const KUBERNETES_FIELDS = ["applications", "services", "namespaces"];
const summaryReady = (data) =>
  Boolean(data && DOCKER_FIELDS.every((field) => data[field] === null || Number.isFinite(data[field])));
export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} configuredService={service} />;
}
function MonitoredComponent({ configuredService }) {
  const service = withWidgetFields(
    configuredService,
    configuredService.widget.kubernetes ? KUBERNETES_FIELDS : DOCKER_FIELDS,
  );
  const { widget } = service;
  const aggregate = !widget.kubernetes && isExtended(widget);
  const accepted = aggregate ? summaryReady : Array.isArray;
  const { record, lastSuccess, revision } = useReadTimes(widget.kubernetes ? KUBERNETES_FIELDS : ["containers"]);
  const containers = useWidgetAPI(
    widget,
    widget.kubernetes ? "" : aggregate ? "docker/summary" : "docker/containers",
    aggregate ? undefined : { all: 1 },
    { onSuccess: record("containers", accepted), diagnosticRevision: revision, refreshInterval: CHECK },
  );
  const applications = useWidgetAPI(widget, widget.kubernetes ? "kubernetes/applications" : "", undefined, {
    onSuccess: record("applications", Number.isFinite),
    diagnosticRevision: revision,
    refreshInterval: CHECK,
  });
  const services = useWidgetAPI(widget, widget.kubernetes ? "kubernetes/services" : "", undefined, {
    onSuccess: record("services", Number.isFinite),
    diagnosticRevision: revision,
    refreshInterval: CHECK,
  });
  const namespaces = useWidgetAPI(widget, widget.kubernetes ? "kubernetes/namespaces" : "", undefined, {
    onSuccess: record("namespaces", Number.isFinite),
    diagnosticRevision: revision,
    refreshInterval: CHECK,
  });
  const counts = [applications, services, namespaces].map((answer) => answer.data);
  const dockerError =
    containers.error || (containers.data != null && !accepted(containers.data) && (containers.data || true));
  const state = widget.kubernetes
    ? portainerState(
        counts,
        applications.error ?? services.error ?? namespaces.error,
        [applications, services, namespaces].some((answer) => answer.data === undefined && answer.isLoading !== false),
      )
    : widgetState({
        error: dockerError,
        problem: aggregate ? containers.data?.problem : undefined,
        ready: accepted(containers.data),
        loading: containers.data === undefined && containers.isLoading !== false,
      });
  useWidgetMonitor("Portainer", state, lastSuccess);
  useWidgetAttention(widget, state);
  const ready = state === "ok";
  const failed = state === "auth" || state === "down";
  const values = widget.kubernetes
    ? counts
    : aggregate && accepted(containers.data)
      ? DOCKER_FIELDS.map((field) => containers.data[field])
      : Array.isArray(containers.data)
        ? [
            containers.data.filter((c) => c?.State === "running").length,
            containers.data.filter((c) => c?.State === "exited").length,
            containers.data.length,
          ]
        : [];
  const labels = widget.kubernetes ? KUBERNETES_FIELDS : DOCKER_FIELDS;
  return (
    <>
      <WidgetHealth state={state} lastSuccess={lastSuccess} message={failed} />
      {!failed && (
        <Container service={service}>
          {labels.map((label, index) => (
            <Block key={label} label={`portainer.${label}`} value={ready ? values[index] : undefined} />
          ))}
        </Container>
      )}
    </>
  );
}
