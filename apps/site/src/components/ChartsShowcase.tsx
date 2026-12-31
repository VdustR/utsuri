import React, { useEffect, useState } from "react";
import {
  Swap,
  BarChart,
  ChartStreamBar,
  DualAxesChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  MetricTile,
  PieChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  SegmentedControl,
  Sparkline,
  TreemapChart,
  WaterfallChart,
  useLiveSeries,
  type BarSeriesDatum,
  type DualAxesDatum,
  type HeatmapDatum,
} from "utsuri";

/* ---------- Helpers for deterministic-looking live telemetry ---------- */

interface TelemetryTick {
  ts: string;
  p50: number;
  p95: number;
  rps: number;
  errRate: number;
}

function formatTickLabel(step: number): string {
  const sec = (step * 2) % 60;
  const min = Math.floor((step * 2) / 60) % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function createNextTelemetryTick(last: TelemetryTick | undefined, step: number): TelemetryTick {
  const prevP50 = last?.p50 ?? 4.2;
  const prevP95 = last?.p95 ?? 12.4;
  const prevRps = last?.rps ?? 420;
  const prevErr = last?.errRate ?? 0.42;

  const wave = Math.sin(step * 0.45) * 0.7;
  const jitter = (((step * 37) % 11) - 5) * 0.14;
  const spike = step % 13 === 0 ? 4.8 : 0;

  const p50 = Number(Math.max(1.8, Math.min(9.5, prevP50 + wave * 0.4 + jitter)).toFixed(1));
  const p95 = Number(
    Math.max(p50 + 3.2, Math.min(24.5, prevP95 * 0.65 + (p50 * 2.7 + spike) * 0.35 + jitter * 1.4)).toFixed(
      1,
    ),
  );
  const rps = Math.round(
    Math.max(220, Math.min(780, prevRps + Math.sin(step * 0.35) * 38 + (((step * 19) % 21) - 10) * 3)),
  );
  const errRate = Number(
    Math.max(0.08, Math.min(2.8, prevErr * 0.7 + (spike > 0 ? 1.75 : 0.35) * 0.3 + jitter * 0.08)).toFixed(2),
  );

  return { ts: formatTickLabel(step), p50, p95, rps, errRate };
}

const INITIAL_TELEMETRY: TelemetryTick[] = (() => {
  const list: TelemetryTick[] = [];
  for (let i = 0; i < 24; i++) {
    list.push(createNextTelemetryTick(list[i - 1], i));
  }
  return list;
})();

/* ---------- Static showcase datasets ---------- */

const MULTI_BAR_DATA: BarSeriesDatum[] = [
  { label: "Q1", series: "Web", value: 42, tone: "accent" },
  { label: "Q1", series: "Mobile", value: 28, tone: "success" },
  { label: "Q1", series: "CLI", value: 14, tone: "warning" },
  { label: "Q2", series: "Web", value: 51, tone: "accent" },
  { label: "Q2", series: "Mobile", value: 34, tone: "success" },
  { label: "Q2", series: "CLI", value: 19, tone: "warning" },
  { label: "Q3", series: "Web", value: 48, tone: "accent" },
  { label: "Q3", series: "Mobile", value: 41, tone: "success" },
  { label: "Q3", series: "CLI", value: 23, tone: "warning" },
  { label: "Q4", series: "Web", value: 64, tone: "accent" },
  { label: "Q4", series: "Mobile", value: 49, tone: "success" },
  { label: "Q4", series: "CLI", value: 27, tone: "warning" },
];

const HEATMAP_DATA: HeatmapDatum[] = (() => {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const slots = ["00h", "04h", "08h", "12h", "16h", "20h"];
  const vals = [
    [12, 8, 45, 78, 64, 32],
    [10, 6, 52, 86, 72, 38],
    [14, 9, 61, 94, 81, 41],
    [11, 7, 58, 88, 76, 35],
    [15, 10, 49, 71, 55, 24],
  ];
  const out: HeatmapDatum[] = [];
  days.forEach((y, r) => {
    slots.forEach((x, c) => {
      const value = vals[r]?.[c];
      if (value === undefined) throw new Error(`Missing heatmap sample for ${x} on ${y}`);
      out.push({ x, y, value });
    });
  });
  return out;
})();

export function ChartsShowcase() {
  /* Live Scenario A & C: Appending Ring Buffer */
  const stream = useLiveSeries<TelemetryTick>({
    initialData: INITIAL_TELEMETRY,
    nextPoint: createNextTelemetryTick,
    windowSize: 24,
    intervalMs: 700,
  });

  /* Live Scenario B: Fluctuating Fleet Loads & Gauges */
  const [fleetPaused, setFleetPaused] = useState(false);
  const [fleet, setFleet] = useState([
    { label: "edge-tyo-1", value: 62, prev: 60 },
    { label: "edge-sjc-2", value: 48, prev: 50 },
    { label: "edge-fra-3", value: 74, prev: 71 },
    { label: "edge-sin-4", value: 39, prev: 41 },
    { label: "edge-iad-5", value: 83, prev: 79 },
  ]);
  const [sla, setSla] = useState({ health: 98.4, healthDelta: 0.2, cache: 89.2, cacheDelta: -0.4 });

  useEffect(() => {
    if (fleetPaused) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      setFleet((prev) =>
        prev.map((node, i) => {
          const drift = Math.sin(tick * 0.7 + i * 1.4) * 5.5 + (((tick * 13 + i * 7) % 7) - 3) * 1.1;
          const nextVal = Math.round(Math.max(18, Math.min(96, node.value + drift)));
          return { ...node, prev: node.value, value: nextVal };
        }),
      );
      setSla((prev) => {
        const nextHealth = Number(
          Math.max(94.5, Math.min(99.9, prev.health + Math.sin(tick * 0.6) * 0.35)).toFixed(1),
        );
        const nextCache = Number(
          Math.max(76.0, Math.min(97.5, prev.cache + Math.cos(tick * 0.5) * 1.1)).toFixed(1),
        );
        return {
          health: nextHealth,
          healthDelta: Number((nextHealth - prev.health).toFixed(1)),
          cache: nextCache,
          cacheDelta: Number((nextCache - prev.cache).toFixed(1)),
        };
      });
    }, 850);
    return () => window.clearInterval(id);
  }, [fleetPaused]);

  /* Interactive controls for static matrix */
  const [barMode, setBarMode] = useState<"grouped" | "stacked">("grouped");
  const [barOrient, setBarOrient] = useState<"vertical" | "horizontal">("vertical");
  const [pieStyle, setPieStyle] = useState<"donut" | "pie">("donut");

  const streamLabels = stream.data.map((d) => d.ts);
  const dualData: DualAxesDatum[] = stream.data.slice(-12).map((d) => ({
    label: d.ts,
    barValue: d.rps,
    lineValue: d.errRate,
  }));
  const latestTick = stream.data[stream.data.length - 1];
  const prevTick = stream.data[stream.data.length - 2] ?? latestTick;
  const [mrr, setMrr] = useState(48290);

  useEffect(() => {
    if (stream.paused) return;
    setMrr((prev) => prev + Math.round((latestTick?.rps ?? 400) * 0.04));
  }, [latestTick?.ts, stream.paused]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
      <p>
        Lines label each series at its latest value. Single-series vertical bar charts render filled bars by
        default, with optional narrow stems via <code>variant="stem"</code>. Pause updates to inspect a point
        with the arrow keys or toggle a series in the legend.
      </p>
      {/* Active .itermcolors 8-Color OKLCH Chart Palette */}
      <div
        className="ut-card"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          padding: "10px 14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="ut-badge" data-tone="accent">
            .itermcolors → OKLCH
          </span>
          <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            8-color chart ramp (<code>--ut-chart-1..8</code>, WCAG 1.4.11 ≥ 3.2:1 on canvas)
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <span
              key={n}
              title={`--ut-chart-${n}`}
              style={{
                width: 22,
                height: 22,
                borderRadius: "var(--ut-radius-xs)",
                background: `var(--ut-chart-${n})`,
                border: "1px solid var(--ut-border-strong)",
                display: "inline-block",
              }}
            />
          ))}
        </div>
      </div>

      {/* ====================================================================
          PART 1: LIVE & DYNAMIC DATA SCENARIOS
         ==================================================================== */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Live Instruments · Rolling Odometer
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.08rem", marginTop: 6 }}>
              RollingNumber &amp; MetricTile (Zero-Layout-Shift Digit Reels)
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", marginTop: 4 }}>
              Vertical 0–9 spring digit reels with <code>tabular-nums</code>, right-aligned digit keys,
              directional trend flash, and <code>prefers-reduced-motion</code> snap.
            </p>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="ut-btn"
              style={{
                minHeight: "var(--ut-touch-target, 28px)",
                padding: "2px 10px",
                fontSize: "var(--ut-type-caption)",
              }}
              onClick={() => setMrr((v) => v + 1250)}
            >
              +$1,250
            </button>
            <button
              type="button"
              className="ut-btn"
              style={{
                minHeight: "var(--ut-touch-target, 28px)",
                padding: "2px 10px",
                fontSize: "var(--ut-type-caption)",
              }}
              onClick={() => setMrr((v) => Math.max(0, v - 480))}
            >
              -$480
            </button>
          </div>
        </div>

        <div className="site-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
          <MetricTile
            label="Live Throughput"
            value={latestTick?.rps ?? 420}
            suffix=" rps"
            delta={(latestTick?.rps ?? 420) - (prevTick?.rps ?? 420)}
            sparkline={stream.data.slice(-12).map((d) => d.rps)}
            sparklineVariant="bar"
            tone="accent"
          />
          <MetricTile
            label="p95 Latency"
            reserveValue={24.5}
            value={latestTick?.p95 ?? 12.4}
            decimals={1}
            suffix=" ms"
            delta={Number(((latestTick?.p95 ?? 12.4) - (prevTick?.p95 ?? 12.4)).toFixed(1))}
            deltaSuffix="ms"
            trendPolarity="lower-is-better"
            sparkline={stream.data.slice(-12).map((d) => d.p95)}
            sparklineVariant="area"
            tone="warning"
          />
          <MetricTile
            label="Error Rate"
            value={latestTick?.errRate ?? 0.42}
            decimals={2}
            suffix="%"
            delta={Number(((latestTick?.errRate ?? 0.42) - (prevTick?.errRate ?? 0.42)).toFixed(2))}
            deltaSuffix="%"
            trendPolarity="lower-is-better"
            sparkline={stream.data.slice(-12).map((d) => d.errRate)}
            sparklineVariant="line"
            tone="danger"
          />
          <MetricTile
            label="Live Metered MRR"
            reserveValue={99999}
            value={mrr}
            prefix="$"
            sparkline={[44100, 45200, 46050, 46900, 47550, mrr]}
            sparklineVariant="area"
            tone="success"
          />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <span className="ut-badge" data-tone="success">
            Live Scenario 1 · Rolling Append Stream
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.08rem", marginTop: 6 }}>
            Latency and five-sample moving average
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", marginTop: 4 }}>
            Pause the stream and use the arrow keys to inspect each time. The dashed line follows the first
            visible series. Resume to see the latest window of samples.
          </p>
        </div>

        <ChartStreamBar stream={stream} statusText={`window ${stream.data.length} pts`} />

        <LineChart
          aria-label="Live telemetry latency stream"
          labels={streamLabels}
          unit=" ms"
          yDomain={[0, 26]}
          rollingWindowSize={5}
          thresholdBand={{ min: 18, max: 24, label: "SLA band · 18–24 ms", tone: "danger" }}
          series={[
            { id: "p95", label: "p95", tone: "warning", values: stream.data.map((d) => d.p95) },
            { id: "p50", label: "p50", tone: "accent", values: stream.data.map((d) => d.p50) },
          ]}
        />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge" data-tone="warning">
              Live Scenario 2 · Fluctuating In-Place
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.08rem", marginTop: 6 }}>
              Live Cluster Node Utilization &amp; SLA Arc Gauges
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", marginTop: 4 }}>
              Fixed categories whose values fluctuate continuously in place, shifting tone automatically when
              crossing load thresholds.
            </p>
          </div>
          <button
            type="button"
            className="ut-btn"
            style={{
              minHeight: "var(--ut-touch-target, 30px)",
              padding: "4px 12px",
              fontSize: "var(--ut-type-caption)",
            }}
            onClick={() => setFleetPaused((p) => !p)}
          >
            <Swap stateKey={fleetPaused} labels={{ true: "Resume Fleet", false: "Pause Fleet" }} />
          </button>
        </div>

        <div
          className="site-grid"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 390px), 1fr))" }}
        >
          <BarChart
            aria-label="Live edge node CPU load (%)"
            orientation="vertical"
            unit="%"
            height={210}
            data={fleet.map((n) => ({
              label: n.label,
              value: n.value,
              tone: n.value >= 80 ? "danger" : n.value >= 65 ? "warning" : "accent",
            }))}
          />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 168px), 1fr))",
              gap: 10,
            }}
          >
            <GaugeChart
              aria-label="Cluster SLA health gauge"
              label="SLA Uptime"
              value={sla.health}
              min={90}
              max={100}
              delta={sla.healthDelta}
              tone="success"
              height={186}
            />
            <GaugeChart
              aria-label="Edge cache hit rate gauge"
              label="Cache Hit"
              value={sla.cache}
              min={50}
              max={100}
              delta={sla.cacheDelta}
              tone="accent"
              height={186}
            />
          </div>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Live Scenario 3 · Dual-Axis Sync
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.08rem", marginTop: 6 }}>
            Live Throughput (RPS) vs Error Rate (%) on Independent Y Axes
          </h3>
        </div>
        <DualAxesChart
          aria-label="Live RPS and error rate"
          data={dualData}
          barLabel="Throughput"
          barUnit=" rps"
          barDomain={[0, 860]}
          lineLabel="Error Rate"
          lineUnit="%"
          lineDomain={[0, 2.5]}
          barTone="accent"
          lineTone="danger"
          height={230}
        />
      </section>

      <hr className="ut-divider" />

      {/* ====================================================================
          PART 2: ANT DESIGN CHARTS-ALIGNED ANALYTICAL SUITE
         ==================================================================== */}

      {/* Tiny Sparklines: Line / Area / Bar */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tiny · Sparkline Variants
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Inline KPI Sparklines (Line / Area / Bar)
          </h3>
        </div>
        <div className="site-grid">
          <div
            className="ut-card"
            style={{
              background: "var(--ut-canvas)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Tiny Line · Idle FPS
              </div>
              <div className="ut-mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                0.0 idle
              </div>
            </div>
            <Sparkline
              data={[0, 60, 60, 12, 0, 0, 60, 0]}
              variant="line"
              tone="accent"
              aria-label="FPS sparkline"
            />
          </div>
          <div
            className="ut-card"
            style={{
              background: "var(--ut-canvas)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Tiny Area · Contrast Pass
              </div>
              <div className="ut-mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                100%
              </div>
            </div>
            <Sparkline
              data={[92, 95, 97, 99, 100, 100, 100]}
              variant="area"
              tone="success"
              aria-label="WCAG area sparkline"
            />
          </div>
          <div
            className="ut-card"
            style={{
              background: "var(--ut-canvas)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Tiny Column · Daily Builds
              </div>
              <div className="ut-mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                48 / day
              </div>
            </div>
            <Sparkline
              data={[22, 34, 29, 44, 38, 52, 48]}
              variant="bar"
              tone="warning"
              aria-label="Daily builds sparkline"
            />
          </div>
        </div>
      </section>

      {/* Comparison: Grouped / Stacked / Horizontal Bar + Waterfall */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Comparison · Column, Bar &amp; Waterfall
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Grouped / Stacked Bars &amp; Cumulative Waterfall Bridge
            </h3>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div style={{ width: 170 }}>
              <SegmentedControl<"grouped" | "stacked">
                aria-label="Bar layout mode"
                value={barMode}
                onValueChange={setBarMode}
                options={[
                  { value: "grouped", label: "Grouped" },
                  { value: "stacked", label: "Stacked" },
                ]}
              />
            </div>
            <div style={{ width: 170 }}>
              <SegmentedControl<"vertical" | "horizontal">
                aria-label="Bar orientation"
                value={barOrient}
                onValueChange={setBarOrient}
                options={[
                  { value: "vertical", label: "Column" },
                  { value: "horizontal", label: "Bar" },
                ]}
              />
            </div>
          </div>
        </div>

        <div
          className="site-grid"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}
        >
          <BarChart
            aria-label="Quarterly active users by surface (k)"
            seriesData={MULTI_BAR_DATA}
            mode={barMode}
            orientation={barOrient}
            unit="k"
            height={230}
          />
          <WaterfallChart
            aria-label="Quarterly ARR bridge ($k)"
            unit="k"
            totalLabel="Net ARR"
            height={230}
            data={[
              { label: "Start", delta: 120 },
              { label: "New", delta: 48 },
              { label: "Expand", delta: 24 },
              { label: "Churn", delta: -18 },
              { label: "Downgrade", delta: -9 },
            ]}
          />
        </div>
      </section>

      {/* Proportion & Polar: Pie / Donut + Radar */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Proportion &amp; Polar · Pie, Donut &amp; Radar
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Part-to-Whole Allocation &amp; Multi-Axis Capability Profile
            </h3>
          </div>
          <div style={{ width: 160 }}>
            <SegmentedControl<"donut" | "pie">
              aria-label="Pie variant"
              value={pieStyle}
              onValueChange={setPieStyle}
              options={[
                { value: "donut", label: "Donut" },
                { value: "pie", label: "Pie" },
              ]}
            />
          </div>
        </div>

        <div
          className="site-grid"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}
        >
          <PieChart
            aria-label="Bundle footprint by layer (KB)"
            innerRadiusRatio={pieStyle === "donut" ? 0.58 : 0}
            unit=" KB"
            height={250}
            data={[
              { label: "tokens", value: 4.2, tone: "accent" },
              { label: "css", value: 8.4, tone: "success" },
              { label: "optics", value: 5.6, tone: "warning" },
              { label: "icons", value: 4.6, tone: "purple" },
              { label: "react", value: 18.2, tone: "danger" },
              { label: "charts", value: 14.1, tone: "cyan" },
            ]}
          />
          <RadarChart
            aria-label="Design system benchmark profile"
            axes={["A11y", "Motion", "Themes", "Perf", "DX", "SSR"]}
            max={100}
            height={250}
            series={[
              { id: "utsuri", label: "Utsuri v2", tone: "accent", values: [96, 94, 98, 95, 92, 97] },
              { id: "baseline", label: "Legacy UI", tone: "warning", values: [72, 60, 58, 70, 68, 65] },
            ]}
          />
        </div>
      </section>

      {/* Distribution: Scatter/Bubble + Heatmap */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Distribution &amp; Correlation · Scatter &amp; Heatmap
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Bubble Correlation Plot &amp; Weekly Traffic Density Matrix
          </h3>
        </div>

        <div
          className="site-grid"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}
        >
          <ScatterChart
            aria-label="Endpoint latency vs payload size"
            xLabel="Payload KB"
            yLabel="Latency ms"
            height={230}
            data={[
              { label: "/tokens", x: 4.2, y: 6.1, size: 18, tone: "success" },
              { label: "/search", x: 12.5, y: 11.4, size: 42, tone: "accent" },
              { label: "/analytics", x: 28.0, y: 18.2, size: 65, tone: "warning" },
              { label: "/export", x: 46.5, y: 27.8, size: 84, tone: "danger" },
              { label: "/auth", x: 6.8, y: 8.9, size: 30, tone: "accent" },
              { label: "/theme", x: 3.1, y: 4.5, size: 22, tone: "success" },
              { label: "/reports", x: 34.2, y: 21.6, size: 54, tone: "warning" },
            ]}
          />
          <HeatmapChart
            aria-label="Weekly API request density (k/hr)"
            data={HEATMAP_DATA}
            tone="accent"
            unit="k"
            height={230}
          />
        </div>
      </section>

      {/* Conversion, Hierarchy & Flow: Funnel + Treemap + Sankey */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Hierarchy &amp; Flow · Funnel, Treemap &amp; Sankey
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Conversion Funnel, Package Treemap &amp; Traffic Sankey Diagram
          </h3>
        </div>

        <div
          className="site-grid"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}
        >
          <FunnelChart
            aria-label="Onboarding conversion funnel"
            height={240}
            data={[
              { label: "Visited Docs", value: 12400, tone: "accent" },
              { label: "Installed CLI", value: 6820, tone: "accent" },
              { label: "First Build", value: 4190, tone: "success" },
              { label: "Deployed Prod", value: 2180, tone: "success" },
            ]}
          />
          <TreemapChart
            aria-label="Workspace bundle breakdown (KB)"
            unit=" KB"
            height={240}
            data={[
              { path: "core/tokens", value: 4.2, tone: "accent" },
              { path: "core/css", value: 8.4, tone: "accent" },
              { path: "core/optics", value: 5.6, tone: "warning" },
              { path: "ui/react", value: 18.2, tone: "success" },
              { path: "ui/charts", value: 14.1, tone: "success" },
              { path: "ui/icons", value: 4.6, tone: "danger" },
            ]}
          />
        </div>

        <SankeyChart
          aria-label="Request routing flow (k req/min)"
          unit="k"
          height={240}
          nodes={[
            { id: "organic", label: "Organic", tone: "accent" },
            { id: "direct", label: "Direct", tone: "success" },
            { id: "edge", label: "Edge Cache", tone: "accent" },
            { id: "origin", label: "Origin API", tone: "warning" },
            { id: "ok", label: "200 OK", tone: "success" },
            { id: "err", label: "5xx Retry", tone: "danger" },
          ]}
          links={[
            { source: "organic", target: "edge", value: 62 },
            { source: "organic", target: "origin", value: 18 },
            { source: "direct", target: "edge", value: 44 },
            { source: "direct", target: "origin", value: 26 },
            { source: "edge", target: "ok", value: 106 },
            { source: "origin", target: "ok", value: 39 },
            { source: "origin", target: "err", value: 5 },
          ]}
        />
      </section>
    </div>
  );
}
