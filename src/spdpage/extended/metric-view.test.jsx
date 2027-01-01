// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { expect, it } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

import { MetricHistoryProvider, readingsFrom } from "./metric-context";
import { metricFields } from "./metric-history";
import MetricHistory from "./metric-view";

it("observes only explicitly allowed Block props, even for filtered fields and fragments", () => {
  const values = readingsFrom(
    <>
      <Block label="docker.cpu" value="10 %" highlightValue={10} />
      <Block label="docker.mem" value="2,5 GB" />
      <Block label="docker.rx" value={0} />
      <Block label="docker.tx" value="missing" highlightValue={999} metricRaw={null} />
      <div label="docker.tx" value={1000} />
      <Block label="docker.password" value={123} />
    </>,
    metricFields.docker,
    Block,
  );
  expect(values).toEqual({ "docker.cpu": 10, "docker.mem": null, "docker.rx": 0, "docker.tx": null });
});

function Example({ reading, fail, option = "docker.cpu,docker.mem" }) {
  const widget = { type: "docker", fields: ["mem"], metricHistory: option };
  return (
    <MetricHistoryProvider widget={widget}>
      <Container service={{ widget }} error={fail}>
        <Block label="docker.cpu" value="ignored localized value" highlightValue={reading} />
        <Block label="docker.mem" value={200} />
      </Container>
      <MetricHistory widget={widget} />
    </MetricHistoryProvider>
  );
}

it("keeps a separate session series for a chart even when its compact field is hidden, and resets disabled metrics", () => {
  const { container, rerender } = renderWithProviders(<Example reading={0} />, { settings: { hideErrors: true } });
  const chart = (id) => container.querySelector(`[data-metric-history="${id}"]`);
  const points = (id) => chart(id).querySelectorAll("circle").length;
  expect(screen.queryByText("ignored localized value")).toBeNull();
  expect(points("docker.cpu")).toBe(1);
  rerender(<Example reading={10} />);
  expect(points("docker.cpu")).toBe(2);
  expect(points("docker.mem")).toBe(1);
  rerender(<Example reading={10} fail="offline" />);
  expect(chart("docker.cpu").textContent).toContain("No numeric reading is currently available.");
  rerender(<Example reading={20} />);
  expect(chart("docker.cpu").querySelectorAll("path")[1].getAttribute("d").match(/M/g)).toHaveLength(2);
  rerender(<Example reading={30} option="docker.mem" />);
  expect(chart("docker.cpu")).toBeNull();
  rerender(<Example reading={40} />);
  expect(points("docker.cpu")).toBe(1);
  expect(points("docker.mem")).toBe(2);
});
