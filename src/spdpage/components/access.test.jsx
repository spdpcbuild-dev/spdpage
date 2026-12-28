// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import Access from "./access";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "en" } }) }));
afterEach(cleanup);

it("asks for the locally held setup code only on first use and submits it once", async () => {
  const enterPassword = vi.fn().mockResolvedValue("ok");
  render(
    <AppearanceContext.Provider value={{ access: "setup", enterPassword }}>
      <Access />
    </AppearanceContext.Provider>,
  );
  expect(screen.getByText("docker exec spdpage cat /app/config/spdpage/setup-code")).toBeTruthy();
  const code = screen.getByLabelText("One-time setup code");
  fireEvent.change(code, { target: { value: "a".repeat(48) } });
  fireEvent.change(screen.getByLabelText("Edit password"), { target: { value: "long enough" } });
  fireEvent.click(screen.getByRole("button", { name: "Set password" }));
  await waitFor(() => expect(enterPassword).toHaveBeenCalledWith("long enough", true, "a".repeat(48)));
  await waitFor(() => expect(code.value).toBe(""));
});

it("keeps the existing password unlock flow free of a setup code", async () => {
  const enterPassword = vi.fn().mockResolvedValue("ok");
  render(
    <AppearanceContext.Provider value={{ access: "locked", enterPassword }}>
      <Access />
    </AppearanceContext.Provider>,
  );
  expect(screen.queryByLabelText("One-time setup code")).toBeNull();
  fireEvent.change(screen.getByLabelText("Edit password"), { target: { value: "old password" } });
  fireEvent.click(screen.getByRole("button", { name: "Unlock" }));
  await waitFor(() => expect(enterPassword).toHaveBeenCalledWith("old password", false, undefined));
});
