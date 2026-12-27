import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import {
  MdAddPhotoAlternate,
  MdCheck,
  MdChecklist,
  MdClose,
  MdDeleteOutline,
  MdFormatBold,
  MdFormatListBulleted,
  MdLink,
  MdSave,
  MdTitle,
  MdUndo,
} from "react-icons/md";

import useText from "../text";

import NoteBody from "./note-body";
import { taskOf } from "./note-text";

// Rasterize locally to strip metadata and bound the POST even for a large clipboard image.
async function screenshot(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 24 * 1024 * 1024) throw new Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.94, 0.82, 0.68, 0.5]) {
      const image = canvas.toDataURL("image/jpeg", quality);
      if (image.startsWith("data:image/jpeg;base64,") && image.length <= 1398100) return image;
    }
    throw new Error();
  } finally {
    bitmap.close();
  }
}

function NoteAction({ label, children, primary, ...props }) {
  return (
    <button
      type="button"
      className={primary ? "sp-button sp-square sp-primary" : "sp-button sp-square"}
      title={label}
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  );
}

function SecuredImage({ name, label, session }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let objectUrl;
    let active = true;
    const controller = new AbortController();
    fetch("/api/spdpage/notes?image=" + encodeURIComponent(name), {
      headers: { "X-SPDnote-Session": session },
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [name, session]);
  return (
    src && (
      <a href={src} download={name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={label} />
      </a>
    )
  );
}

export function NoteImages({ images, remove, session }) {
  const text = useText();
  if (!images?.length) return null;
  return (
    <div className="sp-note-images">
      {images.map((image, index) => {
        const src = image.startsWith("data:image/jpeg;base64,")
          ? image
          : "/api/spdpage/notes?image=" + encodeURIComponent(image);
        const label = text("noteImage") + " " + (index + 1);
        return (
          <figure key={index}>
            {session && !image.startsWith("data:") ? (
              <SecuredImage key={image + session} name={image} label={label} session={session} />
            ) : (
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                download={src.startsWith("data:") ? "screenshot.jpg" : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={label} loading="lazy" />
              </a>
            )}
            {remove && (
              <NoteAction label={text("delete") + " " + label} onClick={() => remove(index)}>
                <MdClose />
              </NoteAction>
            )}
          </figure>
        );
      })}
    </div>
  );
}

// What was typed but not saved waits here, so closing the editor by accident loses nothing.
const drafts = new Map();

export function DeleteNote({ entry, busy, onDelete }) {
  const text = useText();
  const [pending, setPending] = useState(null);
  if (!pending)
    return (
      <NoteAction label={text("delete")} disabled={busy} onClick={() => setPending(entry)}>
        <MdDeleteOutline />
      </NoteAction>
    );
  return (
    <span className="sp-note-confirm">
      <span>{text("confirmDelete")}</span>
      <NoteAction label={text("cancel")} disabled={busy} onClick={() => setPending(null)}>
        <MdClose />
      </NoteAction>
      <NoteAction
        label={text("confirmDelete")}
        disabled={busy}
        onClick={async () => {
          if (await onDelete(pending)) drafts.delete(pending.id);
          setPending(null);
        }}
      >
        <MdCheck />
      </NoteAction>
    </span>
  );
}

const tools = [
  ["noteHeading", MdTitle],
  ["noteBold", MdFormatBold],
  ["noteList", MdFormatListBulleted],
  ["noteBox", MdChecklist],
  ["noteLink", MdLink],
];
const listStart = /^(\s*(?:[-*]\s+)?(?:\[[ xX]\]\s?)?)(.*)$/;

export default function NoteForm({ bookId, entry, busy, onSave, onDelete, colour, flushRef, session }) {
  const text = useText();
  const key = entry?.id ?? bookId + "-new";
  const kept = drafts.get(key);
  const [title, setTitle] = useState(kept?.title ?? entry?.title ?? "");
  const [body, setBody] = useState(kept?.body ?? entry?.text ?? "");
  const [images, setImages] = useState(kept?.images ?? entry?.images ?? []);
  const [processing, setProcessing] = useState(false);
  const [failed, setFailed] = useState(false);
  const file = useRef(null);
  const area = useRef(null);
  const caret = useRef(null); // where the pointer goes after a button changed the text
  const revision = useRef(kept?.revision ?? entry?.revision);
  const saving = useRef(null);
  const [dirty, setDirty] = useState(Boolean(kept));
  const [saveFailed, setSaveFailed] = useState(false);
  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  }, [onSave]);
  const keep = (values) => {
    drafts.set(key, { title, body, images, ...drafts.get(key), revision: revision.current, ...values });
    setDirty(true);
    setSaveFailed(false);
  };
  const flush = useCallback(async () => {
    if (processing) return false;
    if (saving.current) return saving.current;
    const attempt = (async () => {
      while (drafts.has(key)) {
        const current = drafts.get(key);
        const result = await saveRef.current({
          action: "save",
          bookId,
          id: entry?.id,
          revision: current.revision,
          title: current.title,
          text: current.body,
          images: current.images,
        });
        const updated = result?.notes.find((note) => note.id === entry?.id);
        if (!updated) {
          setSaveFailed(true);
          return false;
        }
        revision.current = updated.revision;
        const latest = drafts.get(key);
        if (latest === current) {
          drafts.delete(key);
          setDirty(false);
        } else if (latest) {
          drafts.set(key, { ...latest, revision: updated.revision, images: updated.images });
        }
        setImages(updated.images);
        setSaveFailed(false);
      }
      return true;
    })();
    saving.current = attempt;
    try {
      return await attempt;
    } finally {
      saving.current = null;
    }
  }, [processing, key, bookId, entry?.id]);
  useImperativeHandle(flushRef, () => ({ flush, dirty: () => drafts.has(key) || processing }), [
    flush,
    key,
    processing,
  ]);
  useEffect(() => {
    if (!dirty || processing || busy || saveFailed) return undefined;
    const timer = setTimeout(() => flushRef.current?.flush(), 750);
    return () => clearTimeout(timer);
  }, [title, body, images, dirty, processing, busy, saveFailed, flushRef]);
  useEffect(() => {
    const warn = (event) => {
      if (!drafts.has(key)) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [key]);
  useEffect(() => {
    if (drafts.has(key) || saving.current || revision.current === entry?.revision) return;
    revision.current = entry?.revision;
    setTitle(entry?.title ?? "");
    setBody(entry?.text ?? "");
    setImages(entry?.images ?? []);
  }, [entry, key]);
  const updateImages = (next) => {
    setImages(next);
    keep({ images: next });
    setFailed(false);
  };
  const attach = async (item) => {
    if (!item || processing || busy) return;
    if (images.length >= 3) {
      setFailed(true);
      return;
    }
    setProcessing(true);
    try {
      const image = await screenshot(item);
      setImages([...images, image]);
      keep({ images: [...images, image] });
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setProcessing(false);
    }
  };

  useLayoutEffect(() => {
    if (!caret.current) return;
    area.current.focus(...caret.current);
    caret.current = null;
  }, [body]);

  const write = (next, from, to = from) => {
    if (next.length > 20000 || next === body) return;
    if (from !== undefined) caret.current = [from, to];
    setBody(next);
    keep({ body: next });
  };
  // Puts a sign before every chosen line, or takes it away when all have it.
  const mark = (sign) => {
    const { start, end } = area.current.selection();
    const first = body.lastIndexOf("\n", start - 1) + 1;
    const lastBreak = body.indexOf("\n", end > start ? end - 1 : end);
    const last = lastBreak < 0 ? body.length : lastBreak;
    const lines = body.slice(first, last).split("\n");
    const tasks = sign === "- [ ] ";
    const all = lines.every((line) => (tasks ? taskOf(line) : line.startsWith(sign)));
    const plain = (line) => line.replace(/^(#{1,3}\s+|[-*]\s+\[[ xX]\]\s?|[-*]\s+)/, "");
    const next = lines
      .map((line) => {
        const task = taskOf(line);
        if (all) return tasks ? task.label : line.slice(sign.length);
        if (tasks && task) return line;
        return sign + (task?.label ?? plain(line));
      })
      .join("\n");
    write(body.slice(0, first) + next + body.slice(last), first + next.length);
  };
  const wrap = (before, after, empty) => {
    const { start, end } = area.current.selection();
    const inside = body.slice(start, end) || empty;
    write(
      body.slice(0, start) + before + inside + after + body.slice(end),
      start + before.length,
      start + before.length + inside.length,
    );
  };
  const link = () => {
    const { start, end } = area.current.selection();
    const chosen = body.slice(start, end);
    const words = chosen || text("noteLinkWord");
    const at = start + words.length + 3;
    write(`${body.slice(0, start)}[${words}](https://)${body.slice(end)}`, at, at + 8);
  };
  const press = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
      event.preventDefault();
      wrap("**", "**", text("noteText"));
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
      return;
    }
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    // The next line of a list begins by itself; Enter on an empty one ends the list.
    const { start, end } = area.current.selection();
    if (start !== end) return;
    const first = body.lastIndexOf("\n", start - 1) + 1;
    const [, sign, rest] = listStart.exec(body.slice(first, start)) ?? [];
    if (!sign?.trim()) return;
    event.preventDefault();
    if (!rest.trim() && (body[start] === "\n" || start === body.length))
      write(body.slice(0, first) + body.slice(start), first);
    else {
      const next = `\n${sign.replace(/\[[xX]\]/, "[ ]")}`;
      write(body.slice(0, start) + next + body.slice(start), start + next.length);
    }
  };
  const use = (tool) => {
    if (tool === "noteBold") wrap("**", "**", text("noteText"));
    else if (tool === "noteLink") link();
    else mark({ noteHeading: "## ", noteList: "- ", noteBox: "- [ ] " }[tool]);
  };

  return (
    <form
      className="sp-note-paper sp-note-form"
      data-colour={colour || undefined}
      onPaste={(event) => {
        const image = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
        if (!image) return;
        event.preventDefault();
        attach(image);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        flush();
      }}
    >
      <h3>
        <input
          aria-label={text("noteTitle")}
          placeholder={text("noteTitle")}
          value={title}
          maxLength={120}
          onChange={(event) => {
            setTitle(event.target.value);
            keep({ title: event.target.value });
          }}
        />
        {entry && <DeleteNote entry={entry} busy={busy || processing} onDelete={onDelete} />}
        <NoteAction
          label={text("noteForget")}
          disabled={!dirty || processing || busy}
          onClick={() => {
            drafts.delete(key);
            setTitle(entry?.title ?? "");
            setBody(entry?.text ?? "");
            setImages(entry?.images ?? []);
            setDirty(false);
            setSaveFailed(false);
            revision.current = entry?.revision;
            setFailed(false);
            caret.current = [(entry?.text ?? "").length];
            area.current.focus();
          }}
        >
          <MdUndo />
        </NoteAction>
        <NoteAction type="submit" primary label={text(busy ? "saving" : "save")} disabled={busy || processing}>
          <MdSave />
        </NoteAction>
      </h3>
      <div className="sp-note-tools">
        <span role="toolbar" aria-label={text("noteText")}>
          {tools.map(([label, Icon]) => (
            <NoteAction key={label} label={text(label)} onClick={() => use(label)}>
              <Icon />
            </NoteAction>
          ))}
        </span>
        <input
          hidden
          ref={file}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            attach(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <NoteAction
          label={text("noteImage")}
          title={text("notePaste")}
          onClick={() => file.current?.click()}
          disabled={processing || busy || images.length >= 3}
        >
          <MdAddPhotoAlternate />
        </NoteAction>
        <span className="spdnote-save-state" role="status">
          {text(saveFailed ? "errWrite" : busy ? "saving" : dirty ? "spdnoteUnsaved" : "spdnoteSaved")}
        </span>
      </div>
      <NoteBody editor={area} body={body} write={write} press={press} />
      <NoteImages
        images={images}
        session={session}
        remove={processing || busy ? undefined : (index) => updateImages(images.filter((_, i) => index !== i))}
      />
      {failed && <p role="alert">{text("errNoteImage")}</p>}
    </form>
  );
}
