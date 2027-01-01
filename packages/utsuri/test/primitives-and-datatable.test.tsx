import { describe, expect, test } from "bun:test";
import React, { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Avatar,
  Code,
  DataTable,
  DatePicker,
  DisabledProvider,
  Fieldset,
  FileDropZone,
  IconButton,
  Kbd,
  Localization,
  Spinner,
  Stepper,
  Textarea,
  UploadQueue,
  type ColumnDef,
  type SortingState,
} from "../src/index.tsx";
import { matchesAccept } from "../src/entry.tsx";

describe("Foundational primitives (Textarea, IconButton, Kbd, Code, Spinner, Stepper, Avatar status, DatePicker)", () => {
  test("Textarea renders ut-textarea, autosize, agent attributes, and disabled inheritance", () => {
    const ref = createRef<HTMLTextAreaElement>();
    const html = renderToStaticMarkup(
      <Fieldset disabled>
        <Textarea
          ref={ref}
          autosize
          className="custom-ta"
          style={{ minHeight: 120 }}
          data-agent-confirm="Submit note"
          data-agent-secret
          defaultValue="Hello"
        />
      </Fieldset>,
    );
    expect(html).toContain('class="ut-textarea custom-ta"');
    expect(html).toContain('data-autosize=""');
    expect(html).toContain("disabled");
    expect(html).toContain('data-agent-confirm="Submit note"');
    expect(html).toContain('data-agent-secret=""');
    expect(html).toContain("min-height:120px");
  });

  test("IconButton renders accessible icon button, sizes, variants, pending, and Tooltip without nested buttons", () => {
    const html = renderToStaticMarkup(
      <>
        <IconButton icon="plus" variant="primary" size="sm" aria-label="Add item" tooltip="Add item" />
        <IconButton icon="trash" variant="danger" size="lg" aria-label="Remove" pending />
        <DisabledProvider disabled>
          <IconButton icon="bell" aria-label="Alerts" focusableWhenDisabled />
        </DisabledProvider>
      </>,
    );
    expect(html).toContain('class="ut-icon-btn"');
    expect(html).toContain('aria-label="Add item"');
    expect(html).toContain('data-variant="primary"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('data-pending=""');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("data-base-ui-tooltip-trigger");
    expect(html.match(/<button\b/g)).toHaveLength(3);
    expect(html.match(/<\/button>/g)).toHaveLength(3);
  });

  test("Kbd, Code, Spinner, Stepper, and Avatar status render semantics and localization", () => {
    const html = renderToStaticMarkup(
      <Localization locale="ja-JP">
        <Kbd className="custom-kbd">⌘K</Kbd>
        <Code className="custom-code">utsuri/tokens</Code>
        <Spinner size="lg" className="custom-spin" />
        <Spinner size="sm" label="同期中" />
        <Stepper
          orientation="vertical"
          activeId="review"
          steps={[
            { id: "setup", label: "Setup", description: "Configure workspace" },
            { id: "review", label: "Review", description: "Check contrast" },
            { id: "publish", label: "Publish" },
          ]}
        />
        <Avatar status="online">UT</Avatar>
        <Avatar status="busy" statusLabel="In a meeting">
          VD
        </Avatar>
        <Avatar status="away">QA</Avatar>
        <Avatar status="offline">OP</Avatar>
      </Localization>,
    );

    expect(html).toContain('<kbd class="ut-kbd custom-kbd">⌘K</kbd>');
    expect(html).toContain('<code class="ut-code custom-code">utsuri/tokens</code>');
    expect(html).toContain(
      'role="status" aria-label="読み込み中" data-size="lg" class="ut-spinner custom-spin"',
    );
    expect(html).toContain('aria-label="同期中" data-size="sm"');
    expect(html).toContain('class="ut-stepper-list" data-orientation="vertical" aria-label="進行状況"');
    expect(html).toContain('data-state="complete"');
    expect(html).toContain('data-state="current" aria-current="step"');
    expect(html).toContain('data-state="upcoming"');
    expect(html).toContain('data-status="online" role="img" aria-label="オンライン"');
    expect(html).toContain('data-status="busy" role="img" aria-label="In a meeting"');
    expect(html).toContain('data-status="away" role="img" aria-label="離席中"');
    expect(html).toContain('data-status="offline" role="img" aria-label="オフライン"');
  });

  test("DatePicker formats selected date per locale, renders placeholder, and emits hidden form input", () => {
    const html = renderToStaticMarkup(
      <Localization locale="de-DE">
        <DatePicker name="release" label="Veröffentlichung" defaultValue="2028-02-29" />
        <DatePicker name="empty" label="Ohne Datum" />
      </Localization>,
    );
    expect(html).toContain("29.02.2028");
    expect(html).toContain('name="release" value="2028-02-29"');
    expect(html).toContain("Datum auswählen");
    expect(html).not.toContain('name="empty"');
  });
});

describe("FileDropZone and UploadQueue accept filtering", () => {
  test("matchesAccept handles extensions, wildcards, exact MIME types, and rejections", () => {
    expect(matchesAccept({ name: "Theme.ITERMCOLORS", type: "" }, ".itermcolors,.xml,.plist")).toBe(true);
    expect(matchesAccept({ name: "palette.xml", type: "application/xml" }, ".itermcolors,.xml")).toBe(true);
    expect(matchesAccept({ name: "photo.png", type: "image/png" }, "image/*")).toBe(true);
    expect(matchesAccept({ name: "notes.txt", type: "text/plain; charset=utf-8" }, "text/plain")).toBe(true);
    expect(matchesAccept({ name: "any.bin", type: "application/octet-stream" }, "*/*")).toBe(true);
    expect(matchesAccept({ name: "doc.pdf", type: "application/pdf" }, ".itermcolors,image/*")).toBe(false);
    expect(matchesAccept({ name: "doc.pdf", type: "" }, "image/*")).toBe(false);
    expect(matchesAccept({ name: "any.bin", type: "" }, undefined)).toBe(true);
  });

  test("FileDropZone and UploadQueue forward accept attribute and localize typeError", () => {
    const html = renderToStaticMarkup(
      <Localization locale="zh-TW">
        <FileDropZone label="匯入主題" name="theme" accept=".itermcolors,.xml" />
        <UploadQueue label="佇列" accept="image/*" upload={async () => {}} />
      </Localization>,
    );
    expect(html).toContain('accept=".itermcolors,.xml"');
    expect(html).toContain('accept="image/*"');
    expect(html).toContain("不支援此檔案格式。");
  });
});

describe("DataTable production features", () => {
  interface Row {
    id: string;
    name: string;
    region: string;
  }

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "name", header: "Service" },
    { accessorKey: "region", header: "Region" },
  ];

  const rows: Row[] = [
    { id: "1", name: "tokens-solver", region: "ap-east-1" },
    { id: "2", name: "optics-blit", region: "us-west-2" },
  ];

  test("supports manualPagination with totalRows, controlled sorting/filter, pinnedColumns, columnToggle, and onRowClick", () => {
    const sorting: SortingState = [{ id: "name", desc: true }];
    const html = renderToStaticMarkup(
      <DataTable
        data={rows}
        columns={columns}
        pageSize={10}
        pageIndex={1}
        manualPagination
        manualSorting
        manualFiltering
        totalRows={42}
        sorting={sorting}
        globalFilter="opt"
        pinnedColumns={{ left: ["name"], right: ["region"] }}
        columnToggle
        onRowClick={() => {}}
      />,
    );
    expect(html).toContain("42 rows · page 2/5");
    expect(html).toContain('aria-sort="descending"');
    expect(html).toContain('value="opt"');
    expect(html).toContain('class="ut-sticky-left"');
    expect(html).toContain('class="ut-sticky-right"');
    expect(html).toContain('aria-label="Toggle columns"');
    expect(html).toContain('data-clickable=""');
    expect(html).toContain('tabindex="0"');
  });

  test("renders loading skeleton rows with aria-busy and preserves pinned column classes", () => {
    const html = renderToStaticMarkup(
      <DataTable data={[]} columns={columns} loading loadingRows={4} pinnedColumns={{ left: ["name"] }} />,
    );
    expect(html).toContain('aria-busy="true"');
    expect(html.match(/data-loading=""/g)).toHaveLength(4);
    expect(html.match(/class="ut-skeleton"/g)).toHaveLength(8);
    expect(html).toContain('class="ut-sticky-left"');
    expect(html).not.toContain("No matching rows");
  });
});
