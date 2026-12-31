import { international } from "../international.js";

const english = international("en-US");
import {
  areaY,
  barX,
  barY,
  cell,
  crosshair,
  defineChart,
  dot,
  group,
  lineY,
  link,
  rect,
  rollingWindow,
  ruleY,
  stack,
  text,
  waterfall,
  whenFocused,
  type ChartPoint,
  type ChartTheme,
  type DomChartDefinition,
} from "@tanstack/charts";
import { motion } from "@tanstack/charts/motion";
import {
  angleGrid,
  pie,
  polar,
  radialArc,
  radialArea,
  radialBarAngle,
  radialDot,
  radialGrid,
  radialLine,
} from "@tanstack/charts/polar";
import { treemap } from "@tanstack/charts/hierarchy/treemap";
import {
  sankeyDiagram,
  type SankeyLink as TanStackSankeyLink,
  type SankeyNode as TanStackSankeyNode,
} from "@tanstack/charts/network/sankey";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { decorative } from "@tanstack/charts/mark/decorative";
import { endLabels, sampleDots, stemTips } from "./direct-marks.js";
import { tooltip } from "@tanstack/charts/tooltip";

export type ChartTone = "accent" | "success" | "warning" | "danger" | "purple" | "cyan" | "orange" | "indigo";

const TONE_VAR: Record<ChartTone, string> = {
  accent: "var(--ut-chart-1, var(--ut-accent))",
  success: "var(--ut-chart-2, var(--ut-success))",
  warning: "var(--ut-chart-3, var(--ut-warning))",
  purple: "var(--ut-chart-4, var(--ut-accent))",
  danger: "var(--ut-chart-5, var(--ut-danger))",
  cyan: "var(--ut-chart-6, var(--ut-accent))",
  orange: "var(--ut-chart-7, var(--ut-warning))",
  indigo: "var(--ut-chart-8, var(--ut-accent))",
};

const PALETTE_TOKENS = [
  "var(--ut-chart-1, var(--ut-accent))",
  "var(--ut-chart-2, var(--ut-success))",
  "var(--ut-chart-3, var(--ut-warning))",
  "var(--ut-chart-4, var(--ut-accent))",
  "var(--ut-chart-5, var(--ut-danger))",
  "var(--ut-chart-6, var(--ut-accent))",
  "var(--ut-chart-7, var(--ut-warning))",
  "var(--ut-chart-8, var(--ut-accent))",
] as const;

export const UTSURI_CHART_MOTION = motion({
  transition: { type: "spring", stiffness: 210, damping: 24, mass: 1 },
  initial: false,
  respectReducedMotion: true,
});

export const UTSURI_ROLLING_MOTION = motion({
  transition: { type: "tween", duration: 260 },
  initial: false,
  respectReducedMotion: true,
});

export const UTSURI_CHART_THEME: ChartTheme = {
  foreground: "var(--ut-text)",
  muted: "var(--ut-text-subtle)",
  grid: "var(--ut-border)",
  background: "var(--ut-canvas)",
  palette: PALETTE_TOKENS,
  focusRing: {
    radius: 5,
    fill: "var(--ut-canvas)",
    strokeWidth: 2,
  },
};

function toneColor(tone?: ChartTone, index = 0): string {
  if (tone) return TONE_VAR[tone];
  return PALETTE_TOKENS[index % PALETTE_TOKENS.length] ?? PALETTE_TOKENS[0];
}

export * from "./direct-marks.js";
export * from "./live.js";

export interface LegendItem {
  label: string;
  color?: string;
  tone?: ChartTone;
  square?: boolean;
  seriesId?: string;
  hidden?: boolean;
}

export type Focus = ChartPoint<any, any, any> | null;

export interface ChartModel {
  ariaLabel: string;
  height: number;
  definition: DomChartDefinition<any, any, any>;
  renderer?: typeof UTSURI_CHART_MOTION;
  direct?: "line" | "stems";
  labelBackdrop?: boolean;
  title?: string;
  legend?: LegendItem[];
  empty?: string;
  readout: (focused: Focus) => string;
  center?: (focused: Focus) => { value: string; label: string };
}

export function toggleSeries(hidden: ReadonlySet<string>, id: string) {
  const next = new Set(hidden);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export interface MetricTileProps {
  reserveValue?: number;
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  delta?: number;
  deltaSuffix?: string;
  deltaTone?: "accent" | "success" | "warning" | "danger" | "neutral";
  trendPolarity?: "higher-is-better" | "lower-is-better";
  sparkline?: readonly number[];
  sparklineVariant?: "line" | "area" | "bar";
  tone?: ChartTone;
  trendFlash?: boolean;
}

export interface SparklineProps {
  data: readonly number[];
  width?: number;
  height?: number;
  tone?: ChartTone;
  variant?: "line" | "area" | "bar";
  "aria-label"?: string;
}

export function createSparkline(
  {
    data,
    width = 120,
    height = 34,
    tone = "accent",
    variant = "line",
    "aria-label": customLabel,
  }: SparklineProps,
  intl = english,
) {
  const ariaLabel = customLabel ?? intl.text("sparkline");
  const rows = data.map((value, index) => ({ index, value }));

  const color = toneColor(tone);
  const marks =
    variant === "bar"
      ? [
          barY(rows, {
            x: (d) => String(d.index),
            y: "value",
            fill: color,
            radius: 2,
          }),
        ]
      : variant === "area"
        ? [
            areaY(rows, {
              x: "index",
              y: "value",
              fill: color,
              fillOpacity: 0.2,
            }),
            lineY(rows, {
              x: "index",
              y: "value",
              stroke: color,
              strokeWidth: 2,
              lineCap: "round",
              lineJoin: "round",
            }),
          ]
        : [
            lineY(rows, {
              x: "index",
              y: "value",
              stroke: color,
              strokeWidth: 2,
              lineCap: "round",
              lineJoin: "round",
            }),
          ];

  const definition = defineChart({
    theme: { ...UTSURI_CHART_THEME, background: "transparent" },
    margin: { top: 3, right: 3, bottom: 3, left: 3 },
    pointer: false,
    keyboard: false,
    tooltip: false,
    scales: {
      x: {
        scale: variant === "bar" ? scaleBand : scaleLinear,
        axis: false,
        grid: false,
      },
      y: {
        scale: scaleLinear,
        axis: false,
        grid: false,
      },
    },
    marks,
  }) as DomChartDefinition<any, any, any>;

  return { definition, height, ariaLabel, width, visible: data.length >= 2 };
}

export interface BarDatum {
  label: string;
  value: number;
  tone?: ChartTone;
}

export interface BarSeriesDatum {
  label: string;
  series: string;
  value: number;
  tone?: ChartTone;
}

export interface BarChartProps {
  data?: readonly BarDatum[];
  seriesData?: readonly BarSeriesDatum[];
  mode?: "single" | "grouped" | "stacked";
  orientation?: "vertical" | "horizontal";
  variant?: "bar" | "stem";
  height?: number;
  unit?: string;
  "aria-label"?: string;
}

export function createBarChart(
  {
    data = [],
    seriesData,
    mode = "single",
    orientation = "vertical",
    variant = "bar",
    height = 220,
    unit = "",
    "aria-label": customLabel,
  }: BarChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("bar");
  const isMulti = Boolean(seriesData && seriesData.length > 0 && mode !== "single");
  const stems = !isMulti && orientation === "vertical" && variant === "stem";

  const seriesNames = isMulti && seriesData ? [...new Set(seriesData.map((d) => d.series))] : [];
  const seriesColorMap = new Map(
    seriesNames.map((name, idx) => {
      const sample = seriesData?.find((d) => d.series === name && d.tone);
      return [name, toneColor(sample?.tone, idx)];
    }),
  );

  const definition = (() => {
    if (isMulti && seriesData) {
      const layout = mode === "stacked" ? stack() : group({ padding: 0.16 });
      const mark =
        orientation === "horizontal"
          ? barX(seriesData, {
              y: "label",
              x: "value",
              z: "series",
              key: (d) => `${d.label}-${d.series}`,
              fill: (d) => seriesColorMap.get(d.series) ?? PALETTE_TOKENS[0],
              layout,
              radius: 3,
              maxThickness: 28,
            })
          : barY(seriesData, {
              x: "label",
              y: "value",
              z: "series",
              key: (d) => `${d.label}-${d.series}`,
              fill: (d) => seriesColorMap.get(d.series) ?? PALETTE_TOKENS[0],
              layout,
              radius: 4,
              maxThickness: 36,
            });

      return defineChart({
        theme: UTSURI_CHART_THEME,
        extensions: [tooltip],
        margin: { top: 14, right: 16, bottom: 30, left: orientation === "horizontal" ? 78 : 44 },
        scales:
          orientation === "horizontal"
            ? {
                x: { scale: scaleLinear, nice: true, grid: true },
                y: { scale: scaleBand, grid: false },
              }
            : {
                x: { scale: scaleBand, grid: false },
                y: { scale: scaleLinear, nice: true, grid: true },
              },
        marks: [mark],
      }) as DomChartDefinition<any, any, any>;
    }

    const hasNegativeTips = stems && data.some((d) => d.value < 0);
    const mark =
      orientation === "horizontal"
        ? barX(data, {
            y: "label",
            x: "value",
            key: "label",
            fill: (d) => toneColor(d.tone),
            radius: 4,
            maxThickness: 24,
          })
        : stems
          ? barY(data, {
              x: "label",
              y: "value",
              key: "label",
              fill: (d) => toneColor(d.tone),
              radius: 1,
              maxThickness: 3,
              motion: false,
            })
          : barY(data, {
              x: "label",
              y: "value",
              key: "label",
              fill: (d) => toneColor(d.tone),
              radius: 4,
              maxThickness: 36,
            });

    return defineChart({
      theme: UTSURI_CHART_THEME,
      extensions: [tooltip],
      margin: {
        top: stems ? 24 : 14,
        right: 16,
        bottom: hasNegativeTips ? 46 : 30,
        left: orientation === "horizontal" ? 84 : 44,
      },
      scales:
        orientation === "horizontal"
          ? {
              x: { scale: scaleLinear, nice: true, grid: true },
              y: { scale: scaleBand, grid: false },
            }
          : {
              x: {
                scale: scaleBand,
                grid: false,
                axis: {
                  ...(hasNegativeTips && { line: false, ticks: { line: false, padding: 20 } }),
                  tickLabels: { motion: false, thin: { minGap: 6 } },
                },
              },
              y: { scale: scaleLinear, nice: true, grid: true },
            },
      focus: stems ? "group-x" : "nearest",
      focusRing: !stems,
      marks: stems
        ? [
            mark,
            ...stemTips(data, intl.locale),
            whenFocused(
              dot(data, {
                id: "active-tip",
                x: "label",
                y: "value",
                r: 5,
                fill: "var(--ut-canvas)",
                stroke: "var(--ut-text)",
                strokeWidth: 2,
                motion: false,
              }),
              { match: "x" },
            ),
          ]
        : [mark],
    }) as DomChartDefinition<any, any, any>;
  })();

  return {
    definition,
    height,
    ariaLabel,
    renderer: UTSURI_CHART_MOTION,
    direct: stems ? "stems" : undefined,
    legend: isMulti ? seriesNames.map((label) => ({ label, color: seriesColorMap.get(label) })) : undefined,
    empty: isMulti || data.length ? undefined : ariaLabel + " · " + intl.text("noData"),
    readout(focused) {
      const active = focused?.datum as BarSeriesDatum | undefined;
      const d: (BarDatum & Partial<BarSeriesDatum>) | undefined =
        active &&
        (isMulti
          ? seriesData?.find((row) => row.label === active.label && row.series === active.series)
          : data.find((row) => row.label === active.label));
      if (d) {
        const prefix = d.series ? `${d.label} · ${d.series}` : d.label;
        return `${prefix}: ${Number(d.value).toLocaleString(intl.locale)}${unit}`;
      }
      const vals = isMulti && seriesData ? seriesData.map((d) => d.value) : data.map((d) => d.value);
      if (!vals.length) return "";
      const max = Math.max(...vals);
      return `${intl.text("maximum")} ${max.toLocaleString(intl.locale)}${unit}`;
    },
  };
}

export interface LineSeries {
  id: string;
  label: string;
  tone: ChartTone;
  values: readonly (number | null)[];
  area?: boolean;
  dashed?: boolean;
}

export interface ThresholdBand {
  min: number;
  max: number;
  label?: string;
  tone?: ChartTone;
}

export interface LineChartProps {
  labels: readonly string[];
  series: readonly LineSeries[];
  height?: number;
  unit?: string;
  showArea?: boolean;
  rollingWindowSize?: number;
  thresholdBand?: ThresholdBand;
  yDomain?: readonly [number, number];
  "aria-label"?: string;
}

interface FlatLineRow {
  label: string;
  seriesId: string;
  value: number | null;
}

export function createLineChart(
  {
    labels,
    series,
    height = 240,
    unit = "",
    showArea = false,
    rollingWindowSize,
    thresholdBand,
    yDomain,
    "aria-label": customLabel,
  }: LineChartProps,
  hidden: ReadonlySet<string> = new Set(),
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("line");
  const preciseValue = new Intl.NumberFormat(intl.locale, { maximumSignificantDigits: 8 });
  if (new Set(series.map((s) => s.id)).size !== series.length) {
    throw new Error("LineChart requires unique series IDs.");
  }
  const visibleSeries = series.filter((s) => !hidden.has(s.id));
  const hasData = visibleSeries.some((s) => labels.some((_, i) => Number.isFinite(s.values[i])));
  const average = rollingWindowSize && rollingWindowSize > 1 ? visibleSeries[0] : undefined;

  const marks: any[] = [];

  if (thresholdBand) {
    const color = toneColor(thresholdBand.tone ?? "danger");
    marks.push(
      decorative(
        areaY(labels, {
          x: (label) => label,
          y1: () => thresholdBand.min,
          y2: () => thresholdBand.max,
          fill: color,
          fillOpacity: 0.1,
          motion: false,
        }),
      ),
      decorative(
        ruleY([thresholdBand.max], {
          y: (d) => d,
          stroke: color,
          strokeDasharray: "4 4",
          strokeOpacity: 0.65,
          motion: false,
        }),
      ),
    );
  }

  const ends = [];
  for (const s of visibleSeries) {
    const rows: FlatLineRow[] = labels.map((label, idx) => ({
      label,
      seriesId: s.id,
      value: Number.isFinite(s.values[idx]) ? s.values[idx]! : null,
    }));
    const strokeColor = toneColor(s.tone);

    if (s.area ?? showArea) {
      marks.push(
        decorative(
          areaY(rows, {
            id: `area-${s.id}`,
            x: "label",
            y: "value",
            key: "label",
            fill: strokeColor,
            fillOpacity: 0.14,
            motion: false,
          }),
        ),
      );
    }

    marks.push(
      lineY(rows, {
        id: `line-${s.id}`,
        z: "seriesId",
        x: "label",
        y: "value",
        key: "label",
        stroke: strokeColor,
        strokeWidth: 1.6,
        strokeDasharray: s.dashed ? "5 4" : undefined,
        lineCap: "round",
        lineJoin: "round",
        motion: false,
      }),
      sampleDots(rows, s.id, strokeColor),
      whenFocused(
        dot(rows, {
          id: `point-${s.id}`,
          x: "label",
          y: "value",
          r: 6,
          fill: strokeColor,
          stroke: "var(--ut-surface-raised)",
          strokeWidth: 2,
          motion: false,
        }),
        { match: "x" },
      ),
    );
    const last = rows.at(-1);
    if (last && last.value !== null) ends.push({ id: s.id, label: last.label, value: last.value });
  }

  if (average && rollingWindowSize) {
    const base = labels.map((label, idx) => ({ label, value: average.values[idx] }));
    const rows = rollingWindow(base, {
      size: rollingWindowSize,
      partial: true,
      outputs: { ma: { value: "value", reduce: "mean" } },
    });
    marks.push(
      decorative(
        lineY(rows, {
          id: "rolling-ma",
          x: "label",
          y: "ma",
          key: "label",
          stroke: "var(--ut-text)",
          strokeWidth: 1.6,
          strokeDasharray: "4 3",
          strokeOpacity: 0.72,
          motion: false,
        }),
      ),
    );
  }
  if (ends.length) marks.push(endLabels(ends, intl.locale));

  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    focus: "group-x",
    focusRing: false,
    margin: { top: 16, right: 54, bottom: 30, left: 46 },
    scales: {
      x: {
        scale: scalePoint,
        grid: false,
        axis: { tickLabels: { motion: false, thin: { minGap: 10, priority: "ends" } } },
      },
      y: {
        scale: yDomain ? scaleLinear(yDomain, [0, 1]) : scaleLinear,
        nice: !yDomain,
        grid: true,
      },
    },
    marks: [...marks, crosshair({ x: true, y: false, motion: false })],
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    renderer: UTSURI_ROLLING_MOTION,
    direct: "line",
    legend: [
      ...series.map((s) => ({
        label: s.label,
        seriesId: s.id,
        color: toneColor(s.tone),
        hidden: hidden.has(s.id),
      })),
      ...(average && hasData ? [{ label: average.label + " MA(" + rollingWindowSize + ")" }] : []),
      ...(hasData && thresholdBand?.label
        ? [{ label: thresholdBand.label, tone: thresholdBand.tone ?? "danger" }]
        : []),
    ],
    empty: hasData
      ? undefined
      : series.length && !visibleSeries.length
        ? intl.text("showSeries")
        : intl.text("noData"),
    readout(focused) {
      const focusedLabel = focused?.datum?.label;
      const index = focusedLabel === undefined ? -1 : labels.indexOf(focusedLabel);
      const current = index < 0 ? labels.length - 1 : index;
      if (!hasData) return "";
      return [
        labels[current],
        ...visibleSeries.map((s) => {
          const value = s.values[current];
          return (
            s.label +
            " " +
            (value != null && Number.isFinite(value) ? preciseValue.format(value) + unit : "—")
          );
        }),
      ].join(" · ");
    },
  };
}

export interface DualAxesDatum {
  label: string;
  barValue: number;
  lineValue: number;
}

export interface DualAxesChartProps {
  data: readonly DualAxesDatum[];
  barLabel: string;
  lineLabel: string;
  barUnit?: string;
  lineUnit?: string;
  barTone?: ChartTone;
  lineTone?: ChartTone;
  barDomain?: readonly [number, number];
  lineDomain?: readonly [number, number];
  showPoints?: boolean;
  height?: number;
  "aria-label"?: string;
}

export function createDualAxesChart(
  {
    data,
    barLabel,
    lineLabel,
    barUnit = "",
    lineUnit = "",
    barTone = "accent",
    lineTone = "warning",
    barDomain,
    lineDomain,
    showPoints = false,
    height = 240,
    "aria-label": customLabel,
  }: DualAxesChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("dual");
  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    focus: "nearest-x",
    margin: { top: 16, right: 48, bottom: 30, left: 48 },
    scales: {
      x: { scale: scaleBand, grid: false },
      y: {
        scale: barDomain ? scaleLinear(barDomain, [0, 1]) : scaleLinear,
        nice: !barDomain,
        grid: true,
        side: "left",
      },
      yRight: {
        channel: "y",
        side: "right",
        scale: lineDomain ? scaleLinear(lineDomain, [0, 1]) : scaleLinear,
        nice: !lineDomain,
        grid: false,
      },
    },
    marks: [
      barY(data, {
        id: "dual-bar",
        x: "label",
        y: "barValue",
        key: "label",
        fill: toneColor(barTone),
        fillOpacity: 0.72,
        radius: 4,
        maxThickness: 32,
      }),
      lineY(data, {
        id: "dual-line",
        x: "label",
        y: "lineValue",
        key: "label",
        yScale: "yRight",
        stroke: toneColor(lineTone),
        strokeWidth: 2.4,
        points: showPoints,
        motion: {
          path: {
            update: "rolling",
            x: "shift",
            y: lineDomain ? "fixed" : "reproject",
            fallback: "morph",
          },
        },
      }),
      crosshair({ x: true, y: false }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    renderer: UTSURI_ROLLING_MOTION,
    legend: [
      { label: intl.text("leftAxis", barLabel), color: toneColor(barTone), square: true },
      { label: intl.text("rightAxis", lineLabel), color: toneColor(lineTone) },
    ],
    readout(focused) {
      const active = focused?.datum ?? data[data.length - 1];
      return active
        ? `${active.label} · ${barLabel} ${active.barValue.toLocaleString(intl.locale)}${barUnit} · ${lineLabel} ${intl.formatNumber(active.lineValue)}${lineUnit}`
        : ariaLabel;
    },
  };
}

export interface WaterfallDatum {
  label: string;
  delta: number;
}

export interface WaterfallChartProps {
  data: readonly WaterfallDatum[];
  unit?: string;
  totalLabel?: string;
  height?: number;
  "aria-label"?: string;
}

export function createWaterfallChart(
  {
    data,
    unit = "",
    totalLabel: providedTotal,
    height = 230,
    "aria-label": customLabel,
  }: WaterfallChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("waterfall");
  const totalLabel = providedTotal ?? intl.text("net");
  const computed = waterfall(data, { value: "delta", total: true });
  const rows = computed.map((row) => ({
    label: row.kind === "total" ? totalLabel : (row as any).label,
    start: row.start,
    end: row.end,
    delta: row.delta,
    kind: row.kind,
  }));

  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 16, right: 16, bottom: 30, left: 48 },
    scales: {
      x: { scale: scaleBand, grid: false },
      y: { scale: scaleLinear, nice: true, grid: true },
    },
    marks: [
      ruleY([0], { y: (d) => d, stroke: "var(--ut-border-strong)", strokeWidth: 1 }),
      barY(rows, {
        x: "label",
        y1: "start",
        y2: "end",
        fill: (d) =>
          d.kind === "total" ? TONE_VAR.accent : d.kind === "increase" ? TONE_VAR.success : TONE_VAR.danger,
        radius: 4,
        maxThickness: 42,
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    legend: [
      { label: intl.text("up"), tone: "success" },
      { label: intl.text("down"), tone: "danger" },
      { label: totalLabel, tone: "accent" },
    ],
    readout(focused) {
      const active = focused?.datum ?? rows[rows.length - 1];
      return active
        ? `${active.label}: ${active.delta > 0 ? "+" : ""}${intl.formatNumber(active.delta)}${unit} (${intl.text("end")} ${intl.formatNumber(active.end)}${unit})`
        : ariaLabel;
    },
  };
}

export interface PieDatum {
  label: string;
  value: number;
  tone?: ChartTone;
}

export interface PieChartProps {
  data: readonly PieDatum[];
  innerRadiusRatio?: number;
  unit?: string;
  height?: number;
  "aria-label"?: string;
}

export function createPieChart(
  { data, innerRadiusRatio = 0.58, unit = "", height = 240, "aria-label": customLabel }: PieChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("pie");
  const total = data.reduce((sum, d) => sum + d.value, 0);

  const slices = pie(data, { value: "value", gapAngle: 0.025 });
  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 12, right: 12, bottom: 12, left: 12 },
    scales: { x: null, y: null },
    marks: [
      polar({
        scales: { angle: null, radius: null },
        radiusRatio: 0.9,
        marks: [
          radialArc(slices, {
            startAngle: "startAngle",
            endAngle: "endAngle",
            innerRadius: (ctx) => ctx.radius * innerRadiusRatio,
            outerRadius: (ctx) => ctx.radius,
            cornerRadius: 4,
            fill: (d) => toneColor((d as any).tone, d.index),
          }),
        ],
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    legend: data.map((d, i) => ({ label: d.label, color: toneColor(d.tone, i) })),
    center:
      innerRadiusRatio < 0.45
        ? undefined
        : (focused) => ({
            value: (focused?.datum?.value ?? total).toLocaleString(intl.locale) + unit,
            label: focused?.datum?.label ?? intl.text("total"),
          }),
    readout(focused) {
      const activeSlice = focused?.datum as { label?: string; value?: number; fraction?: number } | undefined;
      return activeSlice?.label
        ? `${activeSlice.label}: ${activeSlice.value?.toLocaleString(intl.locale)}${unit} (${intl.percent(activeSlice.fraction ?? 0)})`
        : `${intl.text("total")}: ${total.toLocaleString(intl.locale)}${unit}`;
    },
  };
}

export interface RadarSeries {
  id: string;
  label: string;
  tone: ChartTone;
  values: readonly number[];
}

export interface RadarChartProps {
  axes: readonly string[];
  series: readonly RadarSeries[];
  max?: number;
  height?: number;
  "aria-label"?: string;
}

export function createRadarChart(
  { axes, series, max = 100, height = 260, "aria-label": customLabel }: RadarChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("radar");
  const polarMarks: any[] = [];
  for (const s of series) {
    const closedRows = [...axes, axes[0]].map((axis, idx) => ({
      axis,
      value: s.values[idx % axes.length] ?? 0,
      series: s.label,
    }));
    const pointRows = axes.map((axis, idx) => ({
      axis,
      value: s.values[idx] ?? 0,
      series: s.label,
    }));
    const color = toneColor(s.tone);
    polarMarks.push(
      radialArea(closedRows, {
        angle: "axis",
        radius: "value",
        key: (_d, idx) => `${s.id}-a-${idx}`,
        fill: color,
        fillOpacity: 0.16,
      }),
      radialLine(closedRows, {
        angle: "axis",
        radius: "value",
        key: (_d, idx) => `${s.id}-l-${idx}`,
        stroke: color,
        strokeWidth: 2,
      }),
      radialDot(pointRows, {
        angle: "axis",
        radius: "value",
        key: (d) => `${s.id}-d-${d.axis}`,
        r: 3.5,
        fill: color,
        stroke: "var(--ut-canvas)",
        strokeWidth: 1.5,
      }),
    );
  }

  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 24, right: 28, bottom: 24, left: 28 },
    scales: { x: null, y: null },
    marks: [
      polar({
        radiusRatio: 0.78,
        scales: {
          angle: { scale: scalePoint(axes, [0, Math.PI * 2]), wrap: true },
          radius: { scale: scaleLinear([0, max], [0, 1]) },
        },
        guides: [
          radialGrid({
            shape: "polygon",
            ticks: 4,
            stroke: "var(--ut-border)",
            strokeOpacity: 0.85,
          }),
          angleGrid({
            stroke: "var(--ut-border)",
            labels: true,
            labelFill: "var(--ut-text-muted)",
            labelFontSize: 11,
            labelOffset: 14,
          }),
        ],
        marks: polarMarks,
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    legend: series.map((s) => ({ label: s.label, color: toneColor(s.tone) })),
    readout(focused) {
      const active = focused?.datum as { axis?: string; value?: number; series?: string } | undefined;
      return active?.axis && active.value != null
        ? `${active.series} · ${active.axis}: ${intl.formatNumber(active.value)}/${intl.formatNumber(max)}`
        : ariaLabel;
    },
  };
}

export interface GaugeChartProps {
  value: number;
  min?: number;
  max?: number;
  label: string;
  unit?: string;
  delta?: number;
  tone?: ChartTone;
  height?: number;
  "aria-label"?: string;
}

export function createGaugeChart(
  {
    value,
    min = 0,
    max = 100,
    label,
    unit = "%",
    delta,
    tone = "accent",
    height = 190,
    "aria-label": customLabel,
  }: GaugeChartProps,
  intl = english,
) {
  const ariaLabel = customLabel ?? intl.text("gauge");
  const clamped = Math.max(min, Math.min(max, value));

  const startAngle = -Math.PI * 0.72;
  const endAngle = Math.PI * 0.72;
  const trackRow = [{ band: "gauge", a1: min, a2: max }];
  const valueRow = [{ band: "gauge", a1: min, a2: clamped }];

  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    pointer: false,
    keyboard: false,
    tooltip: false,
    margin: { top: 8, right: 8, bottom: 0, left: 8 },
    scales: { x: null, y: null },
    marks: [
      polar({
        startAngle,
        endAngle,
        radiusRatio: 0.92,
        scales: {
          angle: { scale: scaleLinear([min, max], [startAngle, endAngle]) },
          radius: {
            scale: scaleBand<string>(["gauge"], [0, 1]).paddingInner(0.1),
            range: [(ctx) => ctx.radius * 0.68, (ctx) => ctx.radius],
          },
        },
        marks: [
          radialBarAngle(trackRow, {
            radius: "band",
            angle1: "a1",
            angle2: "a2",
            key: () => "gauge-track",
            fill: "var(--ut-surface-sunken)",
            stroke: "var(--ut-border)",
            strokeWidth: 1,
            cornerRadius: "full",
          }),
          radialBarAngle(valueRow, {
            radius: "band",
            angle1: "a1",
            angle2: "a2",
            key: () => "gauge-value",
            motion: false,
            fill: toneColor(tone),
            cornerRadius: "full",
          }),
        ],
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return { definition, height, ariaLabel, clamped, label, unit, delta };
}

export interface ScatterDatum {
  label: string;
  x: number;
  y: number;
  size?: number;
  group?: string;
  tone?: ChartTone;
}

export interface ScatterChartProps {
  data: readonly ScatterDatum[];
  xLabel?: string;
  yLabel?: string;
  height?: number;
  "aria-label"?: string;
}

export function createScatterChart(
  { data, xLabel = "X", yLabel = "Y", height = 240, "aria-label": customLabel }: ScatterChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("scatter");
  const tones = Object.keys(TONE_VAR) as ChartTone[];
  const marks = tones
    .map((t) => {
      const subset = data.filter((d) => (d.tone ?? "accent") === t);
      if (subset.length === 0) return null;
      return dot(subset, {
        id: `scatter-${t}`,
        x: "x",
        y: "y",
        key: "label",
        r: (d) => (d.size ? Math.max(4, Math.min(18, Math.sqrt(d.size) * 1.4)) : 6),
        fill: TONE_VAR[t],
        fillOpacity: 0.78,
        stroke: "var(--ut-canvas)",
        strokeWidth: 1.5,
      });
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);

  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 16, right: 18, bottom: 32, left: 46 },
    scales: {
      x: { scale: scaleLinear, nice: true, grid: true },
      y: { scale: scaleLinear, nice: true, grid: true },
    },
    marks,
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    title: intl.text("versus", xLabel, yLabel),
    readout(focused) {
      const active = focused?.datum;
      return active
        ? `${active.label} · ${xLabel}: ${intl.formatNumber(active.x)} · ${yLabel}: ${intl.formatNumber(active.y)}${active.size ? ` · ${intl.text("size")} ${intl.formatNumber(active.size)}` : ""}`
        : intl.text("dataPoints", data.length);
    },
  };
}

export interface HeatmapDatum {
  x: string;
  y: string;
  value: number;
}

export interface HeatmapChartProps {
  data: readonly HeatmapDatum[];
  tone?: ChartTone;
  unit?: string;
  height?: number;
  "aria-label"?: string;
}

export function createHeatmapChart(
  { data, tone = "accent", unit = "", height = 220, "aria-label": customLabel }: HeatmapChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("heatmap");
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  const baseColor = toneColor(tone);
  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 12, right: 14, bottom: 28, left: 48 },
    scales: {
      x: { scale: scaleBand, grid: false },
      y: { scale: scaleBand, grid: false },
    },
    marks: data.map((d, idx) => {
      const pct = Math.max(8, Math.round((d.value / maxVal) * 92));
      return cell([d], {
        id: `cell-${idx}`,
        x: "x",
        y: "y",
        inset: 2,
        radius: 4,
        fill: `color-mix(in oklch, ${baseColor} ${pct}%, var(--ut-surface-sunken))`,
      });
    }),
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    readout(focused) {
      const active = focused?.datum;
      return active
        ? `${active.y} · ${active.x}: ${intl.formatNumber(active.value)}${unit}`
        : `${intl.text("peak")} ${intl.formatNumber(maxVal)}${unit}`;
    },
  };
}

export interface FunnelStage {
  label: string;
  value: number;
  tone?: ChartTone;
}

export interface FunnelChartProps {
  data: readonly FunnelStage[];
  height?: number;
  "aria-label"?: string;
}

export function createFunnelChart(
  { data, height = 230, "aria-label": customLabel }: FunnelChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("funnel");
  const topVal = data[0]?.value || 1;

  const rows = data.map((d, idx) => ({
    ...d,
    x1: -d.value / 2,
    x2: d.value / 2,
    rate: Math.round((d.value / topVal) * 100),
    idx,
  }));

  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 12, right: 16, bottom: 12, left: 96 },
    scales: {
      x: { scale: scaleLinear([-topVal * 0.54, topVal * 0.54], [0, 1]), axis: false, grid: false },
      y: { scale: scaleBand, grid: false },
    },
    marks: [
      barX(rows, {
        y: "label",
        x1: "x1",
        x2: "x2",
        fill: (d) => toneColor(d.tone, d.idx),
        fillOpacity: 0.85,
        radius: 5,
        maxThickness: 32,
      }),
      text(rows, {
        x: () => 0,
        y: "label",
        text: (d) => `${d.value.toLocaleString(intl.locale)} (${intl.percent(d.rate / 100)})`,
        fill: "var(--ut-text)",
        fontSize: 11,
        fontWeight: 600,
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    labelBackdrop: true,
    definition,
    height,
    ariaLabel,
    readout(focused) {
      const active = focused?.datum as { label?: string; value?: number; rate?: number } | undefined;
      return active?.label
        ? `${active.label}: ${active.value?.toLocaleString(intl.locale)} (${intl.percent((active.rate ?? 0) / 100)})`
        : `${intl.text("conversion")}: ${intl.percent((rows[rows.length - 1]?.rate ?? 0) / 100)}`;
    },
  };
}

export interface TreemapDatum {
  path: string;
  value: number;
  tone?: ChartTone;
}

export interface TreemapChartProps {
  data: readonly TreemapDatum[];
  unit?: string;
  height?: number;
  "aria-label"?: string;
}

export function createTreemapChart(
  { data, unit = "", height = 240, "aria-label": customLabel }: TreemapChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("treemap");
  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 8, right: 8, bottom: 8, left: 8 },
    scales: { x: null, y: null },
    marks: [
      treemap(data, {
        path: "path",
        value: "value",
        paddingInner: 4,
        radius: 5,
        fill: (node) => {
          const tone = node.data?.tone;
          const groupIdx = Math.abs(
            (node.parentId ?? node.name).split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0),
          );
          return toneColor(tone, groupIdx);
        },
        fillOpacity: 0.84,
        label: (node) => `${node.name} (${intl.formatNumber(node.value)}${unit})`,
        labelFill: "var(--ut-text)",
        labelFontSize: 11,
        labelFontWeight: 600,
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    labelBackdrop: true,
    definition,
    height,
    ariaLabel,
    readout(focused) {
      const active = focused?.datum as { name?: string; value?: number } | undefined;
      return active?.name
        ? `${active.name}: ${active.value?.toLocaleString(intl.locale)}${unit}`
        : intl.text("leaves", data.length);
    },
  };
}

export interface SankeyNode {
  id: string;
  label: string;
  tone?: ChartTone;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
}

export interface SankeyChartProps {
  nodes: readonly SankeyNode[];
  links: readonly SankeyLink[];
  unit?: string;
  height?: number;
  "aria-label"?: string;
}

export function createSankeyChart(
  { nodes, links, unit = "", height = 250, "aria-label": customLabel }: SankeyChartProps,
  intl = english,
): ChartModel {
  const ariaLabel = customLabel ?? intl.text("sankey");
  const definition = defineChart({
    theme: UTSURI_CHART_THEME,
    extensions: [tooltip],
    margin: { top: 10, right: 12, bottom: 10, left: 12 },
    scales: { x: null, y: null },
    marks: [
      sankeyDiagram({
        nodes,
        links,
        nodeKey: "id",
        source: "source",
        target: "target",
        value: "value",
        nodeWidth: 16,
        nodePadding: 12,
        marks: ({ nodes: laidNodes, links: laidLinks }) => [
          link(laidLinks, {
            x1: "x1",
            y1: "y1",
            x2: "x2",
            y2: "y2",
            stroke: (d) => toneColor(d.sourceNode.data.tone, d.sourceNode.index),
            strokeOpacity: 0.28,
            strokeWidth: (d) => Math.max(2, d.width),
            lineCap: "butt",
          }),
          ...laidNodes.map((n) =>
            rect([n], {
              id: `node-${n.key}`,
              x1: "x0",
              x2: "x1",
              y1: "y0",
              y2: "y1",
              fill: toneColor(n.data.tone, n.index),
              radius: 3,
            }),
          ),
          text(laidNodes, {
            x: (d) => (d.layer === 0 ? d.x1 + 8 : d.x0 - 8),
            y: (d) => (d.y0 + d.y1) / 2,
            text: (d) => `${d.data.label} (${intl.formatNumber(d.value)}${unit})`,
            anchor: (d) => (d.layer === 0 ? "start" : "end"),
            fill: "var(--ut-text)",
            fontSize: 11,
          }),
        ],
      }),
    ],
  }) as DomChartDefinition<any, any, any>;

  return {
    definition,
    height,
    ariaLabel,
    readout(focused) {
      const active = focused?.datum as
        | TanStackSankeyLink<SankeyNode, SankeyLink>
        | TanStackSankeyNode<SankeyNode, SankeyLink>
        | undefined;
      if (!active) return intl.text("flow", nodes.length, links.length);
      const label =
        active.kind === "link"
          ? `${active.sourceNode.data.label} → ${active.targetNode.data.label}`
          : active.data.label;
      return `${label}: ${active.value.toLocaleString(intl.locale)}${unit}`;
    },
  };
}

export function formatReading(value: number, decimals: number, locale: string) {
  return (Number.isFinite(value) ? value : 0).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
