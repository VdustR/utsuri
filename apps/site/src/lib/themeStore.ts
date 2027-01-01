import {
  applyThemeToElement,
  applyThemeWithTransition,
  cacheThemeVars,
  hexToRgb,
  parseItermColors,
  PRESETS,
  resolveTheme,
  serializeItermColors,
  THEME_PAIRS,
  type ItermSwatches,
  type Polarity,
  type PresetId,
  type ResolvedTheme,
  type ThemePairId,
  type ThemeSource,
  type ThemeTransitionOrigin,
} from "utsuri/tokens";
import { getOpticsEngine } from "utsuri/optics";

export type ColorMode = "device" | "dark" | "light";

export interface SitePreferences {
  mode: ColorMode;
  pairId: ThemePairId | "custom";
  darkTheme: PresetId;
  lightTheme: PresetId;
  customDark: ThemeSource | null;
  customLight: ThemeSource | null;
  opticsEnabled: boolean;
}

export const STORAGE_KEY = "utsuri-preferences";

export const DEFAULT_PREFERENCES: SitePreferences = {
  mode: "device",
  pairId: "default",
  darkTheme: THEME_PAIRS.default.dark,
  lightTheme: THEME_PAIRS.default.light,
  customDark: null,
  customLight: null,
  opticsEnabled: true,
};

export const DARK_PRESETS = Object.values(PRESETS).filter((p) => p.polarity === "dark");
export const LIGHT_PRESETS = Object.values(PRESETS).filter((p) => p.polarity === "light");

function isPresetId(value: unknown): value is PresetId {
  return typeof value === "string" && value in PRESETS;
}

function isPairId(value: unknown): value is ThemePairId {
  return typeof value === "string" && value in THEME_PAIRS;
}

export function loadPreferences(): SitePreferences {
  if (typeof window === "undefined") return { ...DEFAULT_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<SitePreferences> & { theme?: unknown };
    const fallbackDark =
      isPresetId(parsed.theme) && PRESETS[parsed.theme].polarity === "dark" ? parsed.theme : undefined;
    const fallbackLight =
      isPresetId(parsed.theme) && PRESETS[parsed.theme].polarity === "light" ? parsed.theme : undefined;
    return {
      mode:
        parsed.mode === "dark" || parsed.mode === "light" || parsed.mode === "device"
          ? parsed.mode
          : "device",
      pairId: parsed.pairId === "custom" || isPairId(parsed.pairId) ? parsed.pairId : "default",
      darkTheme: isPresetId(parsed.darkTheme)
        ? parsed.darkTheme
        : (fallbackDark ?? DEFAULT_PREFERENCES.darkTheme),
      lightTheme:
        parsed.pairId !== "default" && isPresetId(parsed.lightTheme)
          ? parsed.lightTheme
          : (fallbackLight ?? DEFAULT_PREFERENCES.lightTheme),
      customDark: parsed.customDark?.swatches ? parsed.customDark : null,
      customLight: parsed.customLight?.swatches ? parsed.customLight : null,
      opticsEnabled: typeof parsed.opticsEnabled === "boolean" ? parsed.opticsEnabled : true,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: SitePreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function getEffectivePolarity(mode: ColorMode): Polarity {
  if (mode === "dark" || mode === "light") return mode;
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function getActiveSource(prefs: SitePreferences): ThemeSource {
  const polarity = getEffectivePolarity(prefs.mode);
  if (polarity === "dark") {
    return prefs.customDark ?? PRESETS[prefs.darkTheme];
  }
  return prefs.customLight ?? PRESETS[prefs.lightTheme];
}

let currentPrefs: SitePreferences = DEFAULT_PREFERENCES;
let currentResolved: ResolvedTheme = resolveTheme(PRESETS["gruvbox-dark"]);
let initialized = false;

export function getSsrState(): {
  prefs: SitePreferences;
  source: ThemeSource;
  theme: ResolvedTheme;
  polarity: Polarity;
} {
  const source = PRESETS[DEFAULT_PREFERENCES.darkTheme];
  return {
    prefs: DEFAULT_PREFERENCES,
    source,
    theme: resolveTheme(source),
    polarity: "dark",
  };
}

export function getCurrentState(): {
  prefs: SitePreferences;
  source: ThemeSource;
  theme: ResolvedTheme;
  polarity: Polarity;
} {
  return {
    prefs: currentPrefs,
    source: getActiveSource(currentPrefs),
    theme: currentResolved,
    polarity: getEffectivePolarity(currentPrefs.mode),
  };
}

export function applyPreferences(
  next: SitePreferences,
  persist = true,
  transitionOrigin?: ThemeTransitionOrigin,
): ResolvedTheme {
  currentPrefs = next;
  if (persist) savePreferences(next);

  const source = getActiveSource(next);
  const resolved = resolveTheme(source);
  currentResolved = resolved;
  cacheThemeVars(resolved, STORAGE_KEY);
  // Pre-cache the opposite polarity so OS dark/light flips in `device` mode also paint with zero FOUC
  const oppositeSource =
    resolved.polarity === "dark"
      ? (next.customLight ?? PRESETS[next.lightTheme])
      : (next.customDark ?? PRESETS[next.darkTheme]);
  cacheThemeVars(resolveTheme(oppositeSource), STORAGE_KEY);

  if (typeof document !== "undefined") {
    const afterApply = () => {
      const engine = getOpticsEngine();
      engine.setEnabled(next.opticsEnabled);
      engine.setTheme(resolved.optics);
      window.dispatchEvent(new CustomEvent("utsuri:theme", { detail: resolved }));
      window.dispatchEvent(
        new CustomEvent("utsuri:prefs", { detail: { prefs: next, source, theme: resolved } }),
      );
    };

    if (transitionOrigin !== undefined) {
      applyThemeWithTransition(document.documentElement, resolved, {
        origin: transitionOrigin,
        onApplied: afterApply,
      });
    } else {
      applyThemeToElement(document.documentElement, resolved);
      afterApply();
    }
  }

  return resolved;
}

export function syncThemeStore(): ResolvedTheme {
  currentPrefs = loadPreferences();
  return applyPreferences(currentPrefs, false);
}

export function initThemeStore(): ResolvedTheme {
  if (initialized) return currentResolved;
  initialized = true;
  currentPrefs = loadPreferences();
  const resolved = applyPreferences(currentPrefs, false);

  if (typeof window !== "undefined") {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", () => {
      if (currentPrefs.mode === "device") {
        applyPreferences(currentPrefs, false);
      }
    });
  }
  return resolved;
}

export function setColorMode(mode: ColorMode, origin?: ThemeTransitionOrigin): void {
  applyPreferences({ ...currentPrefs, mode }, true, origin ?? null);
}

export function selectThemePair(pairId: ThemePairId): void {
  const pair = THEME_PAIRS[pairId];
  applyPreferences({
    ...currentPrefs,
    pairId,
    darkTheme: pair.dark,
    lightTheme: pair.light,
    customDark: null,
    customLight: null,
  });
}

export function setPolarityPreset(polarity: Polarity, presetId: PresetId): void {
  if (polarity === "dark") {
    applyPreferences({
      ...currentPrefs,
      pairId: "custom",
      darkTheme: presetId,
      customDark: null,
    });
  } else {
    applyPreferences({
      ...currentPrefs,
      pairId: "custom",
      lightTheme: presetId,
      customLight: null,
    });
  }
}

export function applyPresetToSite(presetId: PresetId, origin?: ThemeTransitionOrigin): void {
  const preset = PRESETS[presetId];
  const pairMatch = Object.values(THEME_PAIRS).find(
    (pair) => pair.dark === presetId || pair.light === presetId,
  );
  if (preset.polarity === "dark") {
    applyPreferences(
      {
        ...currentPrefs,
        mode: "dark",
        pairId: pairMatch && currentPrefs.lightTheme === pairMatch.light ? pairMatch.id : "custom",
        darkTheme: presetId,
        customDark: null,
      },
      true,
      origin ?? null,
    );
  } else {
    applyPreferences(
      {
        ...currentPrefs,
        mode: "light",
        pairId: pairMatch && currentPrefs.darkTheme === pairMatch.dark ? pairMatch.id : "custom",
        lightTheme: presetId,
        customLight: null,
      },
      true,
      origin ?? null,
    );
  }
}

export function updateSwatchColor(key: keyof ItermSwatches, hex: string): void {
  const rgb = hexToRgb(hex);
  if (!rgb) return;
  const polarity = getEffectivePolarity(currentPrefs.mode);
  const base = getActiveSource(currentPrefs);
  const updated: ThemeSource = {
    ...base,
    id: base.id.endsWith("-custom") ? base.id : `${base.id}-custom`,
    name: base.name.endsWith(" (Custom)") ? base.name : `${base.name} (Custom)`,
    polarity,
    swatches: {
      ...base.swatches,
      [key]: rgb,
      ...(key === "blue" || key === "accent" ? { accent: rgb, blue: rgb } : {}),
    },
  };
  if (polarity === "dark") {
    applyPreferences({ ...currentPrefs, pairId: "custom", customDark: updated });
  } else {
    applyPreferences({ ...currentPrefs, pairId: "custom", customLight: updated });
  }
}

export function importItermColorsXml(xmlText: string, fileName = "Imported Theme"): ThemeSource {
  const cleanName = fileName.replace(/\.itermcolors$/i, "").trim() || "Imported Theme";
  const parsed = parseItermColors(xmlText, cleanName);
  if (parsed.polarity === "dark") {
    applyPreferences({
      ...currentPrefs,
      mode: "dark",
      pairId: "custom",
      customDark: parsed,
    });
  } else {
    applyPreferences({
      ...currentPrefs,
      mode: "light",
      pairId: "custom",
      customLight: parsed,
    });
  }
  return parsed;
}

export function getCompanionTheme(prefs: SitePreferences = currentPrefs): ResolvedTheme {
  const polarity = getEffectivePolarity(prefs.mode);
  const companionSource =
    polarity === "dark"
      ? (prefs.customLight ?? PRESETS[prefs.lightTheme])
      : (prefs.customDark ?? PRESETS[prefs.darkTheme]);
  return resolveTheme(companionSource);
}

export function exportActiveItermColors(): void {
  if (typeof document === "undefined") return;
  const source = getActiveSource(currentPrefs);
  const xml = serializeItermColors(source);
  const blob = new Blob([xml], { type: "application/xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${source.id || "utsuri-theme"}.itermcolors`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function setOpticsEnabled(enabled: boolean): void {
  applyPreferences({ ...currentPrefs, opticsEnabled: enabled });
}

export function resetPreferences(): void {
  applyPreferences({ ...DEFAULT_PREFERENCES });
}
