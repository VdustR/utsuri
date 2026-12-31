import { describe, expect, test } from "bun:test";
import { createChartScene, renderChartSvg } from "@tanstack/charts";
import React, { createRef } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import {
  Button,
  ButtonGroup,
  Card,
  DataTable,
  DateRangeField,
  Dialog,
  FlowView,
  Input,
  Localization,
  Pagination,
  PasswordInput,
  SidebarShell,
  SizeMorph,
  TagInput,
  VirtualList,
  createLiveSeries,
  renderIconSvg,
  type ChartTone,
  type IconName,
  type IconSize,
} from "../src/index.tsx";
import { createDualAxesChart, createScatterChart } from "../src/chart-core/index.ts";
import { international } from "../src/international.ts";
import { mergeRefs } from "../src/merge-refs.ts";

describe("mergeRefs (React 19 cleanup-aware ref merging)", () => {
  test("forwards nodes to RefObjects, legacy callbacks, and React 19 cleanup callbacks", () => {
    const events: string[] = [];
    const objRef = createRef<{ id: string }>();
    const legacyRef = (node: { id: string } | null) => {
      events.push(`legacy:${node?.id ?? "null"}`);
    };
    const cleanupRef = (node: { id: string } | null) => {
      events.push(`cleanup-attach:${node?.id ?? "null"}`);
      return () => {
        events.push(`cleanup-detach:${node?.id ?? "null"}`);
      };
    };

    const merged = mergeRefs(undefined, objRef, null, legacyRef, cleanupRef);
    const element = { id: "btn-1" };
    const cleanup = merged(element);

    expect(objRef.current).toBe(element);
    expect(events).toEqual(["legacy:btn-1", "cleanup-attach:btn-1"]);
    expect(typeof cleanup).toBe("function");

    // React 19 calls the returned cleanup function instead of calling the callback ref with null.
    cleanup?.();
    expect(objRef.current).toBeNull();
    expect(events).toEqual(["legacy:btn-1", "cleanup-attach:btn-1", "legacy:null", "cleanup-detach:btn-1"]);
  });

  test("handles direct null detach and all-empty ref lists gracefully", () => {
    const empty = mergeRefs<HTMLElement>(undefined, null);
    expect(empty({} as HTMLElement)).toBeUndefined();

    const objRef = createRef<string>();
    const seen: Array<string | null> = [];
    const merged = mergeRefs<string>(objRef, (v) => {
      seen.push(v);
    });
    merged("mounted");
    expect(objRef.current).toBe("mounted");
    merged(null);
    expect(objRef.current).toBeNull();
    expect(seen).toEqual(["mounted", null]);
  });

  test("core components accept both RefObject and React 19 cleanup callback refs without error", () => {
    const btnRef = createRef<HTMLButtonElement>();
    const groupRef = createRef<HTMLDivElement>();
    const cardRef = createRef<HTMLDivElement>();
    const morphRef = createRef<HTMLSpanElement>();
    const shellRef = createRef<HTMLDivElement>();
    const pwRef = createRef<HTMLInputElement>();
    const inputRef = createRef<HTMLInputElement>();

    const html = renderToStaticMarkup(
      <>
        <Button ref={btnRef}>Save</Button>
        <Button ref={() => () => {}} variant="ghost">
          Cancel
        </Button>
        <ButtonGroup ref={groupRef}>
          <Button>One</Button>
        </ButtonGroup>
        <Card ref={cardRef}>Surface</Card>
        <SizeMorph ref={morphRef}>Ready</SizeMorph>
        <SidebarShell ref={shellRef} sidebar={<nav>Nav</nav>} sidebarTitle="Navigation">
          <main>Body</main>
        </SidebarShell>
        <PasswordInput ref={pwRef} aria-label="Password" />
        <Input ref={inputRef} aria-label="Email" />
      </>,
    );

    expect(html).toContain("Save");
    expect(html).toContain("ut-btn-group");
    expect(html).toContain("ut-card");
    expect(html).toContain("ut-size-morph");
    expect(html).toContain("ut-sidebar-shell");
    expect(html).toContain('type="password"');
  });
});

describe("ScatterChart & DualAxesChart fixes", () => {
  test("ScatterChart renders all 8 ChartTones without dropping purple, cyan, orange, or indigo", () => {
    const allTones: ChartTone[] = [
      "accent",
      "success",
      "warning",
      "danger",
      "purple",
      "cyan",
      "orange",
      "indigo",
    ];
    const data = allTones.map((tone, index) => ({
      label: `point-${tone}`,
      x: index + 1,
      y: (index + 1) * 10,
      tone,
    }));

    const model = createScatterChart({ data, xLabel: "Latency", yLabel: "Throughput" });
    if (!("marks" in model.definition)) throw new Error("Expected static chart definition");
    const scene = createChartScene(model.definition, { width: 400, height: 240 });
    expect(scene.points).toHaveLength(8);
    const svg = renderChartSvg(scene, { ariaLabel: model.ariaLabel });
    for (const tone of allTones) {
      expect(svg).toContain(`data-ts-key="scatter-${tone}"`);
      expect(svg).toContain(`point-${tone}"`);
    }
    expect(model.title).toBe("Latency vs Throughput");
  });

  test("ScatterChart and DualAxesChart localize comparison and axis suffixes", () => {
    const zh = international("zh-TW");
    const ja = international("ja-JP");
    const ar = international("ar-EG");

    const scatterZh = createScatterChart({ data: [], xLabel: "延遲", yLabel: "吞吐量" }, zh);
    const scatterJa = createScatterChart({ data: [], xLabel: "遅延", yLabel: "処理量" }, ja);
    const scatterAr = createScatterChart({ data: [], xLabel: "X", yLabel: "Y" }, ar);
    expect(scatterZh.title).toBe("延遲 與 吞吐量");
    expect(scatterJa.title).toBe("遅延 対 処理量");
    expect(scatterAr.title).toBe("X مقابل Y");

    const dualData = [{ label: "Jan", barValue: 10, lineValue: 20 }];
    const dualEn = createDualAxesChart({ data: dualData, barLabel: "Load", lineLabel: "Mean" });
    const dualZh = createDualAxesChart({ data: dualData, barLabel: "負載", lineLabel: "平均" }, zh);
    const dualJa = createDualAxesChart({ data: dualData, barLabel: "負荷", lineLabel: "平均" }, ja);
    const dualAr = createDualAxesChart({ data: dualData, barLabel: "الحمل", lineLabel: "المتوسط" }, ar);

    expect(dualEn.legend?.map((l) => l.label)).toEqual(["Load (L)", "Mean (R)"]);
    expect(dualZh.legend?.map((l) => l.label)).toEqual(["負載（左軸）", "平均（右軸）"]);
    expect(dualJa.legend?.map((l) => l.label)).toEqual(["負荷（左）", "平均（右）"]);
    expect(dualAr.legend?.map((l) => l.label)).toEqual(["الحمل (يسار)", "المتوسط (يمين)"]);
  });
});

describe("renderIconSvg escaping and runtime guards", () => {
  test('escapes &, ", <, and > in label and className and validates size', () => {
    const svg = renderIconSvg("check", {
      label: 'A & B "quoted" <script>alert(1)</script>',
      className: 'custom" onclick="evil() <>&',
      size: '" onload="xss()' as unknown as IconSize,
    });

    expect(svg).toContain('aria-label="A &amp; B &quot;quoted&quot; &lt;script&gt;alert(1)&lt;/script&gt;"');
    expect(svg).toContain('class="ut-icon custom&quot; onclick=&quot;evil() &lt;&gt;&amp;"');
    expect(svg).toContain('data-size="md"');
    expect(svg).not.toContain('onload="xss()');
    expect(svg).not.toContain("<script>");
  });

  test("handles unknown and prototype icon names gracefully without throwing", () => {
    const missing = renderIconSvg("does-not-exist" as unknown as IconName);
    const proto = renderIconSvg("constructor" as unknown as IconName);
    expect(missing).toContain("<svg ");
    expect(missing).toContain("></svg>");
    expect(proto).toContain("<svg ");
    expect(proto).toContain("></svg>");
  });
});

describe("DataTable localized Clear button", () => {
  test("localizes the selection bar Clear button across all supported locales", () => {
    const rows = [{ id: "1", name: "Alpha" }];
    const columns = [{ accessorKey: "name", header: "Name" }];
    const expected: ReadonlyArray<readonly [string, string]> = [
      ["en-US", "Clear"],
      ["zh-TW", "清除"],
      ["ja-JP", "クリア"],
      ["de-DE", "Auswahl aufheben"],
      ["ar-EG", "مسح"],
    ];

    for (const [locale, label] of expected) {
      const html = renderToStaticMarkup(
        <Localization locale={locale}>
          <DataTable data={rows} columns={columns} selectable />
        </Localization>,
      );
      expect(html).toContain(`>${label}</button>`);
      if (locale !== "en-US") {
        expect(html).not.toContain(">Clear</button>");
      }
    }
  });
});

describe("SSR useLayoutEffect warning suppression and live series subscription", () => {
  test("renderToString produces zero useLayoutEffect warnings across all components", () => {
    const errors: string[] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map((a) => String(a)).join(" "));
    };

    try {
      const rows = [{ id: "1", name: "Alpha" }];
      const columns = [{ accessorKey: "name", header: "Name" }];
      renderToString(
        <Localization locale="zh-TW">
          <FlowView viewKey="step-1" title="Step 1">
            <PasswordInput aria-label="Password" />
            <TagInput label="Tags" name="tags" defaultValue={["a"]} />
            <DateRangeField label="Dates" name="dates" />
          </FlowView>
          <Pagination totalPages={5} defaultPage={1} onPageChange={() => {}} />
          <DataTable data={rows} columns={columns} selectable />
          <VirtualList
            header={<span>Items</span>}
            items={rows}
            renderItem={(item) => <span>{item.name}</span>}
          />
          <Dialog trigger="Open" title="Details">
            Body
          </Dialog>
        </Localization>,
      );
    } finally {
      console.error = originalError;
    }

    const layoutWarnings = errors.filter((msg) => msg.includes("useLayoutEffect"));
    expect(layoutWarnings).toEqual([]);
  });

  test("createLiveSeries subscribe does not redundantly invoke listener synchronously", () => {
    const series = createLiveSeries({
      initialData: [1, 2],
      initialPaused: true,
      intervalMs: 10_000,
      nextPoint: (_, step) => step,
    });

    let calls = 0;
    const unsubscribe = series.subscribe(() => {
      calls++;
    });
    try {
      expect(calls).toBe(0);
      series.getSnapshot().setWindowSize(10);
      expect(calls).toBe(1);
    } finally {
      unsubscribe();
    }
  });
});
