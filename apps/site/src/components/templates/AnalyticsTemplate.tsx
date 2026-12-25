import { idCopied, idMessages } from "../copyFeedback";
import React, { useMemo, useState } from "react";
import {
  useActionFeedback,
  BarChart,
  Button,
  Card,
  DataTable,
  Drawer,
  DropdownMenu,
  Icon,
  LineChart,
  Progress,
  SegmentedControl,
  Select,
  Sparkline,
  type ColumnDef,
} from "utsuri";

interface ServiceMetric {
  id: string;
  service: string;
  region: "ap-east" | "us-west" | "eu-central";
  p95Ms: number;
  reqPerSec: number;
  errorRate: string;
  status: "Healthy" | "Degraded";
}

const SERVICES: ServiceMetric[] = [
  {
    id: "svc-1",
    service: "tokens-oklch-edge",
    region: "ap-east",
    p95Ms: 11.4,
    reqPerSec: 18420,
    errorRate: "0.01%",
    status: "Healthy",
  },
  {
    id: "svc-2",
    service: "optics-webgl-cdn",
    region: "ap-east",
    p95Ms: 14.8,
    reqPerSec: 12910,
    errorRate: "0.00%",
    status: "Healthy",
  },
  {
    id: "svc-3",
    service: "iterm-plist-parser",
    region: "us-west",
    p95Ms: 22.1,
    reqPerSec: 6340,
    errorRate: "0.04%",
    status: "Healthy",
  },
  {
    id: "svc-4",
    service: "static-site-router",
    region: "eu-central",
    p95Ms: 38.6,
    reqPerSec: 9410,
    errorRate: "0.18%",
    status: "Degraded",
  },
  {
    id: "svc-5",
    service: "icons-svg-sprite",
    region: "us-west",
    p95Ms: 9.2,
    reqPerSec: 24180,
    errorRate: "0.00%",
    status: "Healthy",
  },
  {
    id: "svc-6",
    service: "theme-sync-worker",
    region: "eu-central",
    p95Ms: 16.5,
    reqPerSec: 7850,
    errorRate: "0.02%",
    status: "Healthy",
  },
];

const SERIES_BY_RANGE = {
  "7d": {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    p50: [12, 11, 13, 10, 11, 9, 10],
    p95: [24, 22, 27, 21, 23, 19, 20],
    throughputDelta: "+14.2%",
    p50Delta: "-2.1ms",
    throughputSpark: [52, 58, 55, 67, 64, 74, 79],
    p50Spark: [14.2, 13.1, 15.0, 11.8, 12.4, 10.9, 10.4],
    multiplier: 1,
    bars: [
      { label: "Mon", value: 142 },
      { label: "Tue", value: 168 },
      { label: "Wed", value: 155 },
      { label: "Thu", value: 194 },
      { label: "Fri", value: 212 },
      { label: "Sat", value: 138 },
      { label: "Sun", value: 149 },
    ],
  },
  "30d": {
    labels: ["W1", "W2", "W3", "W4"],
    p50: [14, 13, 11, 10],
    p95: [29, 26, 22, 20],
    throughputDelta: "+28.6%",
    p50Delta: "-3.8ms",
    throughputSpark: [61, 68, 72, 79, 85, 88, 94],
    p50Spark: [15.4, 14.8, 13.2, 13.7, 12.1, 11.4, 11.6],
    multiplier: 1.18,
    bars: [
      { label: "W1", value: 620 },
      { label: "W2", value: 710 },
      { label: "W3", value: 790 },
      { label: "W4", value: 865 },
    ],
  },
  "90d": {
    labels: ["M1", "M2", "M3"],
    p50: [16, 13, 10],
    p95: [34, 25, 20],
    throughputDelta: "+64.0%",
    p50Delta: "-5.9ms",
    throughputSpark: [41, 49, 54, 63, 76, 89, 108],
    p50Spark: [18.1, 16.5, 17.0, 14.9, 13.6, 12.9, 12.2],
    multiplier: 1.36,
    bars: [
      { label: "M1", value: 1840 },
      { label: "M2", value: 2290 },
      { label: "M3", value: 2740 },
    ],
  },
} as const;

export function AnalyticsTemplate() {
  const exportResult = useActionFeedback();
  const trace = useActionFeedback();
  const [range, setRange] = useState<"7d" | "30d" | "90d">("7d");
  const [region, setRegion] = useState("all");
  const returnTarget = React.useRef<HTMLElement | null>(null);
  const [inspected, setInspected] = useState<ServiceMetric | null>(null);

  const visibleServices = useMemo(
    () => (region === "all" ? SERVICES : SERVICES.filter((s) => s.region === region)),
    [region],
  );

  const columns = useMemo<ColumnDef<ServiceMetric, unknown>[]>(
    () => [
      {
        accessorKey: "service",
        header: "Service",
        cell: (info) => <code className="ut-mono">{String(info.getValue())}</code>,
      },
      { accessorKey: "region", header: "Region" },
      {
        accessorKey: "p95Ms",
        header: "p95 Latency",
        cell: (info) => <span className="ut-mono">{Number(info.getValue()).toFixed(1)} ms</span>,
      },
      {
        accessorKey: "reqPerSec",
        header: "Req / sec",
        cell: (info) => <span className="ut-mono">{Number(info.getValue()).toLocaleString()}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: (info) => {
          const val = String(info.getValue());
          return (
            <span className="ut-badge" data-tone={val === "Healthy" ? "success" : "danger"}>
              {val}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: function Actions({ row }) {
          const rowCopy = useActionFeedback(idMessages);
          return (
            <>
              <DropdownMenu
                trigger={<Icon name="dots-three" size="sm" />}
                triggerClassName="ut-icon-btn"
                triggerAriaLabel={`Actions for ${row.original.service}`}
                items={[
                  {
                    id: "inspect",
                    label: "Inspect Service",
                    onSelect: (_, trigger) => {
                      returnTarget.current = trigger ?? null;
                      setInspected(row.original);
                    },
                  },
                  {
                    id: "copy",
                    label: "Copy Endpoint ID",
                    onSelect: () => void rowCopy.copy(row.original.id, idCopied),
                  },
                ]}
              />
              {rowCopy.feedback}
            </>
          );
        },
      },
    ],
    [],
  );

  const activeData = SERIES_BY_RANGE[range];
  const totalReqPerSec = visibleServices.reduce((sum, s) => sum + s.reqPerSec, 0);
  const scaledThroughput = ((totalReqPerSec * activeData.multiplier) / 1000).toFixed(1);
  const avgP50 = (
    (visibleServices.reduce((sum, s) => sum + s.p95Ms * 0.56, 0) / Math.max(visibleServices.length, 1)) *
    (range === "7d" ? 1 : range === "30d" ? 1.08 : 1.16)
  ).toFixed(1);
  const healthyCount = visibleServices.filter((s) => s.status === "Healthy").length;
  const healthPct = Math.round((healthyCount / Math.max(visibleServices.length, 1)) * 100);
  const regionScale = region === "all" ? 1 : visibleServices.length / SERVICES.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Header & Global Controls */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="ut-badge" data-tone="accent">
            Template · Analytics &amp; Reports
          </span>
          <h1 className="ut-display" style={{ fontSize: "clamp(1.6rem, 3vw, 2.2rem)", margin: "6px 0 4px" }}>
            Utsuri Telemetry
          </h1>
          <p className="ut-muted" style={{ margin: 0, fontSize: "var(--ut-type-body)" }}>
            OKLCH theme-reactive charts, KPI sparklines, and sortable TanStack Table — all updating live
            across themes.
          </p>
        </div>

        <div className="ut-toolbar" style={{ alignItems: "center" }}>
          <div style={{ width: 200 }}>
            <SegmentedControl<"7d" | "30d" | "90d">
              aria-label="Report timeframe"
              value={range}
              onValueChange={setRange}
              options={[
                { value: "7d", label: "7D" },
                { value: "30d", label: "30D" },
                { value: "90d", label: "90D" },
              ]}
            />
          </div>
          <div style={{ width: 175 }}>
            <Select
              name="an-region"
              label="Region"
              hideLabel
              value={region}
              onValueChange={setRegion}
              options={[
                { value: "all", label: "All Regions" },
                { value: "ap-east", label: "AP East" },
                { value: "us-west", label: "US West" },
                { value: "eu-central", label: "EU Central" },
              ]}
            />
          </div>
          <Button
            variant="primary"
            onClick={() => exportResult.report(`Demo CSV · ${range} · ${visibleServices.length} services`)}
          >
            <Icon name="download-simple" size="sm" /> Export CSV
          </Button>
        </div>
        {exportResult.feedback}
      </div>

      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        <div className="ut-kpi">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              Global Throughput
            </span>
            <span className="ut-badge" data-tone="success">
              {activeData.throughputDelta}
            </span>
          </div>
          <span className="ut-kpi-value">{scaledThroughput}k/s</span>
          <Sparkline
            aria-label="Global throughput trend"
            data={[...activeData.throughputSpark]}
            tone="accent"
            width={260}
            height={38}
          />
        </div>

        <div className="ut-kpi">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              Median p50 Latency
            </span>
            <span className="ut-badge" data-tone="success">
              {activeData.p50Delta}
            </span>
          </div>
          <span className="ut-kpi-value">{avgP50} ms</span>
          <Sparkline
            aria-label="Median p50 latency trend"
            data={[...activeData.p50Spark]}
            tone="success"
            width={260}
            height={38}
          />
        </div>

        <div className="ut-kpi">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              Service Health
            </span>
            <span className="ut-badge" data-tone={healthPct === 100 ? "success" : "warning"}>
              {healthyCount} / {visibleServices.length}
            </span>
          </div>
          <span className="ut-kpi-value">{healthPct}.0%</span>
          <Progress label="Healthy Endpoints" value={healthPct} />
        </div>

        <div className="ut-kpi">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              GPU Idle Draw
            </span>
            <span className="ut-badge">0 FPS</span>
          </div>
          <span className="ut-kpi-value">0.0%</span>
          <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            WebGL2 wakes strictly on motion
          </span>
        </div>
      </div>

      {/* Charts Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: 16,
        }}
      >
        <Card>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <strong className="ut-display">Latency Percentiles ({range.toUpperCase()})</strong>
              <p className="ut-muted" style={{ fontSize: "var(--ut-type-caption)", margin: "2px 0 0" }}>
                Hover points to inspect p50 vs p95 drift
              </p>
            </div>
            <LineChart
              aria-label="Latency percentiles"
              labels={[...activeData.labels]}
              unit=" ms"
              series={[
                { id: "p50", label: "p50 Median", tone: "accent", values: [...activeData.p50] },
                { id: "p95", label: "p95 Tail", tone: "warning", values: [...activeData.p95] },
              ]}
            />
          </div>
        </Card>

        <Card>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <strong className="ut-display">Theme Token Requests ({range.toUpperCase()})</strong>
              <p className="ut-muted" style={{ fontSize: "var(--ut-type-caption)", margin: "2px 0 0" }}>
                Thousands of requests served at the edge
              </p>
            </div>
            <BarChart
              data={activeData.bars.map((b) => ({
                ...b,
                value: Math.round(b.value * regionScale),
              }))}
              height={190}
            />
          </div>
        </Card>
      </div>

      {/* Sortable Service Table */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h2 className="ut-display" style={{ fontSize: "1.2rem", margin: 0 }}>
          Edge Services (Keyboard Sortable)
        </h2>
        {trace.feedback}
        <DataTable
          viewKey={region}
          data={visibleServices}
          columns={columns}
          searchable
          searchPlaceholder="Filter services or regions..."
          stickyHeader
        />
      </section>

      <Drawer
        open={inspected !== null}
        onOpenChange={(open) => {
          if (!open) setInspected(null);
        }}
        side="right"
        finalFocus={returnTarget}
        title={inspected?.service ?? "Service Inspector"}
        description={inspected ? `Region: ${inspected.region} · Status: ${inspected.status}` : undefined}
      >
        {inspected && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            <div className="ut-callout" data-tone={inspected.status === "Healthy" ? "success" : "danger"}>
              <strong>{inspected.status}</strong>
              <span className="ut-muted">
                p95 latency {inspected.p95Ms}ms · error rate {inspected.errorRate}
              </span>
            </div>
            <Progress label="Regional Capacity" value={inspected.status === "Healthy" ? 42 : 84} />
            <Button
              variant="primary"
              onClick={() => {
                trace.report(`Queued trace on ${inspected.service}.`);
                setInspected(null);
              }}
            >
              Run Live Trace
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
