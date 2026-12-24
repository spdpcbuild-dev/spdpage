// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { answer } = vi.hoisted(() => {
  process.env.SPDPAGE_VERSION = "0.9.0";
  return { answer: { data: undefined } };
});
vi.mock("swr", () => ({ default: () => answer }));

import { AppVersion } from "./footer";

describe("AppVersion", () => {
  beforeEach(() => {
    answer.data = undefined;
  });

  it("shows the name, version and repository", () => {
    render(<AppVersion />);
    const [coffee, author, app] = screen.getAllByRole("link");
    expect(coffee.getAttribute("href")).toBe("https://buymeacoffee.com/spdpc");
    expect(author.getAttribute("href")).toBe("https://spdpc.pl");
    expect(screen.getByAltText("SPD PC")).toBeTruthy();
    expect(app.textContent).toContain("SPDpage v0.9.0");
    expect(app.getAttribute("href")).toBe("https://github.com/spdpcbuild-dev/spdpage");
  });

  it("offers only a newer, finished release", () => {
    const release = (tag_name, extra) => ({ tag_name, html_url: "https://example.com", ...extra });
    answer.data = [release("v1.1.0", { prerelease: true }), release("v0.9.0")];
    const first = render(<AppVersion />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    first.unmount();
    answer.data = [release("v1.0.0")];
    render(<AppVersion />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });

  it("copes with an error from GitHub", () => {
    answer.data = { message: "Not Found" };
    render(<AppVersion />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});
