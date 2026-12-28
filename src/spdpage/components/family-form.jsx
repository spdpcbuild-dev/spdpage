// Simple pages for the people at home: their list, and one page with the switches of all tiles.
import { useState } from "react";
import { MdAdd, MdArrowDownward, MdArrowUpward, MdDownload, MdEdit, MdOpenInNew, MdUpload } from "react-icons/md";
import useSWR, { useSWRConfig } from "swr";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { familyKey, newPage, ordered, pagesOf, slugOf } from "../family";
import { downloadWindowsShortcut } from "../family-shortcut";
import useText from "../text";

import { IconField } from "./editor-panel";
import { Field, SaveRow, Select } from "./fields";
import Toggle from "./toggle";

const url = "/api/spdpage/pages?edit=1";
const post = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const builtin = ["nebula", "planet", "aurora", "eclipse", "dawn", "sahara"];

export function FamilyList({ onFamily }) {
  const text = useText();
  const { data } = useSWR(url);
  if (!data?.pages) return null;
  return (
    <>
      <p className="sp-hint">{text("familyHelp")}</p>
      <nav className="sp-links">
        {data.pages.map((page) => (
          <button key={page.slug} type="button" onClick={() => onFamily(page)}>
            <span>
              {page.name}
              <small> /{page.slug}</small>
            </span>
          </button>
        ))}
      </nav>
      <button type="button" className="sp-button" onClick={() => onFamily(null)}>
        <MdAdd />
        {text("addFamily")}
      </button>
    </>
  );
}

const keyOf = (kind, path) => `${kind}-${path.join(".")}`;

// All tiles or bookmarks as [{ group, items }], with the groups inside groups laid flat.
const listOf = (kind, groups) =>
  groups
    .filter((group) => group.group)
    .map((group) => {
      const walk = (items, names = [group.name]) =>
        items.flatMap((item) =>
          item.group
            ? walk(item.items, [...names, item.name])
            : [{ ...item, kind, key: familyKey(kind, ...names, item.name) }],
        );
      return { group: group.name, kind, items: walk(group.items) };
    })
    .filter(({ items }) => items.length);

function Position({ list, at, move, label }) {
  const text = useText();
  return (
    <div className="sp-family-move">
      {[-1, 1].map((step) => {
        const action = text(step < 0 ? "moveUp" : "moveDown");
        return (
          <button
            key={step}
            type="button"
            className="sp-icon-button"
            aria-label={`${action}: ${label}`}
            title={action}
            disabled={!list[at + step]}
            onClick={() => move(list, at, step)}
          >
            {step < 0 ? <MdArrowUpward /> : <MdArrowDownward />}
          </button>
        );
      })}
    </div>
  );
}

function FamilyLayout({ page, set, lists, marks }) {
  const text = useText();
  const [editing, edit] = useState(null);
  const sections = ordered(
    lists
      .map((list) => ({
        ...list,
        key: familyKey(list.kind, list.group),
        items: ordered(
          list.items.filter((item) => marks[keyOf(item.kind, item.path)]?.here),
          page.order,
        ),
      }))
      .filter((list) => list.items.length),
    page.order,
  );
  if (!sections.length) return null;
  const move = (list, at, step) => {
    const keys = list.map(({ key }) => key);
    [keys[at], keys[at + step]] = [keys[at + step], keys[at]];
    const selected = new Set(keys);
    set({ order: [...keys, ...(page.order ?? []).filter((key) => !selected.has(key))] });
  };
  return (
    <details className="sp-help sp-family-order">
      <summary>{text("familyLayout")}</summary>
      <p className="sp-hint">{text("familyLayoutHelp")}</p>
      {sections.map((section, index) => (
        <div key={section.key}>
          <div className="sp-family-sort">
            <b>
              {section.group} · {text(section.kind)}
            </b>
            <Position list={sections} at={index} label={section.group} move={move} />
          </div>
          {section.items.map((item, at) => {
            const own = page.tiles?.[item.key] ?? {};
            const change = (patch) => set({ tiles: { ...page.tiles, [item.key]: { ...own, ...patch } } });
            const label = own.label || item.name;
            const open = editing === item.key;
            return (
              <div key={item.key}>
                <div className="sp-family-sort">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={`${text("edit")}: ${label}`}
                    onClick={() => edit(open ? null : item.key)}
                  >
                    <MdEdit />
                    <span>{label}</span>
                  </button>
                  <Position list={section.items} at={at} label={label} move={move} />
                </div>
                {open && (
                  <div className="sp-help">
                    <Field
                      label={text("name")}
                      placeholder={item.name}
                      value={own.label ?? ""}
                      maxLength={120}
                      onChange={(value) => change({ label: value })}
                    />
                    {section.kind === "services" && (
                      <>
                        <Field
                          label={text("description")}
                          placeholder={item.main?.description}
                          value={own.description ?? ""}
                          maxLength={240}
                          onChange={(description) => change({ description })}
                        />
                        <Toggle checked={own.details ?? page.details} onChange={(details) => change({ details })}>
                          {text("family_details")}
                        </Toggle>
                      </>
                    )}
                    <IconField value={own.icon ?? ""} onChange={(icon) => change({ icon })} />
                    <button
                      type="button"
                      className="sp-button"
                      onClick={() => set({ tiles: { ...page.tiles, [item.key]: {} } })}
                    >
                      {text("asDefault")}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      <button type="button" className="sp-button" disabled={!page.order?.length} onClick={() => set({ order: [] })}>
        {text("familyResetOrder")}
      </button>
    </details>
  );
}

function Switches({ lists, marks, setMarks }) {
  const text = useText();
  const change = (items, values) =>
    setMarks((current) => ({
      ...current,
      ...Object.fromEntries(
        items.map((item) => {
          const key = keyOf(item.kind, item.path);
          const next = { ...current[key], ...values };
          // Off everywhere would be a tile that nobody sees.
          if (!next.here && !next.main) Object.assign(next, values.here === false ? { main: true } : { here: true });
          return [key, next];
        }),
      ),
    }));
  return lists.map(({ group, kind, items }) => {
    const all = items.every((item) => marks[keyOf(kind, item.path)]?.here);
    return (
      <fieldset key={`${kind}-${group}`} className="sp-family-list">
        <legend>
          {group}
          <button type="button" className="sp-button" onClick={() => change(items, { here: !all })}>
            {text(all ? "familyNone" : "familyAll")}
          </button>
        </legend>
        <div className="sp-family-row" aria-hidden="true">
          <span />
          <small>{text("familyHere")}</small>
          <small>{text("familyMain")}</small>
        </div>
        {items.map((item) => {
          const mark = marks[keyOf(kind, item.path)];
          return (
            <div key={item.path.join(".")} className="sp-family-row">
              <span>{item.name}</span>
              {["here", "main"].map((side) => (
                <Toggle
                  key={side}
                  aria-label={`${item.name}: ${text(side === "here" ? "familyHere" : "familyMain")}`}
                  checked={mark?.[side] ?? false}
                  onChange={(next) => change([item], { [side]: next })}
                />
              ))}
            </div>
          );
        })}
      </fieldset>
    );
  });
}

function Import({ page, onLook }) {
  const text = useText();
  const { run, busy, send } = useEditor();
  const [done, setDone] = useState(null);
  const pick = async (event) => {
    const chosen = [...event.target.files];
    event.target.value = "";
    const files = {};
    for (const file of chosen) {
      const name = ["services", "bookmarks", "settings"].find((known) => file.name.toLowerCase().includes(known));
      if (name) files[name] = await file.text();
    }
    if (!Object.keys(files).length) {
      setDone("familyNoFiles");
      return;
    }
    const result = await run({ action: "importPage", slug: page.slug, files });
    if (!result) return;
    if (files.settings) {
      const look = await send(url, post({ action: "look", settings: files.settings }), true);
      if (look) await onLook(look);
    }
    setDone("familyImported");
  };
  return (
    <details className="sp-help">
      <summary>{text("familyImport")}</summary>
      <p>{text("familyImportHelp")}</p>
      <label className="sp-button sp-upload">
        <MdUpload />
        {text("familyFiles")}
        <input type="file" multiple accept=".yaml,.yml" disabled={busy} onChange={pick} />
      </label>
      {done && <p role="status">{text(done)}</p>}
    </details>
  );
}

const marksOf = (lists, slug) =>
  Object.fromEntries(
    lists
      .flatMap(({ items }) => items)
      .map((item) => [
        keyOf(item.kind, item.path),
        { here: pagesOf(item.main).includes(slug), main: item.main?.onMain !== "false" },
      ]),
  );

export function FamilyForm({ entry, onFamily, onBack }) {
  const text = useText();
  const { busy, data, run, send } = useEditor();
  const { themes } = useAppearance();
  const { mutate } = useSWRConfig();
  const [page, setPage] = useState(entry ?? newPage);
  const [typed, setTyped] = useState(Boolean(entry)); // an address of one's own is never replaced
  const [uploads, setUploads] = useState([]);
  const [shortcutError, setShortcutError] = useState(false);
  const lists = [...listOf("services", data.services), ...listOf("bookmarks", data.bookmarks)];
  const [read, setRead] = useState(data.revision);
  const [marks, setMarks] = useState(() => marksOf(lists, entry?.slug));
  // After an import or a saving the switches are read again.
  if (read !== data.revision) {
    setRead(data.revision);
    setMarks(marksOf(lists, page.slug));
  }
  const set = (values) => setPage((current) => ({ ...current, ...values }));

  const store = async (next) => {
    const result = await send(url, post({ action: "save", page: next, before: entry?.slug }), true);
    if (!result) return null;
    mutate(url, result, { revalidate: false });
    return result.pages.find(({ slug }) => slug === next.slug);
  };
  const save = async (event) => {
    event.preventDefault();
    const saved = await store(page);
    if (!saved) return;
    const before = marksOf(lists, entry?.slug);
    const changed = lists
      .flatMap(({ items }) => items)
      .filter((item) => {
        const key = keyOf(item.kind, item.path);
        return JSON.stringify(before[key]) !== JSON.stringify(marks[key]);
      })
      .map((item) => ({ kind: item.kind, path: item.path, ...marks[keyOf(item.kind, item.path)] }));
    if (changed.length || (entry && entry.slug !== saved.slug)) {
      const done = await run({ action: "marks", slug: saved.slug, before: entry?.slug, marks: changed });
      if (!done) return;
    }
    onFamily(saved);
  };
  const fetchPicture = async (source) => {
    const options = typeof source === "string" ? post({ url: source }) : { method: "POST", body: source };
    const result = await send("/api/spdpage/wallpaper", options, true);
    if (!result) return null;
    setUploads(result.uploads);
    return `upload:${result.name}`;
  };

  const own = [...new Set([...uploads.map((name) => `upload:${name}`), page.wallpaper])].filter((id) =>
    id.startsWith("upload:"),
  );
  return (
    <form onSubmit={save}>
      {entry && (
        <div className="sp-row">
          <a className="sp-button" href={`/${entry.slug}`} target="_blank" rel="noreferrer">
            <MdOpenInNew />
            {text("familyOpen")} /{entry.slug}
          </a>
          <button
            type="button"
            className="sp-button"
            onClick={() => {
              try {
                downloadWindowsShortcut(window.location.origin, entry.slug);
                setShortcutError(false);
              } catch {
                setShortcutError(true);
              }
            }}
          >
            <MdDownload />
            {text("familyShortcut")}
          </button>
          <small>{text("familyShortcutHelp")}</small>
          {shortcutError && <p role="alert">{text("familyShortcutError")}</p>}
        </div>
      )}
      <Field
        label={text("name")}
        value={page.name}
        required
        maxLength={60}
        placeholder={text("familyExample")}
        onChange={(name) => set({ name, ...(typed ? {} : { slug: slugOf(name) }) })}
      />
      <Field
        label={text("familySlug")}
        help={text("familySlugHelp")}
        value={page.slug}
        required
        maxLength={30}
        pattern="[a-z0-9]([a-z0-9\-]*[a-z0-9])?"
        onChange={(slug) => {
          setTyped(true);
          set({ slug: slug.toLowerCase() });
        }}
      />
      <Select
        label={text("theme")}
        value={page.theme}
        options={themes.map(({ id, name }) => [id, name])}
        onChange={(theme) => set({ theme, wallpaper: "theme" })}
      />
      <Select
        label={text("wallpaper")}
        value={page.wallpaper}
        options={[
          ["theme", text("wallpaperTheme")],
          ...builtin.map((name) => [`builtin:${name}`, text(name)]),
          ...own.map((id, index) => [id, own.length > 1 ? `${text("own")} ${index + 1}` : text("own")]),
          ["none", text("none")],
        ]}
        onChange={(wallpaper) => set({ wallpaper })}
      />
      <label className="sp-button sp-upload">
        <MdUpload />
        {text("upload")}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            const wallpaper = file && (await fetchPicture(file));
            if (wallpaper) set({ wallpaper });
          }}
        />
      </label>
      <fieldset>
        <legend>{text("familyShows")}</legend>
        <div className="sp-checks">
          {["clock", "weather", "search", "details"].map((name) => (
            <Toggle key={name} checked={page[name]} onChange={(next) => set({ [name]: next })}>
              {text(`family_${name}`)}
            </Toggle>
          ))}
        </div>
      </fieldset>
      <h3>{text("familyTiles")}</h3>
      <p className="sp-hint">{text("familyTilesHelp")}</p>
      <FamilyLayout page={page} set={set} lists={lists} marks={marks} />
      <Switches lists={lists} marks={marks} setMarks={setMarks} />
      {entry && (
        <Import
          page={entry}
          onLook={async ({ name, background }) => {
            const wallpaper = background && (await fetchPicture(background));
            const next = { ...entry, ...(name && { name }), ...(wallpaper && { wallpaper }) };
            const saved = await store(next);
            if (saved) setPage(saved);
          }}
        />
      )}
      <SaveRow
        busy={busy}
        onDelete={
          entry &&
          (async () => {
            if (!(await run({ action: "dropPage", slug: entry.slug }))) return;
            const result = await send(url, post({ action: "delete", slug: entry.slug }), true);
            if (!result) return;
            mutate(url, result, { revalidate: false });
            onBack();
          })
        }
      />
    </form>
  );
}
