import { useRef, useState } from "react";
import {
  Avatar,
  Button,
  Code,
  DataTable,
  DatePicker,
  FileDropZone,
  IconButton,
  Kbd,
  Spinner,
  Stepper,
  Textarea,
  UploadQueue,
  type ColumnDef,
  type SortingState,
  type UploadQueueHandle,
} from "utsuri";

interface ServiceRow {
  id: string;
  name: string;
  region: string;
  owner: string;
  latencyMs: number;
  notes: string;
}

const SERVER_ROWS: ServiceRow[] = [
  {
    id: "s1",
    name: "tokens-solver",
    region: "ap-east-1",
    owner: "Design",
    latencyMs: 4.2,
    notes: "OKLCH ramp",
  },
  {
    id: "s2",
    name: "optics-blit",
    region: "us-west-2",
    owner: "Graphics",
    latencyMs: 1.8,
    notes: "WebGL2 SDF",
  },
  {
    id: "s3",
    name: "iterm-parser",
    region: "eu-central-1",
    owner: "Platform",
    latencyMs: 9.5,
    notes: "Plist XML",
  },
  {
    id: "s4",
    name: "shadow-sheet",
    region: "ap-northeast-1",
    owner: "Web",
    latencyMs: 6.1,
    notes: "Constructable",
  },
];

const COLUMNS: ColumnDef<ServiceRow, unknown>[] = [
  { accessorKey: "id", header: "ID" },
  { accessorKey: "name", header: "Service" },
  { accessorKey: "region", header: "Region" },
  { accessorKey: "owner", header: "Owner" },
  { accessorKey: "notes", header: "Notes" },
  {
    id: "actions",
    header: "Actions",
    enableSorting: false,
    cell: ({ row }) => (
      <Button
        data-row-action={row.original.id}
        variant="ghost"
        onClick={() => {
          window.__wave5?.nestedClicks.push(row.original.id);
        }}
      >
        Ping
      </Button>
    ),
  },
];

declare global {
  interface Window {
    __wave5?: {
      committed: string[];
      iconClicks: number;
      droppedFiles: string[];
      enqueuedFiles: string[];
      rowClicks: string[];
      nestedClicks: string[];
      sortingChanges: SortingState[];
      filterChanges: string[];
      pageChanges: number[];
    };
  }
}

export function PrimitivesAndTable() {
  if (typeof window !== "undefined" && !window.__wave5) {
    window.__wave5 = {
      committed: [],
      iconClicks: 0,
      droppedFiles: [],
      enqueuedFiles: [],
      rowClicks: [],
      nestedClicks: [],
      sortingChanges: [],
      filterChanges: [],
      pageChanges: [],
    };
  }

  const [step, setStep] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [lastRow, setLastRow] = useState("");
  const uploadRef = useRef<UploadQueueHandle>(null);

  return (
    <div id="wave5-harness" className="fixture-stack" style={{ maxWidth: 680 }}>
      <section id="wave5-textarea">
        <Textarea
          id="ta-autosize"
          autosize
          aria-label="Release notes"
          defaultValue="Line one"
          onCommit={(value) => {
            window.__wave5?.committed.push(value);
          }}
        />
      </section>

      <section id="wave5-icon-buttons" className="ut-control-row">
        <IconButton
          id="ib-primary"
          icon="plus"
          variant="primary"
          size="sm"
          aria-label="Create item"
          tooltip="Create a new item"
          onClick={() => {
            if (window.__wave5) window.__wave5.iconClicks++;
          }}
        />
        <IconButton id="ib-ghost" icon="gear-six" variant="ghost" aria-label="Settings" />
        <IconButton
          id="ib-disabled"
          icon="bell"
          disabled
          focusableWhenDisabled
          aria-label="Muted alerts"
          tooltip="Alerts are disabled"
          onClick={() => {
            if (window.__wave5) window.__wave5.iconClicks += 100;
          }}
        />
      </section>

      <section id="wave5-display" className="ut-control-row">
        <Kbd id="w5-kbd">⌘K</Kbd>
        <Code id="w5-code">utsuri/tokens</Code>
        <Spinner id="w5-spinner" size="md" label="Loading tokens" />
        <Avatar id="w5-avatar-online" status="online">
          UT
        </Avatar>
        <Avatar id="w5-avatar-busy" status="busy">
          VD
        </Avatar>
        <Avatar id="w5-avatar-away" status="away">
          QA
        </Avatar>
        <Avatar id="w5-avatar-offline" status="offline">
          OP
        </Avatar>
      </section>

      <section id="wave5-stepper">
        <Stepper
          activeStep={step}
          steps={[
            { id: "a", label: "Draft", description: "Write spec" },
            { id: "b", label: "Verify", description: "Run browser checks" },
            { id: "c", label: "Ship", description: "Open pull request" },
          ]}
        />
        <Button id="w5-next-step" onClick={() => setStep((s) => (s + 1) % 4)}>
          Advance step
        </Button>
      </section>

      <section id="wave5-datepicker">
        <form id="w5-date-form">
          <DatePicker
            name="targetDate"
            label="Target date"
            defaultValue="2028-02-14"
            minValue="2028-02-01"
            maxValue="2028-02-29"
          />
          <button type="reset" id="w5-date-reset">
            Reset
          </button>
        </form>
      </section>

      <section id="wave5-files">
        <FileDropZone
          label="Drop theme"
          name="themeFile"
          accept=".itermcolors,.xml,image/*"
          onFilesChange={(files) => {
            if (window.__wave5) window.__wave5.droppedFiles = files.map((f) => f.name);
          }}
        />
        <UploadQueue
          ref={uploadRef}
          label="Upload themes"
          accept=".itermcolors,.json"
          upload={async () => {}}
          onChange={(items) => {
            if (window.__wave5) window.__wave5.enqueuedFiles = items.map((i) => i.file.name);
          }}
        />
        <button
          type="button"
          id="w5-enqueue-bad"
          onClick={() => {
            uploadRef.current?.enqueue([
              new File(["bad"], "malware.exe", { type: "application/x-msdownload" }),
            ]);
          }}
        >
          Enqueue bad
        </button>
        <button
          type="button"
          id="w5-enqueue-good"
          onClick={() => {
            uploadRef.current?.enqueue([new File(["{}"], "palette.json", { type: "application/json" })]);
          }}
        >
          Enqueue good
        </button>
      </section>

      <section id="wave5-table" style={{ width: 460 }}>
        <div className="ut-control-row" style={{ marginBottom: 8 }}>
          <Button id="w5-toggle-loading" onClick={() => setLoading((v) => !v)}>
            Toggle loading
          </Button>
          <output id="w5-last-row">{lastRow}</output>
        </div>
        <DataTable
          data={SERVER_ROWS}
          columns={COLUMNS}
          selectable
          pageSize={10}
          totalRows={42}
          manualPagination
          manualSorting
          manualFiltering
          sorting={sorting}
          onSortingChange={(next) => {
            setSorting(next);
            window.__wave5?.sortingChanges.push(next);
          }}
          globalFilter={globalFilter}
          onGlobalFilterChange={(next) => {
            setGlobalFilter(next);
            window.__wave5?.filterChanges.push(next);
          }}
          pageIndex={pageIndex}
          onPageIndexChange={(next) => {
            setPageIndex(next);
            window.__wave5?.pageChanges.push(next);
          }}
          pinnedColumns={{ left: ["id", "name"], right: ["actions"] }}
          loading={loading}
          loadingRows={3}
          columnToggle
          onRowClick={(row) => {
            window.__wave5?.rowClicks.push(row.id);
            setLastRow(row.id);
          }}
        />
      </section>
    </div>
  );
}
