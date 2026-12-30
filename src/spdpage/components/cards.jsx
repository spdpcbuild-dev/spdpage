// The parts that the pages of the settings are made of.
import { useState } from "react";

import { useAppearance } from "../context";
import useText from "../text";

export const differs = (left, right, name) => JSON.stringify(left[name]) !== JSON.stringify(right[name]);

// One setting: what it is on the left, the control on the right.
// "sets" names the settings of a card: once one is changed, the card gets its own buttons to save it or to go back.
// After saving, the button to go back stays and brings back what was there before. "form" does the same for a card
// whose setting is kept elsewhere. "undoes" names more settings to bring back with them.
export function Card({ label, hint, wide, sets = [], undoes = sets, form, children }) {
  const text = useText();
  const { appearance, saved, previous, status, saveOnly, undoOnly, discardOnly } = useAppearance();
  const changed = form ? form.changed : sets.some((name) => differs(appearance, saved, name));
  const undoable = form ? form.undoable : changed || sets.some((name) => name in previous);
  const saving = status === "saving" || Boolean(form?.busy);
  const undo = form?.undo ?? (() => (changed ? discardOnly(sets) : undoOnly(undoes)));
  const store = form?.save ?? (() => saveOnly(sets));
  return (
    <div className="sp-card" data-wide={wide} data-changed={changed} role="group" aria-label={label}>
      <div>
        <div>
          <b>{label}</b>
          {hint && <small>{hint}</small>}
        </div>
        {undoable && (
          <span className="sp-card-save">
            <button type="button" className="sp-button" disabled={saving} onClick={undo}>
              {text("discard")}
            </button>
            {changed && (
              <button type="button" className="sp-button sp-primary" disabled={saving} onClick={store}>
                {text("save")}
              </button>
            )}
          </span>
        )}
      </div>
      <div className="sp-control">{children}</div>
    </div>
  );
}

// A number typed by hand: what is out of range is only a mark on the field and changes nothing.
export function NumberField({ label, value, min, max, unit, onChange }) {
  const [typed, setTyped] = useState(null);
  const shown = typed ?? String(value);
  const valid = (text) => /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max;
  return (
    <label className="sp-number">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        aria-label={label}
        aria-invalid={!valid(shown)}
        value={shown}
        onBlur={() => setTyped(null)}
        onChange={({ target }) => {
          setTyped(target.value);
          if (valid(target.value)) onChange(Number(target.value));
        }}
      />
      <span>{unit}</span>
    </label>
  );
}

export function Segments({ value, options, onChange }) {
  return (
    <div className="sp-segments">
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export function Pick({ label, value, options, disabled, onChange }) {
  return (
    <select aria-label={label} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
      {options.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

export function Slider({ label, min = 0, max, value, unit, onChange }) {
  return (
    <>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output>
        {value}
        {unit}
      </output>
    </>
  );
}
