import type { Polarity, ResolvedTheme } from "utsuri/tokens";
import type { SitePreferences } from "./themeStore";

export type ThemeCssSnapshot = Pick<ResolvedTheme, "name" | "polarity" | "cssVars">;

export type ThemeSetupPreferences = Pick<
  SitePreferences,
  "mode" | "darkTheme" | "lightTheme" | "customDark" | "customLight" | "opticsEnabled"
>;

function formatCssBlock(selector: string, theme: ThemeCssSnapshot): string {
  const lines = [
    `  color-scheme: ${theme.polarity};`,
    ...Object.entries(theme.cssVars).map(([key, value]) => `  ${key}: ${value};`),
  ];
  return `${selector} {\n${lines.join("\n")}\n}`;
}

export function formatThemeCss(active: ThemeCssSnapshot, companion?: ThemeCssSnapshot): string {
  const primaryBlock = [
    `/* Utsuri CSS variables · Active: ${active.name} (${active.polarity}) */`,
    formatCssBlock(":root", active),
  ].join("\n");

  if (!companion) return `${primaryBlock}\n`;

  const companionPolarity: Polarity = companion.polarity;
  const companionBlock = [
    `/* Companion ${companionPolarity} theme · ${companion.name} */`,
    formatCssBlock(`:root[data-ut-polarity="${companionPolarity}"]`, companion),
  ].join("\n");

  return `${primaryBlock}\n\n${companionBlock}\n`;
}

export function formatThemeSetupSnippet(prefs: ThemeSetupPreferences): string {
  const hasCustom = Boolean(prefs.customDark || prefs.customLight);

  const scriptLines = [
    `  defaultDark: ${JSON.stringify(prefs.darkTheme)},`,
    `  defaultLight: ${JSON.stringify(prefs.lightTheme)},`,
  ];

  const providerProps: string[] = [];
  if (prefs.mode !== "device") {
    providerProps.push(`defaultMode=${JSON.stringify(prefs.mode)}`);
  }
  providerProps.push(`defaultDark=${JSON.stringify(prefs.darkTheme)}`);
  providerProps.push(`defaultLight=${JSON.stringify(prefs.lightTheme)}`);
  if (!prefs.opticsEnabled) {
    providerProps.push("defaultOpticsEnabled={false}");
  }

  const customNote = hasCustom
    ? [
        "// Custom .itermcolors edits detected: export your .itermcolors file and apply",
        "// it via parseItermColors() + useTheme().setCustomTheme(), or use Copy CSS.",
        "",
      ]
    : [];

  return [
    ...customNote,
    "// 1. SSR <head> script (zero-FOUC before first paint)",
    'import { preferencesScript } from "utsuri/tokens";',
    "",
    "const initTheme = preferencesScript({",
    ...scriptLines,
    "});",
    "// Render in <head>: <script dangerouslySetInnerHTML={{ __html: initTheme }} />",
    "",
    "// 2. React 19 app root",
    'import "utsuri/styles.css";',
    'import { ThemeProvider } from "utsuri";',
    "",
    "export function App({ children }: { children: React.ReactNode }) {",
    "  return (",
    "    <ThemeProvider",
    ...providerProps.map((prop) => `      ${prop}`),
    "    >",
    "      {children}",
    "    </ThemeProvider>",
    "  );",
    "}",
    "",
  ].join("\n");
}
