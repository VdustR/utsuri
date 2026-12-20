import { describe, expect, test } from "bun:test";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { frameSeconds } from "../src/optics/timing.ts";
import { Drawer, SidebarShell, SizeMorph, Swap } from "../src/index.tsx";

describe("Utsuri micro-transition and dynamic-size primitives", () => {
  test("Swap renders Ghost-Grid width-lock placeholders as aria-hidden without initial enter flash", () => {
    const html = renderToStaticMarkup(
      <Swap stateKey="copy" labels={{ copy: "Copy Token", done: "Copied" }} />,
    );
    expect(html).toContain('class="ut-swap"');
    expect(html).toContain(
      'class="ut-swap-item ut-swap-ghost" inert="" aria-hidden="true" data-sample="Copy Token"',
    );
    expect(html).toContain(
      'class="ut-swap-item ut-swap-ghost" inert="" aria-hidden="true" data-sample="Copied"',
    );
    expect(html).not.toContain("ut-swap-enter");
  });

  test("SizeMorph renders outer clip container and inner max-content wrapper", () => {
    const html = renderToStaticMarkup(
      <SizeMorph>
        <span>Syncing...</span>
      </SizeMorph>,
    );
    expect(html).toContain('class="ut-size-morph"');
    expect(html).toContain('class="ut-size-morph-inner"');
    expect(html).toContain("Syncing...");
  });

  test("SidebarShell renders permanent inline sidebar pane with custom width token and main content", () => {
    const html = renderToStaticMarkup(
      <SidebarShell
        sidebarTitle="Sessions"
        sidebarWidth={264}
        sidebar={<nav className="ut-nav">Session List</nav>}
      >
        <main>Conversation</main>
      </SidebarShell>,
    );
    expect(html).toContain('class="ut-sidebar-shell"');
    expect(html).toContain('data-sidebar="open"');
    expect(html).toContain("--ut-sidebar-w:264px");
    expect(html).toContain('class="ut-sidebar-pane"');
    expect(html).toContain('aria-label="Sessions"');
    expect(html).toContain("Session List");
    expect(html).toContain("<main>Conversation</main>");
  });

  test("SidebarShell omits inline sidebar pane when defaultOpen is false", () => {
    const html = renderToStaticMarkup(
      <SidebarShell sidebarTitle="Channels" defaultOpen={false} sidebar={<nav>Channels</nav>}>
        <main>Feed</main>
      </SidebarShell>,
    );
    expect(html).toContain('data-sidebar="collapsed"');
    expect(html).not.toContain("ut-sidebar-pane");
  });

  test("Drawer supports controlled triggerless usage and container-scoped mode", () => {
    const html = renderToStaticMarkup(
      <Drawer open={false} onOpenChange={() => {}} side="left" title="Sessions">
        <div>Drawer Body</div>
      </Drawer>,
    );
    expect(html).not.toContain('class="ut-btn"');

    const scopedShell = renderToStaticMarkup(
      <SidebarShell scope="container" sidebarTitle="Sessions" sidebar={<nav>Session List</nav>}>
        <main>Workspace</main>
      </SidebarShell>,
    );
    expect(scopedShell).toContain('data-scope="container"');
  });
});

test("control transitions use named properties and shared timing tokens", () => {
  for (const sheet of ["components", "utilities", "base"]) {
    const css = readFileSync(new URL(`../src/css/${sheet}.css`, import.meta.url), "utf8");
    const transitions = [...css.matchAll(/\btransition(?:-property)?:\s*([^;{}]+)/g)];
    for (const [, declaration] of transitions) {
      expect(declaration).not.toMatch(/\ball\b|\d+(?:\.\d+)?m?s\b/);
    }
  }
});

test("an animation frame never runs backward or catches up an entire background interval", () => {
  expect(frameSeconds(110, 100)).toBe(0);
  expect(frameSeconds(110, 110)).toBe(0);
  expect(frameSeconds(110, 118.3)).toBeCloseTo(0.0083, 5);
  expect(frameSeconds(110, 5110)).toBe(0.05);
});
