import { useEffect, useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export function useFormReset<T extends HTMLElement = HTMLFieldSetElement>(reset?: () => void) {
  const root = useRef<T>(null);
  const resetRef = useRef(reset);
  useIsomorphicLayoutEffect(() => {
    resetRef.current = reset;
  });
  const enabled = reset !== undefined;
  useEffect(() => {
    if (!enabled) return;
    const owner = () => {
      const el = root.current;
      return el instanceof HTMLFieldSetElement || el instanceof HTMLInputElement
        ? el.form
        : el?.closest("form");
    };
    const form = owner();
    if (!form) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    // A later reset listener can still cancel a native click after a microtask checkpoint.
    const handle = (event: Event) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!event.defaultPrevented && owner() === form) resetRef.current?.();
      });
      timers.add(timer);
    };
    form.addEventListener("reset", handle);
    return () => {
      form.removeEventListener("reset", handle);
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    };
  }, [enabled]);
  return root;
}
