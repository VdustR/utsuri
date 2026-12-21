import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  computeSafeTriangle,
  isPointInTriangle,
  OpticsEngine,
  OPTICS_AMBIENT_CLASSES,
  OPTICS_EXEMPT_CLASSES,
  OPTICS_INTERACTIVE_CLASSES,
  OPTICS_MORPH_CLASSES,
  OPTICS_PLANAR_ITEMS,
  parseCornerRadius,
} from "../src/optics/index.ts";

describe("utsuri/optics", () => {
  test("degrades cleanly to CSS fallback in non-DOM SSR environments", () => {
    const engine = new OpticsEngine();
    engine.setEnabled(true);
    expect(engine.isAvailable).toBe(false);
    expect(engine.isEnabled).toBe(false);
    expect(engine.totalFrames).toBe(0);
  });

  test("computeSafeTriangle and isPointInTriangle guard diagonal submenu travel (right & left)", () => {
    const rightSubmenu = { left: 200, right: 360, top: 80, bottom: 260 };
    const rightTri = computeSafeTriangle({ x: 120, y: 140 }, rightSubmenu, 10);
    // Point traveling diagonally toward the bottom of the right submenu stays inside the safe corridor
    expect(isPointInTriangle({ x: 170, y: 195 }, rightTri)).toBe(true);
    // Point moving straight down away from the submenu exits the safe corridor
    expect(isPointInTriangle({ x: 120, y: 260 }, rightTri)).toBe(false);

    const leftSubmenu = { left: 20, right: 140, top: 80, bottom: 260 };
    const leftTri = computeSafeTriangle({ x: 200, y: 140 }, leftSubmenu, 10);
    expect(isPointInTriangle({ x: 160, y: 190 }, leftTri)).toBe(true);
    expect(isPointInTriangle({ x: 220, y: 240 }, leftTri)).toBe(false);
  });

  test("every .ut-* component class in utsuri/styles.css is explicitly classified in the optics manifest (no silent omissions)", () => {
    const cssPath = resolve(import.meta.dir, "../src/css/components.css");
    const css = readFileSync(cssPath, "utf8");
    const definedClasses = new Set<string>();
    for (const match of css.matchAll(/\.ut-[a-z0-9-]+/g)) {
      definedClasses.add(match[0].slice(1));
    }

    const buckets = [
      ...OPTICS_AMBIENT_CLASSES,
      ...OPTICS_INTERACTIVE_CLASSES,
      ...OPTICS_MORPH_CLASSES,
      ...OPTICS_PLANAR_ITEMS,
      ...OPTICS_EXEMPT_CLASSES,
    ];
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const cls of buckets) {
      if (seen.has(cls)) duplicates.push(cls);
      seen.add(cls);
    }

    const unclassified = [...definedClasses].filter((cls) => !seen.has(cls)).sort();
    expect(duplicates).toEqual([]);
    expect(unclassified).toEqual([]);
  });

  test("parseCornerRadius preserves 0px sharp corners, resolves percentages, and engine uses per-corner uRads without falsy fallback", () => {
    expect(parseCornerRadius("0px", 320, 900)).toBe(0);
    expect(parseCornerRadius("14px", 320, 900)).toBe(14);
    expect(parseCornerRadius("50%", 100, 40)).toBe(20);
    expect(parseCornerRadius("", 320, 900)).toBe(0);

    const engineSrc = readFileSync(resolve(import.meta.dir, "../src/optics/engine.ts"), "utf8");
    expect(engineSrc).toContain("uniform vec4 uRads");
    expect(engineSrc).toContain("sdRoundedBox4");
    expect(engineSrc).not.toMatch(/parseFloat\([^)]*\)\s*\|\|/);
  });
});
