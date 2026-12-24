import { useRef, useState } from "react";
import { MdDownload, MdUpload } from "react-icons/md";

import { useEditor } from "../editor-context";
import useText from "../text";

import AutoBackup from "./auto-backup";
import { Field } from "./fields";

const states = { new: "stateNew", changed: "stateChanged", same: "stateSame" };

export default function BackupView() {
  const text = useText();
  const { send, load, busy } = useEditor();
  const [keys, setKeys] = useState(false);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState(null);
  const [file, setFile] = useState(null);
  const [plan, setPlan] = useState(null);
  const [filePassword, setFilePassword] = useState("");
  const [done, setDone] = useState(false);
  const restoring = useRef(null);

  const saveFile = (blob, name) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };

  const download = async (event) => {
    event.preventDefault();
    if (keys && password.length < 8) {
      setProblem("short");
      return;
    }
    setProblem(null);
    try {
      const response = await fetch("/api/spdpage/backup", {
        headers: { "X-SPDpage": "1", ...(keys ? { "X-SPDpage-Password": encodeURIComponent(password) } : {}) },
      });
      if (!response.ok) throw new Error(String(response.status));
      const name =
        response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "spdpage-backup.zip";
      saveFile(await response.blob(), name);
      setPassword("");
    } catch {
      setProblem("offline");
    }
  };

  const restore = async (body, write) => {
    const result = await send(
      `/api/spdpage/backup${write ? "?write=1" : ""}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/zip",
          ...(filePassword ? { "X-SPDpage-Password": encodeURIComponent(filePassword) } : {}),
        },
        body,
      },
      !write,
    );
    if (!result) return;
    if (write) {
      setDone(true);
      setPlan(null);
      setFile(null);
      await load();
    } else setPlan(result);
  };

  const choose = (chosen) => {
    setDone(false);
    setPlan(null);
    setFile(chosen);
    restore(chosen, false);
    restoring.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const changes = plan?.files.filter((item) => item.state !== "same") ?? [];

  return (
    <>
      <form onSubmit={download}>
        <p className="sp-hint">{text("backupHelp")}</p>
        <label className="sp-check">
          <input type="checkbox" checked={keys} onChange={(event) => setKeys(event.target.checked)} />
          {text("backupKeys")}
        </label>
        {keys && (
          <Field
            label={text("backupPasswordLabel")}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
          />
        )}
        {problem && (
          <p role="alert" className="sp-alert">
            {text(problem)}
          </p>
        )}
        <button type="submit" className="sp-button sp-primary">
          <MdDownload />
          {text("download")}
        </button>
      </form>
      <h3 ref={restoring}>{text("restore")}</h3>
      <p className="sp-hint">{text("restoreHelp")}</p>
      <label className="sp-button sp-upload">
        <MdUpload />
        {file?.name ?? text("restore")}
        <input
          type="file"
          accept=".zip,application/zip"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) choose(chosen);
          }}
        />
      </label>
      {done && <p role="status">{text("restored")}</p>}
      {plan && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            restore(file, true);
          }}
        >
          {changes.length === 0 && <p>{text("noChanges")}</p>}
          <ul className="sp-plan">
            {changes.map((item) => (
              <li key={item.name}>
                <span>{item.name}</span>
                <small>{text(states[item.state])}</small>
              </li>
            ))}
          </ul>
          {changes.some((item) => item.name === "custom.js") && <p className="sp-hint">{text("codeHelp")}</p>}
          {plan.hasKeys && !plan.unlocked && (
            <>
              <p>{text("hasKeys")}</p>
              <Field
                label={text("backupPasswordLabel")}
                type="password"
                autoComplete="off"
                value={filePassword}
                onChange={setFilePassword}
              />
              <button
                type="button"
                className="sp-button"
                disabled={busy || !filePassword}
                onClick={() => restore(file, false)}
              >
                {text("check")}
              </button>
            </>
          )}
          {plan.missing > 0 && (
            <p className="sp-alert">
              {text("missingKeys")} {plan.missing}
            </p>
          )}
          {changes.length > 0 && (
            <button type="submit" className="sp-button sp-primary" disabled={busy}>
              {text("restoreNow")}
            </button>
          )}
        </form>
      )}
      <AutoBackup onSave={saveFile} onRestore={choose} />
    </>
  );
}
