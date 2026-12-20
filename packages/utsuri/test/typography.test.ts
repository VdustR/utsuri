import { expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";

const src = new URL("../src/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, src), "utf8");

test("component text uses defined type roles", () => {
  const definitions = Array.from(read("css/tokens.css").matchAll(/(--ut-type-[\w-]+):\s*([\d.]+)rem;/g));
  const roles = new Map(definitions.map(([, name, size]) => [name!, Number(size)]));
  const used = new Set<string>();
  const unexpected: string[] = [];
  for (const file of [
    "css/components.css",
    ...readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")),
  ]) {
    const source = read(file);
    for (const [, name] of source.matchAll(/var\((--ut-type-[\w-]+)\)/g)) if (name) used.add(name);
    for (const line of source.split("\n")) {
      const literal = line.match(/\b(?:font-size|fontSize|font):\s*["']?([\d.]+(?:rem|px))\b/);
      if (literal) unexpected.push(file + " " + literal[1]);
    }
  }
  expect(unexpected).toEqual([
    "css/components.css 16px",
    "css/components.css 18px",
    "css/components.css 11px",
  ]);
  expect(roles.size).toBe(definitions.length);
  expect(used).toEqual(new Set(roles.keys()));
  expect(roles.get("--ut-type-caption")).toBeGreaterThanOrEqual(0.8);
});
