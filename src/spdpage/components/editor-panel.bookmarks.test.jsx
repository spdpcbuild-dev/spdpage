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
function show(type, language = "pl", configured = values) {
  const view = {
    page: "service",
    entry: { name: "Service", path: [0, 0], main, widget: { type, values: configured, fields: undefined, extra: "" } },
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


describe("Dozzle authentication", () => {
  it("requires both credentials in login mode and permits anonymous mode", () => {
    show("dozzle", "pl", { ...values, authMode: "simple" });
    const mode = screen.getByLabelText("Uwierzytelnianie");
    const login = screen.getByLabelText("Login (wymagany)");
    const password = screen.getByLabelText("Hasło (wymagane)");
    expect(mode.value).toBe("simple");
    expect(login.required).toBe(true);
    expect(password.required).toBe(true);
    const form = mode.closest("form");
    expect(form.checkValidity()).toBe(false);
    fireEvent.change(login, { target: { value: "reader" } });
    expect(form.checkValidity()).toBe(false);
    fireEvent.change(password, { target: { value: "test-password" } });
    expect(form.checkValidity()).toBe(true);

    fireEvent.change(mode, { target: { value: "none" } });
    expect(screen.queryByLabelText("Login (wymagany)")).toBeNull();
    expect(screen.queryByLabelText("Hasło (wymagane)")).toBeNull();
    expect(form.checkValidity()).toBe(true);
    fireEvent.change(mode, { target: { value: "simple" } });
    expect(screen.getByLabelText("Login (wymagany)").value).toBe("");
    expect(screen.getByLabelText("Hasło (wymagane)").value).toBe("");
    expect(form.checkValidity()).toBe(false);
  });

  it("retains a saved password marker and infers login mode from legacy configuration", () => {
    show("dozzle", "pl", { ...values, username: "reader", password: "__SPDPAGE_SECRET_0__" });
    expect(screen.getByLabelText("Uwierzytelnianie").value).toBe("simple");
    const password = screen.getByLabelText("Hasło (wymagane)");
    expect(password.value).toBe("");
    expect(password.placeholder).toMatch(/Zapisane/);
    expect(password.closest("form").checkValidity()).toBe(true);
  });

  it("preserves existing configurations without login", () => {
    show("dozzle");
    expect(screen.getByLabelText("Uwierzytelnianie").value).toBe("none");
    expect(screen.queryByLabelText("Login (wymagany)")).toBeNull();
  });
});
