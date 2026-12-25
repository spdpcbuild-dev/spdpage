import ErrorBoundary from "components/errorboundry";
import { useTranslation } from "next-i18next/pages";
import Extended, { hasExtended, plainWidget } from "spdpage/extended";

import components from "widgets/components";

export default function Widget({ widget, service }) {
  const { t } = useTranslation("common");

  const ServiceWidget = components[widget.type];

  const fullService = { ...service, widget: plainWidget(widget) };
  if (ServiceWidget) {
    return (
      <ErrorBoundary>
        <ServiceWidget service={fullService} />
        {widget.extended && hasExtended(widget.type) && <Extended widget={widget} />}
      </ErrorBoundary>
    );
  }

  return (
    <div className="bg-theme-200/50 dark:bg-theme-900/20 rounded-sm m-1 flex-1 flex flex-col items-center justify-center p-1 service-missing">
      <div className="font-thin text-sm">{t("widget.missing_type", { type: widget.type })}</div>
    </div>
  );
}
