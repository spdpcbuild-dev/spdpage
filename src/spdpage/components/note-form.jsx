import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  MdAddPhotoAlternate,
  MdClose,
  MdFormatBold,
  MdFormatListBulleted,
  MdLink,
  MdTitle,
  MdToggleOn,
} from "react-icons/md";

import { noteColours } from "../note-colours";
import useText from "../text";

import { Field, SaveRow } from "./fields";
import NoteText, { toggled } from "./note-text";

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

export function NoteImages({ images, remove }) {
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
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              download={src.startsWith("data:") ? "screenshot.jpg" : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={label} loading="lazy" />
            </a>
            {remove && (
              <button
                type="button"
                className="sp-button sp-square"
                aria-label={text("delete") + " " + label}
                onClick={() => remove(index)}
              >
                <MdClose />
              </button>
            )}
          </figure>
        );
      })}
    </div>
  );
}

// What was typed but not saved waits here, so closing the editor by accident loses nothing.
const drafts = new Map();

const tools = [
  ["noteHeading", MdTitle],
  ["noteBold", MdFormatBold],
  ["noteList", MdFormatListBulleted],
  ["noteBox", MdToggleOn],
  ["noteLink", MdLink],
];
const listStart = /^(\s*(?:[-*]\s+)?(?:\[[ xX]\]\s?)?)(.*)$/;

export default function NoteForm({ bookId, entry, busy, onSave, onDelete }) {
  const text = useText();
  const id = useId();
  const key = entry?.id ?? bookId + "-new";
  const kept = drafts.get(key);
  const [title, setTitle] = useState(kept?.title ?? entry?.title ?? "");
  const [body, setBody] = useState(kept?.body ?? entry?.text ?? "");
  const [colour, setColour] = useState(kept?.colour ?? entry?.colour ?? "");
  const [images, setImages] = useState(kept?.images ?? entry?.images ?? []);
  const [processing, setProcessing] = useState(false);
  const [failed, setFailed] = useState(false);
  const file = useRef(null);
  const [side, setSide] = useState("write"); // on a phone only one of the two fits
  const area = useRef(null);
  const caret = useRef(null); // where the pointer goes after a button changed the text
  const keep = (values) =>
    drafts.set(key, { title, body, colour, images, revision: kept?.revision ?? entry?.revision, ...values });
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
      drafts.set(key, {
        title,
        body,
        colour,
        revision: entry?.revision,
        ...drafts.get(key),
        images: [...images, image],
      });
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setProcessing(false);
    }
  };

  useLayoutEffect(() => {
    if (!caret.current) return;
    area.current?.focus();
    area.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [body]);

  const write = (next, from, to = from) => {
    if (from !== undefined) caret.current = [from, to];
    setBody(next);
    keep({ body: next });
  };
  // Puts a sign before every chosen line, or takes it away when all have it.
  const mark = (sign) => {
    const { selectionStart: start, selectionEnd: end } = area.current;
    const first = body.lastIndexOf("\n", start - 1) + 1;
    const last = body.indexOf("\n", end) < 0 ? body.length : body.indexOf("\n", end);
    const lines = body.slice(first, last).split("\n");
    const all = lines.every((line) => line.startsWith(sign));
    const plain = (line) => line.replace(/^(#{1,3}\s+|[-*]\s+\[[ xX]\]\s?|[-*]\s+)/, "");
    const next = lines.map((line) => (all ? line.slice(sign.length) : sign + plain(line))).join("\n");
    write(body.slice(0, first) + next + body.slice(last), first + next.length);
  };
  const wrap = (before, after, empty) => {
    const { selectionStart: start, selectionEnd: end } = area.current;
    const inside = body.slice(start, end) || empty;
    write(
      body.slice(0, start) + before + inside + after + body.slice(end),
      start + before.length,
      start + before.length + inside.length,
    );
  };
  const link = () => {
    const { selectionStart: start, selectionEnd: end } = area.current;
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
    const { selectionStart: start, selectionEnd: end } = area.current;
    if (start !== end) return;
    const first = body.lastIndexOf("\n", start - 1) + 1;
    const [, sign, rest] = listStart.exec(body.slice(first, start)) ?? [];
    if (!sign?.trim()) return;
    event.preventDefault();
    if (!rest.trim()) write(body.slice(0, first) + body.slice(start), first);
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
      className="sp-note-form"
      onPaste={(event) => {
        const image = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
        if (!image) return;
        event.preventDefault();
        attach(image);
      }}
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || processing) return;
        if (
          await onSave({
            action: "save",
            bookId,
            id: entry?.id,
            revision: kept?.revision ?? entry?.revision,
            title,
            text: body,
            colour,
            images,
          })
        )
          drafts.delete(key);
      }}
    >
      <Field
        label={text("noteTitle")}
        value={title}
        maxLength={120}
        onChange={(next) => {
          setTitle(next);
          keep({ title: next });
        }}
      />
      <div className="sp-note-tools">
        <span role="toolbar" aria-label={text("noteText")}>
          {tools.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              className="sp-button sp-square"
              title={text(label)}
              aria-label={text(label)}
              disabled={side !== "write"}
              onClick={() => use(label)}
            >
              <Icon />
            </button>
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
        <button
          type="button"
          className="sp-button sp-square"
          aria-label={text("noteImage")}
          title={text("noteImage")}
          onClick={() => file.current?.click()}
          disabled={processing || busy || images.length >= 3}
        >
          <MdAddPhotoAlternate />
        </button>
        <span role="group" aria-label={text("noteColour")}>
          {["", ...noteColours].map((name) => (
            <button
              key={name}
              type="button"
              className="sp-note-colour"
              data-colour={name || undefined}
              title={text(`colour_${name || "none"}`)}
              aria-label={text(`colour_${name || "none"}`)}
              aria-pressed={colour === name}
              onClick={() => {
                setColour(name);
                keep({ colour: name });
              }}
            />
          ))}
        </span>
        <span className="sp-segments sp-note-sides">
          {["write", "look"].map((name) => (
            <button key={name} type="button" aria-pressed={side === name} onClick={() => setSide(name)}>
              {text(`note_${name}`)}
            </button>
          ))}
        </span>
      </div>
      <div className="sp-note-both" data-side={side}>
        <div className="sp-field">
          <label htmlFor={id}>{text("noteText")}</label>
          <textarea
            id={id}
            ref={area}
            value={body}
            maxLength={20000}
            spellCheck
            onKeyDown={press}
            onChange={(event) => write(event.target.value)}
          />
        </div>
        <div className="sp-field">
          <b>{text("note_look")}</b>
          <div className="sp-notes">
            <article data-colour={colour || undefined}>
              {title && (
                <h3>
                  <span>{title}</span>
                </h3>
              )}
              <NoteText
                onTick={(line, content) =>
                  write(
                    body
                      .split("\n")
                      .map((item, index) => (index === line ? toggled(content) : item))
                      .join("\n"),
                  )
                }
              >
                {body}
              </NoteText>
            </article>
          </div>
        </div>
      </div>
      <NoteImages
        images={images}
        remove={processing || busy ? undefined : (index) => updateImages(images.filter((_, i) => index !== i))}
      />
      <p className="sp-hint">
        {text("notePaste")} {text("noteHelp")}
      </p>
      {failed && <p role="alert">{text("errNoteImage")}</p>}
      {kept && (
        <button
          type="button"
          className="sp-button"
          onClick={() => {
            drafts.delete(key);
            setTitle(entry?.title ?? "");
            setBody(entry?.text ?? "");
            setColour(entry?.colour ?? "");
            setImages(entry?.images ?? []);
            setFailed(false);
          }}
        >
          {text("noteForget")}
        </button>
      )}
      <SaveRow
        busy={busy || processing}
        onDelete={
          entry &&
          (async () => {
            if (await onDelete(entry)) drafts.delete(key);
          })
        }
      />
    </form>
  );
}
