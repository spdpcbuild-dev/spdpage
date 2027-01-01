import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;
  const { data: resultData, error: resultError } = useWidgetAPI(widget, "domains");

  if (resultError || (resultData && Object.keys(resultData).length === 0)) {
    return <Container service={service} error={resultError ?? { message: t("ui.noDomains") }} />;
  }

  if (!resultData) {
    return (
      <Container service={service}>
        <Block label="mailcow.domains" />
        <Block label="mailcow.mailboxes" />
        <Block label="mailcow.mails" />
        <Block label="mailcow.storage" />
      </Container>
    );
  }

  const domains = resultData.length;
  const mailboxes = resultData.reduce((acc, val) => acc + parseInt(val.mboxes_in_domain, 10), 0);
  const mails = resultData.reduce((acc, val) => acc + parseInt(val.msgs_total, 10), 0);
  const storage = resultData.reduce((acc, val) => acc + parseInt(val.bytes_total, 10), 0);

  // API counters are unsigned decimal integers; never chart parseInt's partial-string match.
  function validCounter(key) {
    return (
      Array.isArray(resultData) &&
      resultData.every((entry) => {
        const reading = entry?.[key];
        const numeric = typeof reading === "string" && /^\d+$/.test(reading) ? Number(reading) : reading;
        return Number.isSafeInteger(numeric) && numeric >= 0;
      })
    );
  }

  return (
    <Container service={service}>
      <Block
        label="mailcow.domains"
        metricRaw={Array.isArray(resultData) ? domains : null}
        value={t("common.number", { value: domains })}
      />
      <Block
        label="mailcow.mailboxes"
        metricRaw={validCounter("mboxes_in_domain") && Number.isSafeInteger(mailboxes) ? mailboxes : null}
        value={t("common.number", { value: mailboxes })}
      />
      <Block
        label="mailcow.mails"
        metricRaw={validCounter("msgs_total") && Number.isSafeInteger(mails) ? mails : null}
        value={t("common.number", { value: mails })}
      />
      <Block
        label="mailcow.storage"
        metricRaw={validCounter("bytes_total") && Number.isSafeInteger(storage) ? storage : null}
        value={t("common.bytes", { value: storage })}
      />
    </Container>
  );
}
