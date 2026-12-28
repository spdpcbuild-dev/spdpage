import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { strFromU8, unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let backup;
beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-legacy-backup-"));
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.resetModules();
  backup = await import("./backup");
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

describe("legacy embedded notepad data", () => {
  it("archives existing bytes unchanged and restores only when explicitly requested", async () => {
    const data = '{"notes":[{"title":"old","text":"legacy"}]}\n';
    const imageName = "spdpage/note-images/0123456789abcdef01234567.jpg";
    const noteName = "spdpage/notes.json";
    const image = Buffer.from([255, 216, 255, 217]);
    mkdirSync(join(folder, "spdpage/note-images"), { recursive: true });
    writeFileSync(join(folder, noteName), data);
    writeFileSync(join(folder, imageName), image);
    const archive = await backup.createBackup(null);
    const files = unzipSync(archive);
    expect(strFromU8(files[noteName])).toBe(data);
    expect(Buffer.from(files[imageName])).toEqual(image);
    expect(readFileSync(join(folder, noteName), "utf8")).toBe(data);

    // Empty synthetic config directory; preview must not create data.
    rmSync(join(folder, "spdpage"), { recursive: true });
    const preview = await backup.restoreBackup(archive, { write: false });
    expect(preview.files).toContainEqual({ name: noteName, state: "new" });
    expect(existsSync(join(folder, noteName))).toBe(false);
    await backup.restoreBackup(archive, { write: true });
    expect(readFileSync(join(folder, noteName), "utf8")).toBe(data);
    expect(readFileSync(join(folder, imageName))).toEqual(image);
  });
});
