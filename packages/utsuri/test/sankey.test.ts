import { expect, test } from "bun:test";
import { createChartRuntime } from "@tanstack/charts";
import { createSankeyChart } from "../src/chart-core/index.ts";

test("flow and node readouts use display labels", () => {
  const model = createSankeyChart({
    nodes: [
      { id: "a", label: "Tokyo" },
      { id: "b", label: "Seattle" },
    ],
    links: [{ source: "a", target: "b", value: 44 }],
    unit: " GB",
  });
  const runtime = createChartRuntime();
  const scene = runtime.render(model.definition, { width: 400, height: 220 });
  runtime.destroy();
  expect(new Set(scene.points.map(model.readout))).toEqual(
    new Set(["Seattle: 44 GB", "Tokyo → Seattle: 44 GB", "Tokyo: 44 GB"]),
  );
});
