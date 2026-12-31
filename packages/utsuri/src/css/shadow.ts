import tokensCss from "./tokens.css?inline";
import componentsCss from "./components.css?inline";
import utilitiesCss from "./utilities.css?inline";

const SHADOW_HOST_BASELINE = `
@layer utsuri.reset {
  :host {
    display: block;
    color: var(--ut-text);
    font-family: var(--ut-font-sans);
    font-size: max(0.9375rem, 15px);
    line-height: 1.6;
    text-autospace: normal;
    -webkit-font-smoothing: antialiased;
    color-scheme: dark light;
  }
  :where([lang]:is(:lang(ar), :lang(fa), :lang(he), :lang(ur))) {
    font-family: var(--ut-font-sans);
  }
  *, *::before, *::after {
    box-sizing: border-box;
    scrollbar-width: thin;
    scrollbar-color: var(--ut-border-strong) transparent;
  }
  button, input, select, textarea {
    font: inherit;
    color: inherit;
  }
  h1, h2, h3, h4, p, ul, ol {
    margin: 0;
  }
  [popover] {
    border: 0;
    margin: 0;
    padding: 0;
    color: inherit;
    background: transparent;
  }
  [hidden] {
    display: none !important;
  }
  :focus-visible {
    outline: 2px solid var(--ut-focus);
    outline-offset: 2px;
  }
  @media (forced-colors: active) {
    :focus-visible {
      outline: 2px solid Highlight;
      box-shadow: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition-duration: 0s !important;
      animation-duration: 0.01ms !important;
    }
  }
}
`;

const COMBINED_SHADOW_CSS = [
  "@layer utsuri.reset, utsuri.tokens, utsuri.base, utsuri.components, utsuri.utilities;",
  SHADOW_HOST_BASELINE,
  tokensCss,
  componentsCss,
  utilitiesCss,
].join("\n");

let cachedSheet: CSSStyleSheet | null = null;

/**
 * Returns a single shared Constructable Stylesheet parsed once per page,
 * safe to adopt across unlimited ShadowRoots without duplicating <style> tags.
 */
export function getStyleSheet(): CSSStyleSheet {
  if (!cachedSheet) {
    cachedSheet = new CSSStyleSheet();
    cachedSheet.replaceSync(COMBINED_SHADOW_CSS);
  }
  return cachedSheet;
}

/**
 * Adopts Utsuri's shared stylesheet into a ShadowRoot (idempotent).
 */
export function adoptStyles(shadowRoot: ShadowRoot): CSSStyleSheet {
  const sheet = getStyleSheet();
  if (!shadowRoot.adoptedStyleSheets.includes(sheet)) {
    shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, sheet];
  }
  return sheet;
}
