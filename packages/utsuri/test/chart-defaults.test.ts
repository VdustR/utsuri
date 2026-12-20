import { expect, test } from "bun:test";
import {
  createBarChart,
  createLineChart,
  UTSURI_CHART_MOTION,
  UTSURI_ROLLING_MOTION,
} from "../src/chart-core/index.js";

test("production H1 defaults preserve the encoding of other data shapes", () => {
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
  expect(bars.direct).toBe("stems");
  expect(bars.renderer).toBe(UTSURI_CHART_MOTION);
  expect(createBarChart({ data, orientation: "horizontal" }).direct).toBeUndefined();
  expect(
    createBarChart({ seriesData: data.map((d) => ({ ...d, series: "X" })), mode: "grouped" }).direct,
  ).toBeUndefined();
});
