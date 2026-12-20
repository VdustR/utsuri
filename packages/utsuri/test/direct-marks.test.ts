import { expect, test } from "bun:test";
import { barY, createChartScene, defineChart, lineY, renderChartSvg } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scalePoint } from "@tanstack/charts/scales/point";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { endLabels, sampleDots, stemTips } from "../src/chart-core/direct-marks";

test("dense stems keep every data point but thin the labels at narrow widths", () => {
  const rows = Array.from({ length: 16 }, (_, i) => ({ label: String(i), value: i % 5 ? 3865 + i : -3520 }));
  const chart = defineChart({
    scales: { x: { scale: scaleBand }, y: { scale: scaleLinear } },
    marks: [barY(rows, { x: "label", y: "value" }), ...stemTips(rows)],
  });
  for (const width of [240, 1200]) {
    const scene = createChartScene(chart, { width, height: 180 });
    expect(scene.points).toHaveLength(rows.length);
    const values = renderChartSvg(scene, { ariaLabel: "Chart" }).match(/font-weight="650"/g) ?? [];
    expect(values.length).toBeGreaterThan(0);
    if (width === 240) expect(values.length).toBeLessThan(8);
    else expect(values.length).toBe(rows.length);
  }
});

test("close end values remain readable without adding focus stops", () => {
  const ends = [
    { id: "a", label: "D", value: 4.01 },
    { id: "b", label: "D", value: 4 },
  ];
  const chart = defineChart({
    scales: { x: { scale: scalePoint }, y: { scale: scaleLinear([0, 10], [0, 1]) } },
    marks: [lineY(ends, { x: "label", y: "value", z: "id" }), endLabels(ends)],
  });
  const scene = createChartScene(chart, { width: 260, height: 160 });
  expect(scene.points).toHaveLength(2);
  const tags =
    renderChartSvg(scene, { ariaLabel: "Chart" }).match(/<text [^>]*font-weight="650"[^>]*>/g) ?? [];
  const positions = tags.map((tag) => Number(tag.match(/ y="([^"]+)"/)?.[1]));
  expect(positions).toHaveLength(2);
  expect(Math.abs(positions[0]! - positions[1]!)).toBeGreaterThanOrEqual(15);
});

test("dense lines retain every keyboard target when intermediate dots are omitted", () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ label: String(i), value: i }));
  const chart = defineChart({
    scales: { x: { scale: scalePoint }, y: { scale: scaleLinear } },
    marks: [lineY(rows, { x: "label", y: "value" }), sampleDots(rows, "test", "black")],
  });
  for (const width of [240, 900]) {
    const scene = createChartScene(chart, { width, height: 180 });
    expect(scene.points).toHaveLength(rows.length);
    const dots =
      renderChartSvg(scene, { ariaLabel: "Chart" }).match(/<circle data-ts-key="samples-test:/g) ?? [];
    expect(dots).toHaveLength(width === 240 ? 2 : rows.length);
  }
});
