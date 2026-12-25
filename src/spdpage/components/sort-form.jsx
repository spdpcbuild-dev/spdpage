// Bookmarks put in order by what they are for. It is only a proposal: every link can go elsewhere and every section can
// get another name before anything is saved. Sections without an icon get one.
import ResolvedIcon from "components/resolvedicon";
import { useMemo, useState } from "react";

import { useAppearance } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { renamedInMenu } from "../menu-order";
import { arrange, chooseIcons, isSorted, propose, readLinks } from "../sort-links";
import useText from "../text";

const none = [];

export default function SortForm() {
  const text = useText();
  const { data, run, busy, go } = useEditor();
  const { appearance, change, save: saveLook } = useAppearance();
  const read = useMemo(() => readLinks(data.bookmarks), [data.bookmarks]);
  const [again, setAgain] = useState(false); // also those put somewhere by hand before
  const kept = again ? none : appearance.linksKept;
  const proposal = useMemo(() => propose(read, kept), [read, kept]);
  const [moved, setMoved] = useState({}); // links sent elsewhere by hand
  const [names, setNames] = useState({}); // names given here
  const [icons, setIcons] = useState(true);
  const [seen, setSeen] = useState(data.revision);
  if (seen !== data.revision) {
    setSeen(data.revision);
    setMoved({});
    setNames({});
  }

  const places = { ...proposal, ...moved };
  const arranged = arrange(read, places, text.language);
  const iconOf = ({ name, index }) => (index === null ? null : data.layout[name]?.icon);
  const chosen = chooseIcons(
    arranged.filter(({ index, links }) => index === null || links.length),
    iconOf,
  );
  const order = displayOrder({ ...data, services: [] });
  const placeOf = ({ first, index }) => (index === null ? order.length : order.indexOf(first));
  const plan = arranged
    .map((group) => ({
      ...group,
      first: group.name,
      name: names[group.id] ?? group.name,
      icon: iconOf(group) ?? chosen[group.id],
      added: !iconOf(group) && group.index !== null && Boolean(chosen[group.id]),
      had: read.links.some(({ from }) => from === group.id),
    }))
    .toSorted((left, right) => placeOf(left) - placeOf(right));
  const missing = plan.filter(({ added }) => added).length;
  const altered = Object.keys({ ...moved, ...names }).length > 0;
  const nothing = !altered && isSorted(arranged) && !missing;
  const amount = {
    moved: read.links.filter((link) => places[link.key] !== link.from).length,
    unknown: read.links.filter(({ topic }) => !topic).length,
    kept: read.links.filter(({ name }) => kept.includes(name)).length,
  };

  const save = async (event) => {
    event.preventDefault();
    const groups = plan.map(({ index, name, icon, added, links }) => ({
      index,
      name,
      icon: added && !icons ? null : icon,
      links: links.map(({ path }) => path),
    }));
    const result = await run({ action: "sortLinks", groups });
    if (!result) return;
    const byHand = read.links.filter(({ key }) => key in moved && moved[key] !== proposal[key]).map(({ name }) => name);
    const linksKept = [...new Set([...kept, ...byHand])];
    const menuOrder = plan
      .filter(({ index, first, name }) => index !== null && first !== name.trim())
      .reduce((menu, { first, name }) => renamedInMenu(menu, first, name.trim()), appearance.menuOrder);
    if (linksKept.length !== appearance.linksKept.length || menuOrder !== appearance.menuOrder) {
      change({ linksKept, menuOrder });
      saveLook();
    }
    go({ page: "bookmarks", sorted: result.lastChange });
  };

  return (
    <form onSubmit={save}>
      <p className="sp-hint">
        {text("sortHelp")} {appearance.menuOrder && text("sortMenuOrder")}
      </p>
      <p className="sp-hint" role="status">
        {nothing
          ? text("sortNothing")
          : `${text("sortMoved")}: ${amount.moved}. ${text("sortUnknown")}: ${amount.unknown}.`}
      </p>
      {amount.kept > 0 && (
        <p className="sp-hint">
          {text("sortKept")}: {amount.kept}.{" "}
          <button type="button" className="sp-button" onClick={() => setAgain(true)}>
            {text("sortKeptAll")}
          </button>
        </p>
      )}
      {missing > 0 && (
        <label className="sp-check">
          <input type="checkbox" checked={icons} onChange={({ target }) => setIcons(target.checked)} />
          {text("sortIcons")}: {missing}
        </label>
      )}
      {plan.map((group) => (
        <fieldset key={group.id} className="sp-sorted">
          <legend>
            {group.icon && (icons || !group.added) && <ResolvedIcon icon={group.icon} width={22} height={22} alt="" />}
            <input
              type="text"
              aria-label={text("sortName")}
              value={group.name}
              required
              maxLength={120}
              onChange={({ target }) => setNames((current) => ({ ...current, [group.id]: target.value }))}
            />
            {group.index === null && <small>{text("sortNew")}</small>}
            {group.index !== null && !group.links.length && group.had && <small>{text("sortGone")}</small>}
          </legend>
          <ul>
            {group.links.map((link) => (
              <li key={link.key} data-moved={places[link.key] !== link.from}>
                <span>
                  {link.name}
                  {places[link.key] !== link.from && (
                    <small>
                      {text("sortFrom")} {read.groups[link.from].name}
                    </small>
                  )}
                </span>
                <select
                  aria-label={`${text("sortPlace")}: ${link.name}`}
                  value={String(places[link.key])}
                  onChange={({ target }) =>
                    setMoved((current) => ({
                      ...current,
                      [link.key]: plan.find(({ id }) => String(id) === target.value).id,
                    }))
                  }
                >
                  {plan.map(({ id, name }) => (
                    <option key={id} value={String(id)}>
                      {name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
      <div className="sp-row sp-save">
        <button type="submit" className="sp-button sp-primary" disabled={busy || nothing}>
          {text(busy ? "saving" : "sortSave")}
        </button>
        <button
          type="button"
          className="sp-button"
          disabled={busy}
          onClick={() => (altered ? (setMoved({}), setNames({})) : go({ page: "bookmarks" }))}
        >
          {text(altered ? "discard" : "cancel")}
        </button>
      </div>
    </form>
  );
}
