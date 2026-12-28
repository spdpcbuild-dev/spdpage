import { useEffect, useId, useState } from "react";

import { request, useAppearance } from "../context";
import useText from "../text";

export default function Access() {
  const text = useText();
  const { access, enterPassword } = useAppearance();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const field = useId();
  const create = access === "setup";

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = await enterPassword(password, create, create ? code : undefined);
    setBusy(false);
    setPassword("");
    setCode("");
    setError(result === "ok" ? null : result);
  };

  return (
    <form className="sp-access" onSubmit={submit}>
      <h3>{text(create ? "setupTitle" : "lockedTitle")}</h3>
      <p>{text(create ? "setupHelp" : "lockedHelp")}</p>
      {create && (
        <div className="sp-field">
          <p>{text("setupCodeHelp")}</p>
          <code>docker exec spdpage cat /app/config/spdpage/setup-code</code>
          <label htmlFor={`${field}-code`}>{text("setupCode")}</label>
          <input
            id={`${field}-code`}
            type="password"
            autoComplete="off"
            minLength={48}
            maxLength={128}
            required
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </div>
      )}
      <label htmlFor={field}>{text("password")}</label>
      <div className="sp-row">
        <input
          id={field}
          type="password"
          autoComplete={create ? "new-password" : "current-password"}
          minLength={create ? 8 : undefined}
          maxLength={200}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button type="submit" className="sp-button sp-primary" disabled={busy}>
          {text(create ? "setupButton" : "unlockButton")}
        </button>
      </div>
      {error && <p role="alert">{text(error)}</p>}
      {!create && (
        <details className="sp-forgot">
          <summary>{text("forgot")}</summary>
          <p>{text("forgotHelp")}</p>
          <code>docker exec spdpage rm -f /app/config/spdpage/edit-access.json /app/config/spdpage/setup-code</code>
        </details>
      )}
    </form>
  );
}

// A new edit password. Other browsers have to enter it again.
export function PasswordChange() {
  const text = useText();
  const [known, setKnown] = useState(false);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ password: "", next: "", again: "" });
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const id = useId();

  useEffect(() => {
    request("/api/spdpage/session")
      .then(({ data }) => setKnown(data.hasPassword === true))
      .catch(() => {});
  }, []);

  if (!known) return null;
  const submit = async (event) => {
    event.preventDefault();
    if (values.next !== values.again) {
      setMessage("notSame");
      return;
    }
    setBusy(true);
    const { data } = await request("/api/spdpage/session", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: values.password, next: values.next }),
    }).catch(() => ({ data: {} }));
    setBusy(false);
    setMessage(data.result === "ok" ? "passwordChanged" : (data.result ?? "offline"));
    if (data.result === "ok") {
      setValues({ password: "", next: "", again: "" });
      setOpen(false);
    }
  };
  return (
    <div className="sp-password">
      {!open && (
        <button
          type="button"
          className="sp-button"
          onClick={() => {
            setMessage(null);
            setOpen(true);
          }}
        >
          {text("changePassword")}
        </button>
      )}
      {open && (
        <form onSubmit={submit}>
          {[
            ["password", "passwordNow", "current-password"],
            ["next", "passwordNext", "new-password"],
            ["again", "passwordAgain", "new-password"],
          ].map(([name, label, complete]) => (
            <div key={name} className="sp-field">
              <label htmlFor={`${id}-${name}`}>{text(label)}</label>
              <input
                id={`${id}-${name}`}
                type="password"
                autoComplete={complete}
                minLength={name === "password" ? undefined : 8}
                maxLength={200}
                required
                value={values[name]}
                onChange={(event) => setValues({ ...values, [name]: event.target.value })}
              />
            </div>
          ))}
          <div className="sp-row">
            <button type="button" className="sp-button" onClick={() => setOpen(false)}>
              {text("cancel")}
            </button>
            <button type="submit" className="sp-button sp-primary" disabled={busy}>
              {text("save")}
            </button>
          </div>
        </form>
      )}
      {message && <p role={message === "passwordChanged" ? "status" : "alert"}>{text(message)}</p>}
    </div>
  );
}
