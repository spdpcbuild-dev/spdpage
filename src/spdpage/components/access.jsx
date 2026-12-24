import { useId, useState } from "react";

import { useAppearance } from "../context";
import useText from "../text";

export default function Access() {
  const text = useText();
  const { access, enterPassword } = useAppearance();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const field = useId();
  const create = access === "setup";

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = await enterPassword(password, create);
    setBusy(false);
    setPassword("");
    setError(result === "ok" ? null : result);
  };

  return (
    <form className="sp-access" onSubmit={submit}>
      <h3>{text(create ? "setupTitle" : "lockedTitle")}</h3>
      <p>{text(create ? "setupHelp" : "lockedHelp")}</p>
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
    </form>
  );
}
