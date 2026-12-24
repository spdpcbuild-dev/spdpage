import { useEffect, useSyncExternalStore } from "react";
import { MdSearch } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

const never = () => () => {};
const onApple = () => /Mac|iPhone|iPad/.test(navigator.platform);

export function Keys() {
  const apple = useSyncExternalStore(never, onApple, () => false);
  return (
    <kbd className="sp-keys" aria-hidden="true">
      {apple ? "⌘K" : "Ctrl+K"}
    </kbd>
  );
}

// The magnifier and the shortcut inside Homepage's own search field.
export function FieldParts() {
  const { active } = useAppearance();
  if (!active) return null;
  return (
    <>
      <MdSearch className="sp-lens" aria-hidden="true" />
      <Keys />
    </>
  );
}

export function usePlaceholder(original, key) {
  const text = useText();
  const { active } = useAppearance();
  return active ? text(key) : original;
}

// Ctrl+K (or Cmd+K): the field in the top bar opens the search window, otherwise the field below gets the cursor.
// Without any field on the page the window opens.
export function useSearchKeys(active, open) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.code !== "KeyK") return;
      const field = document.querySelector(".information-widget-search input");
      const below = !document.querySelector(".sp-search") && field?.getClientRects().length > 0;
      if (!below && !open) return;
      event.preventDefault();
      if (below) {
        field.focus();
        field.select();
      } else open();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, open]);
}
