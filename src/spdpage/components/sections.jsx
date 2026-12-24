import BookmarksGroup from "components/bookmarks/group";
import ResolvedIcon from "components/resolvedicon";
import Item from "components/services/item";
import { useEffect, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import useText from "../text";

import Hosts from "./hosts";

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
        <ul className="sp-tiles services-list" onClickCapture={intercept}>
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

export default function Sections({ groups, settings, hosts }) {
  const text = useText();
  const { editing } = useEditor();
  const { appearance } = useAppearance();
  const [changed, setChanged] = useState({});

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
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

  const services = groups.filter((group) => group.services);
  const bookmarks = appearance.bookmarks === "sections" ? groups.filter((group) => group.bookmarks) : [];
  const foldable = services.filter((group) => !fixed(group.name));
  const allOpen = foldable.every((group) => isOpen(group.name));

  return (
    <div className="sp-content" data-editing={editing}>
      <Hosts hosts={hosts} />
      {foldable.length > 1 && (
        <div className="sp-chips">
          {foldable.map((group) => (
            <button
              key={group.name}
              type="button"
              className="sp-button"
              aria-pressed={isOpen(group.name)}
              onClick={() => update({ [group.name]: !isOpen(group.name) })}
            >
              {group.name}
            </button>
          ))}
          <button
            type="button"
            className="sp-button"
            onClick={() => update(Object.fromEntries(foldable.map((group) => [group.name, !allOpen])))}
          >
            {text(allOpen ? "collapseAll" : "expandAll")}
          </button>
        </div>
      )}
      <div id="services" className="sp-sections">
        {services.map((group) => {
          const layout = layoutOf(group.name);
          const open = isOpen(group.name);
          const count = countServices(group);
          return (
            <section
              key={group.name}
              className="sp-section services-group"
              style={{ "--sp-count": Math.min(count, 12) }}
              data-open={open}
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
                    <span className="service-group-name">{group.name}</span>
                    <span className="sp-count">{count}</span>
                    {!fixed(group.name) && <MdKeyboardArrowDown aria-hidden="true" />}
                  </button>
                </h2>
              )}
              {open && (
                <div className="sp-section-body">
                  <Tiles group={group} />
                </div>
              )}
            </section>
          );
        })}
      </div>
      {bookmarks.length > 0 && (
        <div id="bookmarks" className="sp-bookmarks">
          {bookmarks.map((group) => (
            <BookmarksGroup
              key={group.name}
              bookmarks={group}
              layout={layoutOf(group.name)}
              disableCollapse={settings.disableCollapse}
              maxGroupColumns={settings.maxBookmarkGroupColumns ?? settings.maxGroupColumns}
              groupsInitiallyCollapsed={settings.groupsInitiallyCollapsed}
              bookmarksStyle={settings.bookmarksStyle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
