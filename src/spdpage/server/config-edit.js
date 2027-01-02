import { isMap, isSeq, parseDocument, stringify, YAMLMap, YAMLSeq } from "yaml";

import { backupOptions, backupTypes } from "spdpage/extended/backup-settings";
import { plexCounts } from "spdpage/extended/kinds";
import { kumaSwitches } from "spdpage/extended/kuma-settings";
import { parseNetdataAgents } from "spdpage/extended/netdata-agents";
import { networkSections } from "spdpage/extended/network-settings";
import { opsTypes } from "spdpage/extended/ops-settings";
import { pagesOf } from "spdpage/family";
import { generalFields, getValue, headerForms } from "spdpage/forms";
import { sides } from "spdpage/header-sides";
import { displayOrder } from "spdpage/order";
import { sectionDisplay, sectionDisplayOptions } from "spdpage/section-display";
import { close, historyEntries, open, readRaw, revision, structured, writeFiles } from "spdpage/server/config-files";
import { EditError, parse, print, protect, unprotect } from "spdpage/server/yaml-text";
import options from "spdpage/widget-options.json";
import { canonicalWidgetType } from "spdpage/widget-type";

const plainFields = {
  services: [
    "icon",
    "href",
    "description",
    "siteMonitor",
    "ping",
    "server",
    "container",
    "comment",
    "showOn",
    "onMain",
  ],
  bookmarks: ["icon", "abbr", "href", "description", "comment", "showOn", "onMain"],
  hosts: [
    "type",
    "url",
    "username",
    "password",
    "version",
    "system",
    "warnTemperature",
    "warnDisk",
    "folded",
    "smart",
    "smartUrl",
    "smartSystem",
  ],
  widgets: [],
};
const MAX_HOSTS = 10;
const layoutFields = ["icon", "tab", "initiallyCollapsed", "header", "hideOnHome"];
// The size of a section on the page: pixels when sections stand one under another, thirds of a column side by side.
const sizes = { height: 4000, width: 60 };

const file = (kind) => `${kind}.yaml`;
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const scalar = (value) => value === null || typeof value !== "object";
const nameOf = (map) => String(map.items[0]?.key?.value ?? map.items[0]?.key ?? "");

function decode(value) {
  if (typeof value === "string") return unprotect(value);
  if (Array.isArray(value)) return value.map(decode);
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
  return value;
}
const encode = (value) => JSON.parse(protect(JSON.stringify(value)));

const text = (value) => (value === undefined || value === null ? "" : String(value));
const toYaml = (value) => (Object.keys(value).length ? stringify(value, { lineWidth: 0 }) : "");

function pick(data, names) {
  const main = {};
  const rest = {};
  Object.entries(data).forEach(([key, value]) => {
    if (names.includes(key) && scalar(value)) main[key] = text(value);
    else rest[key] = value;
  });
  return { main, rest };
}

function setValue(data, name, value) {
  const keys = name.split(".");
  const last = keys.pop();
  let target = data;
  keys.forEach((key) => {
    if (!isObject(target[key])) target[key] = {};
    target = target[key];
  });
  target[last] = value;
}

// Take the values a form knows out of the data; what is left is shown as YAML.
function split(source, fields) {
  const rest = JSON.parse(JSON.stringify(source));
  const main = {};
  fields.forEach(({ name }) => {
    const value = getValue(rest, name);
    if (value === undefined || value === null || !scalar(value)) return;
    main[name] = text(value);
    const [first, second] = name.split(".");
    if (!second) delete rest[first];
    else {
      delete rest[first][second];
      if (!Object.keys(rest[first]).length) delete rest[first];
    }
  });
  return { main, rest };
}

const kindsOf = (fields) => Object.fromEntries(fields.map(({ name, kind }) => [name, kind ?? "string"]));

function describe(kind, data, title) {
  const source = isObject(data) ? decode(data) : {};
  delete source.spdpageDiscoveryId;
  delete source.spdpageDiscoveryWidgetId;
  delete source.spdpageAutoComment;
  delete source.spdpageCommentOverride;
  if (Array.isArray(source.showOn)) source.showOn = pagesOf(source).join(", ");
  if (kind === "widgets") {
    const { main, rest } = split(source, headerForms[title]?.fields ?? []);
    const side = sides.includes(rest.side) ? rest.side : undefined;
    if (side) delete rest.side; // chosen in the list of header widgets
    return { main, side, extra: toYaml(rest) };
  }
  if (kind === "hosts") {
    const { disks, ...others } = source;
    const { main, rest } = pick(others, plainFields.hosts);
    // One disk per line: "/mnt/data = Films"; "[Archive]" starts a group.
    let current = "";
    const lines = [disks ?? []].flat().flatMap((disk) => {
      const group = isObject(disk) ? text(disk.group) : "";
      const line = isObject(disk) ? `${disk.path} = ${disk.name ?? ""}` : text(disk);
      if (group === current) return [line];
      current = group;
      return [`[${group}]`, line];
    });
    return { main: { ...main, disks: lines.map((line) => line.replace(/ = $/, "")).join("\n") }, extra: toYaml(rest) };
  }
  if (kind !== "services") {
    const { main, rest } = pick(source, plainFields[kind]);
    return { main, extra: toYaml(rest) };
  }
  const { widget, ...others } = source;
  const { main, rest } = pick(others, plainFields.services);
  if (!isObject(widget)) return { main, extra: toYaml(rest), widget: null };
  const { type, fields, ...settings } = widget;
  const values = pick(settings, Object.keys(settings));
  const simpleFields = Array.isArray(fields) && fields.every((item) => typeof item === "string");
  return {
    main,
    extra: toYaml(rest),
    widget: {
      type: text(type),
      values: values.main,
      fields: simpleFields ? fields : null,
      extra: toYaml(fields !== undefined && !simpleFields ? { fields, ...values.rest } : values.rest),
    },
  };
}

function listOf(document) {
  if (document.contents === null) document.contents = new YAMLSeq();
  if (!isSeq(document.contents)) throw new EditError("shape");
  return document.contents;
}

function entries(kind, sequence, path = []) {
  return sequence.items.flatMap((map, index) => {
    if (!isMap(map) || !map.items.length) return [];
    const name = unprotect(nameOf(map));
    const value = map.items[0].value;
    const here = [...path, index];
    if (kind === "services" && isSeq(value))
      return [{ name, path: here, group: true, items: entries(kind, value, here) }];
    if (kind === "bookmarks" && path.length === 0) {
      return [{ name, path: here, group: true, items: isSeq(value) ? entries(kind, value, here) : [] }];
    }
    const data = kind === "bookmarks" && isSeq(value) ? value.items[0]?.toJSON?.() : value?.toJSON?.();
    return [
      {
        name,
        path: here,
        ...describe(kind, data, name),
        ...(data?.spdpageDiscoveryId ? { managed: data.spdpageDiscoveryId } : {}),
      },
    ];
  });
}

const keyOf = (pair) => unprotect(String(pair.key?.value ?? pair.key));

function layoutMap(document, create) {
  let layout = document.get("layout", true);
  if (isSeq(layout)) {
    // The older list form means the same; turn it into a map so it can be edited.
    const map = new YAMLMap();
    layout.items.forEach((item) => isMap(item) && item.items.forEach((pair) => map.items.push(pair)));
    document.set("layout", map);
    layout = map;
  }
  if (!isMap(layout) && create) {
    if (document.contents === null || !isMap(document.contents)) document.contents = new YAMLMap();
    layout = new YAMLMap();
    document.set("layout", layout);
  }
  if (!isMap(layout)) return null;
  // The same name twice would stop Homepage from reading the file at all; the first one is the one in use.
  const seen = new Set();
  const once = layout.items.filter((pair) => {
    const name = keyOf(pair);
    return !seen.has(name) && seen.add(name);
  });
  if (once.length < layout.items.length) layout.items = once;
  return layout;
}

export function overview() {
  const result = {
    revision: revision(),
    canUndo: historyEntries().length > 0,
    lastChange: historyEntries().at(-1) ?? null,
    broken: {},
  };
  ["services", "bookmarks", "widgets", "hosts"].forEach((kind) => {
    try {
      result[kind] = entries(kind, listOf(parse(open(file(kind)).text)));
    } catch (error) {
      result[kind] = [];
      result.broken[file(kind)] = error.message;
    }
  });
  result.layout = {};
  result.order = [];
  result.general = {};
  try {
    const settings = parse(open("settings.yaml").text);
    const values = settings.toJS();
    const source = isObject(values) ? decode(values) : {};
    result.general = split(source, generalFields).main;
    result.general.sectionDisplay = sectionDisplay(source);
    const layout = layoutMap(settings, false);
    layout?.items.forEach((pair) => {
      const name = unprotect(String(pair.key?.value ?? pair.key));
      const values = pair.value?.toJSON?.() ?? {};
      result.order.push(name);
      result.layout[name] = Object.fromEntries(
        [...layoutFields, ...Object.keys(sizes)]
          .filter((key) => isObject(values) && scalar(values[key]) && key in values)
          .map((key) => [key, values[key]]),
      );
    });
  } catch (error) {
    result.broken["settings.yaml"] = error.message;
  }
  return result;
}

// Change an existing map in place, so comments and the order of keys stay.
function merge(document, map, data) {
  map.items
    .map((pair) => String(pair.key?.value ?? pair.key))
    .filter((key) => !(key in data))
    .forEach((key) => map.delete(key));
  Object.entries(data).forEach(([key, value]) => {
    const current = map.get(key, true);
    if (isMap(current) && isObject(value)) merge(document, current, value);
    else if (JSON.stringify(current?.toJSON?.() ?? null) !== JSON.stringify(value) || !map.has(key)) {
      map.set(key, document.createNode(value));
    }
  });
}

function parseExtra(value) {
  if (!value?.trim()) return {};
  const document = parseDocument(protect(value));
  if (document.errors.length) throw new EditError("yaml", document.errors[0].message.split("\n")[0]);
  const data = document.toJS();
  if (!isObject(data)) throw new EditError("yaml");
  return data;
}

// Form fields are text. Keep the type a value already had, or the one the documentation shows for it.
function typed(value, previous, kind) {
  if (previous !== undefined && scalar(previous) && text(previous) === value) return previous;
  const wanted = previous !== undefined && previous !== null ? typeof previous : kind;
  if (wanted === "number" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  if ((wanted === "boolean" || !wanted) && /^(true|false)$/.test(value)) return value === "true";
  return value;
}

function fill(values, previous, kinds = {}) {
  return Object.fromEntries(
    Object.entries(values ?? {})
      .filter(([, value]) => typeof value === "string" && value !== "")
      .map(([key, value]) => [key, typed(value, previous?.[key], kinds[key] ?? "string")]),
  );
}

function deepMerge(target, source) {
  Object.entries(source).forEach(([key, value]) => {
    if (isObject(value) && isObject(target[key])) deepMerge(target[key], value);
    else if (!(key in target)) target[key] = value;
  });
  return target;
}

function compose(kind, entry, previous, title) {
  const known = isObject(previous) ? previous : {};
  if (kind === "widgets") {
    const fields = headerForms[title]?.fields ?? [];
    const allowed = Object.fromEntries(fields.map(({ name }) => [name, entry.main?.[name]]));
    const before = Object.fromEntries(fields.map(({ name }) => [name, getValue(decode(known), name)]));
    const data = {};
    Object.entries(encode(fill(allowed, before, kindsOf(fields)))).forEach(([name, value]) =>
      setValue(data, name, value),
    );
    const extra = parseExtra(entry.extra);
    return deepMerge(data, sides.includes(known.side) && !("side" in extra) ? { ...extra, side: known.side } : extra);
  }
  const data = {
    ...encode(
      fill(
        entry.main,
        decode(known),
        kind === "hosts" ? { version: "number", warnTemperature: "number", warnDisk: "number", folded: "boolean" } : {},
      ),
    ),
    ...parseExtra(entry.extra),
  };
  if (kind === "hosts") {
    delete data.disks;
    let group = "";
    const disks = String(entry.main?.disks ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .flatMap((line) => {
        const heading = line.match(/^\[(.*)\]$/);
        if (heading) {
          group = heading[1].trim();
          return [];
        }
        const [path, ...name] = line.split(/\s=\s/);
        if (!name.length && !group) return [path];
        return [
          {
            path: path.trim(),
            ...(name.length ? { name: name.join(" = ").trim() } : {}),
            ...(group ? { group } : {}),
          },
        ];
      });
    if (disks.length) data.disks = encode(disks);
  }
  if (kind === "services" && entry.widget?.type) {
    const { type, values, fields, extra } = entry.widget;
    const kinds = Object.fromEntries(
      (options[canonicalWidgetType(type)]?.options ?? []).map((option) => [option.name, option.kind]),
    );
    kinds.extended = "boolean";
    kinds.showCount = "number";
    if (opsTypes.includes(type)) kinds.opsLimit = "number";
    if (backupTypes.includes(type))
      backupOptions.forEach((name) => {
        kinds[name] = "boolean";
      });
    kinds.netdataPeriod = "number";
    if (["netmap", "checkmk", "beszel", "scrutiny", "truenas"].includes(type)) kinds.serverLimit = "number";
    kinds.netdataTrafficUnit = "string";
    if (type === "uptimekuma") {
      kinds.kumaHistoryCount = "number";
      Object.keys(kumaSwitches).forEach((name) => (kinds[name] = "boolean"));
    }
    if (networkSections[type]) {
      kinds.networkRowCount = "number";
      networkSections[type].forEach((name) => (kinds[name] = "boolean"));
    }
    plexCounts.forEach((name) => (kinds[name] = "number"));
    data.widget = {
      type,
      ...encode(fill(values, decode(isObject(known.widget) ? known.widget : {}), kinds)),
      ...(Array.isArray(fields) ? { fields: fields.map(String) } : {}),
      ...parseExtra(extra),
    };
    if (type === "netdata" && !parseNetdataAgents(data.widget.netdataAgents).valid) throw new EditError("shape");
    if (type === "dozzle") {
      delete data.widget.authMode; // remove the retired authentication selector
      if (!String(data.widget.username ?? "").trim() || !data.widget.password) throw new EditError("dozzleCredentials");
    }
  }
  return data;
}

function at(root, path) {
  let sequence = root;
  path.slice(0, -1).forEach((index) => {
    const next = sequence.items[index]?.items?.[0]?.value;
    if (!isSeq(next)) throw new EditError("changed");
    sequence = next;
  });
  const index = path.at(-1);
  if (!isMap(sequence.items[index])) throw new EditError("changed");
  return { sequence, index, map: sequence.items[index] };
}

function childrenOf(root, path) {
  if (!path?.length) return root;
  const pair = at(root, path).map.items[0];
  if (pair.value === null || pair.value?.value === null) pair.value = new YAMLSeq();
  if (!isSeq(pair.value)) throw new EditError("changed");
  return pair.value;
}

function cleanName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.length > 120 || /[\r\n]/.test(name)) throw new EditError("name");
  return protect(name);
}

function validPath(path) {
  return Array.isArray(path) && path.length > 0 && path.every((item) => Number.isInteger(item) && item >= 0);
}

const newMap = (document, name, value) => document.createNode({ [name]: value });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const actions = {
  save(document, { kind, path, parent, name, entry }) {
    const root = listOf(document);
    const title = cleanName(name);
    const target = childrenOf(root, parent);
    if (!isObject(entry)) throw new EditError("shape");
    if (!path) {
      if (kind === "hosts" && root.items.length >= MAX_HOSTS) throw new EditError("tooManyHosts");
      const data = compose(kind, entry, undefined, title);
      target.add(newMap(document, title, kind === "bookmarks" ? [data] : data));
      return;
    }
    if (!validPath(path)) throw new EditError("shape");
    const { sequence, index, map } = at(root, path);
    const pair = map.items[0];
    let node = kind === "bookmarks" && isSeq(pair.value) ? pair.value.items[0] : pair.value;
    const data = compose(kind, entry, node?.toJSON?.(), title);
    if (isMap(node)) {
      const previous = node.toJSON();
      for (const key of [
        "spdpageDiscoveryId",
        "spdpageDiscoveryWidgetId",
        "spdpageAutoComment",
        "spdpageCommentOverride",
      ]) {
        if (Object.hasOwn(previous, key)) data[key] = previous[key];
      }
      if (previous.comment !== data.comment && previous.spdpageAutoComment !== undefined) {
        delete data.spdpageAutoComment;
        data.spdpageCommentOverride = true;
      }
      merge(document, node, data);
    } else {
      node = document.createNode(kind === "bookmarks" ? [data] : data);
      pair.value = node;
    }
    if (nameOf(map) !== title) pair.key = document.createNode(title);
    if (!same(path.slice(0, -1), parent ?? [])) {
      sequence.items.splice(index, 1);
      target.items.push(map);
    }
  },
  delete(document, { path }) {
    if (!validPath(path)) throw new EditError("shape");
    const { sequence, index } = at(listOf(document), path);
    sequence.items.splice(index, 1);
  },
  move(document, { path, by }) {
    if (!validPath(path) || ![1, -1].includes(by)) throw new EditError("shape");
    const { sequence, index } = at(listOf(document), path);
    const next = index + by;
    if (next < 0 || next >= sequence.items.length) return;
    const [item] = sequence.items.splice(index, 1);
    sequence.items.splice(next, 0, item);
  },
  // Dropped by dragging: before the entry that stood at `index` in the list of `parent`.
  place(document, { path, parent, index }) {
    const wanted = Number.isInteger(index) && index >= 0;
    if (!validPath(path) || !Array.isArray(parent) || (parent.length && !validPath(parent)) || !wanted)
      throw new EditError("shape");
    const root = listOf(document);
    const from = at(root, path);
    const target = childrenOf(root, parent);
    const own = from.map.items[0].value;
    if (own === target || same(path, parent.slice(0, path.length))) throw new EditError("shape"); // not into itself
    from.sequence.items.splice(from.index, 1);
    const shift = from.sequence === target && from.index < index ? 1 : 0;
    target.items.splice(Math.min(index - shift, target.items.length), 0, from.map);
  },
  // The header widgets in their new order, each with its place in the row.
  arrange(document, { kind, rows }) {
    const root = listOf(document);
    const known = new Set(root.items.keys());
    if (kind !== "widgets" || !Array.isArray(rows) || rows.length !== root.items.length) throw new EditError("changed");
    const items = rows.map(({ index, side }) => {
      if (!known.delete(index)) throw new EditError("changed");
      const map = root.items[index];
      if (side === undefined) return map;
      if (!sides.includes(side) || !isMap(map)) throw new EditError("shape");
      const pair = map.items[0];
      if (!isMap(pair.value)) pair.value = new YAMLMap();
      if (pair.value.get("side") !== side) pair.value.set("side", side);
      return map;
    });
    root.items.splice(0, root.items.length, ...items);
  },
  addGroup(document, { name }) {
    const root = listOf(document);
    const title = cleanName(name);
    if (root.items.some((map) => isMap(map) && nameOf(map) === title)) throw new EditError("exists");
    root.add(newMap(document, title, []));
  },
  rename(document, { path, name }) {
    if (!validPath(path)) throw new EditError("shape");
    const { sequence, map } = at(listOf(document), path);
    const title = cleanName(name);
    if (
      sequence.items.some((item) => item !== map && isMap(item) && nameOf(item) === title && isSeq(item.items[0].value))
    )
      throw new EditError("exists");
    map.items[0].key = document.createNode(title);
  },
};

// All bookmarks in new places at once. A link moves as it is, with its comments and options. A section that has lost
// all its links goes; one that was empty before stays.
function sortLinks(document, { groups }) {
  const root = listOf(document);
  if (!Array.isArray(groups) || !groups.every((group) => isObject(group) && Array.isArray(group.links)))
    throw new EditError("shape");
  const known = new Map(); // "group.link" -> the link itself
  root.items.forEach((map, index) => {
    const value = isMap(map) ? map.items[0]?.value : null;
    if (isSeq(value)) value.items.forEach((item, place) => isMap(item) && known.set(`${index}.${place}`, item));
  });
  const before = root.items.map((map) =>
    isMap(map) && isSeq(map.items[0]?.value) ? map.items[0].value.items.length : 0,
  );
  const used = new Set();
  const takeLink = (path) => {
    const key = String(path?.join?.("."));
    if (!known.has(key) || used.has(key)) throw new EditError("changed");
    used.add(key);
    return known.get(key);
  };
  // The names of new sections and new names of the old ones must differ from all that stay.
  const names = new Set(
    root.items
      .filter((map, index) => isMap(map) && !groups.some((group) => group.index === index && group.name !== undefined))
      .map(nameOf),
  );
  const free = (name) => {
    const title = cleanName(name);
    if (names.has(title)) throw new EditError("exists");
    names.add(title);
    return title;
  };
  const seen = new Set();
  const next = groups.map(({ index, name, links }) => {
    const items = links.map(takeLink);
    if (index === null || index === undefined) {
      const map = newMap(document, free(name), []);
      map.items[0].value.flow = false;
      map.items[0].value.items = items;
      return map;
    }
    const map = root.items[index];
    if (!isMap(map) || seen.has(index)) throw new EditError("changed");
    seen.add(index);
    const value = map.items[0].value;
    // One that is about to go does not keep its name from others.
    const stays = !isSeq(value) || items.length || !before[index] || value.items.some((item) => !isMap(item));
    if (name !== undefined && stays) {
      const title = free(name);
      if (title !== nameOf(map)) map.items[0].key = document.createNode(title);
    }
    if (!isSeq(value)) {
      if (!items.length) return map;
      map.items[0].value = new YAMLSeq();
      map.items[0].value.items = items;
      return map;
    }
    // What is not a link, such as a note left by hand, stays at the end.
    value.items = [...items, ...value.items.filter((item) => !isMap(item))];
    if (items.length) value.flow = false;
    return value.items.length || !before[index] ? map : null;
  });
  const own = root.items.filter((map) => isMap(map) && map.items.length).length;
  if (used.size !== known.size || seen.size !== own) throw new EditError("changed");
  root.items = next.filter(Boolean);
}

function editSettings(document, change) {
  if (change.action === "general") {
    if (!isObject(change.values)) throw new EditError("shape");
    if (document.contents === null) document.contents = new YAMLMap();
    if (!isMap(document.contents)) throw new EditError("shape");
    const before = decode(document.toJS());
    if ("sectionDisplay" in change.values) {
      const mode = change.values.sectionDisplay;
      if (!sectionDisplayOptions.includes(mode)) throw new EditError("shape");
      if (mode !== sectionDisplay(before)) {
        const flags = { disableCollapse: mode === "expanded", hideSectionSwitches: mode === "headers" };
        // Do not add a false setting where it was absent; keep existing keys/comments when updating.
        Object.entries(flags).forEach(([name, value]) => {
          if (before[name] !== value && (value || before[name] !== undefined)) document.set(name, value);
        });
      }
    } else if (typeof change.values.disableCollapse === "string") {
      // Compatibility with a page still open from an earlier version of SPDpage.
      const value = change.values.disableCollapse.trim();
      if (value === "") document.delete("disableCollapse");
      else if (value === "true" || value === "false") document.set("disableCollapse", value === "true");
      else throw new EditError("shape");
    }
    generalFields
      .filter(({ name }) => name !== "sectionDisplay" && typeof change.values[name] === "string")
      .forEach(({ name, kind }) => {
        const value = change.values[name].trim();
        const path = name.split(".");
        const previous = getValue(before, name);
        if (text(previous) === value) return;
        if (value === "") {
          document.deleteIn(path);
          if (path.length > 1 && document.get(path[0], true)?.items?.length === 0) document.delete(path[0]);
        } else {
          if (path.length > 1 && !isMap(document.get(path[0], true))) document.set(path[0], new YAMLMap());
          document.setIn(path, encode(typed(value, previous, kind ?? "string")));
        }
      });
  }
  if (change.action === "rename") {
    const layout = layoutMap(document, false);
    const pair = layout?.items.find((item) => keyOf(item) === change.oldName);
    const title = cleanName(change.name);
    // A look shared with a section of the same name in the other file stays with that one.
    if (pair && unprotect(title) !== change.oldName && !change.used?.includes(change.oldName)) {
      // A look left by a section that is gone gives way; one that is in use stays as it is.
      const taken = layout.items.find((item) => keyOf(item) === unprotect(title));
      if (taken)
        layout.items = layout.items.filter((item) => item !== (change.used?.includes(keyOf(item)) ? pair : taken));
      pair.key = document.createNode(title);
    }
  }
  if (change.action === "layout") {
    const title = cleanName(change.name);
    // Homepage shows the sections named in the layout first. A new one must not jump over the others.
    if (change.shown && !layoutMap(document, false)?.has(title)) {
      editSettings(document, { action: "order", names: change.shown });
    }
    const layout = layoutMap(document, true);
    let current = layout.get(title, true);
    if (!isMap(current)) {
      current = new YAMLMap();
      layout.set(title, current);
    }
    layoutFields.forEach((key) => {
      const value = change.values?.[key];
      if (value === undefined) return;
      if (value === "" || value === null) current.delete(key);
      else if (["initiallyCollapsed", "header", "hideOnHome"].includes(key)) current.set(key, value === true);
      else current.set(key, protect(String(value)));
    });
    Object.entries(sizes).forEach(([key, most]) => {
      const value = change.values?.[key];
      if (value === undefined) return;
      if (value === null) current.delete(key);
      else if (Number.isInteger(value) && value > 0 && value <= most) current.set(key, value);
      else throw new EditError("shape");
    });
  }
  if (change.action === "order") {
    if (!Array.isArray(change.names) || !change.names.every((name) => typeof name === "string"))
      throw new EditError("shape");
    const layout = layoutMap(document, true);
    const before = new Map(layout.items.map((pair) => [unprotect(String(pair.key?.value ?? pair.key)), pair]));
    const wanted = [...new Set(change.names)];
    layout.items = [];
    wanted.forEach((name) => {
      if (before.has(name)) layout.items.push(before.get(name));
      else layout.set(cleanName(name), new YAMLMap());
      before.delete(name);
    });
    layout.items.push(...before.values());
  }
}

// --- Simple pages: which tiles and bookmarks each of them shows
const address = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?/, "")
    .replace(/\/+$/, "");

// Every tile or bookmark with the place that holds its values.
function eachEntry(kind, sequence, work, path = []) {
  sequence.items.forEach((map, index) => {
    if (!isMap(map) || !map.items.length) return;
    const pair = map.items[0];
    const here = [...path, index];
    const group = isSeq(pair.value) && (kind === "services" || path.length === 0);
    if (group) eachEntry(kind, pair.value, work, here);
    else if (kind === "services" || path.length) work(pair, here);
  });
}

function valuesOf(document, kind, pair, create) {
  const inside = kind === "bookmarks" && isSeq(pair.value) ? pair.value.items[0] : pair.value;
  if (isMap(inside) || !create) return isMap(inside) ? inside : null;
  pair.value = document.createNode(kind === "bookmarks" ? [{}] : {});
  return kind === "bookmarks" ? pair.value.items[0] : pair.value;
}

function setMark(document, kind, pair, pages, main) {
  const wanted = [...new Set(pages)].join(", ");
  const values = valuesOf(document, kind, pair, Boolean(wanted) || !main);
  if (!values) return;
  if (wanted) values.set("showOn", wanted);
  else values.delete("showOn");
  if (main) values.delete("onMain");
  else values.set("onMain", false);
}
const markOf = (document, kind, pair) => {
  const data = valuesOf(document, kind, pair, false)?.toJSON() ?? {};
  return { pages: pagesOf(data), main: String(data.onMain ?? true) !== "false" };
};

const pageActions = {
  // The switches of one page; its address may have changed with the same step.
  marks(document, kind, { slug, before, marks }) {
    if (!Array.isArray(marks)) throw new EditError("shape");
    eachEntry(kind, listOf(document), (pair, path) => {
      const now = markOf(document, kind, pair);
      const change = marks.find((mark) => mark.kind === kind && same(mark.path, path));
      const pages = now.pages.map((page) => (page === before ? slug : page));
      const here = change ? change.here === true : pages.includes(slug);
      const next = [...pages.filter((page) => page !== slug), ...(here ? [slug] : [])];
      const main = change ? change.main !== false : now.main;
      if (!same(next, now.pages) || main !== now.main) setMark(document, kind, pair, next, main);
    });
  },
  // Nothing may be lost with a page: what stood only there comes back to the main one.
  dropPage(document, kind, { slug }) {
    eachEntry(kind, listOf(document), (pair) => {
      const { pages, main } = markOf(document, kind, pair);
      if (!pages.includes(slug)) return;
      const rest = pages.filter((page) => page !== slug);
      setMark(document, kind, pair, rest, main || rest.length === 0);
    });
  },
};

function readForeign(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  if (value.length > 1_000_000) throw new EditError("tooLarge");
  const document = parseDocument(protect(value));
  if (document.errors.length) throw new EditError("yaml", document.errors[0].message.split("\n")[0]);
  return document.toJS();
}

// The tiles of another Homepage as [{ group, name, data }]; a group inside a group is laid flat.
function flat(kind, groups) {
  const result = [];
  const walk = (group, items) =>
    (Array.isArray(items) ? items : []).forEach((item) => {
      if (!isObject(item)) return;
      const [name, value] = Object.entries(item)[0] ?? [];
      if (!name) return;
      if (kind === "services" && Array.isArray(value)) walk(group, value);
      else result.push({ group, name, data: (kind === "bookmarks" ? value?.[0] : value) ?? {} });
    });
  (Array.isArray(groups) ? groups : []).forEach((item) => {
    if (!isObject(item)) return;
    const [group, items] = Object.entries(item)[0] ?? [];
    if (group) walk(group, items);
  });
  return result.filter(({ data }) => isObject(data)).slice(0, 500);
}

// What is here already is only switched on; the rest is added for this page alone. Without a page, what is missing is
// added to the main one.
function importEntries(document, kind, slug, foreign) {
  const root = listOf(document);
  const known = [];
  eachEntry(kind, root, (pair) => {
    const values = valuesOf(document, kind, pair, false)?.toJSON() ?? {};
    known.push({ pair, name: String(pair.key?.value ?? pair.key).toLowerCase(), href: address(values.href) });
  });
  foreign.forEach(({ group, name, data }) => {
    const href = address(data.href);
    const found =
      (href && known.find((entry) => entry.href === href)) ||
      known.find((entry) => entry.name === name.toLowerCase() && (!href || !entry.href));
    if (found) {
      if (!slug) return;
      const { pages, main } = markOf(document, kind, found.pair);
      setMark(document, kind, found.pair, [...pages, slug], main);
      return;
    }
    let target = root.items.find((map) => isMap(map) && nameOf(map) === group);
    if (!target) {
      target = newMap(document, cleanName(unprotect(group)), []);
      root.add(target);
    }
    const pair = target.items[0];
    if (!isSeq(pair.value)) pair.value = new YAMLSeq();
    const values = slug ? { ...data, showOn: slug, onMain: false } : data;
    pair.value.add(newMap(document, cleanName(unprotect(name)), kind === "bookmarks" ? [values] : values));
  });
}

// Names of the sections in use, apart from the one at `path`.
const groupNames = (path, own) =>
  ["services", "bookmarks"].flatMap((kind) =>
    overview()
      [kind].filter((item) => item.group && !(kind === own && same(item.path, path)))
      .map(({ name }) => name),
  );

export function apply(change) {
  if (!isObject(change) || change.revision !== revision(structured)) throw new EditError("changed");
  const changes = {};
  const edit = (name, work) => {
    const { text: source, secrets } = open(name);
    const document = parse(source);
    const before = print(document);
    work(document);
    const after = print(document);
    if (after !== before) changes[name] = close(name, after, secrets);
  };
  if (actions[change.action]) {
    if (!Object.keys(plainFields).includes(change.kind)) throw new EditError("shape");
    if (change.action === "rename") {
      const group = overview()[change.kind].find((item) => same(item.path, change.path));
      if (group?.group)
        edit("settings.yaml", (document) => {
          const title = unprotect(cleanName(change.name));
          const shown = displayOrder(overview()).map((name) => (name === group.name ? title : name));
          editSettings(document, { ...change, oldName: group.name, used: groupNames(change.path, change.kind) });
          if (isObject(change.values)) editSettings(document, { ...change, action: "layout", shown });
        });
    }
    if (change.action === "addGroup" && change.icon) {
      const shown = [...displayOrder(overview()), cleanName(change.name)];
      const look = { action: "layout", name: change.name, values: { icon: change.icon }, shown };
      edit("settings.yaml", (document) => editSettings(document, look));
    }
    edit(file(change.kind), (document) => actions[change.action](document, change));
  } else if (change.action === "sortLinks") {
    const now = overview();
    const former = new Map(now.bookmarks.filter(({ group }) => group).map(({ name, path }) => [path[0], name]));
    edit("bookmarks.yaml", (document) => sortLinks(document, change));
    const groups = change.groups.map(({ index, name, icon, links }) => {
      const old = former.get(index);
      return { old, icon, name: name === undefined ? old : unprotect(cleanName(name)), gone: old && !links.length };
    });
    const renamed = groups.filter(({ old, name, gone }) => old && old !== name && !gone);
    const names = new Map(renamed.map(({ old, name }) => [old, name]));
    const shown = displayOrder(now).map((name) => names.get(name) ?? name);
    groups.forEach(({ name, gone }) => !gone && !shown.includes(name) && shown.push(name));
    edit("settings.yaml", (document) => {
      // By way of names that nobody has, so that two sections can also swap theirs.
      const used = now.services.filter(({ group }) => group).map(({ name }) => name);
      const steps = [
        ...renamed.map(({ old }, index) => ({ oldName: old, name: `\u0000${index}` })),
        ...renamed.map(({ name }, index) => ({ oldName: `\u0000${index}`, name })),
      ];
      steps.forEach((step) => editSettings(document, { action: "rename", used, ...step }));
      const layout = layoutMap(document, false);
      groups
        .filter(({ icon, gone }) => typeof icon === "string" && icon && !gone)
        .filter(({ name }) => !layout?.items.some((pair) => keyOf(pair) === name && pair.value?.get?.("icon")))
        .forEach(({ name, icon }) => editSettings(document, { action: "layout", name, values: { icon }, shown }));
    });
  } else if (pageActions[change.action]) {
    if (typeof change.slug !== "string" || !change.slug) throw new EditError("shape");
    ["services", "bookmarks"].forEach((kind) =>
      edit(file(kind), (document) => pageActions[change.action](document, kind, change)),
    );
  } else if (change.action === "importPage") {
    if (typeof change.slug !== "string" || !change.slug) throw new EditError("shape");
    const [services, bookmarks, settings] = ["services", "bookmarks", "settings"].map((name) =>
      readForeign(change.files?.[name]),
    );
    const before = overview();
    const groups = new Set([...before.services, ...before.bookmarks].map(({ name }) => name));
    if (services)
      edit(file("services"), (document) =>
        importEntries(document, "services", change.slug, flat("services", services)),
      );
    if (bookmarks)
      edit(file("bookmarks"), (document) =>
        importEntries(document, "bookmarks", change.slug, flat("bookmarks", bookmarks)),
      );
    // The icons of sections that are new here.
    const layout = Array.isArray(settings?.layout) ? Object.assign({}, ...settings.layout) : settings?.layout;
    const icons = Object.entries(isObject(layout) ? layout : {}).filter(
      ([name, values]) => !groups.has(unprotect(name)) && typeof values?.icon === "string",
    );
    const own = new Set([...flat("services", services), ...flat("bookmarks", bookmarks)].map(({ group }) => group));
    if (icons.some(([name]) => own.has(name))) {
      const shown = displayOrder(before);
      edit("settings.yaml", (document) =>
        icons
          .filter(([name]) => own.has(name))
          .forEach(([name, { icon }]) =>
            editSettings(document, {
              action: "layout",
              name: unprotect(name),
              values: { icon: unprotect(icon) },
              shown,
            }),
          ),
      );
    }
  } else if (["layout", "order", "general"].includes(change.action)) {
    const shown = change.action === "layout" ? displayOrder(overview()) : undefined;
    edit("settings.yaml", (document) => editSettings(document, { ...change, shown }));
  } else throw new EditError("shape");
  writeFiles(changes);
  return overview();
}

// The text of services.yaml or bookmarks.yaml with the entries of another Homepage that are not in it yet. With
// "fresh" the present entries are only samples and go away.
export function addEntries(kind, foreign, fresh) {
  const { text: source, secrets } = open(file(kind));
  const document = parse(source);
  if (fresh) listOf(document).items = [];
  importEntries(document, kind, null, flat(kind, readForeign(foreign)));
  return close(file(kind), print(document), secrets);
}

// The first shortcuts, from the wizard. The samples make room for them.
export function firstLinks({ section, links, fresh }) {
  const { text: source, secrets } = open("services.yaml");
  const document = parse(source);
  const root = listOf(document);
  if (fresh) root.items = [];
  const title = cleanName(section);
  if (!Array.isArray(links) || !links.length || links.length > 50) throw new EditError("shape");
  let target = root.items.find((map) => isMap(map) && nameOf(map) === title);
  if (!target) {
    target = newMap(document, title, []);
    root.add(target);
  }
  if (!isSeq(target.items[0].value)) target.items[0].value = new YAMLSeq();
  target.items[0].value.flow = false;
  links.forEach(({ name, href, icon }) => {
    const values = fill({ icon, href });
    target.items[0].value.add(newMap(document, cleanName(name), encode(values)));
  });
  writeFiles({ "services.yaml": close("services.yaml", print(document), secrets) });
  return overview();
}

// The name and the picture of another Homepage, from its settings.yaml.
export function lookOfFile(settings) {
  const data = readForeign(settings);
  const background = isObject(data?.background) ? data.background.image : data?.background;
  return {
    name: typeof data?.title === "string" ? unprotect(data.title).slice(0, 60) : "",
    background: /^https?:\/\//.test(background ?? "") ? unprotect(background) : "",
  };
}

// The discovery worker uses the same YAML AST and history as ordinary edits. This callback is synchronous:
// between reading the files and committing the edits there is no await, so another request cannot use stale paths.
// Its raw values are strictly server-side (including possible widget credentials).
export function editDiscovery(work) {
  const kinds = ["bookmarks", "services"];
  const documents = Object.fromEntries(kinds.map((kind) => [kind, parse(protect(readRaw(file(kind))))]));
  const before = Object.fromEntries(kinds.map((kind) => [kind, print(documents[kind])]));
  const inventory = () =>
    kinds.flatMap((kind) => {
      const document = documents[kind];
      const root = listOf(document);
      const result = [];
      const visit = (sequence, parents = []) => {
        const group = parents.at(-1) ?? "";
        sequence.items.forEach((map) => {
          if (!isMap(map) || map.items.length !== 1) throw new EditError("shape");
          const pair = map.items[0];
          const name = keyOf(pair);
          if (isSeq(pair.value) && (kind === "services" || !group)) {
            visit(pair.value, [...parents, name]);
            return;
          }
          const values = valuesOf(document, kind, pair, false);
          if (!values) return;
          const data = decode(values.toJSON());
          result.push({
            kind,
            group,
            parents,
            name,
            data,
            href: data.href,
            managed: data.spdpageDiscoveryId,
            managedWidget: data.spdpageDiscoveryWidgetId,
            set(key, value) {
              if (value === undefined) values.delete(key);
              else values.set(key, encode(value));
            },
            restoreWidget(item) {
              const saved = parse(protect(item.yaml));
              if (!isMap(saved.contents) || values.has("widget")) throw new EditError("shape");
              values.set("widget", saved.contents);
              values.set("spdpageDiscoveryWidgetId", item.id);
            },
            takeWidget() {
              const widget = values.get("widget", true);
              if (!isMap(widget)) return null;
              const saved = document.clone();
              saved.contents = widget.clone();
              values.delete("widget");
              values.delete("spdpageDiscoveryWidgetId");
              return {
                kind: "widget",
                group,
                parents,
                name,
                href: data.href,
                id: data.spdpageDiscoveryWidgetId,
                yaml: unprotect(print(saved)),
              };
            },
            remove() {
              const index = sequence.items.indexOf(map);
              if (index < 0) throw new EditError("changed");
              sequence.items.splice(index, 1);
              const saved = document.clone();
              saved.contents = saved.createNode([]);
              saved.contents.add(map.clone());
              return { kind, group, parents, yaml: unprotect(print(saved)) };
            },
          });
        });
      };
      visit(root);
      return result;
    });
  const put = (kind, group, node) => {
    if (!kinds.includes(kind)) throw new EditError("shape");
    const document = documents[kind];
    const root = listOf(document);
    let sequence = root;
    for (const name of Array.isArray(group) ? group : [group]) {
      const title = cleanName(name);
      let target = sequence.items.find((map) => isMap(map) && nameOf(map) === title);
      if (!target) {
        target = newMap(document, title, []);
        sequence.add(target);
      }
      if (!isSeq(target.items[0].value)) throw new EditError("shape");
      sequence = target.items[0].value;
    }
    sequence.add(node);
  };
  const add = (kind, group, name, data) =>
    put(kind, group, newMap(documents[kind], cleanName(name), encode(kind === "bookmarks" ? [data] : data)));
  const restore = ({ kind, group, parents, yaml }) => {
    const saved = parse(protect(yaml));
    if (!isSeq(saved.contents) || saved.contents.items.length !== 1 || !isMap(saved.contents.items[0]))
      throw new EditError("shape");
    put(kind, parents?.length ? parents : group, saved.contents.items[0]);
  };
  const result = work({ inventory, add, restore });
  const changes = {};
  kinds.forEach((kind) => {
    const after = print(documents[kind]);
    if (after !== before[kind]) {
      parse(after);
      changes[file(kind)] = unprotect(after);
    }
  });
  return { changes, result };
}
