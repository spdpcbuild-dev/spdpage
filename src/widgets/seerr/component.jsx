import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import Watched from "spdpage/components/watched";

import { useReadTimes } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

export const seerrDefaultFields = ["pending", "approved", "completed"];

const fields = ["pending", "approved", "available", "completed", "processing", "issues"];
const withCounts = (data) => Number.isFinite(data?.pending);
const withIssues = (data) => Number.isFinite(data?.open);

export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} configuredService={service} />;
}

function MonitoredComponent({ configuredService }) {
  const service = withWidgetFields(configuredService, seerrDefaultFields);
  const { widget } = service;
  const isIssueEnabled = widget.fields.includes("issues");
  const { watch, lastSuccess } = useReadTimes(isIssueEnabled ? ["request/count", "issue/count"] : ["request/count"]);

  const stats = useWidgetAPI(widget, "request/count", undefined, watch("request/count", withCounts));
  const issues = useWidgetAPI(widget, isIssueEnabled ? "issue/count" : "", undefined, watch("issue/count", withIssues));
  const answers = [[stats, withCounts], ...(isIssueEnabled ? [[issues, withIssues]] : [])];

  // Older Seerr versions expose "available" instead of "completed".
  let renderedService = service;
  if (stats.data && stats.data.completed === undefined && widget.fields.includes("completed")) {
    renderedService = {
      ...service,
      widget: { ...widget, fields: widget.fields.map((field) => (field === "completed" ? "available" : field)) },
    };
  }

  return (
    <Watched
      type="Seerr"
      widget={widget}
      answers={answers}
      lastSuccess={lastSuccess}
      attention={[stats.data?.pending > 0 && { about: "requests", text: "ext_pending", value: stats.data.pending }]}
    >
      {(ready) => {
        const values = ready
          ? { ...stats.data, issues: isIssueEnabled ? `${issues.data.open} / ${issues.data.total}` : undefined }
          : {};
        return (
          <Container service={renderedService}>
            {fields.map((field) => (
              <Block key={field} field={`seerr.${field}`} label={`seerr.${field}`} value={values[field]} />
            ))}
          </Container>
        );
      }}
    </Watched>
  );
}
