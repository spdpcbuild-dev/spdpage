import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import WidgetHealth from "spdpage/components/widget-health";

import { reasonOf, useWidgetAttention } from "spdpage/attention";
import { portainerState, widgetState } from "spdpage/diagnostics";
import { useReadTimes, useWidgetMonitor } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DOCKER_FIELDS = ["running", "stopped", "total"];
const KUBERNETES_FIELDS = ["applications", "services", "namespaces"];
export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} configuredService={service} />;
}
function MonitoredComponent({ configuredService }) {
  const service = withWidgetFields(
    configuredService,
    configuredService.widget.kubernetes ? KUBERNETES_FIELDS : DOCKER_FIELDS,
  );
  const { widget } = service;
  const { record, lastSuccess, revision } = useReadTimes(widget.kubernetes ? KUBERNETES_FIELDS : ["containers"]);
  const containers = useWidgetAPI(
    widget,
    widget.kubernetes ? "" : "docker/containers",
    { all: 1 },
    { onSuccess: record("containers", Array.isArray), diagnosticRevision: revision, refreshInterval: 60_000 },
  );
  const applications = useWidgetAPI(widget, widget.kubernetes ? "kubernetes/applications" : "", undefined, {
    onSuccess: record("applications", Number.isFinite),
    diagnosticRevision: revision,
    refreshInterval: 60_000,
  });
  const services = useWidgetAPI(widget, widget.kubernetes ? "kubernetes/services" : "", undefined, {
    onSuccess: record("services", Number.isFinite),
    diagnosticRevision: revision,
    refreshInterval: 60_000,
  });
  const namespaces = useWidgetAPI(widget, widget.kubernetes ? "kubernetes/namespaces" : "", undefined, {
    onSuccess: record("namespaces", Number.isFinite),
    diagnosticRevision: revision,
    refreshInterval: 60_000,
  });
  const counts = [applications, services, namespaces].map((answer) => answer.data);
  const dockerError =
    containers.error || (containers.data != null && !Array.isArray(containers.data) && (containers.data || true));
  const state = widget.kubernetes
    ? portainerState(
        counts,
        applications.error ?? services.error ?? namespaces.error,
        [applications, services, namespaces].some((answer) => answer.data === undefined && answer.isLoading !== false),
      )
    : widgetState({
        error: dockerError,
        ready: Array.isArray(containers.data),
        loading: containers.data === undefined && containers.isLoading !== false,
      });
  useWidgetMonitor("Portainer", state, lastSuccess);
  useWidgetAttention(widget, [reasonOf(state)]);
  const ready = state === "ok";
  const failed = state === "auth" || state === "down";
  const values = widget.kubernetes
    ? counts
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
