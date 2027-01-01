import Block from "components/services/widget/block";
import Container from "components/services/widget/container";

import { count } from "spdpage/extended/knowledge-data";
import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { widget } = service;

  const { data: statisticsData, error: statisticsError } = useWidgetAPI(widget, "statistics");

  if (statisticsError) {
    return <Container service={service} error={statisticsError} />;
  }

  if (!statisticsData) {
    return (
      <Container service={service}>
        <Block label="paperlessngx.inbox" />
        <Block label="paperlessngx.total" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      {statisticsData.documents_inbox !== undefined && (
        <Block
          label="paperlessngx.inbox"
          metricRaw={count(statisticsData.documents_inbox)}
          value={statisticsData.documents_inbox}
        />
      )}
      <Block
        label="paperlessngx.total"
        metricRaw={count(statisticsData.documents_total)}
        value={statisticsData.documents_total}
      />
    </Container>
  );
}
