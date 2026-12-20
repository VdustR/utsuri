export type AutoSizeAxis = "width" | "height" | "both";

export interface AutoSizeOptions {
  axis?: AutoSizeAxis;
}

/**
 * Measures an inner `max-content` wrapper with ResizeObserver and animates
 * the outer container's inline/block size cleanly without text or border distortion.
 * Intended for isolated floating pills, status indicators, popovers, or drawers.
 */
export function attachAutoSize(
  outer: HTMLElement,
  inner: HTMLElement,
  options: AutoSizeOptions = {},
): () => void {
  if (typeof ResizeObserver === "undefined") {
    return () => {};
  }
  const axis = options.axis ?? "width";
  let initialized = false;
  let ready = 0;

  const apply = () => {
    const rect = inner.getBoundingClientRect();
    if (!initialized) {
      outer.dataset.utSizeReady = "false";
    }
    if (axis === "width" || axis === "both") {
      outer.style.width = `${Math.ceil(rect.width)}px`;
    }
    if (axis === "height" || axis === "both") {
      outer.style.height = `${Math.ceil(rect.height)}px`;
    }
    if (!initialized) {
      initialized = true;
      ready = requestAnimationFrame(() => {
        outer.dataset.utSizeReady = "true";
      });
    }
  };

  apply();
  const ro = new ResizeObserver(apply);
  ro.observe(inner);

  return () => {
    cancelAnimationFrame(ready);
    ro.disconnect();
    if (axis !== "height") outer.style.removeProperty("width");
    if (axis !== "width") outer.style.removeProperty("height");
    delete outer.dataset.utSizeReady;
  };
}
