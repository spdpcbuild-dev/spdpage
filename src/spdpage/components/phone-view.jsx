// The page as an application on a phone: a code to scan, what this address allows, and the steps.
import qrcode from "qrcode-generator";
import { useMemo, useState, useSyncExternalStore } from "react";
import { MdInstallMobile } from "react-icons/md";
import useSWR from "swr";

import { currentOffer, install, watchOffer } from "../phone-install";
import useText from "../text";

import { Card, Pick } from "./cards";

const guide = (language) =>
  `https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/phone${language.startsWith("pl") ? ".pl" : ""}.md`;
const still = () => () => {};

function Code({ value, label }) {
  const { path, size } = useMemo(() => {
    const code = qrcode(0, "M");
    code.addData(value);
    code.make();
    const count = code.getModuleCount();
    const cells = Array.from({ length: count * count }, (_, index) => [Math.floor(index / count), index % count]);
    return {
      size: count + 8, // with the quiet edge that a scanner needs
      path: cells
        .filter(([row, column]) => code.isDark(row, column))
        .map(([row, column]) => `M${column + 4} ${row + 4}h1v1h-1z`)
        .join(""),
    };
  }, [value]);
  return (
    <svg className="sp-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

export default function PhoneView() {
  const text = useText();
  const { data } = useSWR("/api/spdpage/pages");
  const offer = useSyncExternalStore(watchOffer, currentOffer, () => null);
  const secure = useSyncExternalStore(
    still,
    () => window.isSecureContext && window.location.protocol === "https:",
    () => false,
  );
  const installed = useSyncExternalStore(
    still,
    () => window.matchMedia("(display-mode: standalone)").matches,
    () => false,
  );
  const [slug, setSlug] = useState("");
  const [origin, setOrigin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));
  const pages = Array.isArray(data?.pages) ? data.pages : [];
  const address = `${origin.trim().replace(/\/+$/, "")}/${slug}`;
  const local = /\/\/(localhost|127\.|\[::1\])/.test(origin);
  const usable = /^https?:\/\/[^/\s]+/.test(address) && address.length < 300;

  return (
    <>
      {(offer || installed) && (
        <Card label={text("phoneInstall")} hint={text(installed ? "phoneInstalled" : "phoneInstallHint")}>
          {offer && (
            <button type="button" className="sp-button sp-primary" onClick={install}>
              <MdInstallMobile aria-hidden="true" />
              {text("phoneInstallButton")}
            </button>
          )}
        </Card>
      )}
      <Card label={text("phoneScan")} hint={text("phoneScanHint")} wide>
        <div className="sp-phone">
          {usable && !local && <Code value={address} label={`${text("phoneScan")}: ${address}`} />}
          <div>
            {pages.length > 0 && (
              <Pick
                label={text("phonePage")}
                value={slug}
                options={[["", text("phoneMain")], ...pages.map((page) => [page.slug, page.name])]}
                onChange={setSlug}
              />
            )}
            <input
              type="url"
              aria-label={text("phoneAddress")}
              value={origin}
              spellCheck="false"
              autoComplete="off"
              onChange={(event) => setOrigin(event.target.value)}
            />
            <p>{address}</p>
            {local && <p className="sp-hint">{text("phoneLocal")}</p>}
          </div>
        </div>
      </Card>
      <Card label={text(secure ? "phoneSecure" : "phoneOpen")} wide>
        <p className="sp-hint">{text(secure ? "phoneSecureHint" : "phoneOpenHint")}</p>
        <a className="sp-docs" href={guide(text.language)} target="_blank" rel="noreferrer">
          {text("phoneGuide")}
        </a>
      </Card>
      <Card label={text("phoneSteps")} wide>
        <ul className="sp-steps">
          {["Android", "Iphone", "Firefox"].map((system) => (
            <li key={system}>
              <b>{text(`phone${system}`)}</b>
              <span>{text(`phone${system}Steps`)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
