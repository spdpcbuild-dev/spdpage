// Moving in from Homepage: its files are chosen on the computer and sent to the server.
import { useState } from "react";
import { MdDriveFolderUpload, MdUpload } from "react-icons/md";

import { useEditor } from "../editor-context";
import useText from "../text";

import { Choice } from "./fields";

const known = [
  "services.yaml",
  "bookmarks.yaml",
  "settings.yaml",
  "widgets.yaml",
  "docker.yaml",
  "kubernetes.yaml",
  "proxmox.yaml",
  "hosts.yaml",
  "custom.css",
  "custom.js",
];
const picture = /\.(svg|png|jpe?g|webp|gif|ico)$/i;
const MAX_PICTURE = 5_000_000;
const MAX_ALL = 25_000_000;

const base64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function ImportFiles({ first = false, onChoose, onDone }) {
  const text = useText();
  const { send, load, undo, busy, data } = useEditor();
  const [chosen, setChosen] = useState(null);
  const [mode, setMode] = useState("replace");
  const [report, setReport] = useState(null);
  const [mine, setMine] = useState(null);

  const pick = (event) => {
    const list = [...event.target.files];
    event.target.value = "";
    setReport(null);
    const files = {};
    const pictures = {};
    let size = 0;
    list.forEach((file) => {
      const name = file.name.replace(/\.yml$/i, ".yaml").toLowerCase();
      // Of a whole folder only the files of the first level count, and the pictures in "icons".
      const path = (file.webkitRelativePath || "").split("/");
      if (known.includes(name) && path.length < 3) files[name] = file;
      else if (picture.test(name) && file.size <= MAX_PICTURE && (path.length < 2 || path.at(-2) === "icons")) {
        size += file.size;
        if (size <= MAX_ALL) pictures[file.name] = file;
      }
    });
    setChosen({ files, pictures });
    onChoose?.(Object.keys(files).length > 0);
  };
  const names = Object.keys(chosen?.files ?? {});
  const addable = names.some((name) => ["services.yaml", "bookmarks.yaml"].includes(name));

  const store = async () => {
    const texts = await Promise.all(names.map(async (name) => [name, await chosen.files[name].text()]));
    const pictures = await Promise.all(
      Object.entries(chosen.pictures).map(async ([name, file]) => [name, await base64(file)]),
    );
    const result = await send("/api/spdpage/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: first ? "replace" : mode,
        files: Object.fromEntries(texts),
        pictures: Object.fromEntries(pictures),
      }),
    });
    if (!result) return;
    await load();
    setReport(result.report);
    setMine(result.lastChange);
    setChosen(null);
    onChoose?.(false);
    onDone?.(result.report);
  };

  return (
    <div className="sp-import">
      <p className="sp-hint">{text("importIntro")}</p>
      <div className="sp-row">
        <label className="sp-button sp-upload">
          <MdUpload />
          {text("importFiles")}
          <input type="file" multiple disabled={busy} onChange={pick} />
        </label>
        <label className="sp-button sp-upload sp-import-folder">
          <MdDriveFolderUpload />
          {text("importFolder")}
          <input type="file" webkitdirectory="" disabled={busy} onChange={pick} />
        </label>
      </div>
      {chosen && names.length === 0 && <p role="alert">{text("errNoFiles")}</p>}
      {names.length > 0 && (
        <>
          <p>
            <b>{text("importChosen")}</b> {names.join(", ")}
            {Object.keys(chosen.pictures).length > 0 &&
              `, ${text("importPictures")}: ${Object.keys(chosen.pictures).length}`}
          </p>
          {!first && (
            <>
              <Choice
                label={text("importMode")}
                value={mode}
                options={["replace", "add"].map((id) => [id, text(`importMode_${id}`)])}
                onChange={setMode}
              />
              <p className="sp-hint">{text(`importMode_${mode}Hint`)}</p>
            </>
          )}
          <div className="sp-row sp-save">
            <button
              type="button"
              className="sp-button sp-primary"
              disabled={busy || (!first && mode === "add" && !addable)}
              onClick={store}
            >
              {text(busy ? "saving" : "importStart")}
            </button>
            <button
              type="button"
              className="sp-button"
              disabled={busy}
              onClick={() => {
                setChosen(null);
                onChoose?.(false);
              }}
            >
              {text("cancel")}
            </button>
          </div>
        </>
      )}
      {report && (
        <div role="status">
          <p>
            <b>{text("importDone")}</b> {report.files.join(", ")}
          </p>
          {report.variables.length > 0 && (
            <>
              <p>{text("importVariables")}</p>
              <code className="sp-import-list">{report.variables.join("\n")}</code>
            </>
          )}
          {report.pictures.length > 0 && (
            <>
              <p>{text("importMissing")}</p>
              <code className="sp-import-list">{report.pictures.join("\n")}</code>
            </>
          )}
          {mine && data?.lastChange === mine && (
            <button
              type="button"
              className="sp-button"
              disabled={busy}
              onClick={async () => {
                if (!(await undo())) return;
                setReport(null);
                setMine(null);
                onDone?.(null);
              }}
            >
              {text("discard")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
