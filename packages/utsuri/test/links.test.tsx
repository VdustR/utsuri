import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Breadcrumb, DisabledProvider, Link, PreviewCard } from "../src/index.tsx";

test("unavailable destinations drop navigation, focus and preview triggers even before hydration", () => {
  const html = renderToStaticMarkup(
    <DisabledProvider disabled>
      <Link href="/private" tabIndex={0} aria-describedby="reason" target="_blank">
        Report
      </Link>
      <PreviewCard href="/private" trigger="Summary">
        Preview body
      </PreviewCard>
      <Breadcrumb items={[{ label: "Private", href: "/private" }, { label: "Here" }]} />
    </DisabledProvider>,
  );
  expect(html.match(/role="link" aria-disabled="true"/g)).toHaveLength(3);
  expect(html).toContain('aria-describedby="reason"');
  expect(html).not.toMatch(/href=|tabindex=|target=|Preview body|<a /i);
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
});

test("native actions and destinations honor local overrides", () => {
  const html = renderToStaticMarkup(
    <DisabledProvider disabled>
      <Link href="/open" disabled={false} download>
        Report
      </Link>
      <Breadcrumb items={[{ label: "Back", onClick() {} }, { label: "Here" }]} />
    </DisabledProvider>,
  );
  expect(html).toMatch(/<a href="\/open" download/);
  expect(html).toMatch(/<button [^>]*disabled/);
});
