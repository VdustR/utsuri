import { expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

test("structural hairlines use the shared stroke in CSS and component styles", () => {
  const src = join(import.meta.dir, "../src");
  expect(readFileSync(join(src, "css/tokens.css"), "utf8")).toContain("--ut-hairline: 1px;");
  const violations: string[] = [];
  for (const file of readdirSync(src, { recursive: true, encoding: "utf8" })) {
    if (!/\.(css|tsx)$/.test(file)) continue;
    const lines = readFileSync(join(src, file), "utf8").split("\n");
    lines.forEach((line, index) => {
      if (/\bborder(?:-[a-z-]+|[A-Z]\w*)?:\s*["']?1px\s+(solid|dashed|dotted)\b/.test(line)) {
        violations.push(`${file}:${index + 1} ${line.trim()}`);
      }
    });
  }
  expect(violations).toEqual([]);
});
