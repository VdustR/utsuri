import {
  PRESETS,
  THEME_PAIRS,
  type Polarity,
  type PresetId,
  type ThemePairId,
  type ThemeSource,
} from "./iterm.js";
import {
  applyThemeToElement,
  applyThemeWithTransition,
  cacheThemeVars,
  resolveTheme,
  type ResolvedTheme,
  type ThemeTransitionOrigin,
} from "./theme.js";

export type ThemeMode = "device" | "dark" | "light";

export interface ThemePreferences {
  mode: ThemeMode;
  pairId: ThemePairId | "custom";
  darkTheme: PresetId;
  lightTheme: PresetId;
  customDark: ThemeSource | null;
  customLight: ThemeSource | null;
  opticsEnabled: boolean;
}

export interface ThemeStoreState {
  preferences: ThemePreferences;
  polarity: Polarity;
  source: ThemeSource;
  theme: ResolvedTheme;
}

export interface ThemeStoreOptions {
  storageKey?: string;
  defaultMode?: ThemeMode;
  defaultDark?: PresetId;
  defaultLight?: PresetId;
  defaultOpticsEnabled?: boolean;
  /** Target element for theme CSS variables and attributes. Defaults to `document.documentElement` in browsers; pass `null` to skip DOM writes. */
  target?: HTMLElement | null;
  /** Persist preferences and cached CSS variables to `localStorage`. Defaults to `true`. */
  persist?: boolean;
  /** Invoked after a theme is applied to the target element. */
  onApplied?: (state: ThemeStoreState) => void;
}

export interface ThemeStore {
  getState: () => ThemeStoreState;
  getServerState: () => ThemeStoreState;
  subscribe: (listener: () => void) => () => void;
  setMode: (mode: ThemeMode, origin?: ThemeTransitionOrigin) => void;
  setPair: (pairId: ThemePairId, origin?: ThemeTransitionOrigin) => void;
  setDarkTheme: (presetId: PresetId, origin?: ThemeTransitionOrigin) => void;
  setLightTheme: (presetId: PresetId, origin?: ThemeTransitionOrigin) => void;
  setCustomTheme: (polarity: Polarity, source: ThemeSource | null, origin?: ThemeTransitionOrigin) => void;
  setOpticsEnabled: (enabled: boolean) => void;
  reset: (origin?: ThemeTransitionOrigin) => void;
  apply: (origin?: ThemeTransitionOrigin) => ResolvedTheme;
  dispose: () => void;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "device" || value === "dark" || value === "light";
}

function isPresetId(value: unknown): value is PresetId {
  return typeof value === "string" && Object.hasOwn(PRESETS, value);
}

function isPairId(value: unknown): value is ThemePairId {
  return typeof value === "string" && Object.hasOwn(THEME_PAIRS, value);
}

function isCustomThemeSource(value: unknown): value is ThemeSource {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ThemeSource>;
  return (
    typeof candidate.id === "string" && candidate.swatches != null && typeof candidate.swatches === "object"
  );
}

function resolvePolarity(mode: ThemeMode, preferLight: boolean): Polarity {
  if (mode === "dark" || mode === "light") return mode;
  return preferLight ? "light" : "dark";
}

function readSystemPrefersLight(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

function resolveSource(preferences: ThemePreferences, polarity: Polarity): ThemeSource {
  if (polarity === "dark") {
    return preferences.customDark ?? PRESETS[preferences.darkTheme];
  }
  return preferences.customLight ?? PRESETS[preferences.lightTheme];
}

function buildState(preferences: ThemePreferences, preferLight: boolean): ThemeStoreState {
  const polarity = resolvePolarity(preferences.mode, preferLight);
  const source = resolveSource(preferences, polarity);
  const theme = resolveTheme(source);
  return { preferences, polarity, source, theme };
}

function readStoredPreferences(storageKey: string, defaults: ThemePreferences): ThemePreferences {
  if (typeof window === "undefined") return { ...defaults };
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw) as Partial<ThemePreferences> & {
      polarity?: unknown;
      theme?: unknown;
    };
    const fallbackDark =
      isPresetId(parsed.theme) && PRESETS[parsed.theme].polarity === "dark" ? parsed.theme : undefined;
    const fallbackLight =
      isPresetId(parsed.theme) && PRESETS[parsed.theme].polarity === "light" ? parsed.theme : undefined;
    const mode = isThemeMode(parsed.mode)
      ? parsed.mode
      : isThemeMode(parsed.polarity)
        ? parsed.polarity
        : defaults.mode;
    const pairId = parsed.pairId === "custom" || isPairId(parsed.pairId) ? parsed.pairId : "default";
    const useDefaultMigration = parsed.pairId === "default";
    const darkTheme =
      !useDefaultMigration && isPresetId(parsed.darkTheme)
        ? parsed.darkTheme
        : useDefaultMigration
          ? defaults.darkTheme
          : (fallbackDark ?? defaults.darkTheme);
    const lightTheme =
      !useDefaultMigration && isPresetId(parsed.lightTheme)
        ? parsed.lightTheme
        : useDefaultMigration
          ? defaults.lightTheme
          : (fallbackLight ?? defaults.lightTheme);
    return {
      mode,
      pairId,
      darkTheme,
      lightTheme,
      customDark: isCustomThemeSource(parsed.customDark) ? parsed.customDark : null,
      customLight: isCustomThemeSource(parsed.customLight) ? parsed.customLight : null,
      opticsEnabled:
        typeof parsed.opticsEnabled === "boolean" ? parsed.opticsEnabled : defaults.opticsEnabled,
    };
  } catch {
    return { ...defaults };
  }
}

function writeStoredPreferences(storageKey: string, preferences: ThemePreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(preferences));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

function syncOpticsFlag(el: HTMLElement, opticsEnabled: boolean): void {
  if (!opticsEnabled) {
    el.dataset.utOptics = "off";
    el.style.setProperty("--ut-optics-indicator-opacity", "1");
  } else if (el.dataset.utOptics === "off") {
    delete el.dataset.utOptics;
    el.style.removeProperty("--ut-optics-indicator-opacity");
  }
}

export function createThemeStore(options: ThemeStoreOptions = {}): ThemeStore {
  const storageKey = options.storageKey ?? "utsuri-preferences";
  const persist = options.persist ?? true;
  const defaults: ThemePreferences = {
    mode: options.defaultMode ?? "device",
    pairId: "default",
    darkTheme: options.defaultDark ?? THEME_PAIRS.default.dark,
    lightTheme: options.defaultLight ?? THEME_PAIRS.default.light,
    customDark: null,
    customLight: null,
    opticsEnabled: options.defaultOpticsEnabled ?? true,
  };

  const serverState = buildState(defaults, false);
  let state: ThemeStoreState =
    typeof window === "undefined"
      ? serverState
      : buildState(
          persist ? readStoredPreferences(storageKey, defaults) : { ...defaults },
          readSystemPrefersLight(),
        );

  const listeners = new Set<() => void>();
  let disposed = false;

  const notify = () => {
    for (const listener of Array.from(listeners)) {
      listener();
    }
  };

  const resolveTarget = (): HTMLElement | null => {
    if (options.target !== undefined) return options.target;
    return typeof document !== "undefined" ? document.documentElement : null;
  };

  const cacheBothPolarities = (current: ThemeStoreState) => {
    if (!persist || typeof window === "undefined") return;
    cacheThemeVars(current.theme, storageKey);
    const oppositePolarity: Polarity = current.polarity === "dark" ? "light" : "dark";
    const oppositeSource = resolveSource(current.preferences, oppositePolarity);
    cacheThemeVars(resolveTheme(oppositeSource), storageKey);
  };

  const applyCurrent = (origin?: ThemeTransitionOrigin): ResolvedTheme => {
    cacheBothPolarities(state);
    const target = resolveTarget();
    if (target) {
      const finish = () => {
        syncOpticsFlag(target, state.preferences.opticsEnabled);
        options.onApplied?.(state);
      };
      if (origin !== undefined) {
        applyThemeWithTransition(target, state.theme, { origin, onApplied: finish });
      } else {
        applyThemeToElement(target, state.theme);
        finish();
      }
    } else {
      options.onApplied?.(state);
    }
    return state.theme;
  };

  const update = (nextPrefs: ThemePreferences, shouldPersist: boolean, origin?: ThemeTransitionOrigin) => {
    state = buildState(nextPrefs, readSystemPrefersLight());
    if (shouldPersist && persist) {
      writeStoredPreferences(storageKey, nextPrefs);
    }
    applyCurrent(origin);
    notify();
  };

  const mediaQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: light)")
      : null;

  const onMediaChange = () => {
    if (disposed || state.preferences.mode !== "device") return;
    state = buildState(state.preferences, mediaQuery?.matches ?? readSystemPrefersLight());
    applyCurrent();
    notify();
  };

  mediaQuery?.addEventListener?.("change", onMediaChange);

  return {
    getState: () => state,
    getServerState: () => serverState,
    subscribe(listener) {
      if (disposed) return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setMode(mode, origin) {
      update({ ...state.preferences, mode }, true, origin);
    },
    setPair(pairId, origin) {
      const pair = THEME_PAIRS[pairId];
      update(
        {
          ...state.preferences,
          pairId,
          darkTheme: pair.dark,
          lightTheme: pair.light,
          customDark: null,
          customLight: null,
        },
        true,
        origin,
      );
    },
    setDarkTheme(presetId, origin) {
      update(
        {
          ...state.preferences,
          pairId: "custom",
          darkTheme: presetId,
          customDark: null,
        },
        true,
        origin,
      );
    },
    setLightTheme(presetId, origin) {
      update(
        {
          ...state.preferences,
          pairId: "custom",
          lightTheme: presetId,
          customLight: null,
        },
        true,
        origin,
      );
    },
    setCustomTheme(polarity, source, origin) {
      update(
        polarity === "dark"
          ? { ...state.preferences, pairId: "custom", customDark: source }
          : { ...state.preferences, pairId: "custom", customLight: source },
        true,
        origin,
      );
    },
    setOpticsEnabled(enabled) {
      update({ ...state.preferences, opticsEnabled: enabled }, true);
    },
    reset(origin) {
      update({ ...defaults }, true, origin);
    },
    apply(origin) {
      return applyCurrent(origin);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      mediaQuery?.removeEventListener?.("change", onMediaChange);
      listeners.clear();
    },
  };
}
