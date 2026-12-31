import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DateRangeField, DisabledProvider, FileDropZone, Pagination, TagInput } from "../src/index.tsx";

test("a million pages cost at most seven buttons and preserve the endpoints", () => {
  for (const [page, current] of [
    [1, 1],
    [500000, 500000],
    [1000001, 1000000],
  ] as const) {
    const html = renderToStaticMarkup(
      <Pagination page={page} totalPages={1000000} onPageChange={() => {}} />,
    );
    expect(html.match(/<button/g)).toHaveLength(7);
    expect(html).toContain('aria-label="Page 1"');
    expect(html).toContain('aria-label="Page 1000000"');
    expect(html).toMatch(new RegExp(`aria-current="page"[^>]*>${current}<`));
  }
});

test("form entries inherit disabled state and normalize duplicate tags on the server", () => {
  const html = renderToStaticMarkup(
    <DisabledProvider disabled>
      <TagInput name="tags" label="Tags" defaultValue={["café", " cafe\u0301 ", ""]} />
      <DateRangeField name="dates" label="Dates" />
      <FileDropZone name="files" label="Files" />
    </DisabledProvider>,
  );
  expect(html.match(/<fieldset[^>]*disabled/g)).toHaveLength(3);
  expect(html.match(/name="tags"/g)).toHaveLength(1);
  const buttons = html.match(/<button[^>]*>/g) ?? [];
  expect(buttons.length).toBeGreaterThan(0);
  for (const button of buttons) expect(button).toContain("disabled");
  expect(html).not.toContain("Undo removal");
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Add<\/button>/);
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Clear files<\/button>/);
});

test("pagination marks only skipped ranges and exposes the current page to the compact field", () => {
  for (const [page, total, gaps] of [
    [1, 7, 0],
    [1, 1000, 1],
    [2, 1000, 1],
    [500, 1000, 2],
    [1000, 1000, 1],
  ] as const) {
    const html = renderToStaticMarkup(<Pagination page={page} totalPages={total} onPageChange={() => {}} />);
    expect(html.match(/ut-pagination-gap/g)?.length ?? 0).toBe(gaps);
    expect(html).toContain(`aria-label="Current page of ${total}"`);
    expect(html).toContain(`value="${page}"`);
  }
});
