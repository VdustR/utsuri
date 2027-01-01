import { describe, expect, test } from "bun:test";
import { COMPONENT_DOCS } from "../src/data/components";
import { getComponentApisForSlug, SLUG_COMPONENTS } from "../src/lib/propsApi";
import { formatThemeCss, formatThemeSetupSnippet } from "../src/lib/themeExport";
import { PRESETS, resolveTheme } from "../../../packages/utsuri/src/tokens/index.ts";

describe("Catalog auto-generated Props API", () => {
  test("covers every documented component page with clean TypeScript metadata", () => {
    expect(Object.keys(SLUG_COMPONENTS).sort()).toEqual(COMPONENT_DOCS.map((doc) => doc.slug).sort());

    for (const doc of COMPONENT_DOCS) {
      const apis = getComponentApisForSlug(doc.slug);
      expect(apis.length).toBeGreaterThan(0);

      for (const api of apis) {
        expect(api.props.length > 0 || Boolean(api.extendsHtml)).toBe(true);
        for (const prop of api.props) {
          expect(prop.name.length).toBeGreaterThan(0);
          expect(prop.type.length).toBeGreaterThan(0);
          expect(prop.type).not.toContain("/Users/");
          expect(prop.type).not.toContain("node_modules");
          expect(prop.type).not.toContain("DO_NOT_USE_OR_YOU_WILL_BE_FIRED");
          expect(prop.type).not.toMatch(/\bnever\s*\|/);
          expect(prop.type).not.toMatch(/\|\s*never\b/);
        }
      }
    }
  });

  test("extracts component props, defaults, JSDoc, and HTML inheritance notes", () => {
    const buttonApis = getComponentApisForSlug("button");
    expect(buttonApis.map((api) => api.name)).toEqual(["Button", "ButtonGroup", "IconButton", "CopyButton"]);

    const button = buttonApis[0]!;
    expect(button.extendsHtml).toBe("<button>");
    const variant = button.props.find((p) => p.name === "variant");
    expect(variant).toMatchObject({
      required: false,
      defaultValue: '"default"',
      type: '"default" | "primary" | "ghost" | "warning" | "danger"',
    });
    const focusable = button.props.find((p) => p.name === "focusableWhenDisabled");
    expect(focusable?.description).toContain("Tab-focusable");
    // Inherited DOM event floods must be omitted.
    expect(button.props.find((p) => p.name === "onMouseEnter")).toBeUndefined();

    const tableApis = getComponentApisForSlug("table");
    expect(tableApis.map((api) => api.name)).toEqual(["DataTable", "Pagination"]);
    expect(tableApis[0]!.props.find((p) => p.name === "data")?.required).toBe(true);
    expect(tableApis[0]!.props.find((p) => p.name === "columns")?.required).toBe(true);

    const dialogApis = getComponentApisForSlug("dialog");
    expect(dialogApis[0]!.props.find((p) => p.name === "title")?.required).toBe(true);
    expect(dialogApis[0]!.props.find((p) => p.name === "scope")?.description).toContain("viewport");
  });
});

describe("Theme Studio code export", () => {
  test("formats active and companion polarity CSS custom properties", () => {
    const active = resolveTheme(PRESETS["kanagawa-wave"]);
    const companion = resolveTheme(PRESETS["kanagawa-lotus"]);
    const css = formatThemeCss(active, companion);

    expect(css).toContain(":root {");
    expect(css).toContain("color-scheme: dark;");
    expect(css).toContain("--ut-canvas:");
    expect(css).toContain("--ut-accent:");
    expect(css).toContain(':root[data-ut-polarity="light"] {');
    expect(css).toContain("color-scheme: light;");
  });

  test("formats preferencesScript() and ThemeProvider setup snippet from selected presets", () => {
    const snippet = formatThemeSetupSnippet({
      mode: "dark",
      darkTheme: "catppuccin-mocha",
      lightTheme: "catppuccin-latte",
      customDark: null,
      customLight: null,
      opticsEnabled: false,
    });

    expect(snippet).toContain('import { preferencesScript } from "utsuri/tokens";');
    expect(snippet).toContain('defaultDark: "catppuccin-mocha"');
    expect(snippet).toContain('defaultLight: "catppuccin-latte"');
    expect(snippet).toContain('import "utsuri/styles.css";');
    expect(snippet).toContain('import { ThemeProvider } from "utsuri";');
    expect(snippet).toContain('defaultMode="dark"');
    expect(snippet).toContain('defaultDark="catppuccin-mocha"');
    expect(snippet).toContain('defaultLight="catppuccin-latte"');
    expect(snippet).toContain("defaultOpticsEnabled={false}");
  });
});
