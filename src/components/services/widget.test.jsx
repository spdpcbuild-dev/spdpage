// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("components/errorboundry", () => ({
  default: function ErrorBoundaryMock({ children }) {
    return <>{children}</>;
  },
}));

vi.mock("spdpage/extended", () => ({
  default: () => <div data-testid="specialized" />,
  plainWidget: (widget) => widget,
}));
vi.mock("spdpage/extended/metric-view", () => ({
  default: () => <div data-testid="metric-history" />,
}));

vi.mock("widgets/components", () => ({
  default: {
    truenas: () => <div data-testid="compact-truenas" />,
    qnap: () => <div data-testid="compact-qnap" />,
    mock: function MockWidget({ service }) {
      return (
        <div data-testid="mock-service-widget">
          {service.name}:{service.widget?.type}
        </div>
      );
    },
  },
}));

import Widget from "./widget";

describe("components/services/widget", () => {
  it("renders the mapped widget component and passes merged service.widget", () => {
    render(<Widget widget={{ type: "mock" }} service={{ name: "Svc" }} />);

    expect(screen.getByTestId("mock-service-widget")).toHaveTextContent("Svc:mock");
  });

  it("renders TrueNAS specialized details and charts together, keeping the compact data", () => {
    render(<Widget widget={{ type: "truenas", extended: true }} service={{ name: "NAS" }} />);
    expect(screen.getByTestId("compact-truenas")).toBeTruthy();
    expect(screen.getByTestId("specialized")).toBeTruthy();
    expect(screen.getByTestId("metric-history")).toBeTruthy();
  });

  it("renders just the compact tile when charts are all disabled on a metric-only widget", () => {
    render(<Widget widget={{ type: "qnap", extended: true, metricHistory: "none" }} service={{ name: "NAS" }} />);
    expect(screen.getByTestId("compact-qnap")).toBeTruthy();
    expect(screen.queryByTestId("specialized")).toBeNull();
    expect(screen.queryByTestId("metric-history")).toBeNull();
  });

  it("renders a missing widget message when the type is unknown", () => {
    render(<Widget widget={{ type: "nope" }} service={{ name: "Svc" }} />);

    expect(screen.getByText("widget.missing_type")).toBeInTheDocument();
  });
});
