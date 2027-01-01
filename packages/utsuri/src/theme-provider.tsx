import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getOpticsEngine } from "./optics/index.js";
import {
  createThemeStore,
  type Polarity,
  type PresetId,
  type ResolvedTheme,
  type ThemeMode,
  type ThemePairId,
  type ThemeSource,
  type ThemeStore,
  type ThemeStoreOptions,
  type ThemeStoreState,
  type ThemeTransitionOrigin,
} from "./tokens/index.js";

export interface ThemeContextValue extends ThemeStoreState {
  store: ThemeStore;
  mode: ThemeMode;
  opticsEnabled: boolean;
  setMode: (mode: ThemeMode, origin?: ThemeTransitionOrigin) => void;
  setPair: (pairId: ThemePairId, origin?: ThemeTransitionOrigin) => void;
  setDarkTheme: (presetId: PresetId, origin?: ThemeTransitionOrigin) => void;
  setLightTheme: (presetId: PresetId, origin?: ThemeTransitionOrigin) => void;
  setCustomTheme: (polarity: Polarity, source: ThemeSource | null, origin?: ThemeTransitionOrigin) => void;
  setOpticsEnabled: (enabled: boolean) => void;
  reset: (origin?: ThemeTransitionOrigin) => void;
  apply: (origin?: ThemeTransitionOrigin) => ResolvedTheme;
}

export interface ThemeProviderProps extends Omit<ThemeStoreOptions, "onApplied"> {
  /** Optional externally managed store. When provided, ThemeProvider does not dispose it on unmount. */
  store?: ThemeStore;
  children: ReactNode;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function syncOptics(state: ThemeStoreState, target?: HTMLElement | null): void {
  if (typeof document === "undefined" || target === null) return;
  const engine = getOpticsEngine(target ?? undefined);
  engine.setEnabled(state.preferences.opticsEnabled);
  engine.setTheme(state.theme.optics);
}

function makeOwnedStore(options: ThemeStoreOptions): ThemeStore {
  return createThemeStore({
    ...options,
    onApplied: (appliedState) => syncOptics(appliedState, options.target),
  });
}

export function ThemeProvider({
  store: externalStore,
  storageKey,
  defaultMode,
  defaultDark,
  defaultLight,
  defaultOpticsEnabled,
  target,
  persist,
  children,
}: ThemeProviderProps) {
  const [ownedStore, setOwnedStore] = useState<ThemeStore | null>(() =>
    externalStore
      ? null
      : makeOwnedStore({
          storageKey,
          defaultMode,
          defaultDark,
          defaultLight,
          defaultOpticsEnabled,
          target,
          persist,
        }),
  );
  const disposedRef = useRef(false);

  const store = externalStore ?? ownedStore!;
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getServerState);

  useEffect(() => {
    if (externalStore) return;
    if (disposedRef.current || !ownedStore) {
      disposedRef.current = false;
      setOwnedStore(
        makeOwnedStore({
          storageKey,
          defaultMode,
          defaultDark,
          defaultLight,
          defaultOpticsEnabled,
          target,
          persist,
        }),
      );
      return;
    }
    return () => {
      disposedRef.current = true;
      ownedStore.dispose();
    };
  }, [
    externalStore,
    ownedStore,
    storageKey,
    defaultMode,
    defaultDark,
    defaultLight,
    defaultOpticsEnabled,
    target,
    persist,
  ]);

  useEffect(() => {
    store.apply();
  }, [store]);

  useEffect(() => {
    syncOptics(state, target);
  }, [state, target]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      ...state,
      store,
      mode: state.preferences.mode,
      opticsEnabled: state.preferences.opticsEnabled,
      setMode: store.setMode,
      setPair: store.setPair,
      setDarkTheme: store.setDarkTheme,
      setLightTheme: store.setLightTheme,
      setCustomTheme: store.setCustomTheme,
      setOpticsEnabled: store.setOpticsEnabled,
      reset: store.reset,
      apply: store.apply,
    }),
    [state, store],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a <ThemeProvider>.");
  }
  return ctx;
}
