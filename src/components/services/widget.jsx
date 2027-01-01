import ErrorBoundary from "components/errorboundry";
import { useTranslation } from "next-i18next/pages";
import Extended, { plainWidget } from "spdpage/extended";
import { MetricHistoryProvider } from "spdpage/extended/metric-context";
import MetricHistory from "spdpage/extended/metric-view";

import { hasSpecializedExtended, isExtended } from "spdpage/extended/kinds";
import { hasMetricHistory, selectedMetrics } from "spdpage/extended/metric-history";
import components from "widgets/components";

export default function Widget({ widget, service }) {
  const { t } = useTranslation("common");

  const ServiceWidget = components[widget.type];

  const fullService = { ...service, widget: plainWidget(widget) };
  if (ServiceWidget) {
    if (
      isExtended(widget) &&
      hasMetricHistory(widget.type) &&
      selectedMetrics(widget.type, widget.metricHistory, widget.method).length
    ) {
      // Reset readings when the configured target changes; chart toggles do not reset other series.
      const identity = JSON.stringify([
        widget.connectionRevision,
        widget.type,
        widget.service_group,
        widget.service_name,
        service.href,
        widget.index,
        widget.url,
        widget.server,
        widget.container,
        widget.node,
        widget.vmid,
        widget.wan,
        widget.env,
        widget.environment,
        widget.instance,
        widget.category,
        widget.tuner,
        widget.site,
        widget.version,
        widget.volume,
        widget.vehicleID,
        widget.method,
        widget.interval,
        widget.uuid,
      ]);
      return (
        <ErrorBoundary>
          <MetricHistoryProvider key={identity} widget={widget}>
            <ServiceWidget service={fullService} />
            {hasSpecializedExtended(widget.type) && <Extended widget={widget} />}
            <div className="gaming sp-extended">
              <MetricHistory widget={widget} />
            </div>
          </MetricHistoryProvider>
        </ErrorBoundary>
      );
    }
    return (
      <ErrorBoundary key={widget.connectionRevision}>
        <ServiceWidget service={fullService} />
        {widget.extended && hasSpecializedExtended(widget.type) && <Extended widget={widget} />}
      </ErrorBoundary>
    );
  }

  return (
    <div className="bg-theme-200/50 dark:bg-theme-900/20 rounded-sm m-1 flex-1 flex flex-col items-center justify-center p-1 service-missing">
      <div className="font-thin text-sm">{t("widget.missing_type", { type: widget.type })}</div>
    </div>
  );
}
