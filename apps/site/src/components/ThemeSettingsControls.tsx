import { AccessibilityInspector } from "./AccessibilityInspector";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Button,
  ButtonGroup,
  CopyButton,
  useActionFeedback,
  ColorPicker,
  Drawer,
  DropdownMenu,
  Icon,
  SegmentedControl,
  Combobox,
  Switch,
} from "utsuri";
import { rgbToHex, THEME_PAIRS, type ItermSwatches, type PresetId, type ThemePairId } from "utsuri/tokens";
import { formatThemeCss, formatThemeSetupSnippet } from "../lib/themeExport";
import {
  DARK_PRESETS,
  exportActiveItermColors,
  getCompanionTheme,
  getCurrentState,
  getSsrState,
  importItermColorsXml,
  initThemeStore,
  LIGHT_PRESETS,
  resetPreferences,
  selectThemePair,
  setColorMode,
  setOpticsEnabled,
  setPolarityPreset,
  syncThemeStore,
  updateSwatchColor,
  type ColorMode,
} from "../lib/themeStore";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const PAIR_OPTIONS = [
  ...Object.values(THEME_PAIRS).map((p) => ({
    value: p.id,
    label: `${p.name} — ${p.description}`,
  })),
  { value: "custom", label: "Custom (Mix & Match / Edited)" },
];

const COMPACT_PAIR_OPTIONS = [
  ...Object.values(THEME_PAIRS).map((p) => ({
    value: p.id,
    label: p.name,
  })),
  { value: "custom", label: "Custom" },
];

const DARK_OPTIONS = DARK_PRESETS.map((p) => ({ value: p.id, label: p.name }));
const LIGHT_OPTIONS = LIGHT_PRESETS.map((p) => ({ value: p.id, label: p.name }));

const SWATCH_FIELDS: ReadonlyArray<{ key: keyof ItermSwatches; label: string; meta: string }> = [
  { key: "background", label: "Background", meta: "Background Color" },
  { key: "foreground", label: "Foreground", meta: "Foreground Color" },
  { key: "accent", label: "Accent", meta: "Primary / Ansi 4" },
  { key: "link", label: "Link", meta: "Link Color" },
  { key: "red", label: "Danger", meta: "Ansi 1 (Red)" },
  { key: "green", label: "Success", meta: "Ansi 2 (Green)" },
  { key: "yellow", label: "Warning", meta: "Ansi 3 (Yellow)" },
  { key: "purple", label: "Purple", meta: "Ansi 5 (Purple)" },
];

export function ThemeEditorBody({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState(() => getSsrState());
  const importing = useActionFeedback();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useIsomorphicLayoutEffect(() => {
    initThemeStore();
    setState(getCurrentState());
    const sync = () => setState(getCurrentState());
    const onStorage = () => {
      syncThemeStore();
      setState(getCurrentState());
    };
    window.addEventListener("utsuri:prefs", sync);
    window.addEventListener("utsuri:theme", sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onStorage);
    return () => {
      window.removeEventListener("utsuri:prefs", sync);
      window.removeEventListener("utsuri:theme", sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onStorage);
    };
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    void importing.run(
      async (signal) => {
        const text = await file.text();
        signal.throwIfAborted();
        return importItermColorsXml(text, file.name);
      },
      {
        pending: "Reading theme…",
        slow: "Still reading the theme…",
        success: (parsed) => `Imported "${parsed.name}" (${parsed.polarity} mode).`,
        error: (err) => (err instanceof Error ? err.message : "Failed to read theme."),
      },
    );
  }

  const { prefs, source, theme, polarity } = state;
  const lowContrast = theme.contrast.textOnCanvas < 3 || theme.contrast.textOnSurface < 3;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? 14 : 18 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="ut-color-picker-label">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Icon name={polarity === "dark" ? "moon" : "sun"} size="sm" />
            Color Mode
          </span>
          <span className="ut-mono">{polarity}</span>
        </span>
        <SegmentedControl<ColorMode>
          aria-label="Color mode"
          value={prefs.mode}
          onValueChange={setColorMode}
          options={[
            { value: "device", icon: "monitor", label: "System" },
            { value: "dark", icon: "moon", label: "Dark" },
            { value: "light", icon: "sun", label: "Light" },
          ]}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="ut-color-picker-label">
          <span>Theme Pair Preset</span>
          {!compact && (
            <span className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              Saved in this browser
            </span>
          )}
        </span>
        <Combobox
          hideLabel
          label="Theme pair preset"
          value={prefs.pairId}
          onValueChange={(next) => {
            if (next !== "custom" && next in THEME_PAIRS) {
              selectThemePair(next as ThemePairId);
            }
          }}
          options={compact ? COMPACT_PAIR_OPTIONS : PAIR_OPTIONS}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: compact ? "1fr" : "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="ut-color-picker-label">
            <span>Dark Polarity Theme</span>
            {prefs.customDark && (
              <span className="ut-badge" data-tone="accent">
                Custom
              </span>
            )}
          </span>
          <Combobox
            hideLabel
            label="Dark polarity theme"
            value={prefs.darkTheme}
            onValueChange={(next) => setPolarityPreset("dark", next as PresetId)}
            options={DARK_OPTIONS}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="ut-color-picker-label">
            <span>Light Polarity Theme</span>
            {prefs.customLight && (
              <span className="ut-badge" data-tone="accent">
                Custom
              </span>
            )}
          </span>
          <Combobox
            hideLabel
            label="Light polarity theme"
            value={prefs.lightTheme}
            onValueChange={(next) => setPolarityPreset("light", next as PresetId)}
            options={LIGHT_OPTIONS}
          />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <strong style={{ fontSize: "var(--ut-type-body)" }}>
            Live .itermcolors Swatches ({polarity === "dark" ? "Dark" : "Light"}: {source.name})
          </strong>
          {compact && (
            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              text {theme.contrast.textOnCanvas.toFixed(1)}:1 · primary {theme.contrast.onAccent.toFixed(1)}:1
              · warn {theme.contrast.onWarning.toFixed(1)}:1
            </span>
          )}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: compact
              ? "repeat(2, minmax(0, 1fr))"
              : "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            gap: 10,
          }}
        >
          {SWATCH_FIELDS.map((field) => (
            <ColorPicker
              key={field.key}
              label={field.label}
              meta={compact ? undefined : field.meta}
              value={rgbToHex(source.swatches[field.key])}
              onValueChange={(hex) => updateSwatchColor(field.key, hex)}
            />
          ))}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: "var(--ut-type-body)", fontWeight: 500 }}>Studio Specular Optics</div>
          <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            WebGL2 local-slot hover specular &amp; click caustics
          </div>
        </div>
        <Switch
          aria-label="Toggle Studio Specular optics"
          checked={prefs.opticsEnabled}
          onCheckedChange={setOpticsEnabled}
        />
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".itermcolors,.xml,.plist"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
        <Button variant="primary" pending={importing.pending} onClick={() => fileInputRef.current?.click()}>
          <Icon name="upload-simple" size="sm" />
          Import .itermcolors
        </Button>
        <Button onClick={exportActiveItermColors}>
          <Icon name="download-simple" size="sm" />
          Export .itermcolors
        </Button>
        <CopyButton
          variant="default"
          label="Copy CSS"
          copiedLabel="Copied CSS"
          value={() => {
            const current = getCurrentState();
            return formatThemeCss(current.theme, getCompanionTheme(current.prefs));
          }}
        />
        <CopyButton
          variant="default"
          label="Copy Setup"
          copiedLabel="Copied Setup"
          value={() => formatThemeSetupSnippet(getCurrentState().prefs)}
        />
        <Button
          className={compact ? undefined : "inspection-reset"}
          data-low-contrast={!compact && lowContrast ? "true" : undefined}
          variant="ghost"
          onClick={() => {
            importing.clear();
            resetPreferences();
          }}
        >
          <Icon name="arrow-counter-clockwise" size="sm" />
          Reset Defaults
        </Button>
      </div>

      {importing.feedback}
      {!compact && <AccessibilityInspector source={source} theme={theme} />}
    </div>
  );
}

const MODE_ORDER: readonly ColorMode[] = ["device", "dark", "light"];
const MODE_META: Record<ColorMode, { icon: "monitor" | "moon" | "sun"; label: string }> = {
  device: { icon: "monitor", label: "Auto (System)" },
  dark: { icon: "moon", label: "Dark" },
  light: { icon: "sun", label: "Light" },
};

export function HeaderThemeControls() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(() => getSsrState());

  useIsomorphicLayoutEffect(() => {
    initThemeStore();
    setState(getCurrentState());
    const sync = () => setState(getCurrentState());
    const onStorage = () => {
      syncThemeStore();
      setState(getCurrentState());
    };
    const onOpenStudio = (event: Event) => {
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener("utsuri:prefs", sync);
    window.addEventListener("utsuri:theme", sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onStorage);
    window.addEventListener("utsuri:open-studio", onOpenStudio);
    return () => {
      window.removeEventListener("utsuri:prefs", sync);
      window.removeEventListener("utsuri:theme", sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onStorage);
      window.removeEventListener("utsuri:open-studio", onOpenStudio);
    };
  }, []);

  const currentMode = state.prefs.mode;
  const modeMeta = MODE_META[currentMode];

  return (
    <ButtonGroup aria-label="Appearance controls">
      <DropdownMenu
        trigger={<Icon name={modeMeta.icon} size="md" />}
        triggerClassName="ut-icon-btn"
        triggerTitle={`Color mode: ${modeMeta.label}`}
        triggerAriaLabel={`Color mode: ${modeMeta.label}`}
        items={MODE_ORDER.map((mode) => ({
          id: mode,
          label: MODE_META[mode].label,
          icon: <Icon name={MODE_META[mode].icon} size="sm" />,
          active: currentMode === mode,
          onSelect: (origin) => setColorMode(mode, origin),
        }))}
      />

      <Drawer
        open={open}
        onOpenChange={setOpen}
        trigger={<Icon name="palette" size="md" />}
        triggerClassName="ut-icon-btn"
        triggerAriaLabel={`Open theme studio (${state.source.name})`}
        title="Appearance & .itermcolors Studio"
        description="Settings are saved automatically in this browser. Pick a curated pair, mix Dark/Light presets, tweak any color slot, import/export .itermcolors, or copy CSS and React setup code."
      >
        <ThemeEditorBody compact />
      </Drawer>
    </ButtonGroup>
  );
}
