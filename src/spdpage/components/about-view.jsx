import { compareVersions, validate } from "compare-versions";
import { useState } from "react";
import { FaCoffee, FaGithub } from "react-icons/fa";
import { MdCheckCircle, MdContentCopy, MdErrorOutline, MdRefresh, MdUpgrade } from "react-icons/md";
import useSWR from "swr";

import { request, useAppearance } from "../context";
import useText from "../text";

import { duration, size } from "./hosts";

const repository = "https://github.com/spdpcbuild-dev/spdpage";
const version = process.env.SPDPAGE_VERSION;
const base = process.env.HOMEPAGE_BASE;
const revision = process.env.NEXT_PUBLIC_REVISION;
const built = process.env.NEXT_PUBLIC_BUILDTIME;

function Updates() {
  const text = useText();
  const { data, error, isValidating, mutate } = useSWR("/api/releases", { revalidateOnFocus: false });
  const [checked, setChecked] = useState(false);
  const latest = Array.isArray(data) ? data.find((release) => !release.prerelease && !release.draft) : null;
  const known = validate(latest?.tag_name ?? "");
  const newer = known && compareVersions(latest.tag_name, version) > 0;
  const failed = Boolean(error) || (data && !known);
  const Icon = newer ? MdUpgrade : failed ? MdErrorOutline : MdCheckCircle;
  return (
    <div className="sp-card sp-update" data-newer={newer} data-failed={failed}>
      <Icon aria-hidden="true" />
      <div>
        <b>
          {isValidating && !data && text("checking")}
          {data && newer && `${text("update")} ${latest.tag_name}`}
          {data && known && !newer && text("upToDate")}
          {failed && text("checkFailed")}
        </b>
        <small>
          {newer ? text("updateHow") : `SPDpage ${version}`}
          {checked && !isValidating && known && ` · ${text("checkedNow")}`}
        </small>
      </div>
      <div className="sp-row">
        {newer && (
          <a className="sp-button" href={latest.html_url} target="_blank" rel="noreferrer">
            {text("whatsNew")}
          </a>
        )}
        <button
          type="button"
          className="sp-button"
          disabled={isValidating}
          onClick={async () => {
            await mutate();
            setChecked(true);
          }}
        >
          <MdRefresh aria-hidden="true" />
          {text(isValidating ? "checking" : "checkUpdates")}
        </button>
      </div>
    </div>
  );
}

export default function AboutView() {
  const text = useText();
  const { access } = useAppearance();
  const { data } = useSWR(access === "open" ? "/api/spdpage/about" : null, async (url) => {
    const result = await request(url);
    return result.ok ? result.data : null;
  });
  const [copied, setCopied] = useState(false);
  const { language } = text;
  const date = (value) => (Number.isNaN(Date.parse(value)) ? "" : new Date(value).toLocaleString(language));

  const groups = [
    [
      "SPDpage",
      [
        [text("aboutVersion"), version],
        [text("aboutBase"), base && `Homepage ${base}`],
        [text("aboutBuilt"), built && date(built)],
        [text("aboutRevision"), revision && revision !== "dev" && revision.slice(0, 8)],
      ],
    ],
  ];
  if (data) {
    const { hardware, system, environment } = data;
    const { name, threads } = hardware.processor;
    groups.push(
      [
        text("aboutHardware"),
        [
          [text("aboutMachine"), hardware.machine],
          [text("aboutProcessor"), name],
          [text("aboutThreads"), threads],
          [text("memory"), size(hardware.memory, language, 1024)],
          [text("aboutArchitecture"), hardware.architecture],
        ],
      ],
      [
        text("aboutSystem"),
        [
          [text("aboutKernel"), system.kernel],
          [text("aboutHostUptime"), duration(system.uptime, text)],
          [text("aboutDistribution"), system.distribution],
        ],
      ],
      [
        text("aboutEnvironment"),
        [
          [text(environment.container ? "aboutContainerUptime" : "aboutAppUptime"), duration(environment.uptime, text)],
          [text("aboutAppMemory"), size(environment.memory, language, 1024)],
          [text("aboutConfig"), size(environment.config, language)],
          ["Node.js", environment.node],
          [text("aboutZone"), environment.zone],
          [text("aboutUser"), environment.user],
        ],
      ],
    );
  }

  const copy = async () => {
    const lines = groups.flatMap(([title, rows]) => [
      title,
      ...rows.filter(([, value]) => value).map(([name, value]) => `  ${name}: ${value}`),
    ]);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch {
      // Without HTTPS browsers only allow the older way.
      const area = document.createElement("textarea");
      area.value = lines.join("\n");
      document.querySelector(".sp-panel").append(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
  };

  return (
    <>
      <div className="sp-card sp-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/spdpage/logo.svg" alt="" width="52" height="52" />
        <div>
          <b>SPDpage {version}</b>
          <small>{text("aboutText")}</small>
        </div>
      </div>
      <Updates />
      {groups.map(([title, rows]) => (
        <section key={title} className="sp-card sp-facts">
          <h4>{title}</h4>
          <dl>
            {rows
              .filter(([, value]) => value)
              .map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
      {access !== "open" && <p className="sp-hint">{text("aboutLocked")}</p>}
      <div className="sp-row">
        <button type="button" className="sp-button" onClick={copy}>
          <MdContentCopy aria-hidden="true" />
          {text(copied ? "copied" : "copyFacts")}
        </button>
        <a className="sp-button" href={repository} target="_blank" rel="noreferrer">
          <FaGithub aria-hidden="true" />
          GitHub
        </a>
        <a className="sp-button" href="https://github.com/gethomepage/homepage" target="_blank" rel="noreferrer">
          Homepage
        </a>
        <a className="sp-button" href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noreferrer">
          GPL-3.0
        </a>
        <a className="sp-button" href="https://buymeacoffee.com/spdpc" target="_blank" rel="noreferrer">
          <FaCoffee aria-hidden="true" />
          Buy me a coffee
        </a>
      </div>
    </>
  );
}
