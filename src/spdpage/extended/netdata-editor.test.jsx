// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { LanguageContext } from "../text";
import NetdataEditor from "./netdata-editor";
const { useNetdata } = vi.hoisted(() => ({ useNetdata: vi.fn() }));
vi.mock("./netdata-client", () => ({ useNetdata }));
const nodes = [
  { id: "@local", name: "Parent", state: "online" },
  { id: "child", name: "Child", state: "offline" },
  { id: "other", name: "Other", state: "online" },
];
const metrics = Array.from({ length: 99 }, (_, i) => ({
  id: `chart.${i}`,
  title: `Metric ${i}`,
  units: "%",
  dimensions: ["one"],
}));
metrics.push(
  { id: "system.cpu", context: "system.cpu", title: "CPU usage", units: "%" },
  { id: "system.ram", context: "system.ram", title: "RAM usage", units: "MiB" },
);
useNetdata.mockImplementation((widget, mode) => ({ data: mode === "hosts" ? nodes : metrics }));
function TestEditor() {
  const [values, setValues] = useState({});
  return (
    <LanguageContext.Provider value="pl">
      <NetdataEditor
        identity={{ service_group: "Main", service_name: "Netdata" }}
        values={values}
        set={(key, value) => setValues((old) => ({ ...old, [key]: value }))}
      />
      <pre data-testid="config">{JSON.stringify(values)}</pre>
    </LanguageContext.Provider>
  );
}
it("multiselects hosts, accesses any metric by search and independent reading/chart switches", () => {
  render(<TestEditor />);
  fireEvent.click(screen.getByRole("switch", { name: "Child · Offline" }));
  fireEvent.click(screen.getByRole("switch", { name: "Other · Online" }));
  expect(screen.getByTestId("config").textContent).toContain("child");
  expect(screen.getByTestId("config").textContent).toContain("other");
  fireEvent.change(screen.getByRole("combobox", { name: "Przeglądaj katalog hosta" }), { target: { value: "child" } });
  expect(screen.queryByText("Metric 98")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("switch", { name: /Pokaż pełny katalog/ }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "chart.98" } });
  expect(screen.getByText("Metric 98")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Kategoria mierników" })).toBeInTheDocument();
  expect(screen.getByText("Pozostałe metryki · 1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("switch", { name: "Aktualny odczyt" }));
  fireEvent.click(screen.getByRole("switch", { name: "Wykres historyczny" }));
  const saved = JSON.parse(screen.getByTestId("config").textContent);
  expect(JSON.parse(saved.netdataHosts)).toEqual(["@local", "child", "other"]);
  expect(JSON.parse(saved.netdataReadings)).toContain("chart.98");
  expect(JSON.parse(saved.netdataCharts)).toEqual(["chart.98"]);
});

it("filters by semantic category and shows friendly names while keeping metric IDs", () => {
  render(<TestEditor />);
  fireEvent.change(screen.getByRole("combobox", { name: "Kategoria mierników" }), { target: { value: "memory" } });
  expect(screen.getByText("Wykorzystanie pamięci RAM")).toBeInTheDocument();
  expect(screen.queryByText("Wykorzystanie procesora")).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "system.ram" } });
  expect(screen.getByText("Wykorzystanie pamięci RAM")).toBeInTheDocument();
  expect(screen.getByText("Wykorzystanie pamięci RAM")).toHaveAttribute("title", "system.ram");
});

it("shows host-wide and per-interface RX/TX in the regular network category", () => {
  const net = [
    {
      id: "net.eth0",
      context: "net.net",
      title: "Interface bandwidth",
      family: "eth0",
      units: "kilobits/s",
      dimensions: ["received", "sent"],
    },
    {
      id: "system.net",
      context: "system.net",
      title: "Physical Network Interfaces Aggregated Bandwidth",
      units: "kilobits/s",
      dimensions: ["received", "sent"],
    },
    { id: "net.speed_eth0", context: "net.speed", title: "Link negotiated speed", units: "kilobits/s" },
  ];
  useNetdata.mockImplementation((_widget, mode) => ({ data: mode === "hosts" ? nodes : net }));
  render(<TestEditor />);
  fireEvent.change(screen.getByRole("combobox", { name: "Kategoria mierników" }), { target: { value: "network" } });
  const aggregate = screen
    .getByText("Aktualna łączna prędkość ruchu sieciowego (RX/TX)")
    .closest(".sp-netdata-metric-option");
  expect(aggregate).toBeTruthy();
  expect(screen.queryByText("Link negotiated speed")).toBeNull();
  fireEvent.click(within(aggregate).getByRole("switch", { name: "Aktualny odczyt" }));
  expect(JSON.parse(JSON.parse(screen.getByTestId("config").textContent).netdataReadings)).toContain("system.net");
  const perInterface = screen.getByText(/eth0/).closest(".sp-netdata-metric-option");
  fireEvent.click(within(perInterface).getByRole("switch", { name: "Wykres historyczny" }));
  expect(JSON.parse(JSON.parse(screen.getByTestId("config").textContent).netdataCharts)).toEqual(["net.eth0"]);
});

it("inherits shared checkboxes after switching catalog or adding a new host", () => {
  useNetdata.mockImplementation((_widget, mode) => ({ data: mode === "hosts" ? nodes : metrics }));
  render(<TestEditor />);
  const cpu = screen.getByText("Wykorzystanie procesora").closest(".sp-netdata-metric-option");
  fireEvent.click(within(cpu).getByRole("switch", { name: "Wykres historyczny" }));
  fireEvent.click(screen.getByRole("switch", { name: "Other · Online" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Przeglądaj katalog hosta" }), { target: { value: "other" } });
  const inherited = screen.getByText("Wykorzystanie procesora").closest(".sp-netdata-metric-option");
  expect(within(inherited).getByRole("switch", { name: "Aktualny odczyt" })).toHaveAttribute("aria-checked", "true");
  expect(within(inherited).getByRole("switch", { name: "Wykres historyczny" })).toHaveAttribute("aria-checked", "true");
  expect(JSON.parse(JSON.parse(screen.getByTestId("config").textContent).netdataCharts)).toEqual(["system.cpu"]);
});
