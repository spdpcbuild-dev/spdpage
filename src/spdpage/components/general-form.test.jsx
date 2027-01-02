// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";

import GeneralForm from "./general-form";

const labels = {
  en: ["Section display", "Collapsible – with switch panel", "Collapsible – without switch panel", "Always expanded"],
  pl: [
    "Wyświetlanie Sekcji",
    "Zwijane – z panelem przełączników",
    "Zwijane – bez panelu przełączników",
    "Zawsze rozwinięte",
  ],
  de: [
    "Abschnittsanzeige",
    "Einklappbar – mit Schalterleiste",
    "Einklappbar – ohne Schalterleiste",
    "Immer ausgeklappt",
  ],
  es: [
    "Visualización de secciones",
    "Plegables – con panel de interruptores",
    "Plegables – sin panel de interruptores",
    "Siempre desplegadas",
  ],
  fr: [
    "Affichage des sections",
    "Repliables – avec panneau de commutateurs",
    "Repliables – sans panneau de commutateurs",
    "Toujours dépliées",
  ],
  it: [
    "Visualizzazione delle sezioni",
    "Comprimibili – con pannello degli interruttori",
    "Comprimibili – senza pannello degli interruttori",
    "Sempre espanse",
  ],
};

describe("Page settings: section display", () => {
  it.each(Object.entries(labels))("has exactly three localised choices in %s", (language, [label, ...options]) => {
    render(
      <LanguageContext.Provider value={language}>
        <EditorContext.Provider value={{ data: { general: { sectionDisplay: "headers" } }, busy: false }}>
          <GeneralForm />
        </EditorContext.Provider>
      </LanguageContext.Provider>,
    );
    const select = screen.getByRole("combobox", { name: label });
    expect(select).toHaveValue("headers");
    expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(options);
  });

  it("saves the mode via the page settings action and can discard unsaved changes", async () => {
    const run = vi.fn(async () => ({ general: { sectionDisplay: "expanded" }, lastChange: "saved" }));
    render(
      <LanguageContext.Provider value="pl">
        <EditorContext.Provider value={{ data: { general: { sectionDisplay: "switches" } }, run, busy: false }}>
          <GeneralForm />
        </EditorContext.Provider>
      </LanguageContext.Provider>,
    );
    const select = screen.getByRole("combobox", { name: "Wyświetlanie Sekcji" });
    fireEvent.change(select, { target: { value: "headers" } });
    expect(select).toHaveValue("headers");
    fireEvent.click(screen.getByRole("button", { name: "Cofnij" }));
    expect(select).toHaveValue("switches");
    expect(run).not.toHaveBeenCalled();
    fireEvent.change(select, { target: { value: "expanded" } });
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));
    await waitFor(() =>
      expect(run).toHaveBeenCalledWith(
        expect.objectContaining({ action: "general", values: expect.objectContaining({ sectionDisplay: "expanded" }) }),
      ),
    );
    expect(select).toHaveValue("expanded");
  });
});
