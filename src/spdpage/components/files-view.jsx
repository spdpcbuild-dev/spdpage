import { useEffect, useState } from "react";

import { useEditor } from "../editor-context";
import useText from "../text";

import { SaveRow, Select, TextArea } from "./fields";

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
  const { send, load, busy } = useEditor();
  const [name, setName] = useState(files[0]);
  const [file, setFile] = useState(null);

  useEffect(() => {
    let current = true;
    send(`/api/spdpage/file?name=${name}`, {}, true).then((data) => {
      if (current && data) setFile(data);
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
      await load();
    }
  };

  return (
    <form onSubmit={save}>
      <Select
        label={text("file")}
        value={name}
        options={files.map((item) => [item, item])}
        onChange={(next) => {
          setFile(null);
          setName(next);
        }}
      />
      {name.endsWith(".yaml") && <p className="sp-hint">{text("fileHelp")}</p>}
      {name === "custom.js" && <p className="sp-hint">{text("codeHelp")}</p>}
      {file && (
        <>
          <TextArea label={name} rows={18} value={file.text} onChange={(next) => setFile({ ...file, text: next })} />
          <SaveRow busy={busy} />
        </>
      )}
    </form>
  );
}
