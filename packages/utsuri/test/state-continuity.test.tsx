import { COMPONENT_DOCS } from "../../../apps/site/src/data/components";
import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { useScopedState } from "../src/index.tsx";

function Draft({ scope, seed }: { scope: string | number; seed: string }) {
  const [text] = useScopedState(scope, () => seed);
  return <span>{text}</span>;
}

test("server renders isolate owners with the same scope", () => {
  expect(
    renderToStaticMarkup(
      <>
        <Draft scope={0} seed="A" />
        <Draft scope={0} seed="B" />
      </>,
    ),
  ).toBe("<span>A</span><span>B</span>");
  expect(renderToStaticMarkup(<Draft scope="0" seed="C" />)).toBe("<span>C</span>");
});

test("invalid scope identities fail before accessing state", () => {
  for (const scope of ["", "  ", NaN, Infinity, -Infinity]) {
    expect(() => renderToStaticMarkup(<Draft scope={scope} seed="" />)).toThrow("State scopes");
  }
});

test("component and template state stays out of persistent browser storage", async () => {
  const cwd = new URL("../../../", import.meta.url).pathname;
  const files = ["packages/utsuri/src", "apps/site/src/components"].flatMap((root) => {
    const paths = Array.from(new Bun.Glob(root + "/**/*.{ts,tsx}").scanSync({ cwd }));
    expect(paths.length).toBeGreaterThan(0);
    return paths;
  });
  const violations: string[] = [];
  for (const path of files) {
    if (path === "packages/utsuri/src/tokens/theme.ts" || path === "packages/utsuri/src/tokens/store.ts")
      continue;
    if (
      /\b(?:localStorage|sessionStorage|indexedDB)\s*[.[]|document\.cookie\s*=/.test(
        await Bun.file(cwd + path).text(),
      )
    ) {
      violations.push(path);
    }
  }
  expect(violations).toEqual([]);
});

test("every catalog component has exactly one primary state owner in the design review", async () => {
  const design = await Bun.file(new URL("../../../DESIGN.md", import.meta.url)).text();
  const review = design.split("### Catalog review\n")[1]?.split("\n#")[0] ?? "";
  const entries = review
    .split("\n")
    .filter((line) => line.startsWith("| "))
    .slice(2)
    .flatMap((line) => line.split("|")[2]!.trim().split(", "));
  expect(entries.sort()).toEqual(COMPONENT_DOCS.map((doc) => doc.slug).sort());
});
