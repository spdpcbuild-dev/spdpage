import Block from "components/services/widget/block";
import Container from "components/services/widget/container";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DEFAULT_FIELDS = ["apps", "synced", "outOfSync", "healthy"];

export default function Component({ service: configuredService }) {
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { widget } = service;

  const { data: appsData, error: appsError } = useWidgetAPI(widget, "applications");

  const allFields = [
    ...new Set([
      ...widget.fields,
      "apps",
      "synced",
      "outOfSync",
      "healthy",
      "progressing",
      "degraded",
      "suspended",
      "missing",
    ]),
  ];
  const items = Array.isArray(appsData?.items) ? appsData.items : null;
  const appCounts = allFields.map((status) => {
    if (status === "apps") return { status, count: items?.length };
    const sync = ["synced", "outOfSync"].includes(status);
    const states = items?.map((item) => (sync ? item?.status?.sync?.status : item?.status?.health?.status));
    const valid = states?.every((state) => typeof state === "string" && state !== "");
    return {
      status,
      count: valid ? states.filter((state) => state.toLowerCase() === status.toLowerCase()).length : undefined,
    };
  });

  if (appsError) {
    return <Container service={service} error={appsError} />;
  }

  if (!appsData) {
    return (
      <Container service={service}>
        {appCounts.map((a) => (
          <Block label={`argocd.${a.status}`} key={a.status} />
        ))}
      </Container>
    );
  }

  return (
    <Container service={service}>
      {appCounts.map((a) => (
        <Block label={`argocd.${a.status}`} key={a.status} value={a.count} />
      ))}
    </Container>
  );
}
