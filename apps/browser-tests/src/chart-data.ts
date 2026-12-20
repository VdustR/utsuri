import type { LineChartProps } from "utsuri";

export const streamOptions = {
  initialData: Array.from({ length: 40 }, (_, i) => i),
  windowSize: 40,
  initialPaused: true,
  intervalMs: 700,
  nextPoint: (_: number | undefined, step: number) => step,
};

export function latency(data: readonly number[]): LineChartProps {
  return {
    labels: data.map((i) => "T" + i),
    unit: " ms",
    rollingWindowSize: 5,
    thresholdBand: { min: 18, max: 24, label: "18–24 ms" },
    series: [
      { id: "p95", label: "p95", tone: "warning", values: data.map((i) => 10 + (i % 7)) },
      { id: "p50", label: "p50", tone: "accent", values: data.map((i) => (i === 1 ? null : 4 + (i % 3))) },
    ],
  };
}

export const bars = [
  { label: "TYO", value: 88 },
  { label: "SJC", value: 44 },
  { label: "FRA", value: -12 },
];
export const spark = [2, 6, 3, 8, 5, 9, 6];
export const dual = bars.map((d) => ({ label: d.label, barValue: d.value, lineValue: d.value / 2 }));
export const positive = bars.slice(0, 2);
export const radar = [{ id: "r", label: "Current", tone: "accent", values: [88, 44, 72] }] as const;
export const waterfall = bars.map((d) => ({ label: d.label, delta: d.value }));
export const scatter = bars.map((d, x) => ({ label: d.label, x, y: d.value }));
export const heat = bars.map((d) => ({ x: d.label, y: "CPU", value: d.value }));
export const tree = positive.map((d) => ({ path: "Nodes/" + d.label, value: d.value }));
export const nodes = positive.map((d) => ({ id: d.label, label: d.label }));
export const links = [{ source: "TYO", target: "SJC", value: 44 }];
