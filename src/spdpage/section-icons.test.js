import { existsSync, readFileSync } from "fs";
import { join } from "path";

import { describe, expect, it } from "vitest";

import contrast from "./icon-contrast.json";
import { readable } from "./icon-names";
import { sectionIcons, sectionIconUrl, suggestIcons } from "./section-icons";

describe("section icons", () => {
  it("has a picture for each", () => {
    const missing = sectionIcons.filter((name) => !existsSync(join("public", sectionIconUrl(`mdi-${name}`))));
    expect(missing).toEqual([]);
    expect(sectionIconUrl("mdi-something-else")).toBeNull();
    expect(sectionIconUrl("plex.png")).toBeNull();
  });

  it("suggests by the words of the name, also half typed and with accents", () => {
    expect(suggestIcons("Network")[0]).toBe("mdi-lan");
    expect(suggestIcons("Netw")[0]).toBe("mdi-lan");
    expect(suggestIcons("Sieć")[0]).toBe("mdi-lan");
    expect(suggestIcons("Überwachung")[0]).toBe("mdi-monitor-dashboard");
    expect(suggestIcons("AI")[0]).toBe("mdi-robot-outline");
    expect(suggestIcons("Automatyzacja")).not.toContain("mdi-car");
    expect(suggestIcons("Xyz")).toHaveLength(12);
  });

  it("has every version of an icon for dark and for light pages", () => {
    const pack = JSON.parse(readFileSync("public/spdpage/icons/index.json", "utf8"));
    for (const versions of Object.values(contrast)) {
      expect(Object.values(versions).filter((name) => name && !(name in pack))).toEqual([]);
    }
    expect(readable("scrutiny", "dark")).toBe("scrutiny-light");
    expect(readable("huawei", "dark")).toBe("huawei.on-dark");
    expect(readable("huawei", "light")).toBe("huawei");
    expect(readable("home-assistant", "light")).toBe("home-assistant");
  });
});
