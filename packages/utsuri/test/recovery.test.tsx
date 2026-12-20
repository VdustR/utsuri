import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { COMPONENT_DOCS } from "../../../apps/site/src/data/components";
import { editHistory, RecoveryBatch, type RecoveryJob } from "../src/recovery";
import { useRemovalHistory, useRetryableBatch } from "../src/index.tsx";

test("undo preserves batch boundaries, typed identity and intervening additions", () => {
  const first = editHistory<string | number>([], { type: "remove", ids: [1, "1"] });
  const second = editHistory(first, { type: "remove", ids: ["1", "B"] });
  const readded = editHistory(second, { type: "restore", id: 1 });
  expect(editHistory(readded, { type: "undo" })).toEqual([["1"]]);
  expect(first).toEqual([[1, "1"]]);
  expect(editHistory(first, { type: "undo" })).toEqual([]);
  expect(() => editHistory([], { type: "remove", ids: ["a", "a"] })).toThrow("unique");
  expect(() => editHistory([], { type: "remove", ids: [NaN] })).toThrow("scope");
});

test("recovery starts empty and isolated on the server", () => {
  function Example() {
    const history = useRemovalHistory();
    const batch = useRetryableBatch();
    return (
      <span>
        {history.removed.size}/{batch.jobs.length}
      </span>
    );
  }
  expect(renderToStaticMarkup(<Example />)).toBe("<span>0/0</span>");
});

test("each component has a single recovery review path", async () => {
  const design = await Bun.file(new URL("../../../DESIGN.md", import.meta.url)).text();
  const review = design.split("### Recovery review\n")[1]?.split("\n#")[0] ?? "";
  const entries = review
    .split("\n")
    .filter((line) => line.startsWith("| "))
    .slice(2)
    .flatMap((line) => line.split("|")[2]!.trim().split(", "));
  expect(entries.sort()).toEqual(COMPONENT_DOCS.map((doc) => doc.slug).sort());
});

test("destructive confirmation examples require AlertDialog and a consequence", async () => {
  const cwd = new URL("../../../apps/site/src/components/", import.meta.url).pathname;
  const violations: string[] = [];
  let checked = 0;
  for (const file of new Bun.Glob("**/*.tsx").scanSync({ cwd })) {
    const source = await Bun.file(cwd + file).text();
    if (!source.includes("confirmVariant")) continue;
    const visit = (node: ts.Node) => {
      if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
        const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
        if (
          attributes.some(
            (a) => a.name.getText() === "confirmVariant" && a.initializer?.getText() === '"danger"',
          )
        ) {
          checked++;
          if (
            node.tagName.getText() !== "AlertDialog" ||
            !attributes.some((a) => a.name.getText() === "description")
          )
            violations.push(file);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  }
  expect(checked).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("old retry actions never pass prior IDs to the new worker", async () => {
  let jobs: readonly RecoveryJob<string>[] = [];
  const batch = new RecoveryBatch<string>((value) => {
    jobs = value;
  });
  const sent: string[] = [];
  await batch.run(["old"], async () => {
    throw new Error("Unavailable");
  });
  const stale = jobs;
  await batch.run(["new"], async (id) => {
    sent.push(id);
  });
  await batch.retry(stale);
  expect(sent).toEqual(["new"]);
  expect(jobs).toEqual([{ id: "new", phase: "succeeded" }]);
});

test("cancel stops queued jobs and late errors cannot replace a newer result", async () => {
  let jobs: readonly RecoveryJob<string>[] = [];
  const batch = new RecoveryBatch<string>((value) => {
    jobs = value;
  });
  let reject!: (reason: Error) => void;
  const slow = new Promise<void>((_, fail) => {
    reject = fail;
  });
  const started: string[] = [];
  let signal: AbortSignal | undefined;
  const first = batch.run(["a", "b"], async (id, abort) => {
    signal = abort;
    started.push(id);
    await slow;
  });
  await batch.run(["duplicate"], async (id) => {
    started.push(id);
  });
  batch.cancel();
  expect(signal?.aborted).toBe(true);
  expect(jobs.map((job) => job.phase)).toEqual(["canceled", "canceled"]);
  await batch.run(["c"], async (id) => {
    started.push(id);
  });
  reject(new Error("Too late"));
  await first;
  expect(started).toEqual(["a", "c"]);
  expect(jobs).toEqual([{ id: "c", phase: "succeeded" }]);
  expect(() => batch.run(["x", "x"], async () => {})).toThrow("unique");
});
