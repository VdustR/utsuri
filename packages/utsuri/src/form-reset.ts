import { useEffect, useRef } from "react";

export function useFormReset<T extends HTMLElement = HTMLFieldSetElement>(reset?: () => void) {
  const root = useRef<T>(null);
  useEffect(() => {
    if (!reset) return;
    const owner = () => {
      const el = root.current;
      return el instanceof HTMLFieldSetElement || el instanceof HTMLInputElement
        ? el.form
        : el?.closest("form");
    };
    const form = owner();
    if (!form) return;
    // A later reset listener can still cancel a native click after a microtask checkpoint.
    const handle = (event: Event) =>
      setTimeout(() => {
        if (!event.defaultPrevented && owner() === form) reset();
      });
    form.addEventListener("reset", handle);
    return () => form.removeEventListener("reset", handle);
  }, [reset]);
  return root;
}
