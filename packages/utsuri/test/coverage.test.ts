import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { COMPONENT_DOCS } from "../../../apps/site/src/data/components";
import * as kit from "../src/index.tsx";

test("each Base UI component has a documented Utsuri entry", () => {
  const docs = new URL("../node_modules/@base-ui/react/docs/react/components/", import.meta.url);
  const aliases: Record<string, string> = { menu: "dropdown-menu", separator: "divider" };
  const pages = new Map(COMPONENT_DOCS.map((doc) => [doc.slug, doc]));
  expect(pages.size).toBe(COMPONENT_DOCS.length);
  const missing = [];
  for (const file of readdirSync(docs).filter((f) => f.endsWith(".md"))) {
    const name = file.slice(0, -3);
    const slug = aliases[name] ?? name;
    const api =
      slug === "otp-field"
        ? "OTPField"
        : slug === "toast"
          ? "ToastViewport"
          : slug.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
    const page = pages.get(slug);
    if (!page || !(api in kit) || !page.example.includes(api)) missing.push(name);
  }
  expect(missing).toEqual([]);
});

test("new public components require a catalog example or an explicit composition owner", () => {
  const imports = new Set(
    COMPONENT_DOCS.flatMap(({ example }) =>
      example.split("\n")[0]!.slice("import { ".length).split(" }")[0]!.split(", "),
    ),
  );
  const groups = {
    charts: [
      "ChartStreamBar",
      "Chart",
      "BarChart",
      "DualAxesChart",
      "FunnelChart",
      "GaugeChart",
      "HeatmapChart",
      "MetricTile",
      "PieChart",
      "RadarChart",
      "RollingNumber",
      "SankeyChart",
      "ScatterChart",
      "Sparkline",
      "TreemapChart",
      "WaterfallChart",
    ],
    input: ["ComposerInput", "PasswordInput", "SearchInput", "Textarea"],
    button: ["ButtonGroup", "IconButton", "Swap", "SizeMorph"],
    badge: ["Code", "Kbd"],
    progress: ["Spinner"],
    "flow-view": ["Stepper"],
    calendar: ["DatePicker"],
    fieldset: ["DisabledProvider", "Localization", "ThemeProvider"],
    card: ["Callout"],
    breadcrumb: ["Link"],
    drawer: ["SidebarShell"],
    "dropdown-menu": ["MenuItemContent"],
  };
  for (const [slug, members] of Object.entries(groups)) {
    expect(COMPONENT_DOCS.some((doc) => doc.slug === slug)).toBe(true);
    for (const member of members) {
      expect(member in kit).toBe(true);
      imports.add(member);
    }
  }
  const missing = Object.entries(kit)
    .filter(
      ([name, value]) =>
        /^[A-Z]/.test(name) &&
        (typeof value === "function" || (value && typeof value === "object" && "$$typeof" in value)) &&
        !imports.has(name),
    )
    .map(([name]) => name);
  expect(missing).toEqual([]);
});

test("each catalog component has an accessibility review task", async () => {
  const plan = await Bun.file(new URL("../../../docs/accessibility.md", import.meta.url)).text();
  const tasks = Array.from(plan.matchAll(/^\| ([a-z][a-z-]*) \| [^|]+ \|$/gm), (row) => row[1]);
  expect(tasks.sort()).toEqual(COMPONENT_DOCS.map((doc) => doc.slug).sort());
  const criteria = Array.from(
    plan.matchAll(
      /^\| \[([\d.]+) .*?\]\(https:\/\/www\.w3\.org\/TR\/WCAG22\/#.+?\) \| A{1,3} \| (Kit|Host|Shared|Media) \| /gm,
    ),
    (row) => row[1],
  );
  expect(criteria.length).toBe(86);
  expect(new Set(criteria).size).toBe(86);
});
