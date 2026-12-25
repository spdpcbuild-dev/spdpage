import { useState } from "react";

import { useEditor } from "../editor-context";

const same = (left, right) => {
  const filled = (values) =>
    typeof values === "object" && values
      ? JSON.stringify(
          Object.entries(values)
            .filter(([, value]) => !["", undefined, null].includes(value))
            .sort(([a], [b]) => a.localeCompare(b)),
        )
      : values;
  return filled(left) === filled(right);
};

// The values of a form that writes the configuration. "read" takes them out of the configuration, "store" saves them
// and gives the new configuration. Undo drops a change that is not saved; after saving it brings back what was there
// before, as long as nothing else has been changed since.
export default function useSavedForm(read, store) {
  const { data, undo } = useEditor();
  const [kept, setKept] = useState(() => read(data));
  const [values, setValues] = useState(kept);
  const [mine, setMine] = useState(null);
  const changed = !same(values, kept);
  const take = (result) => {
    const next = read(result);
    setKept(next);
    setValues(next);
  };
  return {
    values,
    change: (next) => setValues((current) => ({ ...current, ...next })),
    changed,
    saved: mine !== null && !changed,
    undoable: changed || (Boolean(mine) && data?.lastChange === mine),
    save: async () => {
      const result = await store(values);
      if (!result) return;
      take(result);
      setMine(result.lastChange && result.lastChange !== data?.lastChange ? result.lastChange : "");
    },
    undo: async () => {
      if (changed) return setValues(kept);
      const result = await undo();
      if (!result) return undefined;
      take(result);
      return setMine(null);
    },
  };
}
