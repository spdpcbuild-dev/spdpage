// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NetworkExtraResults } from "./network-extra-view";

vi.mock("./use-extended", () => ({ useExtended: vi.fn(), Problem: () => <span>Unavailable</span> }));
vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ t: (key) => key }) }));

const text = Object.assign((key) => key, { language: "en" });
const t = (_key, { value }) => String(value);

describe("network extra display", () => {
  it("displays zero and respects disabled sections", () => {
    render(
      <NetworkExtraResults
        text={text}
        t={t}
        widget={{ type: "technitium", networkDnsHistory: false }}
        data={{
          sections: {
            networkDnsSummary: [{ id: "zero", key: "networkBlocked", value: 0 }],
            networkDnsHistory: [{ id: "x", date: "2027-01-01T00:00:00Z", value: 8, other: 1 }],
          },
        }}
      />,
    );
    expect(screen.getByText("0")).toBeTruthy();
    expect(screen.queryByText("networkDnsHistory")).toBeNull();
  });
  it("hides private names even if stale cached payload contained them", () => {
    render(
      <NetworkExtraResults
        text={text}
        t={t}
        widget={{ type: "netbird", networkNames: false }}
        data={{
          sections: { networkDeviceSummary: null, networkDeviceList: [{ id: 1, name: "private name", online: true }] },
        }}
      />,
    );
    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(screen.getByText("networkDevice 1")).toBeTruthy();
    expect(screen.queryByText("private name")).toBeNull();
  });
});
