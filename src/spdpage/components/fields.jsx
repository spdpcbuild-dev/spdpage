import { useId, useState } from "react";

import useText from "../text";

import Toggle from "./toggle";

export const isMarked = (value) => /^__SPDPAGE_SECRET_\d+__$/.test(value ?? "");

export function Field({ label, help, value, onChange, ...rest }) {
  const id = useId();
  return (
    <div className="sp-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck="false"
        aria-describedby={help ? `${id}-help` : undefined}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      />
      {help && (
        <p className="sp-hint" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}

// A saved secret is only a marker here. Leaving the field empty keeps it.
export function SecretField({ label, value, onChange, required }) {
  const text = useText();
  const [saved] = useState(isMarked(value) ? value : null);
  const typed = isMarked(value) ? "" : value;
  return (
    <Field
      label={label}
      type="password"
      required={required && !isMarked(value)}
      autoComplete="new-password"
      value={typed}
      placeholder={saved && !typed ? text("secretSaved") : undefined}
      onChange={(next) => onChange(next === "" && saved ? saved : next)}
    />
  );
}

export function Choice({ label, value, options, onChange }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="sp-row">
        {options.map(([id, name]) => (
          <button key={id} type="button" className="sp-button" aria-pressed={value === id} onClick={() => onChange(id)}>
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Select({ label, help, value, options, disabled, onChange, focusGroup }) {
  const id = useId();
  return (
    <div className="sp-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        data-focus-group={focusGroup || undefined}
        value={value}
        disabled={disabled}
        aria-describedby={help ? `${id}-help` : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      {help && (
        <p className="sp-hint" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}

export function TextArea({ label, help, value, onChange, rows = 4 }) {
  const id = useId();
  return (
    <div className="sp-field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck="false"
        aria-describedby={help ? `${id}-help` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {help && (
        <p className="sp-hint" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}

export function SaveRow({ busy, onDelete }) {
  const text = useText();
  const [asked, setAsked] = useState(false);
  return (
    <div className="sp-row sp-save">
      <button type="submit" className="sp-button sp-primary" disabled={busy}>
        {text(busy ? "saving" : "save")}
      </button>
      {onDelete && (
        <button
          type="button"
          className={`sp-button${asked ? " sp-confirm-delete" : ""}`}
          disabled={busy}
          onClick={() => (asked ? onDelete() : setAsked(true))}
        >
          {text(asked ? "confirmDelete" : "delete")}
        </button>
      )}
    </div>
  );
}

// Save shows once something is changed. Undo stands beside it, and stays after saving to bring back what was before.
export function SaveUndo({ form, busy }) {
  const text = useText();
  return (
    <>
      {form.saved && <p role="status">{text("saved")}</p>}
      {(form.changed || form.undoable) && (
        <div className="sp-row sp-save">
          {form.changed && (
            <button type="submit" className="sp-button sp-primary" disabled={busy}>
              {text(busy ? "saving" : "save")}
            </button>
          )}
          {form.undoable && (
            <button type="button" className="sp-button" disabled={busy} onClick={form.undo}>
              {text("discard")}
            </button>
          )}
        </div>
      )}
    </>
  );
}

// An omitted YAML property inherits the widget default, which may differ from explicit false.
export function BooleanField({ label, value, onChange }) {
  const text = useText();
  const inherited = value === "" || value == null;
  const id = useId();
  return (
    <div className="sp-boolean">
      <Toggle
        checked={value === "true" || value === true}
        onChange={(next) => onChange(String(next))}
        aria-describedby={inherited ? id : undefined}
      >
        {label}
      </Toggle>
      <button
        id={id}
        type="button"
        className="sp-button"
        disabled={inherited}
        onClick={() => onChange("")}
        aria-label={`${text("asDefault")}: ${label}`}
      >
        {text("asDefault")}
      </button>
    </div>
  );
}
