import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { ThemeProvider, useTheme } from "../src/index.tsx";
import {
  applyThemeWithTransition,
  createThemeStore,
  preferencesScript,
  PRESETS,
  resolveTheme,
  THEME_PAIRS,
  type ThemeSource,
} from "../src/tokens/index.ts";

interface MockThemeEnv {
  storageMap: Map<string, string>;
  rootEl: {
    dataset: Record<string, string>;
    style: {
      colorScheme: string;
      props: Map<string, string>;
      setProperty: (k: string, v: string) => void;
      removeProperty: (k: string) => void;
      getPropertyValue: (k: string) => string;
    };
  };
  viewTransitionCalls: number;
  dispatchColorScheme: (prefersLight: boolean) => void;
  listenerCount: () => number;
  restore: () => void;
}

function createMockElement() {
  const props = new Map<string, string>();
  return {
    dataset: {} as Record<string, string>,
    style: {
      colorScheme: "",
      props,
      setProperty(k: string, v: string) {
        props.set(k, v);
      },
      removeProperty(k: string) {
        props.delete(k);
      },
      getPropertyValue(k: string) {
        return props.get(k) ?? "";
      },
    },
  };
}

function installMockBrowser(options: { prefersLight?: boolean; reducedMotion?: boolean } = {}): MockThemeEnv {
  const storageMap = new Map<string, string>();
  const rootEl = createMockElement();
  let prefersLight = options.prefersLight ?? false;
  const reducedMotion = options.reducedMotion ?? false;
  const mediaListeners = new Set<() => void>();
  let viewTransitionCalls = 0;

  const localStorageMock = {
    getItem(key: string) {
      return storageMap.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      storageMap.set(key, String(value));
    },
    removeItem(key: string) {
      storageMap.delete(key);
    },
    clear() {
      storageMap.clear();
    },
  };

  const matchMediaMock = (query: string) => {
    if (query.includes("prefers-reduced-motion")) {
      return {
        matches: reducedMotion,
        addEventListener: () => {},
        removeEventListener: () => {},
      };
    }
    return {
      get matches() {
        return prefersLight;
      },
      addEventListener(_type: string, cb: () => void) {
        mediaListeners.add(cb);
      },
      removeEventListener(_type: string, cb: () => void) {
        mediaListeners.delete(cb);
      },
    };
  };

  const docMock = {
    documentElement: rootEl,
    startViewTransition(cb: () => void) {
      viewTransitionCalls++;
      cb();
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
      };
    },
  };

  const winMock = {
    innerWidth: 1280,
    innerHeight: 800,
    localStorage: localStorageMock,
    matchMedia: matchMediaMock,
  };

  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    matchMedia: globalThis.matchMedia,
  };

  Object.assign(globalThis, {
    window: winMock,
    document: docMock,
    localStorage: localStorageMock,
    matchMedia: matchMediaMock,
  });

  return {
    storageMap,
    rootEl,
    get viewTransitionCalls() {
      return viewTransitionCalls;
    },
    dispatchColorScheme(nextLight: boolean) {
      prefersLight = nextLight;
      for (const cb of Array.from(mediaListeners)) cb();
    },
    listenerCount: () => mediaListeners.size,
    restore() {
      Object.assign(globalThis, prev);
    },
  };
}

function runPreferencesScript(
  storageMap: Map<string, string>,
  prefersLight: boolean,
  options?: Parameters<typeof preferencesScript>[0],
) {
  const el = createMockElement();
  const storage = {
    getItem: (key: string) => storageMap.get(key) ?? null,
  };
  const win = {
    matchMedia: () => ({ matches: prefersLight }),
  };
  const doc = { documentElement: el };
  new Function("localStorage", "window", "document", preferencesScript(options))(storage, win, doc);
  return el;
}

describe("createThemeStore & preferencesScript parity", () => {
  test("operates safely in SSR environments without window or document", () => {
    expect(typeof window).toBe("undefined");
    const store = createThemeStore();
    const state = store.getState();
    expect(state.polarity).toBe("dark");
    expect(state.preferences.mode).toBe("device");
    expect(state.theme.id).toBe(THEME_PAIRS.default.dark);
    expect(store.getServerState()).toBe(state);

    let notified = 0;
    const unsub = store.subscribe(() => notified++);
    store.setMode("light");
    expect(notified).toBe(1);
    expect(store.getState().polarity).toBe("light");
    expect(store.getState().theme.id).toBe(THEME_PAIRS.default.light);
    unsub();
    store.dispose();
  });

  test("round-trips mode, pair, presets, custom themes, optics, and reset with preferencesScript()", () => {
    const env = installMockBrowser({ prefersLight: false });
    try {
      const store = createThemeStore();
      const events: string[] = [];
      const unsub = store.subscribe(() => events.push(store.getState().theme.id));

      store.apply();
      expect(env.rootEl.dataset.utPolarity).toBe("dark");
      expect(env.rootEl.dataset.utTheme).toBe(THEME_PAIRS.default.dark);

      // Switch to a named pair
      store.setPair("everforest");
      expect(store.getState().preferences.pairId).toBe("everforest");
      expect(store.getState().theme.id).toBe(THEME_PAIRS.everforest.dark);
      let prePaint = runPreferencesScript(env.storageMap, false);
      expect(prePaint.dataset.utTheme).toBe(THEME_PAIRS.everforest.dark);
      expect(prePaint.dataset.utPolarity).toBe("dark");
      expect(prePaint.style.getPropertyValue("--ut-canvas")).toBe(
        store.getState().theme.cssVars["--ut-canvas"]!,
      );

      // Opposite polarity was pre-cached so OS switch to light restores zero-FOUC too
      prePaint = runPreferencesScript(env.storageMap, true);
      expect(prePaint.dataset.utTheme).toBe(THEME_PAIRS.everforest.light);
      expect(prePaint.dataset.utPolarity).toBe("light");
      expect(prePaint.style.getPropertyValue("--ut-canvas")).toBe(
        resolveTheme(THEME_PAIRS.everforest.light).cssVars["--ut-canvas"]!,
      );

      // Individual dark & light presets
      store.setDarkTheme("tokyo-night");
      store.setLightTheme("github-light");
      expect(store.getState().preferences.pairId).toBe("custom");
      expect(runPreferencesScript(env.storageMap, false).dataset.utTheme).toBe("tokyo-night");
      expect(runPreferencesScript(env.storageMap, true).dataset.utTheme).toBe("github-light");

      // Custom theme source
      const customDark: ThemeSource = {
        ...structuredClone(PRESETS["gruvbox-dark"]),
        id: "studio-obsidian",
        name: "Studio Obsidian",
      };
      store.setCustomTheme("dark", customDark);
      expect(store.getState().theme.id).toBe("studio-obsidian");
      prePaint = runPreferencesScript(env.storageMap, false);
      expect(prePaint.dataset.utTheme).toBe("studio-obsidian");
      expect(prePaint.style.getPropertyValue("--ut-canvas")).toBe(
        store.getState().theme.cssVars["--ut-canvas"]!,
      );

      // Explicit mode + optics toggle
      store.setMode("light");
      store.setOpticsEnabled(false);
      expect(env.rootEl.dataset.utOptics).toBe("off");
      expect(env.rootEl.style.getPropertyValue("--ut-optics-indicator-opacity")).toBe("1");
      prePaint = runPreferencesScript(env.storageMap, false);
      expect(prePaint.dataset.utPolarity).toBe("light");
      expect(prePaint.dataset.utTheme).toBe("github-light");
      expect(prePaint.dataset.utOptics).toBe("off");

      // Re-enable optics and reset
      store.setOpticsEnabled(true);
      expect(env.rootEl.dataset.utOptics).toBeUndefined();
      store.reset();
      expect(store.getState().preferences.mode).toBe("device");
      expect(store.getState().preferences.pairId).toBe("default");
      expect(store.getState().theme.id).toBe(THEME_PAIRS.default.dark);

      // OS prefers-color-scheme live sync while in device mode
      env.dispatchColorScheme(true);
      expect(store.getState().polarity).toBe("light");
      expect(store.getState().theme.id).toBe(THEME_PAIRS.default.light);
      expect(env.listenerCount()).toBe(1);

      // dispose() stops listening to OS changes and notifications
      unsub();
      store.dispose();
      expect(env.listenerCount()).toBe(0);
      env.dispatchColorScheme(false);
      expect(store.getState().polarity).toBe("light");
      expect(events.length).toBeGreaterThan(0);
    } finally {
      env.restore();
    }
  });

  test("migrates pairId === 'default' symmetrically for BOTH dark and light in preferencesScript and createThemeStore", () => {
    const env = installMockBrowser({ prefersLight: false });
    try {
      const legacyDefaultPrefs = {
        mode: "device",
        pairId: "default",
        darkTheme: "tokyo-night",
        lightTheme: "gruvbox-light",
      };
      env.storageMap.set("utsuri-preferences", JSON.stringify(legacyDefaultPrefs));

      // preferencesScript migrates BOTH dark and light to current defaults
      const darkPrePaint = runPreferencesScript(env.storageMap, false);
      const lightPrePaint = runPreferencesScript(env.storageMap, true);
      expect(darkPrePaint.dataset.utTheme).toBe(THEME_PAIRS.default.dark);
      expect(lightPrePaint.dataset.utTheme).toBe(THEME_PAIRS.default.light);

      // createThemeStore matches preferencesScript symmetrically
      const store = createThemeStore();
      expect(store.getState().preferences.darkTheme).toBe(THEME_PAIRS.default.dark);
      expect(store.getState().preferences.lightTheme).toBe(THEME_PAIRS.default.light);
      expect(store.getState().theme.id).toBe(THEME_PAIRS.default.dark);
      store.dispose();

      // Custom pairId preserves user-selected dark and light presets
      env.storageMap.set("utsuri-preferences", JSON.stringify({ ...legacyDefaultPrefs, pairId: "custom" }));
      expect(runPreferencesScript(env.storageMap, false).dataset.utTheme).toBe("tokyo-night");
      expect(runPreferencesScript(env.storageMap, true).dataset.utTheme).toBe("gruvbox-light");
      const customStore = createThemeStore();
      expect(customStore.getState().preferences.darkTheme).toBe("tokyo-night");
      expect(customStore.getState().preferences.lightTheme).toBe("gruvbox-light");
      customStore.dispose();
    } finally {
      env.restore();
    }
  });

  test("applyThemeWithTransition skips document.startViewTransition for non-root containers", () => {
    const env = installMockBrowser({ prefersLight: false, reducedMotion: false });
    try {
      const theme = resolveTheme("rose-pine-dawn");
      const scopedHost = createMockElement();
      let appliedCount = 0;

      // Non-root element (e.g. preview container or shadow host) applies synchronously without root View Transition
      applyThemeWithTransition(scopedHost as unknown as HTMLElement, theme, {
        onApplied: () => appliedCount++,
      });
      expect(env.viewTransitionCalls).toBe(0);
      expect(appliedCount).toBe(1);
      expect(scopedHost.dataset.utTheme).toBe("rose-pine-dawn");
      expect(scopedHost.dataset.utPolarity).toBe("light");

      // Root documentElement still uses startViewTransition when available
      applyThemeWithTransition(env.rootEl as unknown as HTMLElement, theme, {
        onApplied: () => appliedCount++,
      });
      expect(env.viewTransitionCalls).toBe(1);
      expect(appliedCount).toBe(2);
      expect(env.rootEl.dataset.utTheme).toBe("rose-pine-dawn");
    } finally {
      env.restore();
    }
  });
});

describe("<ThemeProvider> and useTheme()", () => {
  test("renders deterministically during SSR with zero hydration or useLayoutEffect warnings", () => {
    const errors: string[] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
    };

    function Probe() {
      const { mode, polarity, theme, opticsEnabled } = useTheme();
      return (
        <div
          data-mode={mode}
          data-polarity={polarity}
          data-theme={theme.id}
          data-optics={String(opticsEnabled)}
        />
      );
    }

    try {
      const ssr = renderToString(
        <ThemeProvider defaultDark="tokyo-night" defaultLight="github-light">
          <Probe />
        </ThemeProvider>,
      );
      expect(ssr).toContain('data-mode="device"');
      expect(ssr).toContain('data-polarity="dark"');
      expect(ssr).toContain('data-theme="tokyo-night"');
      expect(ssr).toContain('data-optics="true"');

      const lightSsr = renderToStaticMarkup(
        <ThemeProvider defaultMode="light" defaultLight="everforest-light" defaultOpticsEnabled={false}>
          <Probe />
        </ThemeProvider>,
      );
      expect(lightSsr).toContain('data-mode="light"');
      expect(lightSsr).toContain('data-polarity="light"');
      expect(lightSsr).toContain('data-theme="everforest-light"');
      expect(lightSsr).toContain('data-optics="false"');
    } finally {
      console.error = originalError;
    }

    expect(errors).toEqual([]);
  });

  test("throws a clear error when useTheme() is called outside <ThemeProvider>", () => {
    function Orphan() {
      useTheme();
      return null;
    }
    expect(() => renderToStaticMarkup(<Orphan />)).toThrow(/ThemeProvider/);
  });

  test("supports passing an externally-created ThemeStore to <ThemeProvider>", () => {
    const external = createThemeStore({ defaultMode: "light", defaultLight: "catppuccin-latte" });
    function Probe() {
      const { theme, store } = useTheme();
      return <span data-same={String(store === external)}>{theme.id}</span>;
    }
    const html = renderToStaticMarkup(
      <ThemeProvider store={external}>
        <Probe />
      </ThemeProvider>,
    );
    expect(html).toContain('data-same="true"');
    expect(html).toContain("catppuccin-latte");
    external.dispose();
  });
});
