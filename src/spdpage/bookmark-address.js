// A direct address can be copied without leaking it to the public bookmark response.
export function privateAddress(comment, href) {
  // A conversion may append the address to an existing note. Copy only the literal endpoint.
  if (typeof comment === "string") {
    const matches = comment.matchAll(/(?:^|[^\w.:])((?:\d{1,3}\.){3}\d{1,3}|\[[a-f\d:]+\]):(\d{1,5})(?![\w:])/gi);
    for (const [, host, port] of matches) {
      if (Number(port) < 1 || Number(port) > 65535) continue;
      try {
        const url = new URL(`http://${host}:${port}`);
        if (host.startsWith("[") || url.hostname === host) return `${host}:${port}`;
      } catch {
        // Keep looking for a valid literal address in the note.
      }
    }
  }
  try {
    const url = new URL(href);
    if (!/^https?:$/.test(url.protocol) || !/^(?:\d{1,3}\.){3}\d{1,3}$|^\[[a-f0-9:]+\]$/i.test(url.hostname)) return "";
    return `${url.hostname}:${url.port || (url.protocol === "https:" ? 443 : 80)}`;
  } catch {
    return "";
  }
}

export async function copyAddress(value) {
  if (!value) return false;
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // HTTP installations cannot use the secure Clipboard API. Preserve the active input and scroll.
    const node = document.createElement("textarea");
    const active = document.activeElement;
    node.value = value;
    node.style.position = "fixed";
    node.style.opacity = "0";
    document.body.appendChild(node);
    node.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      node.remove();
      active?.focus({ preventScroll: true });
    }
  }
}
