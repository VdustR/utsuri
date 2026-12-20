import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function auditTargets(
  page: Page,
  selector = 'astro-island[component-export="ComponentLiveDemo"]',
) {
  return page.evaluate(async (rootSelector) => {
    await document.fonts.ready;
    const failures = new Set<string>();
    const targets = new Set<HTMLElement>();
    const root = document.querySelector(rootSelector);
    if (!root) throw new Error("Missing target audit root " + rootSelector);
    const interactive =
      'button, a[href], input, textarea, select, summary, [role="button"], [role="switch"], [role="checkbox"], [role="radio"], [role="treeitem"], [role="tab"], [role="option"], [role^="menuitem"], .ut-slider-control, .ut-day';
    for (const el of root.querySelectorAll<HTMLElement>(interactive)) {
      if (
        el.matches(":disabled, [aria-disabled=true], [data-disabled], .ut-sr-only, [type=hidden]") ||
        el.closest("[inert], [hidden]") ||
        !el.checkVisibility({ checkVisibilityCSS: true })
      )
        continue;
      const owner =
        el.closest<HTMLElement>(".ut-radio-row, .ut-checkbox-row, .ut-table-check, .ut-slider-control") ?? el;
      if (owner.matches(".ut-preview-trigger") && getComputedStyle(owner).display === "inline") continue;
      if (owner.offsetWidth <= 1 && owner.offsetHeight <= 1) continue;
      targets.add(owner);
    }
    for (const el of targets) {
      el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const r = el.getBoundingClientRect();
      const width = el.matches(".ut-day, .ut-otp .ut-input") ? 24 : 44;
      const name = el.className || el.localName;
      if (!el.matches(".ut-switch") && (el.offsetWidth < width || el.offsetHeight < 44)) {
        failures.add(`${name} has only ${el.offsetWidth}×${el.offsetHeight}`);
      }
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const points: [number, number][] = [
        [0, 0],
        [width / 2 - 2, 0],
        [2 - width / 2, 0],
        [0, -20],
        [0, 20],
      ];
      for (const [dx, dy] of points) {
        const hit = document.elementFromPoint(x + dx, y + dy);
        if (!hit || !el.contains(hit)) {
          failures.add(
            `${name} ${el.offsetWidth}×${el.offsetHeight} at ${dx},${dy} hit ${hit?.className || hit?.localName}`,
          );
          break;
        }
      }
    }
    return { count: targets.size, failures: [...failures] };
  }, selector);
}

export async function verifyGestures(page: Page, base: string) {
  page.setDefaultTimeout(5000);
  await page.goto("about:blank");
  await page.goto(base + "/fixtures/interaction#precision");
  const pad = page.locator("astro-island:not([ssr]) .precision-pad");
  const left = pad.getByRole("button", { name: "Left" });
  const right = pad.getByRole("button", { name: "Right" });
  const counts = () => pad.locator(".ut-mono").allTextContents();
  await left.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.deepEqual((await auditTargets(page, ".precision-pad")).failures, []);
  const blocker = await page.addStyleTag({
    content: ".precision-pad .ut-btn { pointer-events: none !important }",
  });
  assert.ok((await auditTargets(page, ".precision-pad")).failures.length, "Missed blocked controls");
  await blocker.evaluate((el) => el.parentNode?.removeChild(el));
  const toggle = pad.getByRole("switch");
  const rect = (await toggle.boundingBox())!;
  await page.touchscreen.tap(rect.x + rect.width / 2, rect.y - 6);
  assert.equal(await toggle.getAttribute("aria-checked"), "true");
  const a = (await left.boundingBox())!;
  const b = (await right.boundingBox())!;
  const y = a.y + a.height / 2;
  await page.touchscreen.tap(a.x + a.width - 3, y);
  assert.deepEqual(await counts(), ["1", "0"]);
  await page.touchscreen.tap(b.x + 3, y);
  assert.deepEqual(await counts(), ["1", "1"]);
  await page.mouse.move(a.x + 15, y);
  await page.mouse.down();
  await page.mouse.move(b.x + 15, y, { steps: 4 });
  await page.mouse.up();
  assert.deepEqual(await counts(), ["1", "1"]);
  const session = await page.context().newCDPSession(page);
  try {
    const before = await page.evaluate(() => scrollY);
    const dispatch = (type: "touchStart" | "touchMove" | "touchEnd", dy: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: a.x + 15, y: y - dy }],
      });
    await dispatch("touchStart", 0);
    for (const offset of [10, 35, 65, 90]) await dispatch("touchMove", offset);
    await dispatch("touchEnd", 90);
    await page.waitForFunction((start) => scrollY > start + 10, before);
    await pad.getByText(/Canceled/).waitFor();
    assert.deepEqual(await counts(), ["1", "1"]);
  } finally {
    await session.detach();
  }
  await left.press("Enter");
  await right.press("Space");
  assert.deepEqual(await counts(), ["2", "2"]);
  await page.goto(base + "/components/tabs#overflow-tabs");
  const tabs = page.getByRole("tablist", { name: "Overflow workspace sections" });
  await tabs.locator("..").locator("button").first().waitFor();
  await tabs.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = (await tabs.boundingBox())!;
  const swipe = await page.context().newCDPSession(page);
  try {
    const x = box.x + box.width * 0.75;
    const y = box.y + box.height / 2;
    await swipe.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (const dx of [10, 35, 65, 90]) {
      await swipe.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - dx, y }] });
    }
    await swipe.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await tabs.locator("..").and(page.locator("[data-more-start]")).waitFor();
    assert.equal(await tabs.getByRole("tab").first().getAttribute("aria-selected"), "true");
  } finally {
    await swipe.detach();
  }
  await page.goto(base + "/components/slider");
  const track = page.locator("astro-island:not([ssr]) .ut-slider-control").first();
  await track.scrollIntoViewIfNeeded();
  const bounds = (await track.boundingBox())!;
  const slider = track.locator('input[type="range"]');
  await page.touchscreen.tap(bounds.x + bounds.width / 4, bounds.y + bounds.height / 2);
  const tapped = Number(await slider.inputValue());
  assert.ok(tapped > 10 && tapped < 40, "Tap must set the slider without dragging");
  await slider.press("ArrowRight");
  assert.ok(Number(await slider.inputValue()) > tapped);
  console.log(
    "[targets] Obstruction detected, extended switch, adjacent taps, release outside, touch pan, tab swipe, slider tap and keyboard passed",
  );
}

export async function verifyPortalTargets(page: Page, base: string) {
  const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])');
  for (const [slug, trigger, surface] of [
    ["color-picker", demo.locator(".ut-color-trigger-btn").first(), ".ut-oklch-panel"],
    ["select", demo.locator(".ut-select-trigger").first(), ".ut-select-list"],
    ["command-palette", demo.getByRole("button", { name: /Open Command Palette/ }), ".ut-command-dialog"],
    ["dropdown-menu", demo.getByRole("button", { name: "Actions", exact: true }), ".ut-menu-content"],
    ["popover", demo.getByRole("button", { name: "Open Popover", exact: true }), ".ut-popover-content"],
  ] as const) {
    await page.goto(base + "/components/" + slug);
    const entry =
      slug === "command-palette"
        ? await page.evaluateHandle(() => {
            const misses: number[] = [];
            let frames = 0;
            let id = 0;
            const sample = () => {
              const option = document.querySelector("[data-base-ui-portal] .ut-command-item");
              if (option) {
                frames++;
                const rect = option.getBoundingClientRect();
                const hit = document.elementFromPoint(
                  rect.left + rect.width / 2,
                  rect.top + rect.height / 2 + 20,
                );
                if (!option.contains(hit) || rect.height < 43.99) misses.push(frames);
              }
              id = requestAnimationFrame(sample);
            };
            sample();
            return () => {
              cancelAnimationFrame(id);
              return { frames, misses };
            };
          })
        : null;
    await trigger.tap();
    const selector = "[data-base-ui-portal] " + surface;
    await page.locator(selector).first().waitFor();
    await page
      .locator(selector)
      .first()
      .evaluate(async (el) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const portal = el.closest("[data-base-ui-portal]")!;
        const transitions = portal.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
        await Promise.allSettled(transitions.map((a) => a.finished));
      });
    if (slug !== "color-picker") {
      const port =
        slug === "command-palette" ? ".ut-command" : slug === "select" ? ".ut-select-content" : surface;
      assert.equal(
        await page
          .locator("[data-base-ui-portal] " + port)
          .first()
          .evaluate((el) => getComputedStyle(el).overscrollBehaviorY),
        "contain",
        slug + " should contain scrolling",
      );
    }
    if (entry) {
      const { frames, misses } = await entry.evaluate((stop) => stop());
      await entry.dispose();
      assert.ok(frames > 0);
      assert.deepEqual(misses, [], "Command palette target moved under the pointer during entry");
    }
    const result = await auditTargets(page, selector);
    assert.ok(result.count, slug + " had no targets");
    assert.deepEqual(result.failures, [], slug + " " + result.failures.join(", "));
  }
  console.log("[targets] Verified portal targets for color, select, command, menu and popover");
}
