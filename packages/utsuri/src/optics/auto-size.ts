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
  const sizesWidth = axis !== "height";
  let initialized = false;
  let ready = 0;
  let natural = 0;

  const release = () => {
    inner.style.removeProperty("max-width");
    delete inner.dataset.utWrap;
  };

  const apply = () => {
    if (!initialized) {
      outer.dataset.utSizeReady = "false";
    }
    if (sizesWidth) {
      release();
      natural = Math.ceil(inner.getBoundingClientRect().width);
      const current = outer.style.width && outer.getBoundingClientRect().width;
      // Try the natural width without a transition to find how much space the parent allows.
      outer.style.transition = "none";
      outer.style.width = `${natural}px`;
      const available = outer.getBoundingClientRect().width;
      if (available > 0 && available < natural - 1) {
        inner.style.maxWidth = `${Math.floor(available)}px`;
        inner.dataset.utWrap = "";
      }
      if (current) {
        outer.style.width = `${current}px`;
        outer.getBoundingClientRect();
      }
      outer.style.removeProperty("transition");
      outer.style.width = `${natural}px`;
    }
    if (axis !== "width") {
      outer.style.height = `${Math.ceil(inner.getBoundingClientRect().height)}px`;
    }
    if (!initialized) {
      initialized = true;
      ready = requestAnimationFrame(() => {
        outer.dataset.utSizeReady = "true";
      });
    }
  };

  const fit = () => {
    // A parent that hugs its content also resizes during our own transition.
    if (!sizesWidth || outer.getAnimations().length) return;
    if ("utWrap" in inner.dataset || outer.getBoundingClientRect().width < natural - 1) apply();
  };

  apply();
  const ro = new ResizeObserver(apply);
  ro.observe(inner);
  const parent = outer.parentElement;
  const space = new ResizeObserver(fit);
  if (parent && sizesWidth) space.observe(parent);
  outer.addEventListener("transitionend", fit);

  return () => {
    cancelAnimationFrame(ready);
    ro.disconnect();
    space.disconnect();
    outer.removeEventListener("transitionend", fit);
    release();
    if (sizesWidth) outer.style.removeProperty("width");
    if (axis !== "width") outer.style.removeProperty("height");
    delete outer.dataset.utSizeReady;
  };
}
