import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  OPTICS_AMBIENT_CLASSES,
  OPTICS_INTERACTIVE_CLASSES,
  OPTICS_PLANAR_CONTAINERS,
  OPTICS_PLANAR_ITEMS,
} from "../src/optics/manifest.ts";

const ROOT = path.resolve(import.meta.dir, "../../..");
const INDEX_CSS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/index.css"), "utf8");
const NO_RESET_CSS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/no-reset.css"), "utf8");
const RESET_CSS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/reset.css"), "utf8");
const BASE_CSS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/base.css"), "utf8");
const COMPONENTS_CSS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/components.css"), "utf8");
const UTILITIES_CSS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/utilities.css"), "utf8");
const SHADOW_TS = readFileSync(path.join(ROOT, "packages/utsuri/src/css/shadow.ts"), "utf8");
const OPTICS_ENGINE_TS = readFileSync(path.join(ROOT, "packages/utsuri/src/optics/engine.ts"), "utf8");

function extractBlocks(css: string, selector: string): string[] {
  const blocks: string[] = [];
  let idx = 0;
  while (true) {
    const pos = css.indexOf(selector, idx);
    if (pos === -1) break;
    const braceStart = css.indexOf("{", pos);
    if (braceStart === -1) break;
    const header = css.slice(pos, braceStart);
    if (header.includes("\n\n")) {
      idx = pos + selector.length;
      continue;
    }
    let depth = 0;
    let end = braceStart;
    for (let i = braceStart; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    blocks.push(css.slice(pos, end));
    idx = end;
  }
  return blocks;
}

describe("utsuri/styles.css transition & surface consistency contract", () => {
  test("every direct trigger control implements Flat Matte + Top Horizon Thread (--ut-px) and is tracked by optics", () => {
    const triggers = [".ut-btn", ".ut-btn-group", ".ut-select-trigger", ".ut-pagination-btn"];
    for (const sel of triggers) {
      const blocks = extractBlocks(COMPONENTS_CSS, `${sel}`);
      const combined = blocks.join("\n");
      expect(combined).toContain("var(--ut-px, 50%)");
      expect(OPTICS_ENGINE_TS).toContain(sel);
    }
  });

  test("every OPTICS_PLANAR_CONTAINERS & OPTICS_PLANAR_ITEMS entry is wired into Continuous Light Plane with gap: 0", () => {
    for (const container of OPTICS_PLANAR_CONTAINERS) {
      expect(COMPONENTS_CSS).toContain(`.${container}`);
    }
    for (const item of OPTICS_PLANAR_ITEMS) {
      expect(COMPONENTS_CSS).toContain(`.${item}::before`);
      expect(COMPONENTS_CSS).toContain(`.${item}::after`);
    }
    // Guard against duplicate .ut-nav-list rules re-introducing non-zero gap
    const navListBlocks = extractBlocks(COMPONENTS_CSS, ".ut-nav-list {");
    expect(navListBlocks.length).toBeGreaterThan(0);
    for (const block of navListBlocks) {
      expect(block).not.toMatch(/gap:\s*[1-9]/);
    }
  });

  test("selection indicators stay sharp throughout their opacity transitions", () => {
    const selectionTargets: Array<{ name: string; css: string }> = [
      { name: ".ut-checkbox-indicator", css: COMPONENTS_CSS },
      { name: ".ut-radio-indicator", css: COMPONENTS_CSS },
      { name: ".ut-select-check", css: COMPONENTS_CSS },
    ];
    for (const { name, css } of selectionTargets) {
      const combined = extractBlocks(css, name).join("\n");
      expect(combined).not.toContain("filter");
      expect(combined).toContain("opacity:");
    }
  });

  test("changed glyphs and labels share one local blur without outgoing duplicates", () => {
    const swap = extractBlocks(UTILITIES_CSS, ".ut-swap-enter").join("\n");
    const frames = extractBlocks(UTILITIES_CSS, "@keyframes ut-replace").join("\n");
    expect(swap).toContain("ut-replace");
    expect(frames).toContain("opacity:");
    expect(extractBlocks(UTILITIES_CSS, ".ut-icon > g[data-replaced]").join(" ")).toContain("ut-replace");
    expect(frames).toContain("filter: blur(");
    expect(frames).toContain("filter: none");
    expect(frames).not.toContain("transform:");
    expect(UTILITIES_CSS).not.toContain(".ut-swap-leave");
    expect(UTILITIES_CSS).not.toContain(".ut-indicator-slot[data-replaced]");
  });

  test("overlays, panels, and dynamic-size primitives define transitions and reduced-motion fallback", () => {
    const surfaceTransitions = [
      ".ut-tab-panel",
      ".ut-popover-content",
      ".ut-tooltip-content",
      ".ut-menu-content",
      ".ut-select-content",
      ".ut-dialog-content",
      ".ut-drawer-content",
    ];
    for (const sel of surfaceTransitions) {
      const combined = extractBlocks(COMPONENTS_CSS, sel).join("\n");
      expect(combined).toContain("transition:");
    }
    // Large tab panels must stay composite-only (no large-area filter: blur)
    const tabPanelCss = extractBlocks(COMPONENTS_CSS, ".ut-tab-panel").join("\n");
    expect(tabPanelCss).not.toContain("filter: blur(");

    // Dynamic size primitives
    expect(UTILITIES_CSS).toContain(".ut-swap-ghost");
    expect(UTILITIES_CSS).toContain("visibility: hidden");
    expect(UTILITIES_CSS).toContain('.ut-size-morph[data-ut-size-ready="true"]');
    expect(UTILITIES_CSS).toContain("@media (prefers-reduced-motion: reduce)");
  });

  test("optics-hosted components never use bare > :first-child or > :not(:first-child) selectors that collide with prepended .ut-optics-slot canvas", () => {
    const hosted = [...OPTICS_AMBIENT_CLASSES, ...OPTICS_INTERACTIVE_CLASSES];
    const collisions: string[] = [];
    for (const cls of hosted) {
      const blocks = extractBlocks(COMPONENTS_CSS, `.${cls} {`);
      for (const block of blocks) {
        if (/>\s*:first-child\b/.test(block) || />\s*:not\(:first-child\)/.test(block)) {
          collisions.push(`.${cls}`);
        }
      }
    }
    expect(collisions).toEqual([]);
  });

  test("navigation never assembles a second glass layer from pinned rows", () => {
    expect(UTILITIES_CSS + OPTICS_ENGINE_TS).not.toMatch(
      /data-ut-nav-(glass|pinned)|--ut-nav-(stack|child-size)|ut-nav-release/,
    );
  });

  test("framed content cannot claim a second vertical scrollbar", () => {
    const frames = extractBlocks(COMPONENTS_CSS, ".ut-sidebar-pane:has(> .ut-nav) {");
    expect(frames).toHaveLength(1);
    expect(frames[0]).toContain("overflow-y: auto");
    expect(frames[0]).toContain("position: sticky");
    for (const body of ["ut-scroll-body", "ut-drawer-body", "ut-command-list", "ut-select-list"]) {
      for (const css of [COMPONENTS_CSS, UTILITIES_CSS]) {
        for (const block of extractBlocks(css, `.${body} {`)) {
          expect(block).not.toMatch(/overflow(?:-y|-block)?:\s*(?:auto|scroll)\b/);
        }
      }
    }
  });

  test("component scrollports use a shared scroll rule or a self-scrolling code block", () => {
    const selectors = (axis: "block" | "inline") => {
      const pattern = new RegExp(String.raw`([^{}]+)\{[^{}]*animation-timeline:\s*scroll\(self ${axis}\)`);
      const group = UTILITIES_CSS.match(pattern)?.[1];
      expect(group).toBeDefined();
      return new Set(group?.split(",").map((selector) => selector.match(/\.ut-[a-z0-9-]+/)?.[0]));
    };
    const block = selectors("block");
    const inline = selectors("inline");
    const missing = new Set<string>();
    const overflow = /([^{}]+)\{[^{}]*?overflow(?:-(x|y|block|inline))?:\s*(?:auto|scroll)\b/g;
    for (const [, group, axis] of COMPONENTS_CSS.matchAll(overflow)) {
      if (group?.includes(":has(> :is(.ut-scroll-body,")) continue;
      for (const selector of group?.split(",") ?? []) {
        const name = selector.match(/\.ut-[a-z0-9-]+/)?.[0];
        if (!name) continue;
        if (axis === "x" || axis === "inline") {
          if (!inline.has(name) && name !== ".ut-code" && name !== ".ut-code-block") missing.add(name);
        } else if (axis ? !block.has(name) : !block.has(name) && !inline.has(name)) {
          missing.add(name);
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("no-reset.css utilities never declare unscoped universal or [hidden] !important overrides", () => {
    // Unscoped universal selectors or bare [hidden] with !important inside a cascade layer
    // override unlayered host-page rules across the entire document.
    expect(UTILITIES_CSS).not.toMatch(/(?:^|[{\s,])\*(?:::(?:before|after))?\s*[,{][^}]*!important/m);
    expect(UTILITIES_CSS).not.toMatch(/(?:^|[{\s,])\[hidden\]\s*\{[^}]*!important/m);
    expect(UTILITIES_CSS).toContain(':where([class^="ut-"], [class*=" ut-"])[hidden]');
  });

  test("all stylesheet entries declare explicit cascade layer order and stay aligned", () => {
    const layerHeader =
      "@layer utsuri.reset, utsuri.tokens, utsuri.base, utsuri.components, utsuri.utilities;";
    for (const [name, source] of [
      ["index.css", INDEX_CSS],
      ["no-reset.css", NO_RESET_CSS],
      ["shadow.ts", SHADOW_TS],
    ] as const) {
      expect(source, name).toContain(layerHeader);
    }
    expect(INDEX_CSS.indexOf(layerHeader)).toBeLessThan(INDEX_CSS.indexOf("@import"));
    expect(NO_RESET_CSS.indexOf(layerHeader)).toBeLessThan(NO_RESET_CSS.indexOf("@import"));

    // Global baseline resets live in reset.css and SHADOW_HOST_BASELINE, never leaking via no-reset.css
    for (const [name, source] of [
      ["reset.css", RESET_CSS],
      ["shadow.ts", SHADOW_TS],
    ] as const) {
      expect(source, name).toContain("[popover]");
      expect(source, name).toContain("[hidden]");
      expect(source, name).toContain("@media (prefers-reduced-motion: reduce)");
      expect(source, name).toContain("*, *::before, *::after");
    }

    // Component-owned rules live in components.css without base.css duplication or drift
    expect(BASE_CSS).not.toContain(".ut-fieldset");
    expect(BASE_CSS).not.toContain("ut-native-dialog");
    expect(COMPONENTS_CSS).toContain(".ut-fieldset");
    expect(COMPONENTS_CSS).toContain("dialog.ut-native-dialog");
  });
});
