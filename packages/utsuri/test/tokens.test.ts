import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  contrastRatio,
  hexToRgb,
  parseItermColors,
  preferencesScript,
  PRESETS,
  resolveTheme,
  rgbToHex,
  serializeItermColors,
  THEME_PAIRS,
  themeToCssText,
  type PresetId,
  type ThemeSource,
} from "../src/tokens/index.ts";

const SAMPLE_ITERMCOLORS = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
  <key>Background Color</key>
  <dict>
    <key>Red Component</key><real>0.1569</real>
    <key>Green Component</key><real>0.1569</real>
    <key>Blue Component</key><real>0.1569</real>
  </dict>
  <key>Foreground Color</key>
  <dict>
    <key>Red Component</key><real>0.9216</real>
    <key>Green Component</key><real>0.8588</real>
    <key>Blue Component</key><real>0.6980</real>
  </dict>
  <key>Link Color</key>
  <dict>
    <key>Red Component</key><real>0.8431</real>
    <key>Green Component</key><real>0.6000</real>
    <key>Blue Component</key><real>0.1294</real>
  </dict>
</dict>
</plist>`;

describe("utsuri/tokens", () => {
  test("parses and round-trips .itermcolors plist XML without DOM dependency", () => {
    const parsed = parseItermColors(SAMPLE_ITERMCOLORS, "Gruvbox Sample");
    expect(parsed.polarity).toBe("dark");
    expect(parsed.swatches.background[0]).toBeCloseTo(0.1569, 4);
    expect(parsed.swatches.link[0]).toBeCloseTo(0.8431, 4);

    const exported = serializeItermColors(PRESETS["everforest-light"]);
    const reparsed = parseItermColors(exported, "Everforest Roundtrip");
    expect(reparsed.polarity).toBe("light");
    expect(rgbToHex(reparsed.swatches.background)).toBe(
      rgbToHex(PRESETS["everforest-light"].swatches.background),
    );
    expect(rgbToHex(reparsed.swatches.blue)).toBe(rgbToHex(PRESETS["everforest-light"].swatches.blue));
    expect(hexToRgb("#fdf6e3")?.[0]).toBeCloseTo(253 / 255, 4);
  });

  test("guarantees WCAG >= 4.5:1 contrast across all 16 built-in presets and 9 pairs", () => {
    const ids = Object.keys(PRESETS) as PresetId[];
    expect(ids.length).toBe(16);
    expect(THEME_PAIRS.default.dark).toBe("gruvbox-dark");
    expect(THEME_PAIRS.default.light).toBe("rose-pine-dawn");
    for (const id of ids) {
      const theme = resolveTheme(id);
      expect(theme.neutralRamp).toHaveLength(12);
      expect(theme.accentRamp).toHaveLength(12);
      expect(theme.contrast.textOnCanvas).toBeGreaterThanOrEqual(4.5);
      expect(theme.contrast.textOnSurface).toBeGreaterThanOrEqual(4.5);
      expect(theme.contrast.mutedOnCanvas).toBeGreaterThanOrEqual(4.5);
      expect(theme.contrast.linkOnCanvas).toBeGreaterThanOrEqual(4.5);
      expect(theme.contrast.onAccent).toBeGreaterThanOrEqual(4.5);
      expect(theme.contrast.onWarning).toBeGreaterThanOrEqual(4.5);
      expect(theme.contrast.onDanger).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("elevation adds depth without painting another perimeter", () => {
    for (const preset of Object.values(PRESETS)) {
      const { cssVars } = resolveTheme(preset);
      for (const size of ["sm", "md", "lg"]) {
        const shadow = cssVars[`--ut-shadow-${size}`];
        expect(shadow, preset.id).toBeTruthy();
        expect(shadow, preset.id).not.toMatch(/0 0 0 1px|var\(--ut-border/);
      }
    }
  });

  test("serialized text and focus colors meet contrast on every standard surface", () => {
    for (const preset of Object.values(PRESETS)) {
      const { cssVars } = resolveTheme(preset);
      expect(cssVars["--ut-focus"]).toBe(cssVars["--ut-link"]);
      const rgb = (role: string) => hexToRgb(cssVars[`--ut-${role}`]!)!;
      for (const surface of ["canvas", "surface", "surface-raised", "surface-sunken"]) {
        for (const role of [
          "text",
          "text-muted",
          "text-subtle",
          "link",
          "danger-text",
          "success-text",
          "focus",
        ]) {
          expect(
            contrastRatio(rgb(role), rgb(surface)),
            `${preset.id} ${role} on ${surface}`,
          ).toBeGreaterThanOrEqual(role === "focus" ? 3 : 4.5);
        }
      }
    }
  });

  test("solid labels keep contrast after color serialization", () => {
    for (const preset of Object.values(PRESETS)) {
      const { cssVars, contrast } = resolveTheme(preset);
      const rgb = (role: string) => hexToRgb(cssVars[`--ut-${role}`]!)!;
      for (const role of ["accent", "warning", "danger", "info", "success"]) {
        const ratio = contrastRatio(rgb("on-" + role), rgb(role));
        expect(ratio, `${preset.id} ${role}`).toBeGreaterThanOrEqual(4.5);
        if (role === "accent") expect(contrast.onAccent).toBeCloseTo(ratio, 6);
      }
    }
  });

  test("selected reactions preserve label and icon contrast on standard surfaces", () => {
    for (const preset of Object.values(PRESETS)) {
      const { cssVars } = resolveTheme(preset);
      const rgb = (role: string) => hexToRgb(cssVars[`--ut-${role}`]!)!;
      const alpha = parseFloat(cssVars["--ut-accent-soft"]!.split(",").at(-1)!);
      const accent = rgb("accent");
      for (const surface of ["canvas", "surface", "surface-raised", "surface-sunken"]) {
        const bg = rgb(surface);
        const blend = (i: 0 | 1 | 2) => bg[i] * (1 - alpha) + accent[i] * alpha;
        expect(
          contrastRatio(rgb("highlight-text"), [blend(0), blend(1), blend(2)]),
          `${preset.id} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test("uses raw Link Color for illumination without recoloring actions or chart optics", () => {
    for (const source of Object.values(PRESETS)) {
      const { cssVars, optics } = resolveTheme(source);
      expect(cssVars["--ut-illumination"]).toBe(rgbToHex(source.swatches.link));
      expect(optics.illumination).toEqual(source.swatches.link);
      expect(rgbToHex(optics.accent)).toBe(cssVars["--ut-accent"]!);
      for (const surface of ["--ut-surface", "--ut-surface-raised"]) {
        const bg = hexToRgb(cssVars[surface]!)!;
        const link = hexToRgb(cssVars["--ut-illumination"]!)!;
        const peak = (i: 0 | 1 | 2) => link[i] + (bg[i] - link[i]) * 0.92 ** 3;
        const composite = [peak(0), peak(1), peak(2)] as const;
        expect(contrastRatio(hexToRgb(cssVars["--ut-highlight-text"]!)!, composite)).toBeGreaterThanOrEqual(
          4.5,
        );
        expect(
          contrastRatio(hexToRgb(cssVars["--ut-illumination-edge"]!)!, composite),
        ).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(hexToRgb(cssVars["--ut-illumination-edge"]!)!, bg)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(hexToRgb(cssVars["--ut-danger-text"]!)!, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
    const source = PRESETS["gruvbox-light"];
    const theme = resolveTheme(source);
    expect(theme.cssVars["--ut-link"]).not.toBe(theme.cssVars["--ut-illumination"]);
    const custom = resolveTheme({ ...source, swatches: { ...source.swatches, link: [1, 1, 1] } });
    expect(custom.cssVars["--ut-focus"]).toBe(custom.cssVars["--ut-link"]);
    expect(custom.cssVars["--ut-focus"]).not.toBe(custom.cssVars["--ut-illumination"]);
    expect(custom.optics.accent).toEqual(theme.optics.accent);
    expect(custom.cssVars["--ut-illumination"]).toBe("#ffffff");
    expect(custom.cssVars["--ut-illumination-edge"]).not.toBe("#ffffff");
    const noLink = parseItermColors(SAMPLE_ITERMCOLORS.replace(/<key>Link Color<\/key>[^]*?<\/dict>/, ""));
    expect(noLink.swatches.link).toEqual(noLink.swatches.blue);
    const fallback = resolveTheme(noLink).cssVars;
    expect(fallback["--ut-focus"]).toBe(fallback["--ut-link"]);
  });

  test("dark, forced and system light CSS match default presets before hydration", () => {
    const css = readFileSync(new URL("../src/css/tokens.css", import.meta.url), "utf8");
    const [shared, themes] = css.split("/* Default Dark Theme");
    const [dark, light] = themes!.split("/* Explicit Light");
    const blocks = light!.split("@media (prefers-color-scheme: light)");
    expect(blocks).toHaveLength(2);
    for (const [index, block] of [dark!, ...blocks].entries()) {
      const theme = resolveTheme(index === 0 ? THEME_PAIRS.default.dark : THEME_PAIRS.default.light);
      const colors = [...(shared + block).matchAll(/(--ut-[\w-]+): ([^;]+);/g)].filter(([, key]) =>
        Object.hasOwn(theme.cssVars, key!),
      );
      const entries = colors.map(([, key, value]) => [key, value] as const);
      expect(new Set(entries.map(([key]) => key)).size).toBe(entries.length);
      expect(Object.fromEntries(entries)).toEqual(theme.cssVars);
    }
  });

  test("pre-paint restoration replaces stale Accent rings without changing the theme", () => {
    const vars = { "--ut-focus": "#539396", "--ut-link": "#de9f2b", "--ut-accent": "#408184" };
    const restored = new Map<string, string>();
    const storage = {
      getItem: (key: string) =>
        JSON.stringify(key.endsWith("-vars") ? { dark: { id: "gruvbox-dark", vars } } : { mode: "dark" }),
    };
    const root = { dataset: {}, style: { setProperty: restored.set.bind(restored) } };
    new Function("localStorage", "document", preferencesScript())(storage, { documentElement: root });
    expect(restored.get("--ut-focus")).toBe(vars["--ut-link"]);
    expect(restored.get("--ut-accent")).toBe(vars["--ut-accent"]);
  });

  test("serializes CSS variables and zero-FOUC preferencesScript", () => {
    const css = themeToCssText(resolveTheme("gruvbox-dark"));
    expect(css).toContain("--ut-n-1:");
    expect(css).toContain("--ut-n-12:");
    expect(css).toContain("--ut-canvas:");
    const script = preferencesScript();
    expect(script).toContain("utsuri-preferences");
    expect(script).toContain("prefers-color-scheme: light");
    expect(script).toContain("gruvbox-dark");
    expect(script).toContain(THEME_PAIRS.default.light);
    expect(preferencesScript({ defaultLight: "everforest-light" })).toContain("everforest-light");
  });
});

describe("palette fidelity", () => {
  test("keeps bright reds and dark warnings, choosing ink for the painted color", () => {
    const source: ThemeSource = structuredClone(PRESETS["github-dark"]);
    source.swatches.red = hexToRgb("#ff9492")!;
    source.swatches.yellow = hexToRgb("#78492a")!;
    const { cssVars } = resolveTheme(source);
    expect(cssVars["--ut-danger"]).toBe("#ff9492");
    expect(cssVars["--ut-on-danger"]).toBe("#000000");
    expect(cssVars["--ut-warning"]).toBe("#78492a");
    expect(cssVars["--ut-on-warning"]).toBe("#ffffff");
    for (const preset of Object.values(PRESETS)) {
      const { cssVars: vars } = resolveTheme(preset);
      for (const [role, key] of [
        ["accent", "accent"],
        ["danger", "red"],
        ["warning", "yellow"],
        ["info", "blue"],
        ["success", "green"],
      ] as const) {
        expect(vars["--ut-" + role]).toBe(rgbToHex(preset.swatches[key]));
        if (["accent", "danger", "warning"].includes(role))
          expect(
            contrastRatio(hexToRgb(vars["--ut-" + role + "-hover"]!)!, hexToRgb(vars["--ut-on-" + role]!)!),
          ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test("keeps imported entries through JSON storage and selective edits", () => {
    const entry = (key: string) =>
      `<key>${key}</key><dict><key>Red Component</key><real>0</real><key>Green Component</key><real>1</real><key>Blue Component</key><real>1</real><key>Alpha Component</key><real>0.8</real><key>Color Space</key><string>sRGB</string></dict>`;
    const xml = SAMPLE_ITERMCOLORS.replace(
      "</dict>\n</plist>",
      entry("Ansi 6 Color") + entry("Ansi 15 Color") + entry("Selection Color") + "</dict>\n</plist>",
    );
    const source = parseItermColors(xml);
    expect(serializeItermColors(JSON.parse(JSON.stringify(source)))).toBe(xml);
    expect(resolveTheme(source).cssVars["--ut-chart-6"]).toBe("#00ffff");
    source.swatches.accent = hexToRgb("#ff9492")!;
    const edited = serializeItermColors(source);
    for (const key of ["Ansi 6 Color", "Ansi 15 Color", "Selection Color"])
      expect(edited).toContain(entry(key));
    expect(rgbToHex(parseItermColors(edited).swatches.accent)).toBe("#ff9492");
    const alpha = parseItermColors(xml.replace("Ansi 6 Color", "Ansi 4 Color"));
    alpha.swatches.accent = hexToRgb("#123456")!;
    const after = serializeItermColors(alpha);
    expect(after.match(/Alpha Component/g)).toHaveLength(3);
    expect(rgbToHex(parseItermColors(after).swatches.blue)).toBe("#123456");
    expect(() => parseItermColors(xml.replace(entry("Ansi 6 Color"), entry("Ansi 15 Color")))).toThrow(
      /duplicate/i,
    );
  });

  test("keeps independent swatches stable when a missing slot would inherit an edit", () => {
    const source = parseItermColors(SAMPLE_ITERMCOLORS.replace("Link Color", "Ansi 4 Color"));
    source.swatches.blue = source.swatches.accent = hexToRgb("#ff9492")!;
    const result = parseItermColors(serializeItermColors(source));
    expect(result.swatches.link).toEqual(source.swatches.link);
    expect(result.swatches.purple).toEqual(source.swatches.purple);
    expect(rgbToHex(result.swatches.blue)).toBe("#ff9492");
  });

  test("uses the theme foreground for absent status colors", () => {
    const { swatches } = parseItermColors(SAMPLE_ITERMCOLORS);
    expect(swatches.red).toEqual(swatches.foreground);
    expect(swatches.yellow).toEqual(swatches.foreground);
    expect(swatches.green).toEqual(swatches.foreground);
  });

  test("does not introduce hues into monochrome chart series", () => {
    const source = parseItermColors(SAMPLE_ITERMCOLORS);
    for (const key of Object.keys(source.swatches) as (keyof typeof source.swatches)[])
      source.swatches[key] = hexToRgb("#777777")!;
    for (const [key, value] of Object.entries(resolveTheme(source).cssVars)) {
      if (key.startsWith("--ut-chart-")) expect(new Set(hexToRgb(value)!).size).toBe(1);
    }
  });
});
