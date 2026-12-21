import { useEffect, useRef, useState } from "react";
import type { ContrastLevel } from "utsuri/tokens";
import { download, ratioText } from "../lib/contrastReport";
import {
  readPreview,
  controlSelector,
  selectedSelector,
  minimumFor,
  type Reading,
} from "../lib/previewContrast";
import { sitePath } from "../lib/sitePath";

const states = ["Preview", "Hover", "Pressed", "Selected", "Focus"] as const;
type State = (typeof states)[number];
type Samples = Partial<Record<State, Reading[]>>;

function observe(root: Element, update: (change: Samples, reset?: boolean) => void) {
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };
  let hover = 0;
  let selection = 0;
  let press = 0;
  function selected() {
    const elements = Array.from(root.querySelectorAll(selectedSelector)).filter(
      (el) => !el.parentElement?.closest(selectedSelector),
    );
    return elements.flatMap(readPreview);
  }
  function reset() {
    clearTimeout(hover);
    clearTimeout(selection);
    clearTimeout(press);
    update({ Preview: readPreview(root), Selected: selected() }, true);
  }
  function target(event: Event) {
    if (!(event.target instanceof Element)) return null;
    const el = event.target.closest(controlSelector) ?? event.target;
    return root.contains(el) ? el : null;
  }
  root.addEventListener(
    "pointerover",
    (event) => {
      clearTimeout(hover);
      const el = target(event);
      if (el)
        hover = window.setTimeout(() => {
          if (el.matches(":hover") && root.contains(el)) update({ Hover: readPreview(el) });
        }, 250);
    },
    options,
  );
  root.addEventListener(
    "pointerdown",
    (event) => {
      const el = target(event);
      if (!el?.matches(":active")) return;
      update({ Pressed: readPreview(el) });
      clearTimeout(press);
      press = window.setTimeout(() => {
        if (root.contains(el) && el.matches(":active")) update({ Pressed: readPreview(el) });
      }, 150);
    },
    options,
  );
  root.addEventListener(
    "focusin",
    (event) => {
      const el = target(event);
      if (el?.matches(":focus-visible")) update({ Focus: readPreview(el) });
    },
    options,
  );
  function resample() {
    clearTimeout(selection);
    selection = window.setTimeout(() => update({ Selected: selected() }), 300);
  }
  for (const event of ["click", "change", "keyup"]) root.addEventListener(event, resample, options);
  window.addEventListener("utsuri:theme", reset, options);
  const hydration = new MutationObserver(reset);
  if (root.hasAttribute("ssr")) hydration.observe(root, { attributes: true, attributeFilter: ["ssr"] });
  reset();
  return () => {
    hydration.disconnect();
    controller.abort();
    clearTimeout(hover);
    clearTimeout(selection);
    clearTimeout(press);
  };
}

function results(samples: Samples, level: ContrastLevel) {
  return states.flatMap((state) =>
    (samples[state] ?? []).map((row) => {
      const minimum = minimumFor(row.kind, level);
      const outcome = !row.colors ? "Manual" : row.colors.ratio < minimum ? "Below" : "Meets";
      return { ...row, state, minimum, outcome };
    }),
  );
}

export function PreviewInspector({ component }: { component: string }) {
  const panel = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const [samples, setSamples] = useState<Samples>({});
  const [level, setLevel] = useState<ContrastLevel>("AAA");
  const [state, setState] = useState<State>("Preview");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (location.hash === "#inspect" && panel.current) panel.current.open = true;
  }, []);
  useEffect(() => {
    if (!open) return;
    const root = document.querySelector('astro-island[component-export="ComponentLiveDemo"]');
    if (!root) return;
    return observe(root, (change, reset) => {
      setSamples((previous) => (reset ? change : { ...previous, ...change }));
      if (reset) setState("Preview");
    });
  }, [open, revision]);
  const rows = results(samples, level);
  const active = rows.filter((row) => row.state === state);
  const below = active.filter((row) => row.outcome === "Below").length;
  const manual = active.filter((row) => row.outcome === "Manual").length;
  const theme = typeof document === "undefined" ? "" : document.documentElement.dataset.utTheme;
  return (
    <details
      id="inspect"
      ref={panel}
      className="inspection preview-inspector"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <strong>Accessibility Inspector</strong>
      </summary>
      {open && (
        <>
          <p>
            Interact with the {component} preview above. Hover or hold briefly to sample the settled color.
            Each state keeps its latest sample. Recheck after changing content or size.
          </p>
          <div className="inspection-line">
            <fieldset>
              <legend>Text contrast</legend>
              {(["AA", "AAA"] as const).map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="preview-level"
                    checked={value === level}
                    onChange={() => setLevel(value)}
                  />
                  {value}
                </label>
              ))}
            </fieldset>
            <button type="button" onClick={() => setRevision((n) => n + 1)}>
              Recheck preview
            </button>
          </div>
          <div className="inspection-states" role="group" aria-label="Captured states">
            {states.map((key) => (
              <button type="button" key={key} aria-pressed={state === key} onClick={() => setState(key)}>
                {key} ({samples[key]?.length ?? 0})
              </button>
            ))}
          </div>
          <p className="inspection-count" role="status">
            {active.length
              ? `${below} below target · ${manual} manual · ${active.length} groups`
              : "No sample. Try this state on an enabled control if supported."}
          </p>
          <div
            className="inspection-readings"
            key={state}
            role="region"
            aria-label={state + " contrast results"}
            tabIndex={active.length ? 0 : undefined}
          >
            {active.map((row, index) => (
              <div className="inspection-reading" key={index}>
                {row.colors && (
                  <span
                    className="inspection-chip"
                    aria-hidden="true"
                    style={{ color: row.colors.ink, backgroundColor: row.colors.surface }}
                  >
                    {row.kind === "Text" || row.kind === "Large text" ? "Aa" : "●"}
                  </span>
                )}
                <div>
                  <strong>
                    {row.kind} · {row.part}
                  </strong>{" "}
                  × {row.count}
                  <p>
                    {row.colors
                      ? `${row.colors.ink} on ${row.colors.surface}${row.colors.blended ? " · blended" : ""}`
                      : row.reason}
                  </p>
                </div>
                <span>
                  {row.outcome}
                  {row.colors && ` · ${ratioText(row.colors.ratio)} / ${row.minimum}:1`}
                </span>
              </div>
            ))}
          </div>
          <p>
            Computed CSS colors inside the preview only. Disabled controls and external popups are excluded.
            Check gradients, optics, overlapping layers and chart neighbors visually. The 3:1 reference for
            graphics and outlines does not check meaning, focus area or obstruction.
          </p>
          <div className="inspection-line">
            <a href={sitePath("/tokens")}>Theme Studio</a>
            <button
              type="button"
              onClick={() => {
                const report = {
                  component,
                  theme,
                  level,
                  rows,
                  scope:
                    "Computed CSS samples only. Verify complex layers, adjacent marks and focus manually.",
                  unobserved: states.filter((key) => !samples[key]?.length),
                };
                download(report);
              }}
            >
              Export all states (JSON)
            </button>
          </div>
        </>
      )}
    </details>
  );
}
