import { useDisabled } from "./disabled.js";
import { useI18n } from "./localization.js";
import { Swap } from "./swap.js";
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Chart as TanStackChart, type ChartProps as TanStackChartProps } from "@tanstack/charts/react";
import { Chart as MotionChart } from "@tanstack/charts/react/core";
import {
  UTSURI_CHART_MOTION,
  createLiveSeries,
  toggleSeries,
  formatReading,
  intervals,
  windowSizes,
  type ChartModel,
  type Focus,
  type LiveSeriesState,
  type UseLiveSeriesOptions,
  type MetricTileProps,
  createSparkline,
  type SparklineProps,
  createBarChart,
  type BarChartProps,
  createLineChart,
  type LineChartProps,
  createDualAxesChart,
  type DualAxesChartProps,
  createWaterfallChart,
  type WaterfallChartProps,
  createPieChart,
  type PieChartProps,
  createRadarChart,
  type RadarChartProps,
  createGaugeChart,
  type GaugeChartProps,
  createScatterChart,
  type ScatterChartProps,
  createHeatmapChart,
  type HeatmapChartProps,
  createFunnelChart,
  type FunnelChartProps,
  createTreemapChart,
  type TreemapChartProps,
  createSankeyChart,
  type SankeyChartProps,
} from "./chart-core/index.js";

export type * from "./chart-core/index.js";
export { UTSURI_CHART_THEME, UTSURI_CHART_MOTION, UTSURI_ROLLING_MOTION } from "./chart-core/index.js";

export interface ChartProps<TDatum = any> extends Omit<TanStackChartProps<TDatum, any, any>, "ariaLabel"> {
  "aria-label": string;
  framed?: boolean;
}

export function Chart<TDatum = any>({
  "aria-label": ariaLabel,
  framed = true,
  className,
  ...rest
}: ChartProps<TDatum>) {
  const inner = (
    <TanStackChart
      ariaLabel={ariaLabel}
      className={className}
      {...(rest as Omit<TanStackChartProps<TDatum, any, any>, "ariaLabel">)}
    />
  );
  if (!framed) return inner;
  return <div className="ut-chart-surface">{inner}</div>;
}

export function useLiveSeries<T>(options: UseLiveSeriesOptions<T>): LiveSeriesState<T> {
  const current = useRef(options);
  useEffect(() => {
    current.current = options;
  }, [options]);
  const [store] = useState(() =>
    createLiveSeries({
      ...options,
      get initialData() {
        return current.current.initialData;
      },
      nextPoint: (last, step) => current.current.nextPoint(last, step),
    }),
  );
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

function ChartFrame({ model, onToggle }: { model: ChartModel; onToggle?: (id: string) => void }) {
  const inactive = useDisabled();
  const [focus, setFocus] = useState<Focus>(null);
  const center = model.center?.(focus);
  const chart = {
    ariaLabel: model.ariaLabel,
    definition: model.definition,
    height: model.height,
    onFocusChange: setFocus,
  };
  return (
    <div className="ut-chart-shell">
      <div className="ut-chart-header">
        {model.legend ? (
          <div className="ut-chart-legend">
            {model.legend.map((item, i) => {
              const { seriesId } = item;
              const content = (
                <>
                  {item.color && (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: item.square ? 2 : "50%",
                        background: item.color,
                      }}
                    />
                  )}
                  <span>{item.label}</span>
                </>
              );
              return seriesId !== undefined ? (
                <button
                  key={"series:" + seriesId}
                  type="button"
                  disabled={inactive}
                  className="ut-tag"
                  aria-pressed={!item.hidden}
                  onClick={() => {
                    setFocus(null);
                    onToggle?.(seriesId);
                  }}
                >
                  {content}
                </button>
              ) : (
                <span key={i} className="ut-tag" data-tone={item.tone}>
                  {content}
                </span>
              );
            })}
          </div>
        ) : (
          <span style={{ fontSize: "var(--ut-type-caption)" }}>{model.title ?? model.ariaLabel}</span>
        )}
        <span className="ut-chart-readout">{model.readout(focus)}</span>
      </div>
      <div
        className="ut-chart-surface"
        data-direct={model.direct}
        data-label-backdrop={model.labelBackdrop || undefined}
      >
        {model.empty ? (
          <div className="ut-chart-empty" role="status" style={{ height: model.height }}>
            {model.empty}
          </div>
        ) : model.renderer ? (
          <MotionChart {...chart} renderer={model.renderer} />
        ) : (
          <TanStackChart {...chart} />
        )}
        {center && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            <span className="ut-mono" style={{ fontSize: "var(--ut-type-title)", fontWeight: 700 }}>
              {center.value}
            </span>
            <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              {center.label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export type ChartStreamBarProps =
  | {
      paused: boolean;
      bufferedCount?: number;
      intervalMs?: number;
      windowSize?: number;
      onTogglePause: () => void;
      onJumpToLive?: () => void;
      onIntervalChange?: (ms: number) => void;
      onWindowSizeChange?: (size: number) => void;
      statusText?: string;
    }
  | {
      stream: LiveSeriesState<unknown>;
      statusText?: string;
      onTogglePause?: never;
    };

export function ChartStreamBar(props: ChartStreamBarProps) {
  const inactive = useDisabled();
  const { text, digits } = useI18n();
  const {
    paused,
    bufferedCount = 0,
    intervalMs,
    windowSize,
    onTogglePause,
    onJumpToLive,
    onIntervalChange,
    onWindowSizeChange,
    statusText,
  } = "stream" in props
    ? {
        paused: props.stream.paused,
        bufferedCount: props.stream.bufferedCount,
        intervalMs: props.stream.intervalMs,
        windowSize: props.stream.windowSize,
        onTogglePause: props.stream.togglePause,
        onJumpToLive: props.stream.jumpToLive,
        onIntervalChange: props.stream.setIntervalMs,
        onWindowSizeChange: props.stream.setWindowSize,
        statusText: props.statusText,
      }
    : props;
  const actionMode = !paused ? "pause" : bufferedCount > 0 ? "jump" : "resume";
  const reserveCount = Math.max(windowSize ?? 99, 99);
  const reserve = [
    text("pause"),
    text("resume"),
    ...(onJumpToLive || bufferedCount > 0 ? [`${text("jump")} (+${digits(reserveCount)})`] : []),
  ];
  const handleToggle = () => {
    if (paused && bufferedCount > 0 && onJumpToLive) {
      onJumpToLive();
      return;
    }
    onTogglePause();
  };
  return (
    <div className="ut-chart-stream-bar">
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="ut-live-dot" data-live={paused ? "false" : "true"} />
        <span className="ut-mono" style={{ fontSize: "var(--ut-type-caption)", fontWeight: 600 }}>
          <Swap stateKey={paused} labels={{ true: text("paused"), false: text("live") }} />
        </span>
        {statusText && <span className="ut-chart-readout">{statusText}</span>}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {onIntervalChange && intervalMs !== undefined && (
          <div style={{ display: "inline-flex", gap: 4 }}>
            {intervals.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="ut-btn"
                aria-pressed={intervalMs === opt.value}
                data-variant={intervalMs === opt.value ? "primary" : "ghost"}
                disabled={inactive}
                onClick={() => onIntervalChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {onWindowSizeChange && windowSize !== undefined && (
          <div style={{ display: "inline-flex", gap: 4 }}>
            {windowSizes.map((size) => (
              <button
                key={size}
                type="button"
                className="ut-btn"
                aria-pressed={windowSize === size}
                data-variant={windowSize === size ? "primary" : "ghost"}
                disabled={inactive}
                onClick={() => onWindowSizeChange(size)}
              >
                {text("points", size)}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className="ut-btn"
          data-variant={paused ? "primary" : undefined}
          disabled={inactive}
          onClick={handleToggle}
        >
          <Swap stateKey={actionMode} reserve={reserve}>
            {actionMode === "pause" ? (
              <span>{text("pause")}</span>
            ) : actionMode === "jump" ? (
              <span>
                {text("jump")} (+{digits(bufferedCount)})
              </span>
            ) : (
              <span>{text("resume")}</span>
            )}
          </Swap>
        </button>
      </div>
    </div>
  );
}

export function BarChart(props: BarChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createBarChart(props, intl),
    [
      props.data,
      props.seriesData,
      props.mode,
      props.orientation,
      props.variant,
      props.height,
      props.unit,
      intl,
      props["aria-label"],
    ],
  );
  return <ChartFrame model={model} />;
}

export function LineChart(props: LineChartProps) {
  const intl = useI18n();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const model = useMemo(
    () => createLineChart(props, hidden, intl),
    [
      props.labels,
      props.series,
      props.height,
      props.unit,
      props.showArea,
      props.rollingWindowSize,
      props.thresholdBand,
      props.yDomain,
      intl,
      props["aria-label"],
      hidden,
    ],
  );
  return <ChartFrame model={model} onToggle={(id) => setHidden((prev) => toggleSeries(prev, id))} />;
}

export function DualAxesChart(props: DualAxesChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createDualAxesChart(props, intl),
    [
      props.data,
      props.barLabel,
      props.lineLabel,
      props.barUnit,
      props.lineUnit,
      props.barTone,
      props.lineTone,
      props.barDomain,
      props.lineDomain,
      props.showPoints,
      props.height,
      intl,
      props["aria-label"],
    ],
  );
  return <ChartFrame model={model} />;
}

export function WaterfallChart(props: WaterfallChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createWaterfallChart(props, intl),
    [props.data, props.unit, props.totalLabel, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function PieChart(props: PieChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createPieChart(props, intl),
    [props.data, props.innerRadiusRatio, props.unit, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function RadarChart(props: RadarChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createRadarChart(props, intl),
    [props.axes, props.series, props.max, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function ScatterChart(props: ScatterChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createScatterChart(props, intl),
    [props.data, props.xLabel, props.yLabel, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function HeatmapChart(props: HeatmapChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createHeatmapChart(props, intl),
    [props.data, props.tone, props.unit, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function FunnelChart(props: FunnelChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createFunnelChart(props, intl),
    [props.data, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function TreemapChart(props: TreemapChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createTreemapChart(props, intl),
    [props.data, props.unit, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function SankeyChart(props: SankeyChartProps) {
  const intl = useI18n();
  const model = useMemo(
    () => createSankeyChart(props, intl),
    [props.nodes, props.links, props.unit, props.height, intl, props["aria-label"]],
  );
  return <ChartFrame model={model} />;
}

export function Sparkline(props: SparklineProps) {
  const intl = useI18n();
  const { definition, width, height, ariaLabel, visible } = useMemo(
    () => createSparkline(props, intl),
    [props.data, props.width, props.height, props.tone, props.variant, intl, props["aria-label"]],
  );
  if (!visible) return null;

  return (
    <div className="ut-sparkline" style={{ "--ut-sparkline-w": `${width}px` } as React.CSSProperties}>
      <TanStackChart ariaLabel={ariaLabel} definition={definition} height={height} />
    </div>
  );
}

export function GaugeChart(props: GaugeChartProps) {
  const intl = useI18n();
  const { definition, height, ariaLabel, clamped, label, unit, delta } = useMemo(
    () => createGaugeChart(props, intl),
    [
      props.value,
      props.min,
      props.max,
      props.tone,
      props.height,
      intl,
      props["aria-label"],
      props.label,
      props.unit,
      props.delta,
    ],
  );
  return (
    <div className="ut-chart-surface" style={{ position: "relative" }}>
      <MotionChart
        renderer={UTSURI_CHART_MOTION}
        ariaLabel={ariaLabel}
        definition={definition}
        height={height}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: 18,
          pointerEvents: "none",
          gap: 2,
        }}
      >
        <span
          className="ut-mono"
          style={{ fontSize: "var(--ut-type-metric)", fontWeight: 700, lineHeight: 1.1 }}
        >
          <RollingNumber value={clamped} decimals={1} suffix={unit} />
        </span>
        <span
          className="ut-muted"
          style={{
            maxInlineSize: "9em",
            overflowWrap: "anywhere",
            textAlign: "center",
            fontSize: "var(--ut-type-caption)",
          }}
        >
          {label}
        </span>
        {delta !== undefined && (
          <span
            className="ut-badge"
            data-tone={delta >= 0 ? "success" : "danger"}
            style={{ marginTop: 4, fontSize: "var(--ut-type-caption)" }}
          >
            <bdi dir="ltr">
              {delta >= 0 ? "+" : ""}
              {formatReading(delta, 1, intl.locale)}
              {unit}
            </bdi>
          </span>
        )}
      </div>
    </div>
  );
}

export interface RollingNumberProps {
  reserveValue?: number;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  trendFlash?: boolean;
  trendPolarity?: "higher-is-better" | "lower-is-better";
  className?: string;
  style?: React.CSSProperties;
}

export function RollingNumber({
  value,
  reserveValue,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale,
  trendFlash = false,
  trendPolarity = "higher-is-better",
  className,
  style,
}: RollingNumberProps) {
  const intl = useI18n(locale);
  locale = intl.locale;
  const prevRef = useRef<number>(value);
  const [trend, setTrend] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    if (!trendFlash) {
      prevRef.current = value;
      return;
    }
    const prev = prevRef.current;
    prevRef.current = value;
    if (value === prev) return;
    const improved = trendPolarity === "lower-is-better" ? value < prev : value > prev;
    setTrend(improved ? "up" : "down");
    const timer = window.setTimeout(() => setTrend(null), 520);
    return () => window.clearTimeout(timer);
  }, [trendFlash, trendPolarity, value]);

  const formatted = useMemo(() => formatReading(value, decimals, locale), [decimals, locale, value]);

  // Key digit columns from the right (least-significant digit first) so adding a thousands digit
  // keeps existing ones/tens/decimal reels smoothly rolling in place without remounting.
  const chars = Array.from(formatted);
  const totalLen = chars.length;
  const reserve =
    reserveValue == null
      ? undefined
      : Array.from(prefix + formatReading(reserveValue, decimals, locale) + suffix).length;

  return (
    <span
      className={className ? `ut-rolling-number ${className}` : "ut-rolling-number"}
      data-trend={trend ?? undefined}
      style={reserve ? { minInlineSize: `${reserve}ch`, justifyContent: "end", ...style } : style}
    >
      <span className="ut-sr-only">{`${prefix}${formatted}${suffix}`}</span>
      {prefix && (
        <span className="ut-rolling-static" aria-hidden="true">
          {prefix}
        </span>
      )}
      {chars.map((ch, i) => {
        const posFromRight = totalLen - 1 - i;
        const digit = intl.numerals.indexOf(ch);
        if (digit < 0) {
          return (
            <span key={`s-${posFromRight}-${ch}`} className="ut-rolling-static" aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span key={`d-${posFromRight}`} className="ut-rolling-digit" aria-hidden="true">
            <span className="ut-rolling-reel" style={{ transform: `translate3d(0, ${-digit * 10}%, 0)` }}>
              {intl.numerals.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        );
      })}
      {suffix && (
        <span className="ut-rolling-static" aria-hidden="true">
          {suffix}
        </span>
      )}
    </span>
  );
}

export function MetricTile({
  label,
  reserveValue,
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  delta,
  deltaSuffix = "",
  deltaTone,
  trendPolarity = "higher-is-better",
  sparkline,
  sparklineVariant = "area",
  tone = "accent",
  trendFlash = true,
}: MetricTileProps) {
  const { text, locale } = useI18n();
  const resolvedDeltaTone =
    delta === undefined
      ? undefined
      : deltaTone !== undefined
        ? deltaTone === "neutral"
          ? undefined
          : deltaTone
        : trendPolarity === "lower-is-better"
          ? delta <= 0
            ? "success"
            : "danger"
          : delta >= 0
            ? "success"
            : "danger";
  return (
    <div className="ut-metric-tile">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "4px 8px",
        }}
      >
        <span
          className="ut-muted"
          style={{ minInlineSize: 0, overflowWrap: "anywhere", fontSize: "var(--ut-type-caption)" }}
        >
          {label}
        </span>
        {delta !== undefined && (
          <span
            className="ut-badge"
            data-tone={resolvedDeltaTone}
            style={{ flex: "none", fontSize: "var(--ut-type-caption)" }}
          >
            <bdi dir="ltr">
              {delta >= 0 ? "+" : ""}
              {formatReading(delta, decimals > 0 ? 1 : 0, locale)}
              {deltaSuffix}
            </bdi>
          </span>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
        <RollingNumber
          reserveValue={reserveValue}
          value={value}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
          trendFlash={trendFlash}
          trendPolarity={trendPolarity}
          style={{ fontSize: "var(--ut-type-metric)", fontWeight: 700, letterSpacing: "-0.02em" }}
        />
        {sparkline && sparkline.length >= 2 && (
          <Sparkline
            data={sparkline}
            variant={sparklineVariant}
            tone={tone}
            width={88}
            height={28}
            aria-label={text("trend", label)}
          />
        )}
      </div>
    </div>
  );
}
