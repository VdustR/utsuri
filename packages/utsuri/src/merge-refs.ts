import { useMemo, type Ref, type RefCallback } from "react";

/**
 * Merges multiple React 19 refs (RefObjects and callback refs with optional cleanup functions)
 * into a single cleanup-aware RefCallback.
 */
export function mergeRefs<T>(...refs: ReadonlyArray<Ref<T> | undefined>): RefCallback<T> {
  return (node: T | null) => {
    if (node === null) {
      for (const ref of refs) {
        if (typeof ref === "function") ref(null);
        else if (ref != null) ref.current = null;
      }
      return;
    }

    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      if (typeof ref === "function") {
        const cleanup = ref(node);
        cleanups.push(typeof cleanup === "function" ? cleanup : () => ref(null));
      } else if (ref != null) {
        ref.current = node;
        cleanups.push(() => {
          ref.current = null;
        });
      }
    }

    if (cleanups.length === 0) return;
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  };
}

export function useMergedRefs<T>(first: Ref<T> | undefined, second: Ref<T> | undefined): Ref<T> | undefined {
  return useMemo(() => {
    if (!first) return second;
    if (!second) return first;
    return mergeRefs(first, second);
  }, [first, second]);
}
