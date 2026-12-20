import { createMark, dot, text } from "@tanstack/charts";
import { decorative } from "@tanstack/charts/mark/decorative";

const compactFormat = (locale: string) =>
  new Intl.NumberFormat(locale, { notation: "compact", maximumSignificantDigits: 4 });
type Sample = { label: string; value: number };
type End = Sample & { id: string };

export function sampleDots(
  rows: readonly { label: string; value: number | null }[],
  id: string,
  stroke: string,
) {
  return decorative(
    createMark<Sample, string, number>(
      (context) => ({
        id: "samples-" + id,
        channels: {},
        resolveLayout({ chart }) {
          const dense = chart.width < (rows.length - 1) * 9;
          const samples = rows.filter(
            (row, i): row is Sample =>
              row.value !== null && (!dense || rows[i - 1]?.value == null || rows[i + 1]?.value == null),
          );
          return dot(samples, {
            id: "samples-" + id,
            x: "label",
            y: "value",
            key: "label",
            r: 2.6,
            fill: "var(--ut-canvas)",
            stroke,
            strokeWidth: 1.4,
          }).initialize(context);
        },
      }),
      false,
    ),
  );
}

export function endLabels(ends: readonly End[], locale = "en-US") {
  const compact = compactFormat(locale);
  return decorative(
    createMark<End, string, number>(
      (context) => ({
        id: "end-labels",
        channels: {},
        resolveLayout({ chart, scales }) {
          const gap = 16;
          const bottom = chart.y + chart.height;
          const sorted = ends
            .map((row) => ({ ...row, y: scales.y!.map(row.value) }))
            .filter((row) => row.y >= chart.y && row.y <= bottom)
            .sort((a, b) => a.y - b.y)
            .slice(0, Math.floor(chart.height / gap) + 1);
          let next = chart.y;
          const labels = sorted.map((row, i) => {
            const y = Math.min(Math.max(row.y, next), bottom - (sorted.length - i - 1) * gap);
            next = y + gap;
            return { ...row, shift: y - row.y };
          });
          return text(labels, {
            id: "end-labels",
            key: "id",
            x: "label",
            y: "value",
            anchor: "start",
            text: (row) => compact.format(row.value),
            dx: 7,
            dy: (row) => row.shift,
            fontWeight: 650,
          }).initialize(context);
        },
      }),
      false,
    ),
  );
}

export function stemTips(rows: readonly Sample[], locale = "en-US") {
  const compact = compactFormat(locale);
  const tips = dot(rows, {
    id: "tips",
    x: (row) => row.label,
    y: (row) => row.value,
    r: 4,
    key: (row) => row.label,
    motion: false,
    fill: "var(--ut-text)",
    stroke: "var(--ut-canvas)",
    strokeWidth: 1,
  });
  const labels = createMark<Sample, string, number>(
    (context) => ({
      id: "load-label",
      channels: {},
      resolveLayout({ chart, scales }) {
        const left = chart.x;
        const right = left + chart.width;
        const placed: { right: number; y: number }[] = [];
        const visible = [];
        const values = rows.map((row) => compact.format(row.value));
        const maxHalf = values.reduce((max, value) => Math.max(max, value.length), 0) * 3.5 + 2;
        for (const [i, row] of rows.entries()) {
          const x = scales.x!.map(row.label);
          const value = values[i]!;
          const half = value.length * 3.5 + 2;
          const y = scales.y!.map(row.value) + (row.value < 0 ? 11 : -11);
          if (x - half < left - 3 || x + half > right + 3) continue;
          while (placed.length && placed[0]!.right < x - maxHalf) placed.shift();
          if (placed.some((box) => x - half < box.right && Math.abs(y - box.y) < 16)) continue;
          visible.push({ ...row, formatted: value });
          placed.push({ right: x + half + 3, y });
        }
        return text(visible, {
          id: "load-label",
          x: "label",
          y: "value",
          text: "formatted",
          key: "label",
          dy: (row) => (row.value < 0 ? 11 : -11),
          fontWeight: 650,
        }).initialize(context);
      },
    }),
    false,
  );
  return [decorative(tips), decorative(labels)];
}
