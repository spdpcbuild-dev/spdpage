// YAML editing that keeps comments and never shows secrets. Text goes through two reversible steps:
//   protect: {{HOMEPAGE_VAR_X}} -> placeholder, because Homepage fills it in before parsing and it need not be quoted
//   mask:    passwords, keys and tokens -> numbered placeholder; the originals never leave the server
import { isAlias, isMap, isScalar, isSeq, parseDocument } from "yaml";

const secretKey = /(key|pass|pwd|token|secret|auth|cookie|credential|session)/i;
const openHeader = /^(accept|accept-encoding|accept-language|content-type|user-agent)$/i;
const secretUrl = /:\/\/[^/\s@]+@|[?&][\w-]*(key|token|pass|secret|auth|sig)[\w-]*=|\/private-/i;
const secretMark = /__SPDPAGE_SECRET_(\d+)__/g;

export const protect = (text) => text.replace(/\{\{(HOMEPAGE_(?:VAR|FILE)_\w+)\}\}/g, "__SPDPAGE_ENV_$1__");
export const unprotect = (text) => text.replace(/__SPDPAGE_ENV_(HOMEPAGE_(?:VAR|FILE)_\w+?)__(?!\w)/g, "{{$1}}");

export class EditError extends Error {
  constructor(code, detail) {
    super(detail ?? code);
    this.code = code;
  }
}

export function parse(text) {
  const document = parseDocument(text, { keepSourceTokens: false, uniqueKeys: false });
  if (document.errors.length) {
    const [error] = document.errors;
    throw new EditError("yaml", `${error.message.split("\n")[0]}`);
  }
  return document;
}

export const print = (document) => document.toString({ lineWidth: 0, flowCollectionPadding: true });

function secretRanges(text) {
  let document;
  try {
    document = parse(text);
  } catch {
    // The file cannot be parsed, so go line by line; better to hide too much than to show a key.
    return [...text.matchAll(/^([ \t-]*["']?([\w.-]+)["']?[ \t]*:[ \t]+)(\S.*)$/gm)]
      .filter((match) => secretKey.test(match[2]) || secretUrl.test(match[3]))
      .map((match) => [match.index + match[1].length, match.index + match[0].length]);
  }
  const ranges = [];
  const visit = (node, hidden) => {
    if (isMap(node)) {
      node.items.forEach((pair) => {
        const name = String(pair.key?.value ?? pair.key ?? "");
        if (hidden === "headers") visit(pair.value, openHeader.test(name) ? false : "all");
        else if (hidden === "all") visit(pair.value, "all");
        else if (/^headers$/i.test(name)) visit(pair.value, "headers");
        else visit(pair.value, secretKey.test(name) ? "all" : false);
      });
    } else if (isSeq(node)) {
      node.items.forEach((item) => visit(item, hidden));
    } else if (isScalar(node) && !isAlias(node) && node.range) {
      const { value, range } = node;
      if (value === null || value === "" || typeof value === "boolean") return;
      if (/^__SPDPAGE_ENV_\w+__$/.test(String(value))) return;
      if (!hidden && !secretUrl.test(String(value))) return;
      let [start, end] = range;
      while (end > start && /\s/.test(text[end - 1])) end -= 1;
      if (end > start) ranges.push([start, end]);
    }
  };
  visit(document.contents, false);
  return ranges.sort((a, b) => a[0] - b[0]);
}

export function mask(text) {
  const secrets = [];
  let result = "";
  let position = 0;
  secretRanges(text).forEach(([start, end]) => {
    result += `${text.slice(position, start)}__SPDPAGE_SECRET_${secrets.length}__`;
    secrets.push(text.slice(start, end));
    position = end;
  });
  return { text: result + text.slice(position), secrets };
}

export function unmask(text, secrets) {
  return text.replace(secretMark, (_mark, number) => {
    if (secrets[number] === undefined) throw new EditError("secret");
    return secrets[number];
  });
}
