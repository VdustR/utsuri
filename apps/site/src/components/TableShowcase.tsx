import { idCopied, idMessages } from "./copyFeedback";
import React, { useMemo, useState } from "react";
import {
  Swap,
  useActionFeedback,
  useRemovalHistory,
  Button,
  DataTable,
  AlertDialog,
  Drawer,
  DropdownMenu,
  Icon,
  SegmentedControl,
  Select,
  Switch,
  type ColumnDef,
  type TableDensity,
} from "utsuri";

interface ServiceRow {
  id: string;
  name: string;
  region: string;
  status: "healthy" | "degraded" | "offline";
  latencyMs: number;
  requestsPerMin: number;
  owner: string;
}

const INITIAL_SERVICES: ServiceRow[] = [
  {
    id: "svc-01",
    name: "tokens-solver",
    region: "ap-east-1",
    status: "healthy",
    latencyMs: 4.2,
    requestsPerMin: 14200,
    owner: "Design Systems",
  },
  {
    id: "svc-02",
    name: "optics-blit",
    region: "ap-northeast-1",
    status: "healthy",
    latencyMs: 1.8,
    requestsPerMin: 38900,
    owner: "Graphics",
  },
  {
    id: "svc-03",
    name: "iterm-parser",
    region: "us-west-2",
    status: "degraded",
    latencyMs: 28.4,
    requestsPerMin: 6410,
    owner: "Core Platform",
  },
  {
    id: "svc-04",
    name: "shadow-sheet",
    region: "eu-central-1",
    status: "healthy",
    latencyMs: 6.1,
    requestsPerMin: 9850,
    owner: "Web Platform",
  },
  {
    id: "svc-05",
    name: "ime-guard",
    region: "ap-northeast-1",
    status: "healthy",
    latencyMs: 3.5,
    requestsPerMin: 22100,
    owner: "A11y",
  },
  {
    id: "svc-06",
    name: "theme-sync",
    region: "us-east-1",
    status: "offline",
    latencyMs: 0,
    requestsPerMin: 0,
    owner: "Edge",
  },
  {
    id: "svc-07",
    name: "contrast-audit",
    region: "eu-west-1",
    status: "healthy",
    latencyMs: 11.2,
    requestsPerMin: 5300,
    owner: "A11y",
  },
  {
    id: "svc-08",
    name: "icon-registry",
    region: "ap-east-1",
    status: "healthy",
    latencyMs: 2.1,
    requestsPerMin: 41200,
    owner: "Design Systems",
  },
  {
    id: "svc-09",
    name: "flip-engine",
    region: "us-west-2",
    status: "degraded",
    latencyMs: 19.7,
    requestsPerMin: 12450,
    owner: "Motion",
  },
  {
    id: "svc-10",
    name: "dialog-layer",
    region: "ap-northeast-1",
    status: "healthy",
    latencyMs: 5.0,
    requestsPerMin: 18700,
    owner: "Core Platform",
  },
];

const VIRTUAL_10K_ROWS: ServiceRow[] = Array.from({ length: 10000 }, (_, i) => {
  const statuses: ServiceRow["status"][] = ["healthy", "healthy", "healthy", "degraded", "offline"];
  const regions = ["ap-east-1", "ap-northeast-1", "us-west-2", "eu-central-1"];
  return {
    id: `row-${String(i + 1).padStart(5, "0")}`,
    name: `utsuri-node-${String(i + 1).padStart(5, "0")}`,
    region: regions[i % regions.length]!,
    status: statuses[i % statuses.length]!,
    latencyMs: Number((1.5 + ((i * 13) % 450) / 10).toFixed(1)),
    requestsPerMin: 1000 + ((i * 7919) % 48000),
    owner: i % 2 === 0 ? "Design Systems" : "Core Platform",
  };
});

function StatusBadge({ status }: { status: ServiceRow["status"] }) {
  const tone = status === "healthy" ? "success" : status === "offline" ? "danger" : "accent";
  return (
    <span className="ut-badge" data-tone={tone}>
      {status}
    </span>
  );
}

const tokenRows = [
  { token: "--ut-text", role: "Primary Body Copy", contrast: "11.8:1" },
  { token: "--ut-accent", role: "Primary Action (Ansi 4)", contrast: "4.9:1" },
  { token: "--ut-warning", role: "Amber Warning + Dark Ink", contrast: "10.6:1" },
];

const tokenColumns: ColumnDef<(typeof tokenRows)[number]>[] = [
  { accessorKey: "token", header: "Token", enableSorting: false },
  { accessorKey: "role", header: "Role", enableSorting: false },
  { accessorKey: "contrast", header: "Contrast", enableSorting: false },
];

export function TableShowcase() {
  const batch = useActionFeedback();
  const removal = useActionFeedback();

  // Tier 2 state
  const [density, setDensity] = useState<TableDensity>("default");
  const [striped, setStriped] = useState(true);

  // Tier 3 state
  const history = useRemovalHistory();
  const undo = React.useRef<HTMLButtonElement>(null);
  const services = useMemo(
    () => INITIAL_SERVICES.filter((row) => !history.removed.has(row.id)),
    [history.removed],
  );
  const [statusFilter, setStatusFilter] = useState("all");
  const [tableLoading, setTableLoading] = useState(false);

  // Tier 4 state (Inspect Drawer + Delete Dialog)
  const [virtualRows, setVirtualRows] = useState<ServiceRow[]>(VIRTUAL_10K_ROWS);
  const returnTarget = React.useRef<HTMLElement | null>(null);
  const [inspectedRow, setInspectedRow] = useState<ServiceRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ServiceRow | null>(null);

  const filteredServices = useMemo(
    () => (statusFilter === "all" ? services : services.filter((s) => s.status === statusFilter)),
    [services, statusFilter],
  );

  const tier3Columns: ColumnDef<ServiceRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Service",
        cell: (info) => <code className="ut-mono">{String(info.getValue())}</code>,
      },
      { accessorKey: "region", header: "Region" },
      {
        accessorKey: "status",
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue() as ServiceRow["status"]} />,
      },
      {
        accessorKey: "latencyMs",
        header: "p95 (ms)",
        cell: (info) => <span className="ut-mono">{Number(info.getValue()).toFixed(1)} ms</span>,
      },
      {
        accessorKey: "requestsPerMin",
        header: "RPM",
        cell: (info) => <span className="ut-mono">{Number(info.getValue()).toLocaleString()}</span>,
      },
    ],
    [],
  );

  const tier4Columns: ColumnDef<ServiceRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: "id",
        header: "ID",
        cell: (info) => <code className="ut-mono ut-muted">{String(info.getValue())}</code>,
      },
      {
        accessorKey: "name",
        header: "Node",
        cell: (info) => <strong>{String(info.getValue())}</strong>,
      },
      { accessorKey: "region", header: "Region" },
      {
        accessorKey: "status",
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue() as ServiceRow["status"]} />,
      },
      {
        accessorKey: "latencyMs",
        header: "Latency",
        cell: (info) => <span className="ut-mono">{Number(info.getValue()).toFixed(1)} ms</span>,
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: function Actions({ row }) {
          const rowCopy = useActionFeedback(idMessages);
          return (
            <>
              <DropdownMenu
                trigger={<Icon name="dots-three" size="md" />}
                triggerClassName="ut-icon-btn"
                triggerAriaLabel={`Actions for ${row.original.name}`}
                items={[
                  {
                    id: "inspect",
                    label: "Inspect Node",
                    icon: <Icon name="sidebar-simple" size="sm" />,
                    onSelect: (_, trigger) => {
                      returnTarget.current = trigger ?? null;
                      setInspectedRow(row.original);
                    },
                  },
                  {
                    id: "copy",
                    label: "Copy Node ID",
                    icon: <Icon name="copy" size="sm" />,
                    onSelect: () => {
                      void rowCopy.copy(row.original.id, idCopied);
                    },
                  },
                  {
                    id: "delete",
                    label: "Decommission",
                    icon: <Icon name="trash" size="sm" />,
                    tone: "danger",
                    separatorBefore: true,
                    onSelect: (_, trigger) => {
                      returnTarget.current = trigger ?? null;
                      setPendingDelete(row.original);
                    },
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <h3 className="ut-display site-example-title">Semantic Table</h3>
          </div>
          <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            React · Static rows
          </span>
        </div>

        <DataTable searchable={false} data={tokenRows} columns={tokenColumns} />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <h3 className="ut-display site-example-title">
              Sticky Header + Sticky First &amp; Last Columns + Density
            </h3>
          </div>
          <div className="site-row" style={{ gap: 12, minWidth: 0, maxWidth: "100%" }}>
            <div style={{ width: "min(276px, 100%)", fontSize: "var(--ut-type-label)" }}>
              <SegmentedControl<TableDensity>
                aria-label="Table density"
                value={density}
                onValueChange={setDensity}
                options={[
                  { value: "compact", label: "Compact" },
                  { value: "default", label: "Default" },
                  { value: "relaxed", label: "Relaxed" },
                ]}
              />
            </div>
            <label className="site-row" style={{ gap: 6, fontSize: "var(--ut-type-label)" }}>
              <Switch aria-label="Toggle striped rows" checked={striped} onCheckedChange={setStriped} />
              <span>Striped</span>
            </label>
          </div>
        </div>

        <div className="ut-scroll-frame" data-tier2-frame="">
          <div className="ut-scroll-y" style={{ maxHeight: 230, overflow: "auto" }}>
            <table
              className="ut-table"
              data-sticky-header=""
              data-density={density === "default" ? undefined : density}
              data-striped={striped ? "" : undefined}
              style={{ minWidth: 880 }}
            >
              <thead>
                <tr>
                  <th className="ut-sticky-left">Service</th>
                  <th>Region</th>
                  <th>Status</th>
                  <th>Owner</th>
                  <th className="ut-num">p95 Latency</th>
                  <th className="ut-num">Requests / min</th>
                  <th className="ut-sticky-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {INITIAL_SERVICES.map((svc) => (
                  <tr key={svc.id}>
                    <td className="ut-sticky-left ut-mono">{svc.name}</td>
                    <td>{svc.region}</td>
                    <td>
                      <StatusBadge status={svc.status} />
                    </td>
                    <td>{svc.owner}</td>
                    <td className="ut-num">{svc.latencyMs.toFixed(1)} ms</td>
                    <td className="ut-num">{svc.requestsPerMin.toLocaleString()}</td>
                    <td className="ut-sticky-right">
                      <button
                        type="button"
                        className="ut-btn"
                        data-variant="ghost"
                        style={{
                          padding: "4px 8px",
                          minHeight: "var(--ut-touch-target, 28px)",
                          fontSize: "var(--ut-type-caption)",
                        }}
                        onClick={(event) => {
                          returnTarget.current = event.currentTarget;
                          setInspectedRow(svc);
                        }}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Sorting, Search, Status Filter, Row Multi-Selection &amp; Pagination
          </h3>
        </div>

        <div className="site-row">
          <button
            type="button"
            className="ut-btn"
            ref={undo}
            aria-disabled={!history.last.length}
            onClick={() => {
              if (!history.last.length) return;
              history.undo();
              batch.report(`Restored ${history.last.length} service(s).`);
            }}
          >
            Undo removal
          </button>
          {batch.feedback}
        </div>
        <DataTable
          data={filteredServices}
          columns={tier3Columns}
          pageSize={5}
          selectable
          stickyHeader
          searchPlaceholder="Search services..."
          toolbarExtra={
            <div style={{ width: 176 }}>
              <Select
                label="Filter by status"
                hideLabel
                value={statusFilter}
                onValueChange={setStatusFilter}
                options={[
                  { value: "all", label: "Status: All" },
                  { value: "healthy", label: "Status: Healthy" },
                  { value: "degraded", label: "Status: Degraded" },
                  { value: "offline", label: "Status: Offline" },
                ]}
              />
            </div>
          }
          batchActions={(selected, clear) => (
            <>
              <Button
                variant="danger"
                onClick={() => {
                  history.remove(selected.map((row) => row.id));
                  clear();
                  batch.report(`Removed ${selected.length} service(s).`);
                  undo.current?.focus();
                }}
              >
                <Icon name="trash" size="sm" />{" "}
                <Swap reserve={[`Remove (${services.length})`]}>Remove ({selected.length})</Swap>
              </Button>
            </>
          )}
        />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            10,000-Row Virtualized Table + Sticky Header + Row Actions (Dropdown → Drawer / Dialog)
          </h3>
        </div>

        {removal.feedback}
        <DataTable
          data={virtualRows}
          columns={tier4Columns}
          virtualized
          stickyHeader
          maxHeight={300}
          density="compact"
          searchPlaceholder="Filter 10,000 nodes..."
        />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h3 className="ut-display site-example-title">
              Pinned Columns, Column Toggle, Loading Skeleton &amp; Keyboard Row Activation
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
              Click or press Enter on any row to inspect details. Nested controls stay independent.
            </p>
          </div>
          <label className="site-row" style={{ gap: 6, fontSize: "var(--ut-type-label)" }}>
            <Switch
              aria-label="Toggle table loading skeleton"
              checked={tableLoading}
              onCheckedChange={setTableLoading}
            />
            <span>Loading</span>
          </label>
        </div>

        <DataTable
          data={INITIAL_SERVICES}
          columns={tier3Columns}
          pageSize={5}
          striped
          stickyHeader
          columnToggle
          loading={tableLoading}
          loadingRows={5}
          pinnedColumns={{ left: ["name"], right: ["requestsPerMin"] }}
          onRowClick={(row) => setInspectedRow(row)}
          searchPlaceholder="Filter services..."
        />
      </section>

      {/* Shared Cross-Component Overlays (Drawer + Cancel-First Danger Dialog) */}
      {inspectedRow && (
        <Drawer
          open={Boolean(inspectedRow)}
          onOpenChange={(open) => {
            if (!open) setInspectedRow(null);
          }}
          finalFocus={returnTarget}
          title={inspectedRow.name}
          description={`Region ${inspectedRow.region} · Owned by ${inspectedRow.owner}`}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="site-row">
              <span className="ut-muted">Status:</span>
              <StatusBadge status={inspectedRow.status} />
            </div>
            <div className="ut-card" style={{ background: "var(--ut-canvas)" }}>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                p95 Latency
              </div>
              <div className="ut-mono" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {inspectedRow.latencyMs.toFixed(1)} ms
              </div>
            </div>
            <div className="ut-card" style={{ background: "var(--ut-canvas)" }}>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Throughput
              </div>
              <div className="ut-mono" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {inspectedRow.requestsPerMin.toLocaleString()} req/min
              </div>
            </div>
          </div>
        </Drawer>
      )}

      {pendingDelete && (
        <AlertDialog
          open={Boolean(pendingDelete)}
          onOpenChange={(open) => {
            if (!open) setPendingDelete(null);
          }}
          finalFocus={returnTarget}
          title={`Decommission ${pendingDelete.name}?`}
          description="This removes the service from the dataset. You cannot restore it from this table."
          cancelLabel="Cancel"
          confirmLabel="Decommission"
          confirmVariant="danger"
          onConfirm={() => {
            const target = pendingDelete;
            const row = returnTarget.current?.closest("tr");
            const action = (sibling?: Element | null) =>
              sibling?.querySelector<HTMLElement>('button[aria-haspopup="menu"]');
            returnTarget.current =
              action(row?.nextElementSibling) ??
              action(row?.previousElementSibling) ??
              row?.closest("section")?.querySelector("input[type=search]") ??
              null;
            setVirtualRows((prev) => prev.filter((r) => r.id !== target.id));
            setPendingDelete(null);
            removal.report(`Removed ${target.name} (${target.id}).`);
          }}
        />
      )}
    </div>
  );
}
