import { test, expect } from "bun:test";
import ts from "typescript";
import { COMPONENT_DOCS } from "../../../apps/site/src/data/components";

test("Every component page demonstrates a typed public React API", () => {
  const examples = new Map<string, string>();
  for (const { slug, example } of COMPONENT_DOCS) {
    expect(example).not.toMatch(/(?:^|[\s"'`])ut-[a-z]|utsuri\//);
    expect(example).toMatch(/^import \{ .+ \} from "utsuri";/);
    expect(example).toContain("export function ");
    examples.set(`${import.meta.dir}/${slug}.tsx`, example);
  }
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    customConditions: ["utsuri-source"],
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    allowImportingTsExtensions: true,
  };
  const host = ts.createCompilerHost(options);
  const read = host.readFile;
  host.readFile = (path) => examples.get(path) ?? read(path);
  const program = ts.createProgram([...examples.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  expect(
    diagnostics.map(
      (d) => `${d.file?.fileName.split("/").pop()}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`,
    ),
  ).toEqual([]);
}, 30000);

test("first examples do not mirror local control state or wire internal presentation", () => {
  const problems: string[] = [];
  for (const { slug, example } of COMPONENT_DOCS) {
    const source = ts.createSourceFile(
      slug + ".tsx",
      example,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function visit(node: ts.Node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
        const names = new Set(attrs.map((attr) => attr.name.getText()));
        for (const key of ["checked", "value", "open", "page", "pressed"]) {
          const handler = "on" + key[0]!.toUpperCase() + key.slice(1) + "Change";
          if (names.has(key) && names.has(handler)) problems.push(slug + ": " + key + " + " + handler);
        }
        for (const attr of attrs) {
          if (/^data-ut-|^data-optics$/.test(attr.name.getText()))
            problems.push(slug + ": " + attr.name.getText());
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  expect(problems).toEqual([]);
});

test("Swap does not repeat finite label choices in a second sizing list", async () => {
  const cwd = new URL("../../../", import.meta.url).pathname;
  const problems: string[] = [];
  for (const folder of [
    "packages/utsuri/src",
    "apps/site/src/components",
    "apps/browser-tests/src",
    "apps/site/tests/components",
  ]) {
    for (const path of new Bun.Glob(folder + "/**/*.tsx").scanSync({ cwd })) {
      const text = await Bun.file(cwd + path).text();
      if (!text.includes("<Swap")) continue;
      const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      function visit(node: ts.Node) {
        if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "Swap") {
          const reserve = node.openingElement.attributes.properties.some(
            (attr) => ts.isJsxAttribute(attr) && attr.name.getText() === "reserve",
          );
          const content = node.children.filter((child) => !ts.isJsxText(child) || child.text.trim());
          const child = content[0];
          if (reserve && content.length === 1 && child && ts.isJsxExpression(child) && child.expression) {
            const choice = child.expression;
            if (
              ts.isConditionalExpression(choice) &&
              ts.isStringLiteralLike(choice.whenTrue) &&
              ts.isStringLiteralLike(choice.whenFalse)
            ) {
              problems.push(path + ":" + (file.getLineAndCharacterOfPosition(child.getStart()).line + 1));
            }
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(file);
    }
  }
  expect(problems).toEqual([]);
});

test("public examples stay independent of private browser scenarios", async () => {
  const cwd = new URL("../../../apps/site/src/", import.meta.url).pathname;
  const leaks = [];
  for (const file of new Bun.Glob("**/*.{astro,tsx,ts,css}").scanSync({ cwd })) {
    const source = await Bun.file(cwd + file).text();
    if (
      /^pages\/(lab|fixtures)\//.test(file) ||
      /["'`]\/(lab|fixtures)\//.test(source) ||
      /from ["'](?:\.\.\/)+tests\//.test(source)
    )
      leaks.push(file);
  }
  expect(leaks).toEqual([]);
});
