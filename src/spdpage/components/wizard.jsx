// The first start, step by step. Every step can be left out, and the wizard can be opened again from the settings.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdAdd, MdCheck, MdClose } from "react-icons/md";

import useBack from "../back";
import { request, useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { languageOptions } from "../forms";
import useText, { LanguageContext } from "../text";

import Access from "./access";
import { Field, Select } from "./fields";
import ImportFiles from "./import-files";

const LATER = "spdpage-wizard-later";
const steps = ["start", "import", "look", "host", "links", "end"];
const emptyLink = { name: "", href: "" };

const remembered = () => {
  try {
    return localStorage.getItem(LATER) === "1";
  } catch {
    return false;
  }
};
const remember = () => {
  try {
    localStorage.setItem(LATER, "1");
  } catch {
    // then it is offered again next time
  }
};

// "192.168.1.10:8080" is enough; the rest of an address is added.
export const fullAddress = (value) => {
  const text = value.trim();
  if (!text || /^[a-z][a-z0-9+.-]*:\/\//i.test(text) || text.startsWith("/")) return text;
  return `http://${text}`;
};

function ThemePick() {
  const { appearance, themes, change } = useAppearance();
  return (
    <div className="sp-walls sp-wizard-themes">
      {themes.map((theme) => (
        <div key={theme.id}>
          <button
            type="button"
            aria-pressed={appearance.theme === theme.id}
            onClick={() => change({ theme: theme.id, wallpaper: "theme" })}
          >
            {theme.wallpaper ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={
                  theme.wallpaper.includes(".")
                    ? `${theme.base}/${theme.wallpaper}`
                    : `/spdpage/wallpapers/${theme.wallpaper}-thumb.webp`
                }
                alt=""
              />
            ) : (
              <i className="sp-no-wall" aria-hidden="true" />
            )}
            <span>{theme.name}</span>
          </button>
        </div>
      ))}
    </div>
  );
}

function Steps({ onLanguage, onClose }) {
  const text = useText();
  const { access, loadAccess, saveOnly, discardOnly, appearance, saved, status } = useAppearance();
  const { data, load, run, setLanguage, busy, error, start: openEditor } = useEditor();
  const [step, setStep] = useState("start");
  const [imported, setImported] = useState(false);
  const [host, setHost] = useState("");
  const [section, setSection] = useState(null);
  const [links, setLinks] = useState([emptyLink, emptyLink, emptyLink]);
  const [working, setWorking] = useState(false);
  const [picking, setPicking] = useState(false); // files are chosen but not imported yet
  const box = useRef(null);
  const open = access === "open";
  const options = languageOptions(text("partly"));
  const language =
    options.find(([id]) => id === text.language)?.[0] ?? options.find(([id]) => text.language.startsWith(id))?.[0];

  useEffect(() => {
    loadAccess();
  }, [loadAccess]);
  useEffect(() => {
    if (open && !data) load();
  }, [open, data, load]);
  useEffect(() => {
    box.current?.focus();
    box.current?.scrollTo?.(0, 0);
  }, [step]);

  const usual = text("wizardSection");
  const written = links.filter(({ name, href }) => name.trim() && href.trim());
  const hosts = data?.hosts ?? [];
  const index = steps.indexOf(step);
  // What came with the old files need not be asked again.
  const shown = steps.filter(
    (name) => !(imported && name === "links") && !(imported && name === "host" && hosts.length),
  );
  const place = shown.indexOf(step);
  const go = (by) => setStep(shown[Math.min(shown.length - 1, Math.max(0, place + by))] ?? steps[index + by]);

  const next = async (event) => {
    event.preventDefault();
    setWorking(true);
    let fine = true;
    // Files from elsewhere may bring another language than the one chosen here.
    if (["start", "import"].includes(step) && language !== (data.general.language || "en"))
      fine = Boolean(await setLanguage(language));
    if (step === "look") {
      if (JSON.stringify(appearance) !== JSON.stringify(saved)) await saveOnly(["theme", "wallpaper"]);
    }
    if (step === "host" && host.trim() && !hosts.length) {
      const entry = { main: { type: "local", disks: "/" }, extra: "" };
      fine = Boolean(await run({ action: "save", kind: "hosts", parent: [], name: host, entry }));
    }
    if (step === "links" && written.length) {
      const ready = await Promise.all(
        written.map(async (link) => {
          const href = fullAddress(link.href);
          const icons = await request("/api/spdpage/find-icon", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: link.name, href }),
          })
            .then((result) => (result.ok ? result.data.icons : []))
            .catch(() => []);
          return { name: link.name.trim(), href, icon: icons?.[0] ?? "" };
        }),
      );
      fine = Boolean(await run({ action: "firstLinks", section: section?.trim() || usual, links: ready }));
      if (fine) setLinks([emptyLink, emptyLink, emptyLink]); // going back must not add them twice
    }
    setWorking(false);
    if (fine) go(1);
  };
  const leave = () => {
    discardOnly(["theme", "wallpaper"]);
    onClose();
  };
  const waiting = busy || working || status === "saving";
  useBack(Math.max(0, place) + 1, () => {
    if (place < 1) leave();
    else if (!waiting) go(-1);
  });

  return createPortal(
    <div className="sp-wizard-back">
      <div
        className="sp-panel sp-wizard"
        role="dialog"
        aria-modal="true"
        aria-label={text("wizard")}
        tabIndex={-1}
        ref={box}
        onKeyDown={(event) => {
          event.stopPropagation(); // typing here must not open the quick search
          if (event.key === "Escape") leave();
        }}
      >
        <div className="sp-panel-head">
          <h2>{text(`wizard_${step}`)}</h2>
          <button type="button" className="sp-button sp-square" aria-label={text("close")} onClick={leave}>
            <MdClose />
          </button>
        </div>
        <div className="sp-wizard-place" role="img" aria-label={`${place + 1} / ${shown.length}`}>
          {shown.map((name, number) => (
            <i key={name} data-done={number <= place} />
          ))}
        </div>
        <p className="sp-hint">{text(`wizard_${step}Help`)}</p>
        {error && (
          <p role="alert" className="sp-alert">
            {text(error.key)} {error.code === "yaml" && error.detail}
          </p>
        )}
        {step === "start" && (
          <>
            <Select
              label={text.language.startsWith("en") ? text("language") : `${text("language")} / Language`}
              value={language}
              options={options}
              onChange={onLanguage}
            />
            {access && !open && <Access />}
            {open && (
              <p className="sp-wizard-ok">
                <MdCheck aria-hidden="true" />
                {text("wizardOpenNow")}
              </p>
            )}
          </>
        )}
        {step === "import" && (
          <ImportFiles
            first
            onChoose={setPicking}
            onDone={(report) => setImported(report?.files.includes("services.yaml") ?? false)}
          />
        )}
        <form onSubmit={next}>
          {step === "look" && <ThemePick />}
          {step === "host" &&
            (hosts.length > 0 ? (
              <p className="sp-wizard-ok">
                <MdCheck aria-hidden="true" />
                {hosts.map(({ name }) => name).join(", ")}
              </p>
            ) : (
              <Field
                label={text("wizardHostName")}
                value={host}
                maxLength={60}
                placeholder={text("wizardHostExample")}
                onChange={setHost}
              />
            ))}
          {step === "links" && (
            <>
              <Field label={text("section")} value={section ?? usual} maxLength={120} onChange={setSection} />
              {links.map((link, number) => (
                <div key={number} className="sp-wizard-link">
                  {[
                    ["name", "name", "Jellyfin"],
                    ["href", "href", "192.168.1.10:8096"],
                  ].map(([key, label, example]) => (
                    <Field
                      key={key}
                      label={text(label)}
                      value={link[key]}
                      placeholder={number === 0 ? example : undefined}
                      inputMode={key === "href" ? "url" : undefined}
                      onChange={(value) =>
                        setLinks((current) =>
                          current.map((item, other) => (other === number ? { ...item, [key]: value } : item)),
                        )
                      }
                    />
                  ))}
                </div>
              ))}
              <button
                type="button"
                className="sp-button"
                disabled={links.length >= 20}
                onClick={() => setLinks([...links, emptyLink])}
              >
                <MdAdd />
                {text("wizardMore")}
              </button>
            </>
          )}
          {step === "end" && (
            <ul className="sp-steps">
              {["Edit", "Gear", "Hosts", "Phone"].map((name) => (
                <li key={name}>
                  <b>{text(`wizardEnd${name}`)}</b>
                  <span>{text(`wizardEnd${name}Text`)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="sp-row sp-save" hidden={step === "import" && picking}>
            {step === "end" ? (
              <>
                <button type="button" className="sp-button sp-primary" onClick={onClose}>
                  {text("wizardFinish")}
                </button>
                {open && (
                  <button
                    type="button"
                    className="sp-button"
                    onClick={() => {
                      onClose();
                      openEditor();
                    }}
                  >
                    {text("wizardToEditor")}
                  </button>
                )}
              </>
            ) : (
              <button type="submit" className="sp-button sp-primary" disabled={waiting || !open || !data}>
                {text(waiting ? "saving" : "wizardNext")}
              </button>
            )}
            {place > 0 && step !== "end" && (
              <button type="button" className="sp-button" disabled={waiting} onClick={() => go(-1)}>
                {text("back")}
              </button>
            )}
            {step !== "end" && (
              <button type="button" className="sp-button sp-wizard-later" disabled={waiting} onClick={leave}>
                {text("wizardLater")}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export default function Wizard({ first }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState(null);
  useEffect(() => {
    // Shown by itself only on an empty page, and never again once it was closed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (first && !remembered()) setOpen(true);
    // Only the state at the start counts: the first saved step makes the page no longer empty.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("spdpage-wizard", show);
    return () => window.removeEventListener("spdpage-wizard", show);
  }, []);
  if (!open) return null;
  return (
    <LanguageContext.Provider value={language}>
      <Steps
        onLanguage={setLanguage}
        onClose={() => {
          remember();
          setLanguage(null);
          setOpen(false);
        }}
      />
    </LanguageContext.Provider>
  );
}
