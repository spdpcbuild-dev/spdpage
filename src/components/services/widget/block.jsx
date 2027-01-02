import classNames from "classnames";
import { useTranslation } from "next-i18next/pages";
import { Fragment, useContext, useMemo } from "react";
import { SettingsContext } from "utils/contexts/settings";

import { BlockHighlightContext } from "./highlight-context";

import { evaluateHighlight, getHighlightClass } from "utils/highlights";

// Keep locale-formatted thousands together while allowing a unit to move to a new line.
export function counterTypography(value, label) {
  const match =
    typeof value === "number" || typeof value === "string"
      ? /^([+−-]?\d(?:[\d.,\u00a0\u202f ]*\d)?)(%|\s+.+)?$/u.exec(String(value))
      : null;
  const number = match ? match[1] + (match[2] === "%" ? "%" : "") : "";
  const durationParts =
    typeof value === "string" && /^(?:\d+[a-zA-Z]+){2,}$/.test(value) ? value.match(/\d+[a-zA-Z]+/g) : null;
  const numberEm = [...number].reduce((total, character) => total + (/\d/.test(character) ? 0.66 : 0.34), 0);
  const words = typeof label === "string" ? label.split(/[\s/-]+/u) : [];
  const labelEm = Math.max(1, ...words.map((word) => [...word].length * 0.6));
  return {
    value: match ? match[1].replace(/ /g, "\u00a0") + (match[2] ?? "") : value,
    numberEm: numberEm ? Math.ceil(numberEm * 100) / 100 : undefined,
    durationParts,
    labelEm: Math.ceil(labelEm * 100) / 100,
  };
}

export default function Block({ value, highlightValue, label, field, literalLabel = false }) {
  const { t } = useTranslation();
  const highlightConfig = useContext(BlockHighlightContext);
  const { settings } = useContext(SettingsContext);
  const refined = settings?.blockStyle === "refined";

  const highlight = useMemo(() => {
    if (!highlightConfig) return null;
    const labels = Array.isArray(label) ? label : [label];
    const candidates = [];
    if (typeof field === "string") candidates.push(field);
    for (const candidateLabel of labels) {
      if (typeof candidateLabel === "string") candidates.push(candidateLabel);
    }

    for (const candidate of candidates) {
      const result = evaluateHighlight(candidate, highlightValue ?? value, highlightConfig);
      if (result) return result;
    }

    return null;
  }, [field, label, value, highlightValue, highlightConfig]);

  const highlightClass = useMemo(() => {
    if (!highlight?.level) return undefined;
    return getHighlightClass(highlight.level, highlightConfig);
  }, [highlight, highlightConfig]);

  const applyToValueOnly = highlight?.valueOnly === true;
  const translatedLabel = literalLabel ? label : t(label, { returnObjects: true });
  const displayedLabel = typeof translatedLabel === "string" ? translatedLabel : label;
  const typography = counterTypography(value, displayedLabel);

  return (
    <div
      className={classNames(
        "bg-theme-200/50 dark:bg-theme-900/20 rounded-sm m-1 flex-1 flex flex-col items-center justify-center text-center p-1",
        value === undefined ? "animate-pulse" : "",
        highlightClass,
        "service-block",
      )}
      data-highlight-level={highlight?.level}
      data-highlight-source={highlight?.source}
    >
      <div
        className={classNames(
          refined ? "text-[13px] font-medium tabular-nums" : "font-thin text-sm",
          "service-block-value",
        )}
        style={typography.numberEm ? { "--sp-value-em": typography.numberEm } : undefined}
      >
        {value === undefined || value === null
          ? "-"
          : typography.durationParts
            ? typography.durationParts.map((part, index) => (
                <Fragment key={index}>
                  {index > 0 && <wbr />}
                  {part}
                </Fragment>
              ))
            : typography.value}
      </div>
      <div
        className={classNames(
          refined ? "text-[10px] font-semibold uppercase tracking-wider opacity-60" : "font-bold text-xs uppercase",
          applyToValueOnly && "text-theme-700 dark:text-theme-200",
          "service-block-label",
        )}
        style={{ "--sp-label-em": typography.labelEm }}
      >
        {displayedLabel}
      </div>
    </div>
  );
}
