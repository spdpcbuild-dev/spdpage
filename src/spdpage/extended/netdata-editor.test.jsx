// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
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
  fireEvent.change(screen.getByRole("combobox", { name: "Wybierz host" }), { target: { value: "child" } });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "chart.98" } });
  expect(screen.getByText("Metric 98")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Kategoria mierników" })).toBeInTheDocument();
  expect(screen.getByText("Pozostałe metryki · 1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("switch", { name: "Aktualny odczyt" }));
  fireEvent.click(screen.getByRole("switch", { name: "Wykres historyczny" }));
  const saved = JSON.parse(screen.getByTestId("config").textContent);
  expect(JSON.parse(saved.netdataHosts)).toEqual(["@local", "child", "other"]);
  expect(JSON.parse(saved.netdataReadings)).toContain(JSON.stringify(["child", "chart.98"]));
  expect(JSON.parse(saved.netdataCharts)).toEqual([JSON.stringify(["child", "chart.98"])]);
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

it("offers an unmistakable quick RX/TX selector including the host-wide aggregate and interfaces", () => {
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
  const source = screen.getByRole("combobox", { name: "Źródło ruchu / interfejs" });
  expect(source.value).toBe("system.net");
  expect(source).toHaveTextContent("Aktualna łączna prędkość ruchu sieciowego (RX/TX)");
  expect(source).not.toHaveTextContent("Prędkość łącza");
  fireEvent.click(screen.getByRole("switch", { name: "Aktualna prędkość przychodząca i wychodząca" }));
  expect(JSON.parse(JSON.parse(screen.getByTestId("config").textContent).netdataReadings)).toContain(
    JSON.stringify(["@local", "system.net"]),
  );
  fireEvent.change(source, { target: { value: "net.eth0" } });
  fireEvent.click(screen.getByRole("switch", { name: "Wykres prędkości przychodzącej i wychodzącej" }));
  expect(JSON.parse(JSON.parse(screen.getByTestId("config").textContent).netdataCharts)).toEqual([
    JSON.stringify(["@local", "net.eth0"]),
  ]);
});
