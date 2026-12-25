import { useEffect, useState } from "react";

import { useEditor } from "../editor-context";
import useText from "../text";

import { SaveUndo, Select, TextArea } from "./fields";

const files = [
  "services.yaml",
  "settings.yaml",
  "bookmarks.yaml",
  "widgets.yaml",
  "hosts.yaml",
  "docker.yaml",
  "kubernetes.yaml",
  "proxmox.yaml",
  "custom.css",
  "custom.js",
];

export default function FilesView() {
  const text = useText();
  const { data, send, load, undo, busy } = useEditor();
  const [name, setName] = useState(files[0]);
  const [file, setFile] = useState(null);
  const [kept, setKept] = useState(null);
  const [mine, setMine] = useState(null); // the change made here, as long as it is the last one

  useEffect(() => {
    let current = true;
    send(`/api/spdpage/file?name=${name}`, {}, true).then((found) => {
      if (!current || !found) return;
      setFile(found);
      setKept(found.text);
    });
    return () => {
      current = false;
    };
  }, [name, send]);

  const save = async (event) => {
    event.preventDefault();
    const saved = await send(`/api/spdpage/file?name=${name}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(file),
    });
    if (saved) {
      setFile(saved);
      setKept(saved.text);
      const next = await load();
      setMine(next?.lastChange && next.lastChange !== data?.lastChange ? next.lastChange : "");
    }
  };
  const changed = file !== null && file.text !== kept;
  const form = {
    changed,
    saved: mine !== null && !changed,
    undoable: changed || (Boolean(mine) && data?.lastChange === mine),
    undo: async () => {
      if (changed) return setFile({ ...file, text: kept });
      if (!(await undo())) return undefined;
      const back = await send(`/api/spdpage/file?name=${name}`, {}, true);
      if (back) {
        setFile(back);
        setKept(back.text);
      }
      return setMine(null);
    },
  };

  return (
    <form onSubmit={save}>
      <Select
        label={text("file")}
        value={name}
        options={files.map((item) => [item, item])}
        onChange={(next) => {
          setFile(null);
          setMine(null);
          setName(next);
        }}
      />
      {name.endsWith(".yaml") && <p className="sp-hint">{text("fileHelp")}</p>}
      {name === "custom.js" && <p className="sp-hint">{text("codeHelp")}</p>}
      {file && (
        <>
          <TextArea label={name} rows={18} value={file.text} onChange={(next) => setFile({ ...file, text: next })} />
          <SaveUndo form={form} busy={busy} />
        </>
      )}
    </form>
  );
}
