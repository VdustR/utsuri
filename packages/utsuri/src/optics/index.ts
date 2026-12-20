export {
  enableOptics,
  getOpticsEngine,
  OpticsEngine,
  parseCornerRadius,
  type OpticsMode,
  type OpticsTelemetry,
  type OpticsThemeInput,
} from "./engine.js";

export { attachAutoSize, type AutoSizeAxis, type AutoSizeOptions } from "./auto-size.js";

export { attachFlipList, attachGlideHighlight, enableFlip } from "./flip.js";

export {
  AMBIENT_SELECTOR,
  INTERACTIVE_SELECTOR,
  MORPH_SELECTOR,
  OPTICS_AMBIENT_CLASSES,
  OPTICS_EXEMPT_CLASSES,
  OPTICS_INTERACTIVE_CLASSES,
  OPTICS_MORPH_CLASSES,
  OPTICS_PLANAR_CONTAINERS,
  OPTICS_PLANAR_ITEMS,
  PLANAR_CONTAINER_SELECTOR,
} from "./manifest.js";
export {
  computeSafeTriangle,
  isPointInTriangle,
  type Point2D,
  type RectLike,
  type Triangle2D,
} from "./safe-triangle.js";
