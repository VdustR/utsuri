import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createBarChart,
  createLineChart,
  UTSURI_CHART_MOTION,
  UTSURI_ROLLING_MOTION,
} from "../src/chart-core/index.js";
import { ChartStreamBar, MetricTile } from "../src/charts.tsx";

test("production chart defaults draw filled vertical bars and offer opt-in stems", () => {
  const data = [
    { label: "A", value: 1 },
    { label: "B", value: 2 },
  ];
  const line = createLineChart({
    labels: ["A", "B"],
    series: [{ id: "r", label: "Rate", tone: "accent", values: [1, 2] }],
  });
  expect(line.direct).toBe("line");
  expect(line.renderer).toBe(UTSURI_ROLLING_MOTION);

  const bars = createBarChart({ data });
  expect(bars.direct).toBeUndefined();
  expect(bars.renderer).toBe(UTSURI_CHART_MOTION);

  const stems = createBarChart({ data, variant: "stem" });
  expect(stems.direct).toBe("stems");
  expect(stems.renderer).toBe(UTSURI_CHART_MOTION);

  expect(createBarChart({ data, orientation: "horizontal" }).direct).toBeUndefined();
  expect(createBarChart({ data, orientation: "horizontal", variant: "stem" }).direct).toBeUndefined();
  expect(
    createBarChart({ seriesData: data.map((d) => ({ ...d, series: "X" })), mode: "grouped", variant: "stem" })
      .direct,
  ).toBeUndefined();
  expect(
    createBarChart({ seriesData: data.map((d) => ({ ...d, series: "X" })), mode: "stacked" }).direct,
  ).toBeUndefined();
});

test("MetricTile supports lower-is-better polarity and explicit deltaTone overrides", () => {
  const improvingLatency = renderToStaticMarkup(
    createElement(MetricTile, {
      label: "p95 Latency",
      value: 12.4,
      decimals: 1,
      delta: -1.8,
      trendPolarity: "lower-is-better",
    }),
  );
  expect(improvingLatency).toContain('data-tone="success"');

  const regressingLatency = renderToStaticMarkup(
    createElement(MetricTile, {
      label: "p95 Latency",
      value: 18.2,
      decimals: 1,
      delta: 2.4,
      trendPolarity: "lower-is-better",
    }),
  );
  expect(regressingLatency).toContain('data-tone="danger"');

  const accentOverride = renderToStaticMarkup(
    createElement(MetricTile, {
      label: "Latency",
      value: 12.4,
      delta: -1.8,
      deltaTone: "accent",
    }),
  );
  expect(accentOverride).toContain('data-tone="accent"');

  const neutralOverride = renderToStaticMarkup(
    createElement(MetricTile, {
      label: "Latency",
      value: 12.4,
      delta: -1.8,
      deltaTone: "neutral",
    }),
  );
  expect(neutralOverride).not.toContain("data-tone=");
});

test("ChartStreamBar renders a single toggle CTA across live, paused, and buffered states", () => {
  const live = renderToStaticMarkup(
    createElement(ChartStreamBar, {
      paused: false,
      bufferedCount: 0,
      onTogglePause: () => {},
      onJumpToLive: () => {},
    }),
  );
  expect(live.match(/<button\b/g)).toHaveLength(1);
  expect(live).toContain("<span>Pause</span>");

  const pausedEmpty = renderToStaticMarkup(
    createElement(ChartStreamBar, {
      paused: true,
      bufferedCount: 0,
      onTogglePause: () => {},
      onJumpToLive: () => {},
    }),
  );
  expect(pausedEmpty.match(/<button\b/g)).toHaveLength(1);
  expect(pausedEmpty).toContain("<span>Resume</span>");

  const pausedBuffered = renderToStaticMarkup(
    createElement(ChartStreamBar, {
      paused: true,
      bufferedCount: 3,
      onTogglePause: () => {},
      onJumpToLive: () => {},
    }),
  );
  expect(pausedBuffered.match(/<button\b/g)).toHaveLength(1);
  expect(pausedBuffered).toContain("Jump to Live (+3)");
  expect(pausedBuffered).not.toContain("<span>Resume</span>");
});
