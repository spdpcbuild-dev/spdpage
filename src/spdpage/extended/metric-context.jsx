import { Children, createContext, Fragment, isValidElement, useCallback, useContext, useEffect, useMemo } from "react";

import { useChartPolicy } from "../chart-policy";

import { useChartSession } from "./chart-sessions";
import { useFull } from "./full";
import { appendMetric, metricFields, metricValue, selectedMetrics } from "./metric-history";

const MetricContext = createContext(null);

const emptyHistory = Object.freeze({});
const emptyFields = Object.freeze({});

export function MetricHistoryProvider({ widget, identity = widget.type, children }) {
  const full = useFull();
  const {
    value: history,
    set: setHistory,
    shared,
  } = useChartSession(`metric:${widget.index ?? 0}`, identity, emptyHistory);
  const collect = !full || !shared;
  const { mode, seconds, refresh, sample } = useChartPolicy();
  const policy = useMemo(
    () => (mode === "legacy" ? null : { mode, seconds, refresh, sample }),
    [mode, seconds, refresh, sample],
  );
  const record = useCallback(
    (readings) => {
      const at = Date.now();
      setHistory((previous) => {
        const dropped = Object.keys(previous).some((id) => !Object.hasOwn(readings, id));
        const retained = dropped
          ? Object.fromEntries(Object.entries(previous).filter(([id]) => Object.hasOwn(readings, id)))
          : previous;
        return Object.entries(readings).reduce(
          (next, [id, value]) => appendMetric(next, id, value, at, policy),
          retained,
        );
      });
    },
    [policy, setHistory],
  );
  const fields = useMemo(
    () =>
      Object.fromEntries(
        selectedMetrics(widget.type, widget.metricHistory, widget.method).map((id) => [
          id,
          metricFields[widget.type][id],
        ]),
      ),
    [widget.type, widget.metricHistory, widget.method],
  );
  const context = useMemo(
    () => ({ fields: collect ? fields : emptyFields, history, record: collect ? record : null, policy }),
    [collect, fields, history, record, policy],
  );
  return <MetricContext.Provider value={context}>{children}</MetricContext.Provider>;
}

export const useMetricHistory = () => useContext(MetricContext);

export function readingsFrom(children, fields, Block) {
  // Default to unavailable, never to zero; then inspect only actual Block elements.
  const readings = Object.fromEntries(Object.keys(fields).map((id) => [id, null]));
  function visit(nodes) {
    Children.forEach(nodes, (child) => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment) {
        visit(child.props.children);
        return;
      }
      if (child.type !== Block) return;
      const { field, label, value, highlightValue, metricRaw } = child.props;
      const id = typeof field === "string" ? field : label;
      if (typeof id === "string" && Object.hasOwn(fields, id)) {
        readings[id] = metricValue(value, highlightValue, metricRaw);
      }
    });
  }
  visit(children);
  return readings;
}

export function useMetricObservation(children, error, Block) {
  const context = useMetricHistory();
  const record = context?.record;
  const fields = context?.fields;
  // The Container already has all the compact Block data, including Blocks hidden
  // by its field filter. Reading their props doesn't mount any new widget or query.
  const readings = useMemo(
    () => (fields ? readingsFrom(error ? null : children, fields, Block) : null),
    [children, fields, error, Block],
  );
  useEffect(() => {
    if (record && readings) record(readings);
  }, [record, readings]);
}
