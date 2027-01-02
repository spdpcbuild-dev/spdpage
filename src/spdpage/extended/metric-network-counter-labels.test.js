import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { metricFields } from "./metric-history";

const totals = [
  ["en", "WAN sent (total)", "WAN received (total)"],
  ["pl", "WAN wysłane (suma)", "WAN odebrane (suma)"],
  ["de", "WAN gesendet (gesamt)", "WAN empfangen (gesamt)"],
  ["es", "WAN enviados (total)", "WAN recibidos (total)"],
  ["fr", "WAN envoyés (total)", "WAN reçus (total)"],
  ["it", "WAN inviati (totale)", "WAN ricevuti (totale)"],
];

it.each(totals)("labels OPNsense WAN counters as cumulative bytes in %s", (language, tx, rx) => {
  const { opnsense } = JSON.parse(readFileSync(`public/locales/${language}/common.json`, "utf8"));
  expect(opnsense.wanUpload).toBe(tx);
  expect(opnsense.wanDownload).toBe(rx);
  expect(metricFields.opnsense["opnsense.wanUpload"]).toBe("common.bytes");
  expect(metricFields.opnsense["opnsense.wanDownload"]).toBe("common.bytes");
});
