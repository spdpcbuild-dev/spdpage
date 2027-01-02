// Rows with a picture, two lines of words and a bar, shared by the extended tiles.
import { useState } from "react";

import { List } from "../gaming/list";

export function Picture({ src, name }) {
  const [broken, setBroken] = useState(null);
  return src && broken !== src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
  ) : (
    <i aria-hidden="true">{name?.[0]}</i>
  );
}

export function Rows({ title, rows, shape, empty, usual }) {
  if (!rows.length && !empty) return null;
  return (
    <>
      {title && <h4>{title}</h4>}
      {rows.length === 0 && <p className="gaming-nobody">{empty}</p>}
      {rows.length > 0 && (
        <List count={rows.length} usual={usual} data-shape={shape} data-extended-rows="true">
          {rows.map((row) => (
            <li key={row.id} title={[row.name, row.about].filter(Boolean).join(" · ")}>
              {shape && (
                <span className="sp-picture">
                  <Picture src={row.image} name={row.name} />
                </span>
              )}
              {row.dot && <span className="sp-dot-mark" data-kind={row.dot} aria-hidden="true" />}
              <span className="gaming-words">
                <b>{row.href ? <a href={row.href}>{row.name}</a> : row.name}</b>
                {row.about && <small>{row.about}</small>}
                {row.note && <small>{row.note}</small>}
                {Number.isFinite(row.progress) && (
                  <span
                    className="sp-progress"
                    role="progressbar"
                    aria-label={row.name}
                    aria-valuenow={Math.round(row.progress)}
                  >
                    <span style={{ width: `${row.progress}%` }} />
                  </span>
                )}
              </span>
              {row.detail && <small>{row.detail}</small>}
            </li>
          ))}
        </List>
      )}
    </>
  );
}
