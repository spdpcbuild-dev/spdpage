// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import NetdataAgentEditor from "./netdata-agent-editor";

it("edits only saved agent addresses, warns about malformed inputs and refreshes the stored inventory", () => {
  const set = vi.fn(),
    refresh = vi.fn();
  const { rerender } = render(<NetdataAgentEditor locale="pl" value="" set={set} refresh={refresh} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Dodatkowe agenty Netdata" }), {
    target: { value: "PC = http://192.168.1.25:19999" },
  });
  expect(set).toHaveBeenLastCalledWith("netdataAgents", "PC = http://192.168.1.25:19999");
  rerender(<NetdataAgentEditor locale="pl" value="bad" set={set} refresh={refresh} />);
  expect(screen.getByText(/Nieprawidłowy lub powtórzony/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Odśwież hosty po zapisaniu" }));
  expect(refresh).toHaveBeenCalledOnce();
});
