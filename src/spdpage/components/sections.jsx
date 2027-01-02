import BookmarkList from "components/bookmarks/list";
import ResolvedIcon from "components/resolvedicon";
import Item from "components/services/item";
import { useEffect, useRef, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";

import useColumns from "../columns";
import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { SizedContext } from "../extended/full";
import { sectionDisplay } from "../section-display";
import useText from "../text";

import { BookmarkEditSwitch, useBookmarkEditing } from "./bookmark-controls";
import useDrag from "./drag";
import Hosts from "./hosts";
import { LinksMenu, LinksRow } from "./links";
import SectionEdge from "./section-edge";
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
              extras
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

// On a phone tiles stand one under another, so a height chosen on a bigger screen would only make them short.
function useRoomy() {
  const [roomy, setRoomy] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.("(min-width: 761px)");
    if (!query) return undefined;
    const read = () => setRoomy(query.matches);
    read();
    query.addEventListener?.("change", read);
    return () => query.removeEventListener?.("change", read);
  }, []);
  return roomy;
}

export default function Sections({ groups, bookmarks = [], settings, hosts }) {
  const text = useText();
  const { editing, busy, moveService, moveSection, sizeSection } = useEditor();
  const { appearance } = useAppearance();
  const [changed, setChanged] = useState({});
  const [menu, setMenu] = useState(false);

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
  const mode = sectionDisplay(settings);
  const fixed = (name) => mode === "expanded" || layoutOf(name).header === false;
  const isOpen = (name) =>
    fixed(name) ||
    (changed[name] ?? !(layoutOf(name).initiallyCollapsed ?? settings.groupsInitiallyCollapsed ?? false));

  const area = useRef(null);
  const columns = useColumns(appearance.layout === "columns");
  const view = appearance.linksView;
  const below = appearance.bookmarks === "below" ? bookmarks.filter((group) => group.bookmarks?.length) : [];
  const ordered = [
    ...groups.filter((group) => group.services),
    ...(appearance.bookmarks === "bottom" ? groups.filter((group) => group.bookmarks?.length) : []),
  ];
  const main = ordered.filter((group) => !group.services || layoutOf(group.name).hideOnHome !== true);
  const titleOf = (group) => group.name;
  const inlineEdit = useBookmarkEditing(appearance.bookmarks === "bottom" && main.some((group) => group.bookmarks));
  const firstBookmarkGroup = main.find((group) => group.bookmarks);

  // Keep hidden groups in the configured ordering even when a visible tile is moved.
  const dropSection = async (from, to, after) => {
    const names = ordered.map((group) => group.name).filter((name) => name !== from);
    names.splice(names.indexOf(to) + (after ? 1 : 0), 0, from);
    const place = names.indexOf(from);
    if (place > 0) await moveSection(from, names[place - 1], true);
    else if (names.length > 1) await moveSection(from, names[1], false);
  };
  useDrag(area, {
    active: editing && !busy,
    onTile: (from, to) => moveService(from, to),
    onSection: dropSection,
  });
  const foldable = main.filter((group) => !fixed(group.name));
  const allOpen = foldable.every((group) => isOpen(group.name));

  const roomy = useRoomy();
  const side = appearance.layout === "columns";
  const key = side ? "width" : "height";
  // A size stands here from the first move of the edge until the saved one comes back with the page.
  const [trial, setTrial] = useState({});
  const keepSize = async (name, value) => {
    const without = ({ [name]: gone, ...rest }) => rest;
    if (value === undefined) {
      setTrial(without);
      return;
    }
    setTrial((last) => ({ ...last, [name]: value }));
    await sizeSection(name, { [key]: value });
    setTrial(without);
  };

  const section = (group) => {
    const layout = layoutOf(group.name);
    const open = isOpen(group.name);
    const links = Boolean(group.bookmarks);
    const count = group.bookmarks?.length ?? countServices(group);
    const own = links || !roomy || !open ? null : group.name in trial ? trial[group.name] : layout[key];
    const size = Number(own) > 0 ? Number(own) : null;
    const sized = !side && size !== null;
    return (
      <section
        key={`${links}-${group.name}`}
        className={`sp-section ${links ? "bookmark-group" : "services-group"}`}
        style={{ "--sp-count": Math.min(count, 12), minHeight: sized ? size : undefined }}
        data-open={open}
        data-group={links ? undefined : group.name}
        data-sized={sized || undefined}
        data-width={(side && size) || undefined}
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
            {links ? (
              <BookmarkList
                groupName={group.name}
                edit={inlineEdit}
                bookmarks={group.bookmarks}
                layout={layout}
                bookmarksStyle={settings.bookmarksStyle}
              />
            ) : (
              group.services && (
                <SizedContext.Provider value={sized}>
                  <Tiles group={group} />
                </SizedContext.Provider>
              )
            )}
          </div>
        )}
        {editing && roomy && open && !links && (
          <SectionEdge
            side={side}
            name={titleOf(group)}
            onStart={(value) => setTrial((last) => ({ ...last, [group.name]: value }))}
            onSize={(value) => keepSize(group.name, value)}
          />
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
      {mode === "switches" && foldable.length > 1 && (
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
      <div id="services" className="sp-sections" ref={columns}>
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
