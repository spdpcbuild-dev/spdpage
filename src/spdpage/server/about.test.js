import { describe, expect, it } from "vitest";

import { aboutMachine } from "./about";

describe("about this machine", () => {
  it("tells hardware, system and environment", () => {
    const { hardware, system, environment } = aboutMachine();
    expect(hardware.memory).toBeGreaterThan(0);
    expect(hardware.processor.threads).toBeGreaterThan(0);
    expect(system.kernel).toMatch(/\d/);
    expect(environment.uptime).toBeGreaterThanOrEqual(0);
    expect(environment.node).toBe(process.version);
  });
});
