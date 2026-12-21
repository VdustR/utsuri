import { relativeLuminance, type RgbTuple } from "./oklch.js";

export type Polarity = "dark" | "light";

export interface ItermSwatches {
  background: RgbTuple;
  foreground: RgbTuple;
  accent: RgbTuple;
  link: RgbTuple;
  red: RgbTuple;
  green: RgbTuple;
  yellow: RgbTuple;
  blue: RgbTuple;
  purple: RgbTuple;
}

export interface ThemeSource {
  id: string;
  name: string;
  polarity: Polarity;
  swatches: ItermSwatches;
  iterm?: {
    xml: string;
    colors: Record<string, RgbTuple>;
    colorSpaces: string[];
  };
}

function rgb(hex: string): RgbTuple {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16) / 255,
    Number.parseInt(clean.slice(2, 4), 16) / 255,
    Number.parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

export const PRESETS = {
  "gruvbox-dark": {
    id: "gruvbox-dark",
    name: "Gruvbox Medium Dark",
    polarity: "dark",
    swatches: {
      background: rgb("#282828"),
      foreground: rgb("#ebdbb2"),
      accent: rgb("#458588"),
      link: rgb("#d79921"),
      red: rgb("#cc241d"),
      green: rgb("#98971a"),
      yellow: rgb("#fabd2f"),
      blue: rgb("#458588"),
      purple: rgb("#b16286"),
    },
  },
  "gruvbox-light": {
    id: "gruvbox-light",
    name: "Gruvbox Medium Light",
    polarity: "light",
    swatches: {
      background: rgb("#fbf1c7"),
      foreground: rgb("#3c3836"),
      accent: rgb("#076678"),
      link: rgb("#b57614"),
      red: rgb("#9d0006"),
      green: rgb("#79740e"),
      yellow: rgb("#d79921"),
      blue: rgb("#076678"),
      purple: rgb("#8f3f71"),
    },
  },
  "everforest-dark": {
    id: "everforest-dark",
    name: "Everforest Medium Dark",
    polarity: "dark",
    swatches: {
      background: rgb("#2d353b"),
      foreground: rgb("#d3c6aa"),
      accent: rgb("#7fbbb3"),
      link: rgb("#7fbbb3"),
      red: rgb("#e67e80"),
      green: rgb("#a7c080"),
      yellow: rgb("#dbbc7f"),
      blue: rgb("#7fbbb3"),
      purple: rgb("#d699b6"),
    },
  },
  "everforest-light": {
    id: "everforest-light",
    name: "Everforest Medium Light",
    polarity: "light",
    swatches: {
      background: rgb("#fdf6e3"),
      foreground: rgb("#5c6a72"),
      accent: rgb("#3a94c5"),
      link: rgb("#3a94c5"),
      red: rgb("#f85552"),
      green: rgb("#8da101"),
      yellow: rgb("#dfa000"),
      blue: rgb("#3a94c5"),
      purple: rgb("#df69ba"),
    },
  },
  "catppuccin-mocha": {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    polarity: "dark",
    swatches: {
      background: rgb("#1e1e2e"),
      foreground: rgb("#cdd6f4"),
      accent: rgb("#89b4fa"),
      link: rgb("#89b4fa"),
      red: rgb("#f38ba8"),
      green: rgb("#a6e3a1"),
      yellow: rgb("#f9e2af"),
      blue: rgb("#89b4fa"),
      purple: rgb("#cba6f7"),
    },
  },
  "catppuccin-latte": {
    id: "catppuccin-latte",
    name: "Catppuccin Latte",
    polarity: "light",
    swatches: {
      background: rgb("#eff1f5"),
      foreground: rgb("#4c4f69"),
      accent: rgb("#1e66f5"),
      link: rgb("#1e66f5"),
      red: rgb("#d20f39"),
      green: rgb("#40a02b"),
      yellow: rgb("#df8e1d"),
      blue: rgb("#1e66f5"),
      purple: rgb("#8839ef"),
    },
  },
  "solarized-dark": {
    id: "solarized-dark",
    name: "Solarized Dark",
    polarity: "dark",
    swatches: {
      background: rgb("#002b36"),
      foreground: rgb("#93a1a1"),
      accent: rgb("#268bd2"),
      link: rgb("#268bd2"),
      red: rgb("#dc322f"),
      green: rgb("#859900"),
      yellow: rgb("#b58900"),
      blue: rgb("#268bd2"),
      purple: rgb("#6c71c4"),
    },
  },
  "solarized-light": {
    id: "solarized-light",
    name: "Solarized Light",
    polarity: "light",
    swatches: {
      background: rgb("#fdf6e3"),
      foreground: rgb("#586e75"),
      accent: rgb("#268bd2"),
      link: rgb("#268bd2"),
      red: rgb("#dc322f"),
      green: rgb("#738500"),
      yellow: rgb("#b58900"),
      blue: rgb("#268bd2"),
      purple: rgb("#6c71c4"),
    },
  },
  "tokyo-night": {
    id: "tokyo-night",
    name: "Tokyo Night",
    polarity: "dark",
    swatches: {
      background: rgb("#1a1b26"),
      foreground: rgb("#c0caf5"),
      accent: rgb("#7aa2f7"),
      link: rgb("#7dcfff"),
      red: rgb("#f7768e"),
      green: rgb("#9ece6a"),
      yellow: rgb("#e0af68"),
      blue: rgb("#7aa2f7"),
      purple: rgb("#bb9af7"),
    },
  },
  "tokyo-night-day": {
    id: "tokyo-night-day",
    name: "Tokyo Night Day",
    polarity: "light",
    swatches: {
      background: rgb("#e1e2e7"),
      foreground: rgb("#3760bf"),
      accent: rgb("#2e7de9"),
      link: rgb("#007197"),
      red: rgb("#f52a65"),
      green: rgb("#587539"),
      yellow: rgb("#d6991d"),
      blue: rgb("#2e7de9"),
      purple: rgb("#9854f1"),
    },
  },
  "rose-pine": {
    id: "rose-pine",
    name: "Rosé Pine",
    polarity: "dark",
    swatches: {
      background: rgb("#191724"),
      foreground: rgb("#e0def4"),
      accent: rgb("#31748f"),
      link: rgb("#9ccfd8"),
      red: rgb("#eb6f92"),
      green: rgb("#9ccfd8"),
      yellow: rgb("#f6c177"),
      blue: rgb("#31748f"),
      purple: rgb("#c4a7e7"),
    },
  },
  "rose-pine-dawn": {
    id: "rose-pine-dawn",
    name: "Rosé Pine Dawn",
    polarity: "light",
    swatches: {
      background: rgb("#faf4ed"),
      foreground: rgb("#575279"),
      accent: rgb("#286983"),
      link: rgb("#286983"),
      red: rgb("#b4637a"),
      green: rgb("#56949f"),
      yellow: rgb("#ea9d34"),
      blue: rgb("#286983"),
      purple: rgb("#907aa9"),
    },
  },
  "github-dark": {
    id: "github-dark",
    name: "GitHub Dark",
    polarity: "dark",
    swatches: {
      background: rgb("#0d1117"),
      foreground: rgb("#e6edf3"),
      accent: rgb("#58a6ff"),
      link: rgb("#58a6ff"),
      red: rgb("#ff7b72"),
      green: rgb("#3fb950"),
      yellow: rgb("#d29922"),
      blue: rgb("#58a6ff"),
      purple: rgb("#bc8cff"),
    },
  },
  "github-light": {
    id: "github-light",
    name: "GitHub Light",
    polarity: "light",
    swatches: {
      background: rgb("#ffffff"),
      foreground: rgb("#1f2328"),
      accent: rgb("#0969da"),
      link: rgb("#0969da"),
      red: rgb("#cf222e"),
      green: rgb("#1a7f37"),
      yellow: rgb("#bf8700"),
      blue: rgb("#0969da"),
      purple: rgb("#8250df"),
    },
  },
  "kanagawa-wave": {
    id: "kanagawa-wave",
    name: "Kanagawa Wave",
    polarity: "dark",
    swatches: {
      background: rgb("#1f1f28"),
      foreground: rgb("#dcd7ba"),
      accent: rgb("#7e9cd8"),
      link: rgb("#7e9cd8"),
      red: rgb("#c34043"),
      green: rgb("#76946a"),
      yellow: rgb("#c0a36e"),
      blue: rgb("#7e9cd8"),
      purple: rgb("#957fb8"),
    },
  },
  "kanagawa-lotus": {
    id: "kanagawa-lotus",
    name: "Kanagawa Lotus",
    polarity: "light",
    swatches: {
      background: rgb("#f2ecbc"),
      foreground: rgb("#545464"),
      accent: rgb("#4d699b"),
      link: rgb("#4d699b"),
      red: rgb("#c84053"),
      green: rgb("#6f894e"),
      yellow: rgb("#e98a00"),
      blue: rgb("#4d699b"),
      purple: rgb("#b35b79"),
    },
  },
} as const satisfies Record<string, ThemeSource>;

export type PresetId = keyof typeof PRESETS;

export interface ThemePair {
  id: string;
  name: string;
  description: string;
  dark: PresetId;
  light: PresetId;
}

export const THEME_PAIRS = {
  default: {
    id: "default",
    name: "Utsuri Default",
    description: "Gruvbox Medium Dark + Rosé Pine Dawn",
    dark: "gruvbox-dark",
    light: "rose-pine-dawn",
  },
  gruvbox: {
    id: "gruvbox",
    name: "Gruvbox Medium",
    description: "Warm retro dark and light",
    dark: "gruvbox-dark",
    light: "gruvbox-light",
  },
  everforest: {
    id: "everforest",
    name: "Everforest Medium",
    description: "Organic forest low-strain tones",
    dark: "everforest-dark",
    light: "everforest-light",
  },
  catppuccin: {
    id: "catppuccin",
    name: "Catppuccin",
    description: "Mocha dark + Latte light",
    dark: "catppuccin-mocha",
    light: "catppuccin-latte",
  },
  solarized: {
    id: "solarized",
    name: "Solarized",
    description: "Precision Ethan Schoonover pair",
    dark: "solarized-dark",
    light: "solarized-light",
  },
  "tokyo-night": {
    id: "tokyo-night",
    name: "Tokyo Night",
    description: "Crisp neon-indigo dark + Day light",
    dark: "tokyo-night",
    light: "tokyo-night-day",
  },
  "rose-pine": {
    id: "rose-pine",
    name: "Rosé Pine",
    description: "Muted botanical dark + Dawn light",
    dark: "rose-pine",
    light: "rose-pine-dawn",
  },
  github: {
    id: "github",
    name: "GitHub",
    description: "Neutral high-legibility dark + light",
    dark: "github-dark",
    light: "github-light",
  },
  kanagawa: {
    id: "kanagawa",
    name: "Kanagawa",
    description: "Wave dark + Lotus light",
    dark: "kanagawa-wave",
    light: "kanagawa-lotus",
  },
} as const satisfies Record<string, ThemePair>;

export type ThemePairId = keyof typeof THEME_PAIRS;

function parseComponentDict(body: string): RgbTuple | null {
  const keys = new Set<string>();
  for (const match of body.matchAll(/<key>\s*([^<]+?)\s*<\/key>/g)) {
    const key = match[1]!.trim();
    if (keys.has(key)) throw new Error(`Invalid .itermcolors plist: duplicate ${key}.`);
    keys.add(key);
  }
  const read = (component: string): number | null => {
    const re = new RegExp(
      `<key>\\s*${component}\\s*<\\/key>\\s*<real>\\s*([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?)\\s*<\\/real>`,
    );
    const match = body.match(re);
    if (!match || match[1] === undefined) return null;
    const val = Number.parseFloat(match[1]);
    return Number.isFinite(val) ? Math.max(0, Math.min(1, val)) : null;
  };
  const r = read("Red Component");
  const g = read("Green Component");
  const b = read("Blue Component");
  if (r === null || g === null || b === null) return null;
  return [r, g, b];
}

function readPalette(xml: string) {
  const entries = new Map<string, RgbTuple>();
  const ranges = new Map<string, [number, number]>();
  const spaces = new Set<string>();
  const visible = xml.replace(/<!--[\s\S]*?-->/g, (comment) => " ".repeat(comment.length));
  const entryRe = /<key>\s*([^<]+?)\s*<\/key>\s*<dict>([\s\S]*?)<\/dict>/g;
  for (const match of visible.matchAll(entryRe)) {
    const key = match[1]?.trim();
    const body = match[2];
    if (!key || !body) continue;
    if (ranges.has(key)) throw new Error(`Invalid .itermcolors plist: duplicate ${key}.`);
    ranges.set(key, [match.index, match.index + match[0].length]);
    const color = parseComponentDict(body);
    if (!color) continue;
    entries.set(key, color);
    spaces.add(
      body.match(/<key>\s*Color Space\s*<\/key>\s*<string>([^<]+)<\/string>/)?.[1]?.trim() ?? "unspecified",
    );
  }
  return { entries, ranges, spaces, end: visible.lastIndexOf("</dict>") };
}

function swatchesFrom(entries: Map<string, RgbTuple>): ItermSwatches {
  const background = entries.get("Background Color");
  const foreground = entries.get("Foreground Color");
  if (!background || !foreground) {
    throw new Error("Invalid .itermcolors plist: missing Background Color or Foreground Color.");
  }

  const blue = entries.get("Ansi 4 Color") ?? foreground;
  return {
    background,
    foreground,
    blue,
    accent: blue,
    link: entries.get("Link Color") ?? blue,
    red: entries.get("Ansi 1 Color") ?? foreground,
    green: entries.get("Ansi 2 Color") ?? foreground,
    yellow: entries.get("Ansi 3 Color") ?? foreground,
    purple: entries.get("Ansi 5 Color") ?? blue,
  };
}

export function parseItermColors(xmlText: string, name = "Custom .itermcolors"): ThemeSource {
  const { entries, spaces } = readPalette(xmlText);
  const swatches = swatchesFrom(entries);
  const polarity: Polarity = relativeLuminance(swatches.background) < 0.25 ? "dark" : "light";

  return {
    id:
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "custom",
    name,
    polarity,
    iterm: { xml: xmlText, colors: Object.fromEntries(entries), colorSpaces: [...spaces] },
    swatches,
  };
}

function formatPlistEntry(key: string, color: RgbTuple): string {
  return `  <key>${key}</key>
  <dict>
    <key>Color Space</key>
    <string>sRGB</string>
    <key>Red Component</key>
    <real>${color[0].toFixed(6)}</real>
    <key>Green Component</key>
    <real>${color[1].toFixed(6)}</real>
    <key>Blue Component</key>
    <real>${color[2].toFixed(6)}</real>
  </dict>`;
}

function editPalette(xml: string, swatches: ItermSwatches) {
  const { entries, ranges, end } = readPalette(xml);
  const original = swatchesFrom(entries);
  const changed = (key: keyof ItermSwatches) => swatches[key].some((v, i) => v !== original[key][i]);
  const slots = {
    background: "Background Color",
    foreground: "Foreground Color",
    link: "Link Color",
    red: "Ansi 1 Color",
    green: "Ansi 2 Color",
    yellow: "Ansi 3 Color",
    accent: "Ansi 4 Color",
    purple: "Ansi 5 Color",
  };
  const next = new Map(entries);
  if (changed("foreground")) next.set(slots.foreground, swatches.foreground);
  if (changed("accent") || changed("blue"))
    next.set(slots.accent, changed("accent") ? swatches.accent : swatches.blue);
  const fallback = swatchesFrom(next);
  const edits: [number, number, string][] = [];
  for (const field of Object.keys(slots) as (keyof typeof slots)[]) {
    const key = slots[field];
    const value = field === "accent" && !changed("accent") ? "blue" : field;
    const needsExplicitColor =
      !entries.has(key) && swatches[value].some((channel, i) => channel !== fallback[value][i]);
    if (!changed(value) && !needsExplicitColor) continue;
    const range = ranges.get(key);
    const entry = formatPlistEntry(key, swatches[value]);
    if (!range) {
      edits.push([end, end, entry + "\n"]);
      continue;
    }
    const [start, stop] = range;
    const alpha = xml
      .slice(start, stop)
      .replace(/<!--[\s\S]*?-->/g, "")
      .match(/<key>\s*Alpha Component\s*<\/key>\s*<real>[^<]*<\/real>/)?.[0];
    const replacement = alpha ? entry.replace("</dict>", () => `  ${alpha}\n  </dict>`) : entry;
    edits.push([start, stop, replacement.trimStart()]);
  }
  let result = xml;
  for (const [start, stop, entry] of edits.sort((a, b) => b[0] - a[0]))
    result = result.slice(0, start) + entry + result.slice(stop);
  return result;
}

/**
 * Serializes a Utsuri ThemeSource back into a standard macOS / iTerm2 .itermcolors XML plist.
 */
export function serializeItermColors(source: ThemeSource): string {
  const s = source.swatches;
  if (source.iterm) return editPalette(source.iterm.xml, s);
  const entries: Array<[string, RgbTuple]> = [
    ["Background Color", s.background],
    ["Foreground Color", s.foreground],
    ["Bold Color", s.foreground],
    ["Cursor Color", s.accent],
    ["Cursor Text Color", s.background],
    ["Link Color", s.link],
    ["Selection Color", s.accent],
    ["Selected Text Color", s.background],
    ["Ansi 0 Color", s.background],
    ["Ansi 1 Color", s.red],
    ["Ansi 2 Color", s.green],
    ["Ansi 3 Color", s.yellow],
    ["Ansi 4 Color", s.blue],
    ["Ansi 5 Color", s.purple],
    ["Ansi 6 Color", s.accent],
    ["Ansi 7 Color", s.foreground],
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${entries.map(([key, color]) => formatPlistEntry(key, color)).join("\n")}
</dict>
</plist>
`;
}
