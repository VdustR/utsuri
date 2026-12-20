import { expect, test } from "bun:test";
import { createLiveSeries, createLineChart, toggleSeries } from "../src/chart-core/index.ts";

test("a paused stream keeps the newest window and stops after its last subscriber leaves", async () => {
  let samples = 0;
  const series = createLiveSeries({
    initialData: [0, 1],
    initialPaused: true,
    intervalMs: 5,
    windowSize: 4,
    nextPoint: (_, index) => {
      samples++;
      return index;
    },
  });
  const read = series.getSnapshot;
  const stop = series.subscribe(() => {});
  let resolve!: () => void;
  const ready = new Promise<void>((done) => {
    resolve = done;
  });
  const detach = series.subscribe((state) => {
    if (state.bufferedCount === 4) resolve();
  });
  stop();
  try {
    await ready;
    expect(read().data).toEqual([0, 1]);
    read().setWindowSize(2);
    expect(read().bufferedCount).toBe(2);
    read().setPaused(false);
    expect(read().data).toEqual([samples, samples + 1]);
    expect(read().bufferedCount).toBe(0);
    read().reset();
    expect(read().data).toEqual([0, 1]);
  } finally {
    detach();
  }
  const count = samples;
  await Bun.sleep(25);
  expect(samples).toBe(count);
});

test("line legends filter by ID and cannot silently overwrite duplicate series", () => {
  const labels = ["Mon", "Tue"];
  const a = { id: "a", label: "A", tone: "accent", values: [1, null] } as const;
  const b = { id: "b", label: "B", tone: "danger", values: [2, 3] } as const;
  const props = { labels, series: [a, b], rollingWindowSize: 2 };
  const hidden = toggleSeries(new Set(), "a");
  expect(createLineChart(props).readout(null)).toBe("Tue · A — · B 3");
  expect(createLineChart(props, hidden).legend?.at(-1)?.label).toBe("B MA(2)");
  expect(createLineChart(props, toggleSeries(hidden, "b")).empty).toBeTruthy();
  expect(() => createLineChart({ labels, series: [a, a] })).toThrow("unique series IDs");
});
