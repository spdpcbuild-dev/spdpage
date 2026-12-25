// The first start and moving in from Homepage.
import { createHash } from "crypto";
import { existsSync, readFileSync } from "fs";
import { basename, join } from "path";

import { addEntries } from "spdpage/server/config-edit";
import { editable, locate, readRaw, writeFiles } from "spdpage/server/config-files";
import { DATA_DIR } from "spdpage/server/store";
import { EditError, parse, protect } from "spdpage/server/yaml-text";
import { isAuthEnabled } from "utils/env";

const skeleton = (name) => readFileSync(join(process.cwd(), "src", "skeleton", name), "utf8");
const picturePattern = /^[\w][\w .-]*\.(svg|png|jpe?g|webp|gif|ico)$/i;
const MAX_TEXT = 1_000_000;
const MAX_PICTURE = 5_000_000;

// Still the sample that Homepage puts into an empty folder.
export function isSample(name) {
  const present = readRaw(name).trim();
  if (!present) return true;
  try {
    return present === skeleton(name).trim();
  } catch {
    return false;
  }
}

export function isFirstRun() {
  if (["appearance.json", "edit-access.json"].some((name) => existsSync(join(DATA_DIR, name)))) return false;
  return !process.env.SPDPAGE_NO_WIZARD && isSample("services.yaml") && isSample("bookmarks.yaml");
}
export const loginEnabled = () => isAuthEnabled();

const unique = (values) => [...new Set(values)];

// Files of another Homepage. "replace" puts them in place of the present ones, "add" takes only the tiles and
// bookmarks that are not here yet. Both can be undone in one step.
export function importFiles({ files, pictures, mode }) {
  const names = Object.keys(files ?? {}).filter((name) => editable.includes(name));
  if (!names.length) throw new EditError("noFiles");
  names.forEach((name) => {
    if (typeof files[name] !== "string" || files[name].length > MAX_TEXT) throw new EditError("tooLarge", name);
    if (!name.endsWith(".yaml")) return;
    try {
      parse(protect(files[name]));
    } catch (error) {
      throw new EditError("yaml", `${name}: ${error.message}`);
    }
  });

  const changes = {};
  // Pictures go to the config folder, where they are shown at once and outlive the container, and the files are told
  // the new addresses.
  const texts = { ...files };
  Object.entries(pictures ?? {}).forEach(([name, content]) => {
    if (!picturePattern.test(name) || basename(name) !== name || typeof content !== "string") return;
    const old = ["icons", "images"].map((place) => `/${place}/${name}`);
    if (!names.some((file) => old.some((path) => texts[file].includes(path)))) return;
    const data = Buffer.from(content, "base64");
    if (data.length > MAX_PICTURE) throw new EditError("tooLarge", name);
    const type = name.split(".").pop().toLowerCase().replace("jpeg", "jpg");
    const stored = `${createHash("sha256").update(data).digest("hex").slice(0, 16)}.${type}`;
    changes[`spdpage/icons/${stored}`] = data;
    names.forEach((file) => {
      old.forEach((path) => {
        texts[file] = texts[file].replaceAll(path, `/api/spdpage/icon/${stored}`);
      });
    });
  });

  let taken = names;
  if (mode === "add") {
    taken = names.filter((name) => ["services.yaml", "bookmarks.yaml"].includes(name));
    if (!taken.length) throw new EditError("noFiles");
    taken.forEach((name) => {
      changes[name] = addEntries(name.replace(".yaml", ""), texts[name], isSample(name));
    });
  } else
    names.forEach((name) => {
      changes[name] = texts[name];
    });
  writeFiles(changes);

  // What does not travel with the files.
  const all = taken.map((name) => texts[name]).join("\n");
  const variables = unique([...all.matchAll(/\{\{(HOMEPAGE_(?:VAR|FILE)_\w+)\}\}/g)].map(([, name]) => name));
  const own = unique([...all.matchAll(/["'\s](\/(?:icons|images)\/[\w][\w .-]*\.\w+)/g)].map(([, path]) => path));
  return {
    files: taken,
    variables: variables.filter((name) => process.env[name] === undefined),
    pictures: own.filter((path) => !existsSync(locate(`public${path}`))),
  };
}
