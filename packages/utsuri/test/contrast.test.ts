import { expect, test } from "bun:test";
import {
  inspectContrast,
  contrastInk,
  contrastRatio,
  type ThemeSource,
  hexToRgb,
  parseItermColors,
  PRESETS,
  resolveTheme,
  serializeItermColors,
} from "../src/tokens/index.ts";

test("measures the emitted colors and verifies every proposed pair without modifying the palette", () => {
  const base = PRESETS["gruvbox-dark"];
  const extremes = ["#000000", "#777777", "#888888", "#ffffff"].map((hex) => {
    const source: ThemeSource = structuredClone(base);
    for (const key of Object.keys(source.swatches) as (keyof typeof source.swatches)[])
      source.swatches[key] = hexToRgb(hex)!;
    return parseItermColors(serializeItermColors(source), hex);
  });
  for (const source of [...Object.values(PRESETS), ...extremes]) {
    const theme = resolveTheme(source);
    const before = structuredClone(theme);
    for (const level of ["AA", "AAA"] as const) {
      const report = inspectContrast(theme, level);
      expect(report.rows.length).toBe(14);
      for (const row of report.rows) {
        const { foreground, background } = row.suggestion ?? row;
        expect(contrastRatio(hexToRgb(foreground)!, hexToRgb(background)!)).toBeGreaterThanOrEqual(
          report.minimum,
        );
        expect(Boolean(row.suggestion)).toBe(row.ratio < report.minimum);
        if (level === "AA") expect(background).toBe(row.background);
        if (row.background === "#777777" && level === "AAA") expect(background).not.toBe(row.background);
      }
    }
    expect(theme).toEqual(before);
  }
});

test("a value just below the target cannot round up to a pass", () => {
  const theme = resolveTheme("gruvbox-dark");
  theme.cssVars["--ut-canvas"] = "#ffffff";
  theme.cssVars["--ut-text"] = "#777777";
  const text = inspectContrast(theme, "AA").rows.find((row) => row.ink === "text" && row.fill === "canvas")!;
  expect(text.ratio).toBeCloseTo(4.478, 3);
  expect(text.suggestion).toBeDefined();
});

test("unsupported colors and targets cannot produce a passing report", () => {
  const theme = resolveTheme("rose-pine-dawn");
  expect(() => inspectContrast(theme, "A" as "AA")).toThrow(RangeError);
  theme.cssVars["--ut-link"] = "transparent";
  expect(() => inspectContrast(theme, "AAA")).toThrow("--ut-link");
});

test("preview text takes the higher contrast endpoint for every gray and both sample fills", () => {
  for (const background of [
    hexToRgb("#3a94c5")!,
    hexToRgb("#83a598")!,
    ...Array.from({ length: 256 }, (_, i) => [i / 255, i / 255, i / 255] as const),
  ]) {
    const ratio = contrastRatio(hexToRgb(contrastInk(background))!, background);
    expect(ratio).toBe(Math.max(contrastRatio([0, 0, 0], background), contrastRatio([1, 1, 1], background)));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
});
