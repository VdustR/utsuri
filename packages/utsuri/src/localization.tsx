import { enableShadowDOM } from "@react-stately/flags";
import { enableOptics } from "./optics/index.js";
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { I18nProvider, isRTL } from "react-aria-components/I18nProvider";
import { international, languageTag } from "./international.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

type Direction = "ltr" | "rtl";
export interface LocalizationProps {
  children: ReactNode;
  locale?: string;
  dir?: Direction;
  timeZone?: string;
  root?: ShadowRoot;
}

function createScope(locale: string, timeZone?: string, dir?: Direction, root?: ShadowRoot) {
  const direction = dir ?? (isRTL(locale) ? "rtl" : "ltr");
  return {
    ...international(locale, timeZone),
    direction,
    root,
    portal: { lang: locale, dir: direction, container: root },
  };
}

const fallback = createScope("en-US");
const Context = createContext<typeof fallback | null>(null);
const server = () => fallback;
const noop = () => () => {};

function hostStore(host: Element) {
  let snapshot = fallback;
  let observer: MutationObserver | undefined;
  const listeners = new Set<() => void>();
  const ancestors: Element[] = [];
  for (
    let el: Element | null = host;
    el;
    el = el.parentElement ?? (el.getRootNode() as ShadowRoot).host ?? null
  )
    ancestors.push(el);
  return {
    read() {
      const source = ancestors.find((el) => el.hasAttribute("lang"));
      const lang = languageTag(source?.getAttribute("lang") ?? undefined);
      const dir = ancestors
        .find((el) => el === source || el.matches('[dir="rtl"],[dir="ltr"]'))
        ?.getAttribute("dir");
      const direction = dir === "rtl" || dir === "ltr" ? dir : isRTL(lang) ? "rtl" : "ltr";
      if (snapshot.locale !== lang || snapshot.direction !== direction)
        snapshot = createScope(lang, undefined, direction);
      return snapshot;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!observer) {
        observer = new MutationObserver(() => listeners.forEach((notify) => notify()));
        for (const element of ancestors) observer.observe(element, { attributeFilter: ["lang", "dir"] });
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          observer?.disconnect();
          observer = undefined;
        }
      };
    },
  };
}

const stores = new WeakMap<Element, ReturnType<typeof hostStore>>();
function useParent(root?: ShadowRoot) {
  const parent = useContext(Context);
  const host = root?.host ?? (!parent && typeof document !== "undefined" ? document.documentElement : null);
  let store = host && stores.get(host);
  if (host && !store) {
    store = hostStore(host);
    stores.set(host, store);
  }
  const implicit = useSyncExternalStore(store?.subscribe ?? noop, store?.read ?? server, server);
  return root ? implicit : (parent ?? implicit);
}

export function Localization({ children, locale, dir, timeZone, root }: LocalizationProps) {
  const parent = useParent(root);
  useIsomorphicLayoutEffect(() => {
    if (!root) return;
    enableShadowDOM();
    return enableOptics(root);
  }, [root]);
  const value = useMemo(
    () =>
      createScope(
        locale ? languageTag(locale) : parent.locale,
        timeZone ?? parent.timeZone,
        dir ?? (locale ? undefined : parent.direction),
        root ?? parent.root,
      ),
    [locale, timeZone, dir, root, parent],
  );
  return (
    <Context.Provider value={value}>
      <DirectionProvider direction={value.direction}>
        <I18nProvider locale={value.locale}>
          <div
            lang={value.locale}
            dir={value.direction}
            style={
              root
                ? { position: "relative", isolation: "isolate", minInlineSize: 0 }
                : { display: "contents" }
            }
          >
            {children}
          </div>
        </I18nProvider>
      </DirectionProvider>
    </Context.Provider>
  );
}

export function useI18n(locale?: string) {
  const parent = useParent();
  return useMemo(
    () => (locale ? createScope(languageTag(locale), parent.timeZone, undefined, parent.root) : parent),
    [locale, parent],
  );
}

export function useLocalization() {
  const { locale, direction, timeZone, formatDate, formatInstant, formatNumber } = useI18n();
  return { locale, direction, timeZone, formatDate, formatInstant, formatNumber };
}
