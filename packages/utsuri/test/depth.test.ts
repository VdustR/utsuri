import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolveTheme } from "../src/tokens/theme.ts";

const css = readFileSync(new URL("../src/css/tokens.css", import.meta.url), "utf8");

test("CSS and resolved themes use the same shadows before and after hydration", () => {
  const dark = resolveTheme("gruvbox-dark").cssVars;
  const light = resolveTheme("everforest-light").cssVars;
  for (const size of ["control", "hover", "pressed", "sm", "md", "lg"]) {
    const key = `--ut-shadow-${size}`;
    const values = Array.from(css.matchAll(new RegExp(`${key}: ([^;]+);`, "g")), (m) => m[1]);
    expect(values).toHaveLength(3);
    expect(values).toStrictEqual([dark[key], light[key], light[key]]);
  }
});
