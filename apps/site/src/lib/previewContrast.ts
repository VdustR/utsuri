import { contrastRatio, rgbToHex, type ContrastLevel, type RgbTuple } from "utsuri/tokens";

export const selectedSelector =
  '[aria-selected="true"],[aria-pressed="true"],[aria-checked="true"],[aria-current]:not([aria-current="false"]),[data-selected]:not([data-selected="false"]),[data-checked]:not([data-checked="false"]),[data-state="checked"],:checked';
export const controlSelector =
  "button,a[href],input,textarea,select,summary,[role],[tabindex]:not(main),.ut-btn,.ut-tab,.ut-tag";
type Kind = "Text" | "Large text" | "Icon" | "Chart" | "Focus ring" | "Graphic" | "Indicator" | "Edge";
type Colors = { ink: string; surface: string; ratio: number; blended: boolean };
export type Reading = {
  part: string;
  kind: Kind;
  colors: Colors | null;
  reason: string;
  count: number;
};

export function minimumFor(kind: Kind, level: ContrastLevel) {
  if (kind === "Text") return level === "AAA" ? 7 : 4.5;
  if (kind === "Large text") return level === "AAA" ? 4.5 : 3;
  return 3;
}

function pixel(ctx: CanvasRenderingContext2D): RgbTuple {
  const data = ctx.getImageData(0, 0, 1, 1).data;
  return [data[0]! / 255, data[1]! / 255, data[2]! / 255];
}

// Let the browser resolve wide-gamut CSS and composite translucent layers in an sRGB canvas.
function sampleColors(ctx: CanvasRenderingContext2D, element: Element, ink: string): Colors | null {
  if (!CSS.supports("color", ink)) return null;
  const layers: string[] = [];
  let opaque = false;
  for (let el: Element | null = element; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (style.opacity !== "1" || style.mixBlendMode !== "normal" || style.filter !== "none") return null;
    if (opaque) continue;
    if (style.backgroundImage !== "none" || style.backdropFilter !== "none") return null;
    if (style.backgroundColor === "rgba(0, 0, 0, 0)") continue;
    layers.push(style.backgroundColor);
    opaque = style.backgroundColor.startsWith("rgb(");
  }
  ctx.clearRect(0, 0, 1, 1);
  for (const layer of layers.reverse()) {
    ctx.fillStyle = layer;
    ctx.fillRect(0, 0, 1, 1);
  }
  if (ctx.getImageData(0, 0, 1, 1).data[3] !== 255) return null;
  const surface = pixel(ctx);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1, 1);
  const foreground = pixel(ctx);
  return {
    ink: rgbToHex(foreground),
    surface: rgbToHex(surface),
    ratio: contrastRatio(foreground, surface),
    blended: layers.length > 1 || ink.startsWith("rgba("),
  };
}

export function readPreview(root: Element) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rows = new Map<string, Reading>();
  function add(el: Element, kind: Kind, ink: string, reason = "") {
    const owner = el.closest(controlSelector);
    const control = owner && root.contains(owner) && kind !== "Indicator" ? owner : el;
    const part = Array.from(control.classList).find((cls) => cls.startsWith("ut-")) ?? control.localName;
    const variant = control.getAttribute("data-variant");
    const colors =
      ctx && !reason
        ? sampleColors(
            ctx,
            ["Focus ring", "Indicator", "Edge"].includes(kind) ? (el.parentElement ?? el) : el,
            ink,
          )
        : null;
    const reading: Reading = {
      part: variant ? part + " · " + variant : part,
      kind,
      colors,
      reason: reason || (!colors ? "Complex paint" : ""),
      count: 1,
    };
    const key = JSON.stringify(reading);
    const previous = rows.get(key);
    if (previous) previous.count++;
    else rows.set(key, reading);
  }
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (
      el.closest(
        ".ut-sr-only,.ut-optics-slot,defs,clipPath,mask,[hidden],:disabled,[aria-disabled=true],[data-disabled]",
      )
    )
      continue;
    const style = getComputedStyle(el);
    if (
      style.visibility !== "visible" ||
      !el.getClientRects().length ||
      !el.checkVisibility({ opacityProperty: true })
    )
      continue;
    if (el.matches(":focus-visible")) {
      const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
      add(el, "Focus ring", style.outlineColor, outline ? "" : "Check the focus treatment");
    }
    if (
      el.matches(
        ".ut-switch-thumb,.ut-radio-indicator,.ut-progress-indicator,.ut-slider-indicator,.ut-scroll-thumb",
      )
    ) {
      add(
        el,
        "Indicator",
        style.backgroundColor,
        style.backgroundImage === "none" ? "" : "Check the gradient",
      );
    }
    if (el.matches(".ut-divider,.ut-checkbox,.ut-radio,.ut-switch,.ut-slider-thumb")) {
      if (style.borderTopStyle !== "none" && style.borderTopColor !== "rgba(0, 0, 0, 0)")
        add(el, "Edge", style.borderTopColor);
      else if (style.backgroundImage !== "none") add(el, "Edge", "", "Check the gradient");
      else if (style.backgroundColor !== "rgba(0, 0, 0, 0)") add(el, "Indicator", style.backgroundColor);
    }
    if (el.matches(".ut-icon")) {
      add(el, "Icon", style.fill);
      continue;
    }
    if (el.closest(".ut-icon")) continue;
    if (el.matches("canvas,img,video")) {
      add(el, "Graphic", "", "Check rendered pixels");
      continue;
    }
    if (el instanceof SVGElement && el.matches("path,rect,circle,polygon,line,polyline,ellipse")) {
      const kind = el.closest(".ut-chart-surface,.ut-sparkline") ? "Chart" : "Graphic";
      if (style.fill !== "none" && !el.matches("line"))
        add(el, kind, style.fill, style.fillOpacity === "1" ? "" : "Check translucent marks");
      if (style.stroke !== "none" && parseFloat(style.strokeWidth) > 0)
        add(el, kind, style.stroke, style.strokeOpacity === "1" ? "" : "Check translucent marks");
      continue;
    }
    const field = el.matches(
      "textarea,input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file])",
    );
    if (
      !field &&
      !Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
    )
      continue;
    if (field && el instanceof HTMLInputElement && !el.value && !el.placeholder) continue;
    const text = field && el.matches(":placeholder-shown") ? getComputedStyle(el, "::placeholder") : style;
    const large = parseFloat(text.fontSize) >= (parseFloat(text.fontWeight) >= 700 ? 56 / 3 : 24);
    add(
      el,
      large ? "Large text" : "Text",
      el instanceof SVGElement ? text.fill : text.color,
      el instanceof SVGElement && text.stroke !== "none"
        ? "Check the label stroke against its mark"
        : el.closest(".ut-tab[aria-selected=true],.ut-segmented-item[aria-checked=true]")
          ? "Check the moving indicator"
          : text.opacity === "1"
            ? ""
            : "Check translucent text",
    );
  }
  return Array.from(rows.values());
}
