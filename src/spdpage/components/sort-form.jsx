// Bookmarks put in order by what they are for. First only a proposal, with every link still free to go elsewhere.
import ResolvedIcon from "components/resolvedicon";
import { useMemo, useState } from "react";

import { useAppearance } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { arrange, isSorted, propose, readLinks } from "../sort-links";
import useText from "../text";

import { Choice, Field } from "./fields";

export default function SortForm() {
  const text = useText();
  const { data, run, undo, busy, go } = useEditor();
  const { appearance } = useAppearance();
  const read = useMemo(() => readLinks(data.bookmarks), [data.bookmarks]);
  const proposal = useMemo(() => propose(read), [read]);
  const [moved, setMoved] = useState({}); // links sent elsewhere by hand
  const [names, setNames] = useState({}); // own names of the new sections
  const [view, setView] = useState("after");
  const [mine, setMine] = useState(null); // the change made here, as long as it is the last one
  const [seen, setSeen] = useState(data.revision);
  if (seen !== data.revision) {
    setSeen(data.revision);
    setMoved({});
    setNames({});
  }

  const places = { ...proposal, ...moved };
  const plan = arrange(read, places, text.language).map((group) => ({
    ...group,
    name: names[group.id] ?? group.name,
  }));
  const done = isSorted(plan);
  const order = displayOrder({ ...data, services: [] });
  const placeOf = ({ name, index }) => (index === null ? order.length : order.indexOf(name));
  const inOrder = (groups) => groups.toSorted((left, right) => placeOf(left) - placeOf(right));
  const before = read.groups.map((group, id) => ({
    ...group,
    id,
    links: read.links.filter(({ from }) => from === id),
  }));
  const shown = inOrder(view === "after" && !done ? plan : before);
  const changing = view === "after" && !done;
  const undoable = mine !== null && data.lastChange === mine;
  const amount = {
    moved: read.links.filter((link) => places[link.key] !== link.from).length,
    unknown: read.links.filter(({ topic }) => !topic).length,
  };

  const save = async (event) => {
    event.preventDefault();
    const groups = plan.map(({ index, name, icon, links }) => ({
      index,
      name,
      icon,
      links: links.map(({ path }) => path),
    }));
    const result = await run({ action: "sortLinks", groups });
    if (!result) return;
    setMine(result.lastChange);
    setView("after");
  };

  return (
    <form onSubmit={save}>
      <p className="sp-hint">
        {text("sortHelp")} {appearance.menuOrder && text("sortMenuOrder")}
      </p>
      {done && <p role="status">{text(mine === null ? "sortNothing" : "sortDone")}</p>}
      {!done && (
        <>
          <Choice
            label={text("sortView")}
            value={view}
            options={[
              ["before", text("sortBefore")],
              ["after", text("sortAfter")],
            ]}
            onChange={setView}
          />
          <p className="sp-hint" role="status">
            {text("sortMoved")}: {amount.moved}. {text("sortUnknown")}: {amount.unknown}.
          </p>
        </>
      )}
      {shown.map((group) => (
        <fieldset key={group.id} className="sp-sorted">
          <legend>
            {(group.icon ?? data.layout[group.name]?.icon) && (
              <ResolvedIcon icon={group.icon ?? data.layout[group.name].icon} width={20} height={20} alt="" />
            )}
            {group.name}
            {changing && group.index === null && <small>{text("sortNew")}</small>}
            {changing && group.index !== null && !group.links.length && before[group.id].links.length > 0 && (
              <small>{text("sortGone")}</small>
            )}
          </legend>
          {changing && group.index === null && (
            <Field
              label={text("sortName")}
              value={names[group.id] ?? group.name}
              required
              maxLength={120}
              onChange={(name) => setNames((current) => ({ ...current, [group.id]: name }))}
            />
          )}
          <ul>
            {group.links.map((link) => (
              <li key={link.key} data-moved={changing && places[link.key] !== link.from}>
                <span>
                  {link.name}
                  {changing && places[link.key] !== link.from && (
                    <small>
                      {text("sortFrom")} {read.groups[link.from].name}
                    </small>
                  )}
                </span>
                {changing && (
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
                )}
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
      {(!done || undoable) && (
        <div className="sp-row sp-save">
          {!done && (
            <button type="submit" className="sp-button sp-primary" disabled={busy}>
              {text(busy ? "saving" : "sortSave")}
            </button>
          )}
          {!done && (
            <button
              type="button"
              className="sp-button"
              disabled={busy}
              onClick={() =>
                Object.keys({ ...moved, ...names }).length ? (setMoved({}), setNames({})) : go({ page: "bookmarks" })
              }
            >
              {text(Object.keys({ ...moved, ...names }).length ? "discard" : "cancel")}
            </button>
          )}
          {done && undoable && (
            <button
              type="button"
              className="sp-button"
              disabled={busy}
              onClick={async () => (await undo()) && setMine(null)}
            >
              {text("discard")}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
