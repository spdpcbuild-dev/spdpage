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
function TestEditor({ initial = {} }) {
  const [values, setValues] = useState(initial);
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
it("discovers only the local catalog and exposes independent reading/chart switches", () => {
  useNetdata.mockClear();
  render(<TestEditor initial={{ netdataHosts: '["child"]', netdataAgents: "Other = http://192.168.10.2:19999" }} />);
  expect(screen.queryByRole("switch", { name: "Child · Offline" })).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: "Przeglądaj katalog hosta" })).not.toBeInTheDocument();
  expect(screen.queryByText("Dodatkowe agenty Netdata")).not.toBeInTheDocument();
  expect(useNetdata.mock.calls.every((call) => call[1] === "catalog" && call[2].host === "@local")).toBe(true);
  expect(screen.queryByText("Metric 98")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("switch", { name: /Pokaż pełny katalog/ }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "chart.98" } });
  expect(screen.getByText("Metric 98")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Kategoria mierników" })).toBeInTheDocument();
  expect(screen.getByText("Pozostałe metryki · 1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("switch", { name: "Aktualny odczyt" }));
  fireEvent.click(screen.getByRole("switch", { name: "Wykres historyczny" }));
  const saved = JSON.parse(screen.getByTestId("config").textContent);
  expect(JSON.parse(saved.netdataHosts)).toEqual(["child"]); // backwards-compatible, ignored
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

it("retains legacy host-scoped metric ids in the local catalog", () => {
  useNetdata.mockImplementation(() => ({ data: metrics }));
  render(
    <TestEditor
      initial={{
        netdataHosts: '["other"]',
        netdataReadings: JSON.stringify([JSON.stringify(["other", "system.cpu"])]),
      }}
    />,
  );
  const cpu = screen.getByText("Wykorzystanie procesora").closest(".sp-netdata-metric-option");
  expect(within(cpu).getByRole("switch", { name: "Aktualny odczyt" })).toHaveAttribute("aria-checked", "true");
  fireEvent.click(within(cpu).getByRole("switch", { name: "Wykres historyczny" }));
  expect(JSON.parse(JSON.parse(screen.getByTestId("config").textContent).netdataCharts)).toEqual(["system.cpu"]);
});
