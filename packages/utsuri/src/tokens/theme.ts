import { PRESETS, THEME_PAIRS, type Polarity, type PresetId, type ThemeSource } from "./iterm.js";
import {
  buildRamp,
  hexToRgb,
  contrastRatio,
  ensureContrast,
  oklchToRgb,
  rgbToHex,
  rgbToOklch,
  rgbToRgbaString,
  type RampStep,
  type RgbTuple,
} from "./oklch.js";

export interface ResolvedTheme {
  id: string;
  name: string;
  polarity: Polarity;
  neutralRamp: RampStep[];
  accentRamp: RampStep[];
  cssVars: Record<string, string>;
  optics: {
    isDark: boolean;
    ink: RgbTuple;
    accent: RgbTuple;
    illumination: RgbTuple;
  };
  contrast: {
    textOnCanvas: number;
    textOnSurface: number;
    mutedOnCanvas: number;
    linkOnCanvas: number;
    onAccent: number;
    onWarning: number;
    onDanger: number;
  };
}

/**
 * Solves a solid button/badge fill + foreground pair using perceptual OKLCH
 * lightness (avoiding WCAG 2.1's mid-tone blue/red black-text trap) while
 * still guaranteeing WCAG 2.1 >= minRatio.
 */
function solveSolidFill(sourceRgb: RgbTuple, options: { preferDarkInk?: boolean; minRatio?: number } = {}) {
  const minRatio = options.minRatio ?? 4.5;
  const whiteInk: RgbTuple = [1, 1, 1];
  const darkInk: RgbTuple = [0.09, 0.09, 0.08];
  const base = rgbToOklch(sourceRgb);
  const useDarkInk = options.preferDarkInk ?? base.L >= 0.74;
  const ink = useDarkInk ? darkInk : whiteInk;

  let L = base.L;
  let C = base.C;
  const H = base.H;

  if (useDarkInk && L < 0.78) {
    // Keep bright yellows genuinely yellow instead of muddy ochre
    L = 0.8;
  }

  const stepDir = useDarkInk ? 0.015 : -0.015;
  for (let i = 0; i < 45; i++) {
    const rgb = oklchToRgb({ L, C, H });
    const ratio = contrastRatio(ink, rgb);
    if (ratio >= minRatio) {
      return { L, C, H, rgb, hex: rgbToHex(rgb), onRgb: ink, onHex: rgbToHex(ink), ratio };
    }
    L = Math.max(0.18, Math.min(0.92, L + stepDir));
  }
  const rgb = oklchToRgb({ L, C, H });
  return {
    L,
    C,
    H,
    rgb,
    hex: rgbToHex(rgb),
    onRgb: ink,
    onHex: rgbToHex(ink),
    ratio: contrastRatio(ink, rgb),
  };
}

export function resolveTheme(sourceOrId: ThemeSource | PresetId): ResolvedTheme {
  const source: ThemeSource = typeof sourceOrId === "string" ? PRESETS[sourceOrId] : sourceOrId;
  const isDark = source.polarity === "dark";
  const { background, foreground, accent, link, red, green, yellow, blue, purple } = source.swatches;

  const neutralRamp = buildRamp(background, isDark);
  const accentRamp = buildRamp(accent, isDark);

  const bgOklch = rgbToOklch(background);
  const surfaceRgb = oklchToRgb({
    L: Math.max(0.06, Math.min(0.99, bgOklch.L + (isDark ? 0.04 : -0.025))),
    C: bgOklch.C * 0.9,
    H: bgOklch.H,
  });
  const surfaceRaisedRgb = oklchToRgb({
    L: Math.max(0.08, Math.min(1, bgOklch.L + (isDark ? 0.08 : 0.03))),
    C: bgOklch.C * 0.85,
    H: bgOklch.H,
  });
  const surfaceSunkenRgb = oklchToRgb({
    L: Math.max(0.04, Math.min(0.96, bgOklch.L + (isDark ? -0.035 : -0.055))),
    C: bgOklch.C * 0.95,
    H: bgOklch.H,
  });

  const textBackdrop = isDark ? surfaceRaisedRgb : surfaceSunkenRgb;
  const textChecked = ensureContrast(rgbToOklch(foreground), textBackdrop, 6);

  const mutedBase = rgbToOklch(textChecked.rgb);
  const mutedTargetL = isDark ? Math.max(0.55, mutedBase.L - 0.14) : Math.min(0.52, mutedBase.L + 0.14);
  const mutedChecked = ensureContrast(
    { L: mutedTargetL, C: mutedBase.C * 0.65, H: mutedBase.H },
    textBackdrop,
    5.15,
  );
  const subtleChecked = ensureContrast(
    { L: isDark ? mutedChecked.L - 0.08 : mutedChecked.L + 0.08, C: mutedBase.C * 0.5, H: mutedBase.H },
    textBackdrop,
    4.6,
  );

  const accentSolid = solveSolidFill(accent);
  const accentHoverRgb = oklchToRgb({
    L: Math.max(0.14, Math.min(0.94, accentSolid.L + (isDark ? 0.055 : -0.055))),
    C: accentSolid.C,
    H: accentSolid.H,
  });
  const highlightBase = isDark ? surfaceRaisedRgb : surfaceRgb;
  // The pointer spotlight, glide and row tint can overlap at 8% each.
  const coverage = 1 - 0.92 ** 3;
  const channel = (i: 0 | 1 | 2) => highlightBase[i] + (link[i] - highlightBase[i]) * coverage;
  const peak: RgbTuple = [channel(0), channel(1), channel(2)];
  const highlightBg =
    contrastRatio(textChecked.rgb, peak) < contrastRatio(textChecked.rgb, highlightBase)
      ? peak
      : highlightBase;
  const highlightText = ensureContrast(textChecked, highlightBg, 4.65);
  const illuminationEdge = ensureContrast(rgbToOklch(link), highlightBg, 3.2);
  const dangerText = ensureContrast(rgbToOklch(red), highlightBase, 5.5);
  const linkChecked = ensureContrast(rgbToOklch(link), textBackdrop, 4.6);

  // Warning stays genuinely yellow/amber with dark ink (never crushed to mud-brown)
  const warningSolid = solveSolidFill(yellow, { preferDarkInk: true });
  // Danger stays crisp red with white ink
  const dangerSolid = solveSolidFill(red, { preferDarkInk: false });
  const successSolid = solveSolidFill(green);
  const infoSolid = solveSolidFill(blue);

  // Derive 8-color chart palette from .itermcolors ANSI swatches in OKLCH (WCAG 1.4.11 >= 3.2:1 on canvas)
  const ensureChart = (baseRgb: RgbTuple, hueShift = 0) => {
    const o = rgbToOklch(baseRgb);
    const shifted = { L: o.L, C: Math.max(0.06, o.C), H: (o.H + hueShift + 360) % 360 };
    return ensureContrast(shifted, background, 3.2).hex;
  };
  const chartColors = [
    ensureChart(accent, 0), // 1: Primary Accent (Blue/Teal)
    ensureChart(green, 0), // 2: Green
    ensureChart(yellow, 0), // 3: Yellow/Amber
    ensureChart(purple, 0), // 4: Purple/Magenta (ANSI 5)
    ensureChart(red, 0), // 5: Red/Coral
    ensureChart(blue, -28), // 6: Cyan/Aqua extension
    ensureChart(yellow, -34), // 7: Warm Orange extension
    ensureChart(purple, -32), // 8: Indigo/Violet extension
  ];

  const cssVars: Record<string, string> = {};
  for (const step of neutralRamp) {
    cssVars[`--ut-n-${step.step}`] = step.hex;
  }
  for (const step of accentRamp) {
    cssVars[`--ut-a-${step.step}`] = step.hex;
  }

  const surfaceL = rgbToOklch(surfaceSunkenRgb).L;
  for (const [role, fill] of Object.entries({
    accent: accentSolid,
    danger: dangerSolid,
    warning: warningSolid,
  })) {
    const { L, C, H } = rgbToOklch(fill.rgb);
    const tone = oklchToRgb({ L: surfaceL * 0.72 + L * 0.28, C: C * 0.44, H });
    const hex = rgbToHex(tone);
    const painted = hexToRgb(hex)!;
    const ink = ensureContrast(rgbToOklch(mutedChecked.rgb), painted, 4.6);
    cssVars[`--ut-disabled-${role}`] = hex;
    cssVars[`--ut-on-disabled-${role}`] =
      ink.ratio >= 4.6 ? ink.hex : contrastRatio([0, 0, 0], painted) >= 4.5 ? "#000000" : "#ffffff";
    if (role === "accent") {
      const backdrop =
        contrastRatio(textChecked.rgb, painted) < contrastRatio(textChecked.rgb, textBackdrop)
          ? painted
          : textBackdrop;
      cssVars["--ut-disabled-mark"] = ensureContrast(
        { L: isDark ? 0.68 : 0.52, C: C * 0.7, H },
        backdrop,
        3.2,
      ).hex;
    }
  }

  Object.assign(cssVars, {
    "--ut-canvas": rgbToHex(background),
    "--ut-scrim-color": "rgba(0, 0, 0, 0.56)",
    "--ut-surface": rgbToHex(surfaceRgb),
    "--ut-surface-raised": rgbToHex(surfaceRaisedRgb),
    "--ut-surface-sunken": rgbToHex(surfaceSunkenRgb),
    "--ut-text": textChecked.hex,
    "--ut-text-muted": mutedChecked.hex,
    "--ut-text-subtle": subtleChecked.hex,
    "--ut-border": rgbToRgbaString(textChecked.rgb, isDark ? 0.11 : 0.12),
    "--ut-border-strong": rgbToRgbaString(textChecked.rgb, isDark ? 0.22 : 0.24),
    "--ut-focus": linkChecked.hex,
    "--ut-success-text": ensureContrast(rgbToOklch(green), textBackdrop, 4.6).hex,
    "--ut-accent": accentSolid.hex,
    "--ut-accent-hover": rgbToHex(accentHoverRgb),
    "--ut-accent-soft": rgbToRgbaString(accentSolid.rgb, isDark ? 0.16 : 0.12),
    "--ut-on-accent": accentSolid.onHex,
    "--ut-link": linkChecked.hex,
    "--ut-illumination": rgbToHex(link),
    "--ut-highlight-text": highlightText.hex,
    "--ut-illumination-edge": illuminationEdge.hex,
    "--ut-danger-text": dangerText.hex,
    "--ut-success": successSolid.hex,
    "--ut-success-soft": rgbToRgbaString(successSolid.rgb, 0.15),
    "--ut-on-success": successSolid.onHex,
    "--ut-warning": warningSolid.hex,
    "--ut-warning-soft": rgbToRgbaString(warningSolid.rgb, isDark ? 0.15 : 0.2),
    "--ut-on-warning": warningSolid.onHex,
    "--ut-danger": dangerSolid.hex,
    "--ut-danger-soft": rgbToRgbaString(dangerSolid.rgb, 0.15),
    "--ut-on-danger": dangerSolid.onHex,
    "--ut-info": infoSolid.hex,
    "--ut-info-soft": rgbToRgbaString(infoSolid.rgb, 0.15),
    "--ut-on-info": infoSolid.onHex,
    "--ut-chart-1": chartColors[0],
    "--ut-chart-2": chartColors[1],
    "--ut-chart-3": chartColors[2],
    "--ut-chart-4": chartColors[3],
    "--ut-chart-5": chartColors[4],
    "--ut-chart-6": chartColors[5],
    "--ut-chart-7": chartColors[6],
    "--ut-chart-8": chartColors[7],
    "--ut-shadow-control": isDark
      ? "inset 0 1px 0 rgba(255, 255, 255, 0.10)"
      : "0 1px 2px rgba(30, 32, 48, 0.13), 0 3px 6px -3px rgba(30, 32, 48, 0.14)",
    "--ut-shadow-hover": isDark
      ? "inset 0 1px 0 rgba(255, 255, 255, 0.19), inset 0 4px 8px -5px rgba(255, 255, 255, 0.14)"
      : "0 2px 3px -1px rgba(30, 32, 48, 0.16), 0 7px 14px -5px rgba(30, 32, 48, 0.22)",
    "--ut-shadow-pressed": isDark
      ? "inset 0 1px 3px rgba(0, 0, 0, 0.25)"
      : "inset 0 1px 2px rgba(30, 32, 48, 0.16)",
    "--ut-shadow-sm": isDark
      ? "inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 0 0 1px var(--ut-border)"
      : "0 1px 2px rgba(30, 32, 48, 0.09), 0 5px 12px -6px rgba(30, 32, 48, 0.16), 0 0 0 1px var(--ut-border)",
    "--ut-shadow-md": isDark
      ? "inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 0 0 1px var(--ut-border-strong), 0 8px 20px -6px rgba(0, 0, 0, 0.28)"
      : "0 2px 4px -1px rgba(30, 32, 48, 0.12), 0 12px 28px -8px rgba(30, 32, 48, 0.20), 0 0 0 1px var(--ut-border)",
    "--ut-shadow-lg": isDark
      ? "inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 0 0 1px var(--ut-border-strong), 0 16px 40px -12px rgba(0, 0, 0, 0.38)"
      : "0 4px 8px -3px rgba(30, 32, 48, 0.14), 0 24px 64px -16px rgba(30, 32, 48, 0.25), 0 0 0 1px var(--ut-border-strong)",
  });

  return {
    id: source.id,
    name: source.name,
    polarity: source.polarity,
    neutralRamp,
    accentRamp,
    cssVars,
    optics: {
      isDark,
      ink: textChecked.rgb,
      accent: accentSolid.rgb,
      illumination: link,
    },
    contrast: {
      textOnCanvas: contrastRatio(textChecked.rgb, background),
      textOnSurface: contrastRatio(textChecked.rgb, surfaceRgb),
      mutedOnCanvas: contrastRatio(mutedChecked.rgb, background),
      linkOnCanvas: contrastRatio(linkChecked.rgb, background),
      onAccent: accentSolid.ratio,
      onWarning: warningSolid.ratio,
      onDanger: dangerSolid.ratio,
    },
  };
}

export function themeToCssText(theme: ResolvedTheme, selector = ":root"): string {
  const lines = Object.entries(theme.cssVars).map(([k, v]) => `  ${k}: ${v};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

export function applyThemeToElement(el: HTMLElement, theme: ResolvedTheme): void {
  el.dataset.utPolarity = theme.polarity;
  el.dataset.utTheme = theme.id;
  el.style.colorScheme = theme.polarity;
  for (const [key, value] of Object.entries(theme.cssVars)) {
    el.style.setProperty(key, value);
  }
}

/**
 * Caches resolved CSS variables per polarity in localStorage so `preferencesScript`
 * can restore custom `.itermcolors` or non-default presets synchronously before first paint.
 */
export function cacheThemeVars(theme: ResolvedTheme, storageKey = "utsuri-preferences"): void {
  if (typeof window === "undefined") return;
  try {
    const varsKey = `${storageKey}-vars`;
    const raw = window.localStorage.getItem(varsKey);
    const cache = raw
      ? (JSON.parse(raw) as Record<string, { id: string; vars: Record<string, string> }>)
      : {};
    cache[theme.polarity] = { id: theme.id, vars: theme.cssVars };
    window.localStorage.setItem(varsKey, JSON.stringify(cache));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export type ThemeTransitionOrigin =
  | { x: number; y: number }
  | HTMLElement
  | { clientX: number; clientY: number }
  | null
  | undefined;

export interface ThemeTransitionOptions {
  origin?: ThemeTransitionOrigin;
  duration?: number;
  onApplied?: () => void;
}

function resolveOriginPoint(origin: ThemeTransitionOrigin): { x: number; y: number } | null {
  if (!origin) return null;
  if (typeof HTMLElement !== "undefined" && origin instanceof HTMLElement) {
    const rect = origin.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  if ("clientX" in origin && typeof origin.clientX === "number") {
    return { x: origin.clientX, y: origin.clientY };
  }
  if ("x" in origin && typeof origin.x === "number") {
    return { x: origin.x, y: origin.y };
  }
  return null;
}

/**
 * Applies a ResolvedTheme using the W3C View Transitions API with a smooth radial
 * optical wipe from the trigger button (or graceful crossfade / instant fallback).
 */
export function applyThemeWithTransition(
  el: HTMLElement,
  theme: ResolvedTheme,
  options: ThemeTransitionOptions = {},
): void {
  const applyNow = () => {
    applyThemeToElement(el, theme);
    options.onApplied?.();
  };

  if (typeof document === "undefined" || typeof window === "undefined") {
    applyNow();
    return;
  }

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const startVT = (
    document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
    }
  ).startViewTransition;

  if (reduced || typeof startVT !== "function") {
    applyNow();
    return;
  }

  const pt = resolveOriginPoint(options.origin);
  if (!pt) {
    startVT.call(document, applyNow);
    return;
  }

  const duration = options.duration ?? 360;
  const maxRadius = Math.hypot(
    Math.max(pt.x, window.innerWidth - pt.x),
    Math.max(pt.y, window.innerHeight - pt.y),
  );

  el.dataset.utThemeTransition = "radial";
  const transition = startVT.call(document, applyNow);

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${pt.x}px ${pt.y}px)`, `circle(${maxRadius}px at ${pt.x}px ${pt.y}px)`],
        },
        {
          duration,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      // Ignore skipped transitions
    });

  transition.finished
    .finally(() => {
      delete el.dataset.utThemeTransition;
    })
    .catch(() => {});
}

export interface PreferencesScriptOptions {
  storageKey?: string;
  defaultDark?: PresetId;
  defaultLight?: PresetId;
}

/**
 * Restore cached colors before first paint. The default pair follows the current
 * presets even when storage contains IDs from an earlier release.
 */
export function preferencesScript(options: PreferencesScriptOptions = {}): string {
  const storageKey = options.storageKey ?? "utsuri-preferences";
  const key = JSON.stringify(storageKey);
  const varsKey = JSON.stringify(`${storageKey}-vars`);
  const dark = JSON.stringify(options.defaultDark ?? THEME_PAIRS.default.dark);
  const light = JSON.stringify(options.defaultLight ?? THEME_PAIRS.default.light);
  return `(function(){try{var raw=localStorage.getItem(${key});var p=raw?JSON.parse(raw):{};var mode=p.mode||p.polarity||"device";var isLight=mode==="light"||(mode==="device"&&window.matchMedia("(prefers-color-scheme: light)").matches);var pol=isLight?"light":"dark";var tid=isLight?(p.customLight&&p.customLight.id?p.customLight.id:(p.pairId==="default"?${light}:p.lightTheme||p.theme||${light})):(p.customDark&&p.customDark.id?p.customDark.id:(p.darkTheme||p.theme||${dark}));var el=document.documentElement;el.dataset.utPolarity=pol;el.dataset.utTheme=tid;el.style.colorScheme=pol;if(p.surface)el.dataset.utSurface=p.surface;if(p.opticsEnabled===false){el.dataset.utOptics="off";el.style.setProperty("--ut-optics-indicator-opacity","1");}var vRaw=localStorage.getItem(${varsKey});if(vRaw){var cache=JSON.parse(vRaw);var slot=cache&&cache[pol];if(slot&&slot.id===tid&&slot.vars){var ks=Object.keys(slot.vars);for(var i=0;i<ks.length;i++)el.style.setProperty(ks[i],slot.vars[ks[i]]);if(slot.vars["--ut-link"])el.style.setProperty("--ut-focus",slot.vars["--ut-link"]);}}}catch(e){}})();`;
}
