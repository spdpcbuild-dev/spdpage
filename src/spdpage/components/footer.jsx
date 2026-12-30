import { compareVersions, validate } from "compare-versions";
import { useEffect, useState } from "react";
import { FaCoffee, FaGithub } from "react-icons/fa";
import { MdEdit, MdSettings } from "react-icons/md";
import useSWR from "swr";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import useText from "../text";

import AppearancePanel from "./appearance-panel";
import EditorPanel from "./editor-panel";

const repository = "https://github.com/spdpcbuild-dev/spdpage";
const author = "https://spdpc.pl";
const coffee = "https://buymeacoffee.com/spdpc";
export const version = process.env.SPDPAGE_VERSION;

export function SettingsButton() {
  const text = useText();
  const { available } = useAppearance();
  const { close, open: editorOpen } = useEditor();
  const [open, setOpen] = useState(false);

  // One side panel at a time.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (editorOpen) setOpen(false);
  }, [editorOpen]);

  // The editor leads here for what is set in this panel.
  useEffect(() => {
    const show = (event) => {
      close();
      setOpen(event.detail);
    };
    window.addEventListener("spdpage-settings", show);
    return () => window.removeEventListener("spdpage-settings", show);
  }, [close]);

  // The wizard stands alone on the page.
  useEffect(() => {
    const hide = () => {
      close?.();
      setOpen(false);
    };
    window.addEventListener("spdpage-wizard", hide);
    return () => window.removeEventListener("spdpage-wizard", hide);
  }, [close]);

  if (!available) return null;
  return (
    <>
      <button
        type="button"
        className="sp-footer-button"
        aria-label={text("settings")}
        title={text("settings")}
        aria-expanded={Boolean(open)}
        onClick={() => {
          close();
          setOpen(!open);
        }}
      >
        <MdSettings />
      </button>
      {open && (
        <AppearancePanel
          key={String(open)}
          first={typeof open === "string" ? open : null}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function EditButton() {
  const text = useText();
  const { available } = useAppearance();
  const { editing, open, start, stop } = useEditor();
  if (!available) return null;
  return (
    <>
      <button
        type="button"
        className="sp-footer-button"
        aria-label={text(editing ? "editDone" : "edit")}
        title={text(editing ? "editDone" : "edit")}
        aria-pressed={editing}
        onClick={() => {
          if (editing) stop();
          else start();
        }}
      >
        <MdEdit />
      </button>
      {editing && !open && (
        <div className="sp-floating">
          <button type="button" className="sp-button" onClick={() => start()}>
            <MdEdit />
            {text("edit")}
          </button>
          <button type="button" className="sp-button sp-primary" onClick={stop}>
            {text("editDone")}
          </button>
        </div>
      )}
      <EditorPanel />
    </>
  );
}

export function AppVersion({ disableUpdateCheck = false }) {
  const text = useText();
  const { data } = useSWR(disableUpdateCheck ? null : "/api/releases", { revalidateOnFocus: false });
  const latest = Array.isArray(data) ? data.find((release) => !release.prerelease && !release.draft) : null;
  const newer = validate(latest?.tag_name ?? "") && compareVersions(latest.tag_name, version) > 0;
  return (
    <p className="sp-version">
      <a href={coffee} target="_blank" rel="noreferrer">
        <FaCoffee aria-hidden="true" />
        Buy me a coffee
      </a>
      <a href={author} target="_blank" rel="noreferrer">
        Designed by
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/spdpage/spdpc.png" alt="SPD PC" width="16" height="16" />
      </a>
      <a href={repository} target="_blank" rel="noreferrer">
        <FaGithub aria-hidden="true" />
        SPDpage v{version}
      </a>
      {newer && (
        <a className="sp-newer" href={latest.html_url} target="_blank" rel="noreferrer">
          {text("update")} {latest.tag_name}
        </a>
      )}
    </p>
  );
}
