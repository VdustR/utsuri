import { ICON_NAMES, ICON_REGISTRY, type IconName, type IconSize, type IconWeight } from "./registry.js";

export { ICON_NAMES, ICON_REGISTRY, type IconName, type IconSize, type IconWeight };

export interface RenderIconOptions {
  weight?: IconWeight;
  selected?: boolean;
  size?: IconSize | number;
  label?: string;
  className?: string;
}

const selectable = new Set<IconName>([
  "bell",
  "book-open",
  "chat-circle-dots",
  "gear-six",
  "magnifying-glass",
  "monitor",
  "moon",
  "palette",
  "push-pin",
  "shield-check",
  "shopping-bag",
  "shopping-cart",
  "sidebar-simple",
  "sliders-horizontal",
  "sparkle",
  "squares-four",
  "sun",
  "swatches",
  "thumbs-down",
  "thumbs-up",
]);

export function iconWeight(name: IconName, selected: boolean, weight?: IconWeight): IconWeight {
  return weight ?? (selected && selectable.has(name) ? "fill" : "regular");
}

export function iconPixels(size: IconSize | number) {
  return typeof size === "number" && Number.isFinite(size) && size >= 0 ? size : undefined;
}

export function getIconInnerSvg(name: IconName, weight: IconWeight = "regular"): string {
  return ICON_REGISTRY[name][weight];
}

/**
 * Pure-TS SVG serializer for Astro, HTML, and SSR with zero runtime JS.
 */
export function renderIconSvg(name: IconName, options: RenderIconOptions = {}): string {
  const { weight, selected = false, size = "md", label, className = "" } = options;
  const inner = getIconInnerSvg(name, iconWeight(name, selected, weight));
  const px = iconPixels(size);
  const sizeAttr =
    px === undefined
      ? `data-size="${typeof size === "string" ? size : "md"}"`
      : `width="${px}" height="${px}" style="--ut-icon-size:${px}px"`;
  const a11y = label ? `role="img" aria-label="${label.replace(/"/g, "&quot;")}"` : `aria-hidden="true"`;
  const cls = ["ut-icon", className].filter(Boolean).join(" ");
  return `<svg class="${cls}" ${sizeAttr} viewBox="0 0 256 256" fill="currentColor" ${a11y}>${inner}</svg>`;
}
