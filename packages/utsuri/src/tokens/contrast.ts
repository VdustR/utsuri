import { contrastRatio, hexToRgb, oklchToRgb, rgbToHex, rgbToOklch, type RgbTuple } from "./oklch.js";
import type { ResolvedTheme } from "./theme.js";

const pairs = [
  ["Body on canvas", "text", "canvas"],
  ["Body on card", "text", "surface"],
  ["Body on raised surface", "text", "surface-raised"],
  ["Body on inset surface", "text", "surface-sunken"],
  ["Secondary on canvas", "text-muted", "canvas"],
  ["Secondary on card", "text-muted", "surface"],
  ["Link on canvas", "link", "canvas"],
  ["Link on card", "link", "surface"],
  ["Primary action", "on-accent", "accent"],
  ["Primary action on hover", "on-accent", "accent-hover"],
  ["Warning", "on-warning", "warning"],
  ["Danger", "on-danger", "danger"],
  ["Success", "on-success", "success"],
  ["Information", "on-info", "info"],
] as const;

export type ContrastLevel = "AA" | "AAA";

function measure(foreground: string, background: string) {
  return { foreground, background, ratio: contrastRatio(hexToRgb(foreground)!, hexToRgb(background)!) };
}

// Check the quantized CSS color at every step. Floating-point OKLCH can pass before the hex value does.
function adjust(color: string, endpoint: number, other: string, minimum: number) {
  const start = rgbToOklch(hexToRgb(color)!);
  for (let i = 1; i <= 100; i++) {
    const t = i / 100;
    const candidate = rgbToHex(
      oklchToRgb({ ...start, L: start.L + (endpoint - start.L) * t, C: start.C * (1 - t) }),
    );
    if (measure(candidate, other).ratio >= minimum) return candidate;
  }
  throw new Error("The selected contrast endpoint cannot meet the target.");
}

export function contrastInk(background: RgbTuple) {
  return contrastRatio([0, 0, 0], background) >= contrastRatio([1, 1, 1], background) ? "#000000" : "#ffffff";
}

function suggest(foreground: string, background: string, minimum: number) {
  const best = measure(contrastInk(hexToRgb(background)!), background);
  const endpoint = best.foreground === "#000000" ? 0 : 1;
  if (best.ratio >= minimum) return measure(adjust(foreground, endpoint, background, minimum), background);
  return measure(best.foreground, adjust(background, 1 - endpoint, best.foreground, minimum));
}

export function inspectContrast(theme: ResolvedTheme, level: ContrastLevel) {
  if (level !== "AA" && level !== "AAA") throw new RangeError("Expected AA or AAA.");
  function token(key: string) {
    const value = theme.cssVars[`--ut-${key}`];
    if (!value || !hexToRgb(value)) throw new TypeError(`Expected a solid hex color for --ut-${key}.`);
    return value;
  }
  const minimum = level === "AAA" ? 7 : 4.5;
  const rows = pairs.map(([label, ink, fill]) => {
    const pair = measure(token(ink), token(fill));
    const suggestion = pair.ratio < minimum ? suggest(pair.foreground, pair.background, minimum) : null;
    return { label, ink, fill, ...pair, suggestion };
  });
  return {
    theme: theme.name,
    level,
    minimum,
    criterion: level === "AAA" ? "1.4.6" : "1.4.3",
    scope: "Normal text on solid token colors. Suggestions are independent per pair.",
    rows,
  };
}
