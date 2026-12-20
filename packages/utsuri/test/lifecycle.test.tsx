import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { InlineFeedback, Swap } from "../src/index.js";

test("reserved alternatives are inert text and only the current state is readable", () => {
  const html = renderToStaticMarkup(
    <Swap stateKey="idle" labels={{ idle: "Save", pending: "Saving…", failed: 'Failed "again"' }} />,
  );
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('data-sample="Failed &quot;again&quot;"');
  expect(html.replace(/<[^>]+>/g, "")).toBe("Save");
});

test("the polite status has a layout box even while empty", () => {
  for (const text of ["", "Done"]) {
    const html = renderToStaticMarkup(
      <InlineFeedback reserve={["Saved", "Try again"]}>{text}</InlineFeedback>,
    );
    expect(html).toContain("ut-feedback");
    expect(html).not.toContain("ut-sr-only");
    expect(html).toContain('data-sample="Try again"');
    expect(html.match(/role="status"/g)).toHaveLength(1);
  }
});

test("missing or inherited labels fail visibly", () => {
  const key: string = "constructor";
  const labels: Record<string, string> = { idle: "Ready" };
  expect(() => renderToStaticMarkup(<Swap stateKey={key} labels={labels} />)).toThrow("Swap");
});

function _invalidLabels(state: "save" | "retry", draft: string) {
  // @ts-expect-error An arbitrary string cannot index a pair of boolean labels.
  <Swap stateKey={draft} labels={{ true: "Undo", false: "Clear" }} />;
  // @ts-expect-error Every possible state needs a label.
  <Swap stateKey={state} labels={{ save: "Save" }} />;
  // @ts-expect-error A label map owns the displayed text.
  <Swap stateKey="save" labels={{ save: "Save" }}>
    Submit
  </Swap>;
}
