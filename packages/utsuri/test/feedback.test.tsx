import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { acceptsNotification } from "../src/feedback.tsx";
import * as kit from "../src/index.tsx";
import { CopyButton, InlineFeedback, ToastViewport, type IncomingNotification } from "../src/index.tsx";

const mention: IncomingNotification = {
  id: "event-1",
  origin: "external",
  kind: "notification",
  sourceId: "other",
  title: "New mention",
};

test("only unsolicited inbound notifications from a different client are eligible", () => {
  expect(acceptsNotification(mention, "here")).toBe(true);
  expect(acceptsNotification({ ...mention, tone: "info" }, "here")).toBe(true);
  expect(acceptsNotification({ ...mention, tone: "success" }, "here")).toBe(true);
  expect(acceptsNotification({ ...mention, tone: "warning" }, "here")).toBe(true);
  expect(acceptsNotification({ ...mention, tone: "danger" }, "here")).toBe(true);
  expect(
    acceptsNotification({ ...mention, action: { label: "Open thread", onClick: () => {} } }, "here"),
  ).toBe(true);
  expect(acceptsNotification(mention, " ")).toBe(false);
  for (const invalid of [
    null,
    1,
    {},
    { ...mention, sourceId: " here " },
    { ...mention, origin: "local" },
    { ...mention, origin: undefined },
    { ...mention, kind: "result" },
    { ...mention, requestId: "save-1" },
    { ...mention, requestId: null },
    { ...mention, sourceId: "" },
    { ...mention, id: " " },
    { ...mention, title: "" },
    { ...mention, description: {} },
    { ...mention, tone: "purple" },
    { ...mention, tone: 123 },
    { ...mention, action: null },
    { ...mention, action: "Open" },
    { ...mention, action: { label: " ", onClick: () => {} } },
    { ...mention, action: { label: "Open", onClick: "nope" } },
  ])
    expect(acceptsNotification(invalid, "here")).toBe(false);
});

test("feedback renders on the server without subscribing or accessing the clipboard", () => {
  const html = renderToStaticMarkup(
    <>
      <InlineFeedback error>Retry here</InlineFeedback>
      <CopyButton
        value={() => {
          throw new Error("Read before activation");
        }}
      />
      <ToastViewport
        clientId="here"
        subscribe={() => {
          throw new Error("Subscribed during render");
        }}
      />
    </>,
  );
  expect(html).toContain('role="status"');
  expect(html).toContain("Retry here");
  expect(html).not.toContain('class="ut-toast"');
});

test("CopyButton reserves both idle and copied labels in Swap while keeping a stable aria-label", () => {
  const html = renderToStaticMarkup(<CopyButton value="token" label="Copy token" />);
  expect(html).toContain('aria-label="Copy token"');
  expect(html).toContain('data-sample="Copy token"');
  expect(html).toContain('data-sample="Copied"');

  const custom = renderToStaticMarkup(<CopyButton value="token" label="Copy key" copiedLabel="Key copied" />);
  expect(custom).toContain('aria-label="Copy key"');
  expect(custom).toContain('data-sample="Key copied"');

  const iconOnly = renderToStaticMarkup(<CopyButton value="token" label="Copy key" iconOnly />);
  expect(iconOnly).toContain('aria-label="Copy key"');
  expect(iconOnly).not.toContain("ut-swap");
});

test("the notification boundary owns the only toast manager and the kit owns clipboard writes", () => {
  expect("createToaster" in kit).toBe(false);
  const root = resolve(import.meta.dir, "../../..");
  const violations: string[] = [];
  for (const dir of [
    "apps/site/src",
    "apps/browser-tests/src",
    "apps/site/tests/components",
    "packages/utsuri/src",
  ]) {
    for (const path of new Bun.Glob(dir + "/**/*.{ts,tsx,astro,js,jsx}").scanSync({ cwd: root })) {
      if (path === "packages/utsuri/src/feedback.tsx") continue;
      const source = readFileSync(resolve(root, path), "utf8");
      if (/class(?:Name)?=["'][^"']*\but-skeleton\b/.test(source)) violations.push(path + ": use Skeleton");
      if (
        /\b(?:createToaster|createToastManager|useToastManager)\b|@base-ui\/react\/toast|\b(?:toast|toaster|snackbar)\s*\.\s*(?:add|info|success|error|loading|warning|show)\b|clipboard\??\.writeText/.test(
          source,
        )
      ) {
        violations.push(path);
      }
    }
  }
  expect(violations).toEqual([]);
});

test("pending feedback reserves a focusable action and stays quiet on the server", () => {
  function Example() {
    const stage = kit.usePendingIndicator(true);
    return <kit.Button pending>{stage}</kit.Button>;
  }
  const html = renderToStaticMarkup(<Example />);
  expect(html).toContain('aria-disabled="true"');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("quiet");
  expect(html).not.toMatch(/\sdisabled=/);
  expect(kit.UTSURI_PENDING.revealMs).toBeLessThan(kit.UTSURI_PENDING.slowMs);
});
