import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, Fieldset, Switch, Tabs, ChartStreamBar, DataTable } from "../src/index.tsx";
import { contrastRatio, hexToRgb, PRESETS, resolveTheme, rgbToOklch } from "../src/tokens/index.ts";

test("disabled tones preserve identity and contrast in every palette", () => {
  for (const theme of Object.values(PRESETS)) {
    const { cssVars } = resolveTheme(theme);
    const rgb = (role: string) => hexToRgb(cssVars["--ut-" + role]!)!;
    const colors = new Set<string>();
    for (const role of ["accent", "warning", "danger"]) {
      const key = "disabled-" + role;
      expect(cssVars).toHaveProperty("--ut-" + key);
      colors.add(cssVars["--ut-" + key]!);
      const source = rgbToOklch(rgb(role));
      const tone = rgbToOklch(rgb(key));
      expect(tone.C).toBeLessThan(source.C + 0.005);
      if (source.C > 0.025) {
        const delta = Math.abs(source.H - tone.H);
        expect(Math.min(delta, 360 - delta)).toBeLessThan(12);
      }
      expect(contrastRatio(rgb(key), rgb("on-" + key))).toBeGreaterThanOrEqual(4.5);
    }
    expect(colors.size, theme.id).toBe(3);
    for (const surface of ["disabled-accent", "surface-sunken", "surface-raised", "canvas"]) {
      expect(contrastRatio(rgb("disabled-mark"), rgb(surface)), theme.id).toBeGreaterThanOrEqual(3);
    }
  }
});

test("disabled inheritance preserves values and respects local overrides before hydration", () => {
  const html = renderToStaticMarkup(
    <Fieldset disabled>
      <Button variant="warning" pending>
        Pause
      </Button>
      <Button disabled={false}>Help</Button>
      <Switch aria-label="Sync" defaultChecked />
      <Tabs aria-label="Views" items={[{ value: "one", label: "One", content: "Content" }]} />
    </Fieldset>,
  );
  const tag = (match: string) =>
    html
      .split("<")
      .find((part) => part.includes(match))!
      .split(">")[0]!;
  expect(tag('data-variant="warning"')).not.toContain("data-pending");
  expect(tag('data-ut-enabled="true"')).not.toContain("disabled");
  expect(tag('role="switch"')).toContain('aria-checked="true"');
  expect(tag('role="switch"')).toContain("data-disabled");
  expect(tag('role="tab"')).toContain("data-disabled");
  expect(tag('role="tab"')).toContain('aria-selected="true"');
});

test("custom accent hues drive the disabled role independently of the link color", () => {
  const source = PRESETS["gruvbox-dark"];
  const custom = resolveTheme({ ...source, swatches: { ...source.swatches, accent: [0.87, 0.21, 0.67] } });
  const base = resolveTheme(source);
  expect(custom.cssVars["--ut-disabled-accent"]).not.toBe(base.cssVars["--ut-disabled-accent"]);
  expect(custom.cssVars["--ut-disabled-warning"]).toBe(base.cssVars["--ut-disabled-warning"]);
  expect(custom.cssVars["--ut-link"]).toBe(base.cssVars["--ut-link"]);
});

test("a locked data view keeps data readable while suppressing native actions", () => {
  const html = renderToStaticMarkup(
    <Fieldset disabled>
      <DataTable
        selectable
        data={[{ id: "1", value: "North" }]}
        columns={[{ accessorKey: "value", header: "Region" }]}
      />
      <ChartStreamBar paused onTogglePause={() => {}} />
    </Fieldset>,
  );
  expect(html).toContain("North");
  const actions = html.match(/<(?:button|input)\b[^>]*>/g) ?? [];
  expect(actions.length).toBeGreaterThanOrEqual(4);
  for (const tag of actions) expect(tag).toContain("disabled");
});
