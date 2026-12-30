// A tile of Homepage with the status mark of SPDpage: a calm word in place of the raw error of the API.
import { useContext } from "react";
import { SettingsContext } from "utils/contexts/settings";

import { reasonOf, useWidgetAttention } from "../attention";
import { answersState } from "../diagnostics";
import { useWidgetMonitor } from "../widget-monitor";

import WidgetHealth from "./widget-health";

export default function Watched({ type, widget, answers, lastSuccess, attention = [], children }) {
  const { settings } = useContext(SettingsContext);
  const state = answersState(answers);
  useWidgetMonitor(type, state, lastSuccess);
  useWidgetAttention(widget, [reasonOf(state), ...(state === "ok" ? attention : [])]);
  const failed = state === "auth" || state === "down";
  return (
    <>
      <WidgetHealth
        state={state}
        lastSuccess={lastSuccess}
        message={failed && !(settings?.hideErrors || widget.hide_errors)}
      />
      {!failed && children(state === "ok")}
    </>
  );
}
