import { useCallback, useRef, useState, type SetStateAction } from "react";

type Scope = string | number;

export function validateScope(scope: Scope) {
  if (typeof scope === "string" ? !scope.trim() : !Number.isFinite(scope)) {
    throw new Error("State scopes must be nonempty strings or finite numbers.");
  }
}

export function useScopedState<T>(scope: Scope, initial: T | (() => T)) {
  validateScope(scope);
  const [fallback] = useState<T>(initial);
  const [entries, update] = useState(() => new Map<Scope, T>());
  const forget = useCallback(
    (key: Scope = scope) => {
      validateScope(key);
      update((previous) => {
        if (!previous.has(key)) return previous;
        const next = new Map(previous);
        next.delete(key);
        return next;
      });
    },
    [scope],
  );
  const set = useCallback(
    (action: SetStateAction<T>) => {
      update((previous) => {
        const current = previous.has(scope) ? previous.get(scope)! : fallback;
        const value = typeof action === "function" ? (action as (old: T) => T)(current) : action;
        if (Object.is(value, current)) return previous;
        const next = new Map(previous);
        if (Object.is(value, fallback)) next.delete(scope);
        else next.set(scope, value);
        return next;
      });
    },
    [scope, fallback],
  );
  return [entries.has(scope) ? entries.get(scope)! : fallback, set, forget] as const;
}

type Position = { top: number; left: number; pinned: boolean };

export function useScrollContinuity<T extends HTMLElement = HTMLDivElement>(
  positionKey: string | number,
  followEnd = false,
) {
  const positions = useRef(new Map<string | number, Position>());
  const current = useRef<(() => void) | null>(null);
  const viewportRef = useCallback(
    (el: T | null) => {
      if (!el) return;
      const cache = positions.current;
      const saved = cache.get(positionKey);
      const end = () => Math.max(0, el.scrollHeight - el.clientHeight);
      const jump = () => el.scrollTo({ top: end(), behavior: "instant" });
      if (saved || cache.size) {
        el.scrollTo({
          top: saved?.pinned ? end() : (saved?.top ?? 0),
          left: saved?.left ?? 0,
          behavior: "instant",
        });
      }
      const position = { top: el.scrollTop, left: el.scrollLeft, pinned: false };
      const remember = () => {
        if (!el.clientHeight) return;
        position.top = el.scrollTop;
        position.left = el.scrollLeft;
        position.pinned = followEnd && end() - position.top <= 1;
      };
      remember();
      cache.set(positionKey, position);
      el.addEventListener("scroll", remember, { passive: true });
      const observed = new Set<Element>();
      const resize =
        followEnd && typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              if (position.pinned && el.clientHeight) jump();
            })
          : null;
      const syncChildren = () => {
        if (!resize) return;
        const currentChildren = new Set<Element>(Array.from(el.children));
        for (const child of observed) {
          if (!currentChildren.has(child)) {
            resize.unobserve(child);
            observed.delete(child);
          }
        }
        for (const child of currentChildren) {
          if (!observed.has(child)) {
            resize.observe(child);
            observed.add(child);
          }
        }
      };
      if (resize) {
        resize.observe(el);
        syncChildren();
      }
      const mutations =
        resize && typeof MutationObserver !== "undefined"
          ? new MutationObserver(() => {
              syncChildren();
              if (position.pinned && el.clientHeight) jump();
            })
          : null;
      mutations?.observe(el, { childList: true });
      let pending = 0;
      current.current = () => {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          jump();
          remember();
        });
      };
      return () => {
        cancelAnimationFrame(pending);
        current.current = null;
        mutations?.disconnect();
        resize?.disconnect();
        observed.clear();
        el.removeEventListener("scroll", remember);
      };
    },
    [positionKey, followEnd],
  );
  const scrollToEnd = useCallback(() => current.current?.(), []);
  const forgetPosition = useCallback((key: Scope) => {
    positions.current.delete(key);
  }, []);
  return { viewportRef, scrollToEnd, forgetPosition };
}

export function collectionKeys<T>(items: readonly T[], identify?: (item: T) => string | number) {
  const keys = new Set<string>();
  return items.map((item, index) => {
    const id = identify
      ? identify(item)
      : item && typeof item === "object" && "id" in item
        ? item.id
        : undefined;
    if (id == null && !identify) return "index:" + index;
    if (typeof id === "number" ? !Number.isFinite(id) : typeof id !== "string" || !id.trim()) {
      throw new Error("Collection IDs must be nonempty strings or finite numbers.");
    }
    const key = typeof id + ":" + String(id);
    if (keys.has(key)) throw new Error("Duplicate collection ID: " + key);
    keys.add(key);
    return key;
  });
}
