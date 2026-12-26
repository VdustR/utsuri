import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const WEIGHTS = ["regular", "bold", "fill", "duotone"] as const;

const CURATED_ICONS = [
  "arrow-counter-clockwise",
  "arrow-left",
  "arrow-right",
  "bell",
  "book-open",
  "caret-down",
  "caret-left",
  "caret-right",
  "caret-up",
  "chat-circle-dots",
  "check",
  "check-circle",
  "command",
  "copy",
  "device-mobile",
  "dots-three",
  "download-simple",
  "envelope-simple",
  "eye",
  "eye-slash",
  "eyedropper",
  "fingerprint",
  "gear-six",
  "info",
  "list",
  "magnifying-glass",
  "minus",
  "monitor",
  "moon",
  "palette",
  "paper-plane-tilt",
  "password",
  "plus",
  "push-pin",
  "shield-check",
  "shopping-bag",
  "shopping-cart",
  "sidebar-simple",
  "sliders-horizontal",
  "sparkle",
  "squares-four",
  "stop",
  "sun",
  "swatches",
  "thumbs-down",
  "thumbs-up",
  "trash",
  "upload-simple",
  "user-circle",
  "warning",
  "warning-circle",
  "x",
] as const;

const assetsRoot = resolve(import.meta.dir, "../node_modules/@phosphor-icons/core/assets");
const outPath = resolve(import.meta.dir, "../src/icons/registry.ts");

function extractInnerSvg(svg: string): string {
  const match = svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  if (!match || !match[1]) {
    throw new Error(`Invalid Phosphor SVG payload: ${svg.slice(0, 80)}`);
  }
  return match[1].trim();
}

const registry: Record<string, Record<string, string>> = {};

for (const name of CURATED_ICONS) {
  registry[name] = {};
  for (const weight of WEIGHTS) {
    const filename = weight === "regular" ? `${name}.svg` : `${name}-${weight}.svg`;
    const filePath = resolve(assetsRoot, weight, filename);
    const raw = readFileSync(filePath, "utf8");
    registry[name][weight] = extractInnerSvg(raw);
  }
}

const output = `// Auto-generated from official @phosphor-icons/core (MIT). Do not hand-edit.
// Re-run with: bun packages/utsuri/scripts/build-icons.ts

export type IconWeight = "regular" | "bold" | "fill" | "duotone";
export type IconSize = "sm" | "md" | "lg";

export const ICON_REGISTRY = ${JSON.stringify(registry, null, 2)} as const;

export type IconName = keyof typeof ICON_REGISTRY;

export const ICON_NAMES = Object.keys(ICON_REGISTRY) as IconName[];
`;

writeFileSync(outPath, output, "utf8");
console.log(`Generated ${CURATED_ICONS.length} Phosphor icons x ${WEIGHTS.length} weights -> ${outPath}`);
