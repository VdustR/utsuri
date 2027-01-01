export {
  buildRamp,
  contrastRatio,
  ensureContrast,
  hexToRgb,
  linearToSrgb,
  oklchToRgb,
  relativeLuminance,
  rgbToHex,
  rgbToOklch,
  rgbToRgbaString,
  srgbToLinear,
  type OklchColor,
  type RampStep,
  type RgbTuple,
} from "./oklch.js";

export {
  parseItermColors,
  PRESETS,
  serializeItermColors,
  THEME_PAIRS,
  type ItermSwatches,
  type Polarity,
  type PresetId,
  type ThemePair,
  type ThemePairId,
  type ThemeSource,
} from "./iterm.js";

export {
  applyThemeToElement,
  applyThemeWithTransition,
  cacheThemeVars,
  preferencesScript,
  resolveTheme,
  themeToCssText,
  type PreferencesScriptOptions,
  type ResolvedTheme,
  type ThemeTransitionOptions,
  type ThemeTransitionOrigin,
} from "./theme.js";

export {
  createThemeStore,
  type ThemeMode,
  type ThemePreferences,
  type ThemeStore,
  type ThemeStoreOptions,
  type ThemeStoreState,
} from "./store.js";

export { contrastInk, inspectContrast, type ContrastLevel } from "./contrast.js";
