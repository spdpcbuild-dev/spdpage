import useText from "../text";

import { quoteLabel, quoteSelected, quoteValue } from "./quote-settings";

export default function QuoteDetails({ widget, data }) {
  const text = useText();
  if (String(widget.extended) !== "true") return null;
  const selected = quoteSelected(widget.type, widget.quoteDetails);
  if (!selected.length) return null;
  const percent = widget.type === "coinmarketcap";
  const format = new Intl.NumberFormat(
    text.language,
    percent
      ? { style: "percent", maximumFractionDigits: 2, minimumFractionDigits: 2 }
      : { style: "currency", currency: "USD", maximumFractionDigits: 2 },
  );
  return (
    <dl
      aria-label={quoteLabel("heading", text.language)}
      className="m-1 mt-0 grid grid-cols-[repeat(auto-fit,minmax(min(88px,100%),1fr))] gap-1 rounded-sm bg-theme-200/30 p-1 text-center dark:bg-theme-900/10"
      data-quote-details={widget.type}
    >
      {selected.map((id) => {
        const value = quoteValue(widget.type, id, data);
        return (
          <div key={id} className="flex min-w-0 flex-col" data-quote-field={id}>
            <dt className="order-2 text-[10px] opacity-70">{quoteLabel(id, text.language)}</dt>
            <dd className="order-1 text-xs font-medium tabular-nums">
              {value === null ? "—" : format.format(percent ? value / 100 : value)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
