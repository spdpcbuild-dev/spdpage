// @vitest-environment jsdom

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AppearanceContext } from "../context";
import { applications, glyphs } from "../glyphs";
import Glyph, { applicationName } from "./glyph";

const show = (icon, icons = []) =>
  render(
    <AppearanceContext.Provider value={{ active: true, theme: { base: "/t", icons } }}>
      <Glyph icon={icon} width={32} height={32} original={<i data-testid="original" />} />
    </AppearanceContext.Provider>,
  );

describe("Glyph", () => {
  it.each([
    ["plex.png", "plex"],
    ["sh-plex.svg", "plex"],
    ["si-jellyfin-#aa5cc3", "jellyfin"],
    ["mikrotik-light.svg", "mikrotik"],
    ["https://hbm.example.com/icons/hbm-white.png?v=2", "hbm"],
    ["/icons/Gitea.webp", "gitea"],
  ])("reads the application from %s", (icon, name) => {
    expect(applicationName(icon)).toBe(name);
  });

  it("has a drawing for every listed application", () => {
    for (const name of Object.values(applications)) expect(glyphs[name]).toMatch(/^M/i);
  });

  it("uses the theme's icon first, then the bundled shape, then the original", () => {
    expect(show("plex.png", ["plex"]).container.querySelector(".sp-glyph")).toBeTruthy();
    expect(show("plex.png").container.querySelector(".sp-glyph").style.mask).toContain("/plex.mask.webp");
    expect(show("https://example.com/disk.png").container.querySelector(".sp-mono")).toBeTruthy();
    expect(show("unknown-app.png").container.querySelector(".sp-mono [data-testid=original]")).toBeTruthy();
  });
});
