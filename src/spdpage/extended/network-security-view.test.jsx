// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NetworkExtraResults } from "./network-extra-view";
import { networkExtraTypes } from "./network-settings";

vi.mock("./use-extended", () => ({ useExtended: vi.fn(), Problem: () => <span>Unavailable</span> }));
vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ t: (key) => key }) }));

const text = Object.assign((key) => key, { language: "en" });
const t = (_key, { value }) => String(value);

describe("extended network security widget views", () => {
  it("registers the five types and displays text, false, zero, and status values", () => {
    expect(networkExtraTypes).toEqual(
      expect.arrayContaining(["tailscale", "gluetun", "cloudflared", "crowdsec", "nextdns"]),
    );
    render(
      <NetworkExtraResults
        text={text}
        t={t}
        widget={{ type: "tailscale" }}
        data={{
          sections: {
            networkTailDevice: [
              { id: "auth", key: "networkAuthorized", booleanValue: false },
              { id: "os", key: "networkOs", textValue: "Linux" },
            ],
            networkTailRoutes: [{ id: "routes", key: "networkEnabledRoutes", value: 0 }],
          },
        }}
      />,
    );
    expect(screen.getByText("networkNo")).toBeTruthy();
    expect(screen.getByText("Linux")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
  });
  it("renders known DNS record names even without private name setting and hides disabled sections", () => {
    render(
      <NetworkExtraResults
        text={text}
        t={t}
        widget={{ type: "nextdns", networkNames: false, networkNextdnsEncryption: false }}
        data={{
          sections: {
            networkNextdnsTypes: [{ id: "1", publicName: "A", value: 22 }],
            networkNextdnsEncryption: [{ id: "x", key: "networkEncrypted", value: 1 }],
          },
        }}
      />,
    );
    expect(screen.getByText("A")).toBeTruthy();
    expect(screen.queryByText("networkEncrypted")).toBeNull();
  });
});
