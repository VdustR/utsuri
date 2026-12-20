import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { COMPONENT_DOCS } from "../../../apps/site/src/data/components";
import {
  ComposerInput,
  DisabledProvider,
  SearchInput,
  countGraphemes,
  isComposingKey,
} from "../src/index.tsx";

test("composition signals include keydown boundaries and exclude ordinary Enter", () => {
  const enter = { key: "Enter", keyCode: 13, which: 13, isComposing: false };
  expect(isComposingKey(enter)).toBe(false);
  for (const signal of [{ key: "Process" }, { which: 229 }, { keyCode: 229 }, { isComposing: true }]) {
    expect(isComposingKey({ ...enter, ...signal })).toBe(true);
  }
});

test("visible character counts respect accents, flags and joined emoji", () => {
  for (const value of ["é", "e\u0301", "👩🏽‍💻", "🇹🇼", "文", "عَ"]) expect(countGraphemes(value)).toBe(1);
  expect(countGraphemes("")).toBe(0);
  expect(countGraphemes("台北👩🏽‍💻")).toBe(3);
});

test("search and composer inherit disabled state and render keyboard hints before hydration", () => {
  const html = renderToStaticMarkup(
    <DisabledProvider disabled>
      <ComposerInput defaultValue="draft" />
      <SearchInput value="台北" onValueChange={() => {}} />
    </DisabledProvider>,
  );
  expect(html.match(/disabled=""/g)).toHaveLength(2);
  expect(html).toMatch(/enterkeyhint="send"/i);
  expect(html).toMatch(/enterkeyhint="search"/i);
  expect(html).toContain('value="台北"');
});

test("every catalog component has an input responsibility", async () => {
  const design = await Bun.file(new URL("../../../DESIGN.md", import.meta.url)).text();
  const review = design.split("### Input review\n")[1]?.split("\n#")[0] ?? "";
  const entries = review
    .split("\n")
    .filter((line) => line.startsWith("| "))
    .slice(2)
    .flatMap((line) => line.split("|")[2]!.trim().split(", "));
  expect(entries.sort()).toEqual(COMPONENT_DOCS.map((doc) => doc.slug).sort());
});

test("editors use guarded keyboard handling and browser shortcuts yield to editors", async () => {
  const cwd = new URL("../../../", import.meta.url).pathname;
  const issues: string[] = [];
  let checked = 0;
  for (const folder of ["packages/utsuri/src", "apps/site/src/components"]) {
    for (const path of new Bun.Glob(folder + "/**/*.tsx").scanSync({ cwd })) {
      const source = await Bun.file(cwd + path).text();
      if (source.includes('window.addEventListener("keydown"') && !source.includes("shouldSkipShortcut("))
        issues.push(path);
      if (!source.includes("onKeyDown")) continue;
      const visit = (node: ts.Node) => {
        if (
          (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
          /^(input|textarea|Input|ComposerInput|SearchInput|BaseInput|Auto.Input|BaseCombobox.Input)$/.test(
            node.tagName.getText(),
          )
        ) {
          for (const prop of node.attributes.properties) {
            if (!ts.isJsxAttribute(prop) || prop.name.getText() !== "onKeyDown") continue;
            checked++;
            const handler = prop.initializer?.getText() ?? "";
            if (
              !/commitEnter\(|isComposingKey\(|guardSuggestionKey/.test(handler) &&
              !(handler === "{handleInputKeyDown}" && source.includes("isComposingKey(e.nativeEvent)"))
            )
              issues.push(path);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
    }
  }
  expect(checked).toBeGreaterThan(0);
  expect(issues).toEqual([]);
});
