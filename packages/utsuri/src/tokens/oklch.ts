export type RgbTuple = readonly [number, number, number];

export interface OklchColor {
  L: number;
  C: number;
  H: number;
}

export interface RampStep {
  step: number;
  L: number;
  C: number;
  H: number;
  rgb: RgbTuple;
  hex: string;
}

export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

export function rgbToOklch(rgb: RgbTuple): OklchColor {
  const lr = srgbToLinear(rgb[0]);
  const lg = srgbToLinear(rgb[1]);
  const lb = srgbToLinear(rgb[2]);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C, H };
}

export function oklchToRgb(color: OklchColor): RgbTuple {
  const hRad = (color.H * Math.PI) / 180;
  const a = color.C * Math.cos(hRad);
  const b = color.C * Math.sin(hRad);
  const l_ = color.L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = color.L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = color.L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

export function rgbToHex(rgb: RgbTuple): string {
  const toByte = (v: number) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

export function hexToRgb(hex: string): RgbTuple | null {
  const clean = hex.trim().replace(/^#/, "");
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;
  const r = Number.parseInt(normalized.slice(0, 2), 16) / 255;
  const g = Number.parseInt(normalized.slice(2, 4), 16) / 255;
  const b = Number.parseInt(normalized.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function rgbToRgbaString(rgb: RgbTuple, alpha: number): string {
  const r = Math.round(Math.max(0, Math.min(1, rgb[0])) * 255);
  const g = Math.round(Math.max(0, Math.min(1, rgb[1])) * 255);
  const b = Math.round(Math.max(0, Math.min(1, rgb[2])) * 255);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function relativeLuminance(rgb: RgbTuple): number {
  return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2]);
}

export function contrastRatio(a: RgbTuple, b: RgbTuple): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function ensureContrast(
  fg: OklchColor,
  bg: RgbTuple,
  minRatio = 4.5,
): OklchColor & { rgb: RgbTuple; hex: string; ratio: number } {
  const bgLum = relativeLuminance(bg);
  const dir = bgLum > 0.35 ? -1 : 1;
  let L = fg.L;
  let C = fg.C;
  const H = fg.H;

  for (let i = 0; i < 60; i++) {
    const rgb = oklchToRgb({ L, C, H });
    const ratio = contrastRatio(rgb, bg);
    if (ratio >= minRatio) {
      return { L, C, H, rgb, hex: rgbToHex(rgb), ratio };
    }
    L = Math.max(0.02, Math.min(0.99, L + dir * 0.02));
    if (L <= 0.04 || L >= 0.97) {
      C = Math.max(0, C * 0.85);
    }
  }
  const fallbackRgb: RgbTuple = dir > 0 ? [0.98, 0.98, 0.98] : [0.06, 0.06, 0.06];
  const fallbackOklch = rgbToOklch(fallbackRgb);
  return {
    ...fallbackOklch,
    rgb: fallbackRgb,
    hex: rgbToHex(fallbackRgb),
    ratio: contrastRatio(fallbackRgb, bg),
  };
}

const DARK_STEPS = [0.16, 0.2, 0.24, 0.29, 0.35, 0.42, 0.5, 0.59, 0.69, 0.79, 0.88, 0.95] as const;
const LIGHT_STEPS = [0.98, 0.95, 0.91, 0.86, 0.8, 0.72, 0.63, 0.54, 0.45, 0.37, 0.28, 0.2] as const;

export function buildRamp(anchorRgb: RgbTuple, isDark: boolean): RampStep[] {
  const { C, H } = rgbToOklch(anchorRgb);
  const steps = isDark ? DARK_STEPS : LIGHT_STEPS;
  return steps.map((L, index) => {
    const chromaScale = 1 - Math.abs(L - 0.56) * 0.65;
    const c = Math.min(C, C * chromaScale + 0.004);
    const rgb = oklchToRgb({ L, C: c, H });
    return {
      step: index + 1,
      L,
      C: c,
      H,
      rgb,
      hex: rgbToHex(rgb),
    };
  });
}
