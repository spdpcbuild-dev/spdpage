import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useText from "spdpage/text";
import useWidgetAPI from "utils/proxy/use-widget-api";

const knownStatuses = new Set(["default", "blocked", "allowed", "error", "rewritten", "relayed"]);

export default function Component({ service }) {
  const { t } = useTranslation();
  const text = useText();

  const { widget } = service;

  const { data: nextdnsData, error: nextdnsError } = useWidgetAPI(widget, "analytics/status");

  if (nextdnsError) {
    return <Container service={service} error={nextdnsError} />;
  }

  if (!nextdnsData) {
    return (
      <Container service={service}>
        <Block key="status" label="widget.status" value={t("nextdns.wait")} />
      </Container>
    );
  }

  if (!nextdnsData?.data?.length) {
    return (
      <Container service={service}>
        <Block key="status" label="widget.status" value={t("nextdns.no_devices")} />
      </Container>
    );
  }

  return (
    <Container service={service}>
      {nextdnsData.data.map((d) => (
        <Block
          key={d.status}
          label={knownStatuses.has(d.status) ? text(`networkState_${d.status}`) : d.status}
          literalLabel={knownStatuses.has(d.status)}
          field={d.status}
          value={t("common.number", { value: d.queries })}
        />
      ))}
    </Container>
  );
}
