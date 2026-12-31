// The back button of the browser, or the back key of a phone, goes one level up in what is open on the page: from a
// form to its list, from the list to the page. Every open level has an entry in the history of the browser. When a
// level closes in another way, its entry goes away too, so that the next press never does nothing.
import Router from "next/router";
import { useEffect, useRef } from "react";

const layers = new Map(); // what is open: how many levels it has, how to leave the last one, and what opened later
let opened = 0;
let held = 0; // levels that have an entry now
let place = null; // the address they belong to; a tab of the page has another one
let leaving = false; // entries are being taken away by this file, not by the person
let away = null; // the page is being left for another address
let waiting = null;
let started = false;

const depthOf = () => window.history.state?.spDepth;
const stamp = () => {
  if (depthOf() !== held) window.history.replaceState({ ...window.history.state, spDepth: held }, "");
};

function match(late = false) {
  waiting = null;
  if (leaving || away) return;
  const wanted = [...layers.values()].reduce((sum, { depth }) => sum + depth, 0);
  if (wanted === held) return;
  stamp();
  if (wanted > held) {
    place = window.location.href;
    while (held < wanted) {
      held += 1;
      window.history.pushState({ ...window.history.state, spDepth: held }, "");
    }
    return;
  }
  // A link in a menu closes the menu and opens its address. Going back at that moment would stop the address from
  // opening, so there is time to see whether the page is being left.
  if (!late) {
    waiting = setTimeout(match, 100, true);
    return;
  }
  const levels = held - wanted;
  held = wanted;
  leaving = true;
  window.history.go(-levels);
  // Should the browser not answer, the next change tries again.
  setTimeout(() => {
    if (!leaving) return;
    leaving = false;
    plan();
  }, 1000);
}

// Several changes at once, such as one panel that takes the place of another, count together.
function plan() {
  waiting ??= setTimeout(match, 0);
}

// The address may turn out to be a download or another application, and then the page stays.
function left() {
  clearTimeout(away);
  away = setTimeout(stayed, 5000);
}

function stayed() {
  clearTimeout(away);
  away = null;
  plan();
}

function popped() {
  const now = depthOf() ?? 0;
  if (window.location.href !== place) {
    // Another tab of the page: what is still open gets its entries there.
    place = window.location.href;
    held = now;
    plan();
    return;
  }
  const back = !leaving && now < held;
  leaving = false;
  held = now;
  if (back)
    [...layers.values()]
      .filter(({ depth }) => depth > 0)
      .sort((a, b) => b.order - a.order)[0]
      ?.leave();
  plan();
}

function start() {
  if (started) return;
  started = true;
  // A page loaded again still has the entries from before, but nothing is open on it.
  held = depthOf() ?? 0;
  place = window.location.href;
  window.addEventListener("popstate", popped);
  window.addEventListener("beforeunload", left);
  window.addEventListener("pageshow", stayed);
  Router.ready(() => {
    // The same page stays, so it is not read again.
    Router.beforePopState?.(({ as }) => depthOf() === undefined || as !== Router.asPath);
    Router.events.on("routeChangeComplete", () => {
      if (!leaving && window.location.href === place && (held || depthOf() !== undefined)) stamp();
    });
  });
  plan();
}

// `depth`: how many levels are open here, 0 for none. `leave` goes one of them back.
export default function useBack(depth, leave) {
  const latest = useRef(leave);
  const id = useRef(null);
  useEffect(() => {
    latest.current = leave;
  });
  useEffect(() => {
    start();
    id.current ??= {};
    const before = layers.get(id.current);
    if (depth > (before?.depth ?? 0)) opened += 1;
    const order = depth > (before?.depth ?? 0) ? opened : (before?.order ?? 0);
    layers.set(id.current, { depth, order, leave: () => latest.current() });
    plan();
  }, [depth]);
  useEffect(
    () => () => {
      layers.delete(id.current);
      plan();
    },
    [],
  );
}
