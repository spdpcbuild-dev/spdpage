import BookmarkList from "components/bookmarks/list";
import ResolvedIcon from "components/resolvedicon";
import Item from "components/services/item";
import { useEffect, useRef, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import useText from "../text";

import { BookmarkEditSwitch, useBookmarkEditing } from "./bookmark-controls";
import useDrag from "./drag";
import Hosts from "./hosts";
import { LinksMenu, LinksRow } from "./links";
import { NOTES, Notes, useChange, useNotes } from "./notes";
import Toggle from "./toggle";

const storageKey = "spdpage-sections";

function countServices(group) {
  return group.services.length + (group.groups ?? []).reduce((sum, child) => sum + countServices(child), 0);
}

function Tiles({ group, depth = 0 }) {
  const { editing, openService } = useEditor();
  // While editing, a tap opens the form in place of the link.
  const intercept = (event) => {
    const name = event.target.closest(".service")?.dataset.name;
    if (!editing || !name) return;
    event.preventDefault();
    event.stopPropagation();
    openService(group.name, name);
  };
  return (
    <>
      {depth > 0 && <h3 className="sp-subgroup">{group.name}</h3>}
      {group.services.length > 0 && (
        <ul className="sp-tiles services-list" data-list={group.name} onClickCapture={intercept}>
          {group.services.map((service) => (
            <Item
              key={[service.container, service.app, service.name].filter(Boolean).join("-")}
              service={service}
              groupName={group.name}
            />
          ))}
        </ul>
      )}
      {(group.groups ?? []).map((child) => (
        <Tiles key={child.name} group={child} depth={depth + 1} />
      ))}
    </>
  );
}

export default function Sections({ groups, bookmarks = [], settings, hosts }) {
  const text = useText();
  const { editing, busy, moveService, moveSection } = useEditor();
  const { appearance } = useAppearance();
  const [changed, setChanged] = useState({});
  const [menu, setMenu] = useState(false);
  const notes = useNotes();
  const changeNotes = useChange();

  useEffect(() => {
    try {
      setChanged(JSON.parse(localStorage.getItem(storageKey)) ?? {});
    } catch {
      // private mode or damaged data: use the configured state
    }
  }, []);

  const update = (values) => {
    const next = { ...changed, ...values };
    setChanged(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // the choice then lasts until the page is reloaded
    }
  };

  const layoutOf = (name) => settings.layout?.[name] ?? {};
  const fixed = (name) => settings.disableCollapse || layoutOf(name).header === false;
  const isOpen = (name) =>
    fixed(name) ||
    (changed[name] ?? !(layoutOf(name).initiallyCollapsed ?? settings.groupsInitiallyCollapsed ?? false));

  const area = useRef(null);
  const view = appearance.linksView;
  const below = appearance.bookmarks === "below" ? bookmarks.filter((group) => group.bookmarks?.length) : [];
  const main = [
    ...groups.filter((group) => group.services),
    ...(appearance.bookmarks === "bottom" ? groups.filter((group) => group.bookmarks?.length) : []),
  ];
  if (notes?.books?.length) {
    const place = main.findIndex((group) => group.name === notes.before);
    main.splice(place < 0 ? main.length : place, 0, {
      name: NOTES,
      notes: notes.books,
    });
  }
  const titleOf = (group) => (group.notes ? "SPDnote" : group.name);
  const inlineEdit = useBookmarkEditing(appearance.bookmarks === "bottom" && main.some((group) => group.bookmarks));
  const firstBookmarkGroup = main.find((group) => group.bookmarks);

  // Notes keep their own place: the section they stand before.
  const dropSection = async (from, to, after) => {
    const names = main.map((group) => group.name).filter((name) => name !== from);
    names.splice(names.indexOf(to) + (after ? 1 : 0), 0, from);
    const next = names[names.indexOf(NOTES) + 1] ?? null;
    if (names.includes(NOTES) && next !== (notes.before ?? null)) await changeNotes({ action: "place", before: next });
    if (from === NOTES) return;
    const others = names.filter((name) => name !== NOTES);
    const place = others.indexOf(from);
    if (place > 0) await moveSection(from, others[place - 1], true);
    else if (others.length > 1) await moveSection(from, others[1], false);
  };
  useDrag(area, {
    active: editing && !busy,
    onTile: (from, to) => to.group !== NOTES && moveService(from, to),
    onSection: dropSection,
  });
  const foldable = main.filter((group) => !fixed(group.name));
  const allOpen = foldable.every((group) => isOpen(group.name));

  const section = (group) => {
    const layout = layoutOf(group.name);
    const open = isOpen(group.name);
    const links = Boolean(group.bookmarks);
    const count = (group.notes ?? group.bookmarks)?.length ?? countServices(group);
    return (
      <section
        key={`${links}-${group.name}`}
        className={`sp-section ${links ? "bookmark-group" : "services-group"}`}
        style={{ "--sp-count": Math.min(count, 12) }}
        data-open={open}
        data-group={links ? undefined : group.name}
        data-small={count < 4}
      >
        {layout.header !== false && (
          <h2>
            <button
              type="button"
              disabled={fixed(group.name)}
              aria-expanded={open}
              onClick={() => update({ [group.name]: !open })}
            >
              {layout.icon && <ResolvedIcon icon={layout.icon} width={24} height={24} />}
              <span className={links ? "bookmark-group-name" : "service-group-name"}>{titleOf(group)}</span>
              <span className="sp-count">{count}</span>
              {!fixed(group.name) && <MdKeyboardArrowDown aria-hidden="true" />}
            </button>
          </h2>
        )}
        {open && (
          <div className="sp-section-body">
            {group.notes && <Notes books={group.notes} notes={notes.notes} />}
            {links ? (
              <BookmarkList
                groupName={group.name}
                edit={inlineEdit}
                bookmarks={group.bookmarks}
                layout={layout}
                bookmarksStyle={settings.bookmarksStyle}
              />
            ) : (
              group.services && <Tiles group={group} />
            )}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="sp-content" data-editing={editing} ref={area}>
      <Hosts hosts={hosts} />
      {below.length > 0 && (
        <div className="sp-links-below">
          {view !== "large" && (
            <LinksMenu
              from="left"
              groups={below}
              layout={settings.layout}
              target={settings.target}
              icons={settings.bookmarksStyle === "icons"}
              className={view === "small" ? "sp-narrow-only" : ""}
            />
          )}
          {view !== "single" && (
            <LinksRow
              groups={below}
              layout={settings.layout}
              target={settings.target}
              icons={settings.bookmarksStyle === "icons"}
              view={view}
            />
          )}
        </div>
      )}
      {foldable.length > 1 && (
        <div className="sp-switches">
          {/* Only on narrow screens; wider ones show the switches in a row */}
          <button type="button" className="sp-button" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {text("sectionMenu")}
            <span className="sp-count">
              {foldable.filter((group) => isOpen(group.name)).length}/{foldable.length}
            </span>
            <MdKeyboardArrowDown aria-hidden="true" />
          </button>
          <div data-open={menu}>
            <div>
              {foldable.map((group) => (
                <Toggle
                  key={`${!group.services}-${group.name}`}
                  checked={isOpen(group.name)}
                  onChange={(next) => update({ [group.name]: next })}
                >
                  {titleOf(group)}
                </Toggle>
              ))}
            </div>
            <button
              type="button"
              className="sp-switch-all"
              onClick={() => update(Object.fromEntries(foldable.map((group) => [group.name, !allOpen])))}
            >
              {text(allOpen ? "collapseAll" : "expandAll")}
            </button>
          </div>
        </div>
      )}
      <div id="services" className="sp-sections">
        {main.flatMap((group) =>
          group === firstBookmarkGroup && inlineEdit.allowed
            ? [
                <div key="bookmark-edit-controls" className="sp-bookmark-zone-switch">
                  <BookmarkEditSwitch edit={inlineEdit} />
                </div>,
                section(group),
              ]
            : [section(group)],
        )}
      </div>
    </div>
  );
}
