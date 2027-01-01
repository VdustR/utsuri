import { CoreBugs } from "./CoreBugs";
import { Defaults } from "./Defaults";
import { OverlayErgonomics } from "./OverlayErgonomics";
import { PrimitivesAndTable } from "./PrimitivesAndTable";
import "utsuri/styles.css";
import "./fixture.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { applyThemeToElement, resolveTheme, THEME_PAIRS, type PresetId } from "utsuri/tokens";
import { getOpticsEngine, enableOptics } from "utsuri/optics";
import { ReactShowcase } from "./ReactShowcase";

const engine = getOpticsEngine();
(window as unknown as { __utsuriOptics?: typeof engine }).__utsuriOptics = engine;

function renderTheme(presetId: PresetId) {
  const theme = resolveTheme(presetId);
  applyThemeToElement(document.documentElement, theme);
  engine.setTheme(theme.optics);

  const rampEl = document.getElementById("fixture-neutral-ramp");
  if (rampEl) {
    rampEl.innerHTML = theme.neutralRamp
      .map(
        (s) =>
          `<div class="fixture-swatch" style="background:${s.hex};color:${s.L > 0.58 ? "#1c1c1c" : "#f5f5f5"}">${s.step}</div>`,
      )
      .join("");
  }

  const readout = document.getElementById("fixture-contrast-readout");
  if (readout) {
    readout.textContent = `text/canvas ${theme.contrast.textOnCanvas.toFixed(2)}:1 · on-accent ${theme.contrast.onAccent.toFixed(2)}:1`;
  }
}

const initialPreset: PresetId = window.matchMedia("(prefers-color-scheme: light)").matches
  ? THEME_PAIRS.default.light
  : THEME_PAIRS.default.dark;
const themeSelect = document.getElementById("fixture-theme-select") as HTMLSelectElement | null;
if (themeSelect) {
  themeSelect.value = initialPreset;
  themeSelect.addEventListener("change", () => renderTheme(themeSelect.value as PresetId));
}
renderTheme(initialPreset);

// 0-FPS telemetry badge
const fpsText = document.getElementById("fixture-fps-text");
const fpsDot = document.getElementById("fixture-fps-dot");
engine.onTelemetry((t) => {
  if (!fpsText || !fpsDot) return;
  if (!t.enabled) {
    fpsText.textContent = "CSS Fallback · 0 FPS";
    fpsDot.classList.remove("is-active");
  } else if (t.fps === 0) {
    fpsText.textContent = "WebGL2 Sleep · 0 FPS";
    fpsDot.classList.remove("is-active");
  } else {
    fpsText.textContent = `WebGL2 Active · ${t.fps} FPS (${t.activeSlots})`;
    fpsDot.classList.add("is-active");
  }
});

const params = new URLSearchParams(location.search);
const standalone = params.has("standalone");
const reactEl = document.getElementById("fixture-react");
if (reactEl)
  createRoot(reactEl).render(
    params.has("core-bugs")
      ? React.createElement(CoreBugs)
      : params.has("overlays")
        ? React.createElement(OverlayErgonomics)
        : params.has("defaults")
          ? React.createElement(Defaults)
          : params.has("primitives")
            ? React.createElement(PrimitivesAndTable)
            : React.createElement(ReactShowcase, { standalone }),
  );

const shadowHost = document.getElementById("fixture-shadow-host");
if (!standalone && shadowHost) {
  void import("./shadow-showcase").then(({ mountShadowShowcase }) => mountShadowShowcase(shadowHost));
}

const stressToggle = document.getElementById("fixture-stress-toggle");
const stressBox = document.getElementById("fixture-stress-box");
stressToggle?.addEventListener("click", () => {
  stressBox?.classList.toggle("is-narrow");
});

// Auto-enhance plain HTML cards & buttons (no data-ut-optics needed)
if (!standalone) enableOptics(document.querySelector(".fixture-shell") ?? document);
