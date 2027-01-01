// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));
const main = { href: "https://service.example.test/" };
const values = { url: "https://api.example.test/" };
function show(type, language = "pl", configured = values, fields = undefined) {
  const view = {
    page: "service",
    entry: { name: "Service", path: [0, 0], main, widget: { type, values: configured, fields, extra: "" } },
  };
  const data = { services: [{ name: "Main", group: true, path: [0], items: [] }] };
  return render(
    <LanguageContext.Provider value={language}>
      <AppearanceContext.Provider value={{ appearance: defaults }}>
        <EditorContext.Provider value={{ view, open: true, access: "open", data }}>
          <EditorPanel />
        </EditorContext.Provider>
      </AppearanceContext.Provider>
    </LanguageContext.Provider>,
  );
}
const hint = "Jeśli wklejasz adres z przeglądarki, usuń końcowy ukośnik (/).";
describe("widget URL hint", () => {
  it.each(["speedtest", "hbm", "adguard"])("shows it only under the base URL for %s", (type) => {
    show(type);
    const input = screen.getByDisplayValue(values.url);
    const link = screen.getByDisplayValue(main.href);
    const hintNode = screen.getByText(hint);
    expect(input.getAttribute("aria-describedby")).toBe(hintNode.id);
    expect(link.getAttribute("aria-describedby")).toBeNull();
    expect(input.value).toBe(values.url);
    fireEvent.change(input, { target: { value: "https://api.example.test/new/" } });
    expect(input.value).toBe("https://api.example.test/new/");
  });
  it.each(["customapi", "feed", "nintendo"])("omits it for full endpoint widget %s", (type) => {
    show(type);
    expect(screen.queryByText(hint)).toBeNull();
  });
});

describe("Dozzle credentials", () => {
  it("requires both login and password without an anonymous option", () => {
    show("dozzle");
    const login = screen.getByLabelText("Login (wymagany)");
    const password = screen.getByLabelText("Hasło (wymagane)");
    expect(screen.queryByLabelText("Uwierzytelnianie")).toBeNull();
    expect(login.required).toBe(true);
    expect(password.required).toBe(true);
    const form = login.closest("form");
    expect(form.checkValidity()).toBe(false);
    fireEvent.change(login, { target: { value: "reader" } });
    expect(form.checkValidity()).toBe(false);
    fireEvent.change(password, { target: { value: "test-password" } });
    expect(form.checkValidity()).toBe(true);
  });

  it("does not require retyping a saved password", () => {
    show("dozzle", "pl", { ...values, username: "reader", password: "__SPDPAGE_SECRET_0__" });
    const password = screen.getByLabelText("Hasło (wymagane)");
    expect(password.value).toBe("");
    expect(password.placeholder).toMatch(/Zapisane/);
    expect(password.closest("form").checkValidity()).toBe(true);
  });
});

describe("ARR and Seerr field configuration", () => {
  it.each(["seerr", "overseerr", "jellyseerr"])("shows Seerr options for %s", (type) => {
    show(type, "pl", values, null);
    expect(screen.getByText("seerr.pending")).toBeInTheDocument();
    expect(screen.getByText("seerr.processing")).toBeInTheDocument();
    expect(screen.getByText("seerr.issues")).toBeInTheDocument();
  });
  it.each(["sonarr", "lidarr"])("offers missing in %s", (type) => {
    show(type, "pl", values, null);
    expect(screen.getByText(type + ".missing")).toBeInTheDocument();
  });
});
