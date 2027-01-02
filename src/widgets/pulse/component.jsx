import Block from "components/services/widget/block";
import Container from "components/services/widget/container";

import { pulseResourceCounts } from "./counts";

import useWidgetAPI from "utils/proxy/use-widget-api";


export default function Component({ service }) {
  const { widget } = service;

  const version = widget.version ?? 1;
  const { data: resourcesData, error: resourcesError } = useWidgetAPI(widget, version === 2 ? "summary" : "resources");

  if (resourcesError) {
    return <Container service={service} error={resourcesError} />;
  }

  if (!resourcesData) {
    return (
      <Container service={service}>
        <Block label="pulse.nodes" />
        <Block label="pulse.vms" />
        <Block label="pulse.lxcs" />
      </Container>
    );
  }

  // The proxy returns aggregates only. Older saved widget fixtures remain
  // compatible, but raw provider resource records never leave the server.
  const data =
    version === 2 ||
    Object.hasOwn(resourcesData, "nodes") ||
    Object.hasOwn(resourcesData, "vms") ||
    Object.hasOwn(resourcesData, "containers")
      ? resourcesData
      : pulseResourceCounts(resourcesData);
  return (
    <Container service={service}>
      <Block label="pulse.nodes" value={data.nodes} />
      <Block label="pulse.vms" value={data.vms} />
      <Block label="pulse.lxcs" value={data.containers} />
    </Container>
  );
}
