import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { Rows } from "spdpage/extended/rows";

import { useBasic } from "spdpage/extended/full";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["online", "offline", "devices", "relay"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const basic = useBasic();
  const service = withWidgetFields(configuredService, FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 20000 });
  if (error) return <Container service={service} error={error} />;
  if (data?.problem) {
    return (
      <div className="gaming">
        <p className="gaming-note">{t(`rustdesk.problem_${data.problem}`)}</p>
      </div>
    );
  }
  const values = data && {
    ...data.numbers,
    relay: t(data.numbers.relay ? "rustdesk.works" : "rustdesk.silent"),
  };
  return (
    <div className="gaming">
      <Container service={service}>
        {FIELDS.map((field) => (
          <Block key={field} label={`rustdesk.${field}`} value={values?.[field]} />
        ))}
      </Container>
      {!basic && data && (
        <Rows
          title={t("rustdesk.list")}
          rows={data.list.map((item) => ({
            id: item.id,
            name: item.name,
            // Opens RustDesk on the computer where the page is shown; RustDesk then asks for the password itself.
            href: `rustdesk://${encodeURIComponent(item.id)}`,
            dot: item.online ? "good" : "off",
            note: item.name === item.id ? null : item.id,
            detail:
              item.online || !item.seen
                ? t(item.online ? "rustdesk.isOnline" : "rustdesk.isOffline")
                : t("common.relativeDate", { value: item.seen }),
          }))}
        />
      )}
    </div>
  );
}
