// Newer versions of applications: Dozzle finds them, SPDpage only tells and leads to Dozzle.
import { useState } from "react";
import useSWR from "swr";

import { request, useAppearance } from "../context";
import { webAddress } from "../defaults";
import useText from "../text";

import { Card, Pick, Segments } from "./cards";
import { NewerMark } from "./uptime";

async function read(url) {
  const result = await request(url);
  if (!result.ok) throw new Error("updates");
  return result.data;
}

function Address() {
  const text = useText();
  const { appearance, change } = useAppearance();
  const [typed, setTyped] = useState(null);
  const shown = typed ?? appearance.dozzleLink;
  const valid = !shown.trim() || webAddress.test(shown.trim());
  return (
    <Card label={text("dozzleLink")} sets={["dozzleLink"]} hint={text("dozzleLinkHint")}>
      <input
        type="url"
        aria-label={text("dozzleLink")}
        aria-invalid={!valid}
        placeholder="https://"
        value={shown}
        onBlur={() => valid && setTyped(null)}
        onChange={({ target: { value } }) => {
          setTyped(value);
          if (!value.trim() || webAddress.test(value.trim())) change({ dozzleLink: value });
        }}
      />
    </Card>
  );
}

function Containers() {
  const text = useText();
  const { appearance, saved, change } = useAppearance();
  // A saved choice changes what is found.
  const { data, error, mutate, isValidating } = useSWR(
    ["/api/spdpage/updates", JSON.stringify([saved.updatesOf, saved.dozzleLink])],
    ([url]) => read(url),
    { shouldRetryOnError: false, keepPreviousData: true, revalidateOnFocus: false },
  );
  const { updatesOf } = appearance;
  const choose = (key, value) => {
    const { [key]: _, ...others } = updatesOf;
    change({ updatesOf: value ? { ...others, [key]: value } : others });
  };
  const status = error ? "down" : (data?.state ?? "pending");
  return (
    <>
      <Card
        label="Dozzle"
        hint={[
          text(`dozzle_${status}`),
          data?.containers.length > 0 && `${text("dozzleContainers")}: ${data.containers.length}`,
          data?.at && `${text("dozzleChecked")}: ${new Date(data.at).toLocaleTimeString(text.language)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      >
        <button type="button" className="sp-button" disabled={isValidating} onClick={() => mutate()}>
          {text(isValidating ? "dozzle_pending" : "dozzleCheck")}
        </button>
      </Card>
      {data?.tiles.length > 0 && (
        <Card label={text("updatesOf")} sets={["updatesOf"]} hint={text("updatesOfHint")} wide>
          <ul className="sp-updates-of">
            {data.tiles.map(({ key, name, own, update }) => (
              <li key={key}>
                <span>
                  <b>{name}</b>
                  {update && <NewerMark {...update} />}
                </span>
                <Pick
                  label={`${text("updatesOf")}: ${name}`}
                  value={updatesOf[key] ?? ""}
                  options={[
                    ["", `${own ?? text("updatesUnknown")} (${text("updatesAuto")})`],
                    ["-", text("updatesNone")],
                    // A container that is gone stays visible as the choice it was.
                    ...[...new Set([...data.containers, updatesOf[key] ?? "-"])]
                      .filter((label) => label !== "-")
                      .map((label) => [label, label]),
                  ]}
                  onChange={(value) => choose(key, value)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

export default function UpdatesView() {
  const text = useText();
  const { access, appearance, change } = useAppearance();
  return (
    <>
      <Card label={text("updatesShow")} sets={["updates"]} hint={text("updatesHint")}>
        <Segments
          value={appearance.updates}
          options={["show", "hide"].map((id) => [id, text(`attention_${id}`)])}
          onChange={(updates) => change({ updates })}
        />
      </Card>
      {appearance.updates === "show" && (
        <>
          <Address />
          {access === "open" && <Containers />}
        </>
      )}
    </>
  );
}
