import React, { useEffect, useRef, useState } from "react";
import { Button, CopyButton, Icon, SegmentedControl, Swap } from "utsuri";
import { resolveTheme, type PresetId } from "utsuri/tokens";
import { applyPresetToSite, getCurrentState, initThemeStore } from "../lib/themeStore";

const palettes = [
  { value: "kanagawa-wave", label: "Wave" },
  { value: "rose-pine-dawn", label: "Dawn" },
  { value: "gruvbox-dark", label: "Gruvbox" },
] as const satisfies readonly { value: PresetId; label: string }[];

const APPLY_LABELS = { apply: "Apply to site", applied: "Applied" } as const;

export function PalettePreview() {
  const [preset, setPreset] = useState<(typeof palettes)[number]["value"]>(palettes[0].value);
  const [applied, setApplied] = useState(false);
  const manualRef = useRef(false);

  useEffect(() => {
    const syncFromSite = () => {
      if (manualRef.current) return;
      initThemeStore();
      const { polarity, source } = getCurrentState();
      if (polarity === "light") {
        setPreset("rose-pine-dawn");
      } else if (source.id === "gruvbox-dark" || source.id === "kanagawa-wave") {
        setPreset(source.id);
      } else {
        setPreset("kanagawa-wave");
      }
    };
    syncFromSite();
    window.addEventListener("utsuri:theme", syncFromSite);
    return () => window.removeEventListener("utsuri:theme", syncFromSite);
  }, []);

  useEffect(() => {
    if (!applied) return;
    const timer = window.setTimeout(() => setApplied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [applied]);

  const theme = resolveTheme(preset);
  const accent = theme.cssVars["--ut-accent"]!;

  const handleSelect = (next: (typeof palettes)[number]["value"]) => {
    manualRef.current = true;
    setPreset(next);
    setApplied(false);
  };

  const handleApply = (event: React.MouseEvent<HTMLButtonElement>) => {
    manualRef.current = true;
    const rect = event.currentTarget.getBoundingClientRect();
    applyPresetToSite(preset, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    setApplied(true);
  };

  return (
    <section aria-label="Palette preview" className="palette-study">
      <SegmentedControl
        aria-label="Preview palette"
        options={palettes}
        value={preset}
        onValueChange={handleSelect}
      />
      <div
        className="palette-preview"
        data-ut-polarity={theme.polarity}
        style={{ ...theme.cssVars, colorScheme: theme.polarity }}
      >
        <svg aria-hidden="true" viewBox="0 0 600 240">
          <circle cx="374" cy="112" r="90" fill="var(--ut-chart-3)" />
          <path fill="var(--ut-chart-5)" d="M0 64 Q65 43 180 110 T380 139 T600 63 V240 H0Z" />
          <path fill="var(--ut-chart-2)" d="M0 165 Q120 82 275 150 T600 86 V240 H0Z" />
          <path fill="var(--ut-accent)" d="M0 112 C210 230 303 109 600 191 V240 H0Z" />
          <path fill="var(--ut-canvas)" d="M0 215 Q165 151 317 201 T600 187 V240 H0Z" />
        </svg>
        <div className="site-row">
          <div aria-live="polite">
            <strong>{theme.name}</strong>
            <div className="ut-mono">--ut-accent {accent}</div>
          </div>
          <div className="palette-preview-actions">
            <Button type="button" onClick={handleApply}>
              <Icon name={applied ? "check" : "palette"} size="sm" />
              <Swap stateKey={applied ? "applied" : "apply"} labels={APPLY_LABELS} />
            </Button>
            <span role="status" aria-atomic="true" className="ut-sr-only">
              {applied ? `Applied ${theme.name} to site.` : ""}
            </span>
            <CopyButton variant="primary" label="Copy hex" value={accent} />
          </div>
        </div>
      </div>
    </section>
  );
}
