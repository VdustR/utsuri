import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, Dialog, Icon, Link, Popover, Toggle, Tooltip } from "../src/index.tsx";

describe("Tooltip single-child render attachment", () => {
  test("wraps interactive Button without creating nested buttons and preserves aria-label rules", () => {
    const iconWithOwnLabel = renderToStaticMarkup(
      <Tooltip content="Copy CSS variables (⌘C)" side="bottom" delay={120}>
        <Button variant="ghost" aria-label="Copy CSS" onClick={() => {}}>
          <Icon name="copy" size="sm" />
        </Button>
      </Tooltip>,
    );
    expect(iconWithOwnLabel.match(/<button\b/g)?.length).toBe(1);
    expect(iconWithOwnLabel).toContain('aria-label="Copy CSS"');

    const iconWithoutOwnLabel = renderToStaticMarkup(
      <Tooltip content="Download bundle">
        <Button variant="ghost" onClick={() => {}}>
          <Icon name="download-simple" size="sm" />
        </Button>
      </Tooltip>,
    );
    expect(iconWithoutOwnLabel.match(/<button\b/g)?.length).toBe(1);
    expect(iconWithoutOwnLabel).toContain('aria-label="Download bundle"');

    const visibleTextButton = renderToStaticMarkup(
      <Tooltip content="Open command palette with Ctrl + K">
        <Button>
          <Icon name="command" size="sm" /> Keyboard shortcut
        </Button>
      </Tooltip>,
    );
    expect(visibleTextButton.match(/<button\b/g)?.length).toBe(1);
    expect(visibleTextButton).not.toContain("aria-label=");
    expect(visibleTextButton).toContain("Keyboard shortcut");

    const explicitTooltipLabel = renderToStaticMarkup(
      <Tooltip content="Detailed hint" aria-label="Custom label">
        <Button>
          <Icon name="info" size="sm" />
        </Button>
      </Tooltip>,
    );
    expect(explicitTooltipLabel.match(/<button\b/g)?.length).toBe(1);
    expect(explicitTooltipLabel).toContain('aria-label="Custom label"');
  });

  test("attaches directly to Link, Toggle, and native button without wrapping", () => {
    const linkHtml = renderToStaticMarkup(
      <Tooltip content="Inspect tokens">
        <Link href="/tokens">Tokens</Link>
      </Tooltip>,
    );
    expect(linkHtml).toContain("<a ");
    expect(linkHtml).not.toContain("<button");

    const toggleHtml = renderToStaticMarkup(
      <Tooltip content="Toggle pin">
        <Toggle>Pin</Toggle>
      </Tooltip>,
    );
    expect(toggleHtml.match(/<button\b/g)?.length).toBe(1);

    const nativeBtnHtml = renderToStaticMarkup(
      <Tooltip content="Native button hint">
        <button type="button" onClick={() => {}}>
          Run
        </button>
      </Tooltip>,
    );
    expect(nativeBtnHtml.match(/<button\b/g)?.length).toBe(1);
  });

  test("falls back to ghost trigger button for strings, fragments, non-interactive spans, and bare icons", () => {
    const stringHtml = renderToStaticMarkup(<Tooltip content="Hint text">Plain text</Tooltip>);
    expect(stringHtml).toContain('class="ut-btn"');
    expect(stringHtml).toContain('data-variant="ghost"');
    expect(stringHtml).not.toContain("aria-label=");

    const fragmentHtml = renderToStaticMarkup(
      <Tooltip content="Fragment hint">
        <>
          <Icon name="info" size="sm" /> Info
        </>
      </Tooltip>,
    );
    expect(fragmentHtml.match(/<button\b/g)?.length).toBe(1);
    expect(fragmentHtml).toContain('data-variant="ghost"');

    const spanHtml = renderToStaticMarkup(
      <Tooltip aria-label="+4 maintainers" content="4 active maintainers on main">
        <span>+4 maintainers</span>
      </Tooltip>,
    );
    expect(spanHtml.match(/<button\b/g)?.length).toBe(1);
    expect(spanHtml).toContain('aria-label="+4 maintainers"');

    const bareIconHtml = renderToStaticMarkup(
      <Tooltip content="Copy icon">
        <Icon name="copy" size="sm" />
      </Tooltip>,
    );
    expect(bareIconHtml.match(/<button\b/g)?.length).toBe(1);
    expect(bareIconHtml).toContain('aria-label="Copy icon"');
  });
});

describe("Dialog and Popover ergonomics (SSR & props contract)", () => {
  test("Dialog supports warning triggerVariant, async onConfirm signature, and footer slot", () => {
    const html = renderToStaticMarkup(
      <Dialog
        trigger="Publish"
        triggerVariant="warning"
        title="Publish release"
        onConfirm={async () => true}
        footer={null}
      >
        Body
      </Dialog>,
    );
    expect(html).toContain('data-variant="warning"');
    expect(html).toContain("Publish");
  });

  test("Popover supports controlled state, optional title, showClose, side/align, and trigger customization", () => {
    const html = renderToStaticMarkup(
      <Popover
        open={false}
        onOpenChange={() => {}}
        trigger="Filter"
        triggerVariant="primary"
        triggerClassName="ut-btn custom-trigger"
        triggerAriaLabel="Filter options"
        showClose={false}
        side="right"
        align="start"
      >
        <p>Compact content</p>
      </Popover>,
    );
    expect(html).toContain('data-variant="primary"');
    expect(html).toContain('class="ut-btn custom-trigger"');
    expect(html).toContain('aria-label="Filter options"');
  });
});
