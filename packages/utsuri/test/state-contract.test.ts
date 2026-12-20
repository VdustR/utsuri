import { INTERACTIVE_CONTROLS } from "./interaction-roles";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const COMPONENTS_CSS = readFileSync(resolve(import.meta.dir, "../src/css/components.css"), "utf8");

function extractRuleBlock(css: string, selector: string): string {
  const blocks: string[] = [];
  let i = 0;
  let depth = 0;
  let preludeStart = 0;

  while (i < css.length) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (ch === "{") {
      if (depth === 1) {
        const prelude = css
          .slice(preludeStart, i)
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .trim();
        const parts = prelude.split(",").map((s) => s.trim());
        const blockStart = i + 1;
        let innerDepth = 1;
        let j = blockStart;
        while (j < css.length && innerDepth > 0) {
          if (css[j] === "{") innerDepth++;
          else if (css[j] === "}") innerDepth--;
          j++;
        }
        if (parts.includes(selector)) {
          blocks.push(css.slice(blockStart, j - 1));
        }
        i = j;
        preludeStart = j;
        continue;
      }
      depth++;
      preludeStart = i + 1;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      preludeStart = i + 1;
    } else if (ch === ";" && depth === 1) {
      preludeStart = i + 1;
    }
    i++;
  }

  return blocks.join("\n");
}

function stripNestedBlocks(block: string): string {
  let out = "";
  let depth = 0;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0) {
      out += ch;
    }
  }
  return out;
}

describe("utsuri/styles.css mutually-exclusive state branch contract", () => {
  test("every disable-capable interactive control defines disjoint enabled & disabled branches with no base cursor: pointer", () => {
    const violations: string[] = [];

    for (const selector of INTERACTIVE_CONTROLS) {
      const body = extractRuleBlock(COMPONENTS_CSS, selector);
      if (!body) {
        violations.push(`${selector}: missing rule block`);
        continue;
      }

      const hasEnabledBranch = body.includes('&:not(:disabled, [aria-disabled="true"], [data-disabled])');
      const hasDisabledBranch = body.includes('&:is(:disabled, [aria-disabled="true"], [data-disabled])');

      if (!hasEnabledBranch) {
        violations.push(
          `${selector}: missing enabled branch &:not(:disabled, [aria-disabled="true"], [data-disabled])`,
        );
      }
      if (!hasDisabledBranch) {
        violations.push(
          `${selector}: missing disabled branch &:is(:disabled, [aria-disabled="true"], [data-disabled])`,
        );
      }

      const topLevelDecls = stripNestedBlocks(body);
      if (/cursor\s*:\s*(pointer|grab)\b/.test(topLevelDecls)) {
        violations.push(`${selector}: base rule must not set cursor: pointer/grab outside enabled branch`);
      }
    }

    expect(violations).toEqual([]);
  });

  test("no unguarded top-level :hover or :active selectors exist for disable-capable interactive controls", () => {
    const unguarded: string[] = [];
    for (const selector of INTERACTIVE_CONTROLS) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`${escaped}:(?:hover|active)\\b`, "g");
      if (re.test(COMPONENTS_CSS)) {
        unguarded.push(selector);
      }
    }
    expect(unguarded).toEqual([]);
  });
});
