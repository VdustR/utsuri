import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Field, FlowView, Input, OTPField, PasswordInput } from "../src/index.tsx";

test("a flow renders its first step on the server without a transition or a hidden copy", () => {
  const html = renderToStaticMarkup(
    <FlowView viewKey="email" title="Sign in" headingLevel={1}>
      <p>Email</p>
    </FlowView>,
  );
  expect(html.match(/role="group"/g)).toHaveLength(1);
  expect(html).toMatch(/<h1 [^>]*tabindex="-1"[^>]*>Sign in<\/h1>/);
  expect(html).not.toContain("data-direction");
  expect(html).not.toContain("inert");
  expect(html).not.toContain("Back");
});

test("a password starts hidden, marked as a secret and excluded from spelling checks", () => {
  const html = renderToStaticMarkup(<PasswordInput aria-label="Password" />);
  expect(html).toContain('type="password"');
  expect(html).toContain('autoComplete="current-password"');
  expect(html).toContain('spellCheck="false"');
  expect(html).toContain('data-agent-secret=""');
  expect(html).toMatch(/<button[^>]*aria-label="Show password"[^>]*aria-pressed="false"/);
});

test("a rejected code marks every cell and keeps the reason in a live region", () => {
  const rejected = renderToStaticMarkup(<OTPField label="Code" error="That code expired." />);
  expect(
    rejected.match(
      /<input[^>]*aria-invalid="true"[^>]*class="ut-input"|<input[^>]*class="ut-input"[^>]*aria-invalid="true"/g,
    ),
  ).toHaveLength(6);
  expect(rejected).toMatch(/role="status">.*That code expired\./);
  const empty = renderToStaticMarkup(<OTPField label="Code" error={undefined} />);
  expect(empty).toContain('role="status"></span>');
  expect(renderToStaticMarkup(<OTPField label="Code" />)).not.toContain('role="status"');
});

test("Field shows an error that the application supplies with invalid", () => {
  const field = (invalid: boolean) =>
    renderToStaticMarkup(
      <Field label="Email" invalid={invalid} error="This address is taken.">
        <Input />
      </Field>,
    );
  expect(field(true)).toMatch(/<div[^>]*>This address is taken\.<\/div>/);
  expect(field(false)).not.toMatch(/<div[^>]*>This address is taken\.<\/div>/);
});
