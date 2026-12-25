import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function auditContent(page: Page, fixture = false) {
  return page.evaluate((fixture) => {
    const root = document.querySelector(
      fixture ? "[data-specimen]" : 'astro-island[component-export="ComponentLiveDemo"]',
    );
    if (!root) throw new Error("Missing content specimen");
    const labels = [
      ".ut-context",
      ".ut-scroll-content li",
      ".ut-progress-head > span:first-child",
      ".ut-preview-trigger",
      ".ut-btn",
      ".ut-tag",
      ".ut-badge",
      ".ut-checkbox-row",
      ".ut-radio-row",
      ".ut-field-label",
      ".ut-segmented-item",
      ".ut-select-trigger",
      ".ut-menu-item",
      ".ut-command-item",
      ".ut-breadcrumb li",
      ".ut-tree-item",
      ".ut-nav-link",
      ".ut-accordion-trigger",
      ".ut-callout",
      ".ut-empty-state",
      ".ut-field-error",
      ".ut-field-hint",
      ".ut-chat-bubble",
      ".ut-kpi-value",
      ".ut-timeline-item",
      ".ut-dialog-title",
      ".ut-toast-title",
      ".ut-upload bdi",
    ].join(",");
    const issues = new Set<string>();
    const original = new Map<Node, string>();
    const avatars = root.querySelectorAll<HTMLElement>(".ut-avatar");
    for (const avatar of avatars) {
      if (!avatar.offsetWidth) continue;
      const width = avatar.offsetWidth;
      const previous = avatar.getAttribute("aria-label");
      avatar.setAttribute("aria-label", "Alexandra".repeat(10));
      if (avatar.offsetWidth !== width || avatar.scrollWidth > avatar.clientWidth + 1)
        issues.add("Avatar fallback overflow");
      if (previous === null) avatar.removeAttribute("aria-label");
      else avatar.setAttribute("aria-label", previous);
    }
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(labels)).filter((el) => el.offsetWidth);
    let replaced = 0;
    if (!fixture) {
      for (const el of nodes) {
        if (el.querySelector(labels)) continue;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode(); t; t = walker.nextNode()) {
          if (
            !t.textContent?.trim() ||
            t.parentElement?.closest("svg, kbd, code, pre, style, .ut-sr-only, [aria-hidden=true]")
          )
            continue;
          original.set(t, t.textContent);
          t.textContent = "Dienstleistungsvereinbarung".repeat(3);
          replaced++;
          break;
        }
      }
    }
    for (const el of nodes) {
      for (const child of [el, ...el.querySelectorAll<HTMLElement>("span, bdi, strong, button")]) {
        if (!child.clientWidth || child.matches(".ut-sr-only, .ut-optics-slot")) continue;
        // SizeMorph measures replaced text in the next frame. verify-type checks its settled size.
        if (child.matches(".ut-size-morph")) continue;
        if (
          child.scrollWidth > child.clientWidth + 1 ||
          (getComputedStyle(child).overflowY === "hidden" && child.scrollHeight > child.clientHeight + 1)
        ) {
          issues.add(
            `${el.className} > ${child.className || child.tagName} ${child.scrollWidth}×${child.scrollHeight} inside ${child.clientWidth}×${child.clientHeight}`,
          );
        }
      }
    }
    for (const child of root.querySelectorAll<HTMLElement>("button, input, textarea, [role=checkbox]")) {
      if (!child.offsetWidth || !child.offsetHeight || child.closest("[aria-hidden=true], [inert]")) continue;
      const box = child.getBoundingClientRect();
      const clip = child.parentElement?.closest(".ut-btn-group, .ut-tag, .ut-card, .ut-accordion-trigger");
      if (clip && getComputedStyle(clip).overflowX === "hidden") {
        const bounds = clip.getBoundingClientRect();
        if (box.left < bounds.left - 1 || box.right > bounds.right + 1)
          issues.add("Clipped control " + child.className);
      }
    }
    if (root.scrollWidth > root.clientWidth + 1 && root.clientWidth) issues.add("specimen overflow");
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.add("page overflow");
    // Restore the React-owned text before yielding to deferred hydration.
    for (const [node, value] of original) node.textContent = value;
    return { count: nodes.length + avatars.length, replaced, issues: [...issues] };
  }, fixture);
}

export async function verifyContentFixture(page: Page, base: string) {
  await page.goto(base + "/fixtures/content-stress");
  const fixture = page.locator("astro-island:not([ssr]) .content-stress");
  const specimen = fixture.locator("[data-specimen]");
  await specimen.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const check = async (scenario: string) => {
    const report = await auditContent(page, true);
    assert.ok(report.count > 0, scenario);
    assert.deepEqual(report.issues, [], scenario + " " + report.issues.join(", "));
  };
  await check("initial");
  await specimen.locator(".ut-badge").evaluate((el) => {
    el.style.cssText = "height:10px;overflow:hidden";
  });
  assert.ok(
    (await auditContent(page, true)).issues.some((issue) => issue.includes("ut-badge")),
    "Missed a clipped badge",
  );
  await specimen.locator(".ut-badge").evaluate((el) => el.removeAttribute("style"));
  await page.setViewportSize({ width: 320, height: 720 });
  await fixture.getByRole("slider").first().press("Home");
  await fixture.getByRole("slider").last().press("End");
  for (const name of ["Expanded text spacing", "Fallback font"])
    await fixture.getByRole("checkbox", { name }).click();
  const name = "👩🏽‍💻" + "帳".repeat(80) + " / INV-0042";
  await fixture.getByRole("textbox").fill(name);
  for (const [locale, language] of [
    ["en", "English"],
    ["de", "Deutsch"],
    ["zh-TW", "繁體中文"],
    ["ja", "日本語"],
    ["ar", "العربية"],
  ] as const) {
    await fixture.getByRole("combobox").click();
    await page.getByRole("option", { name: language, exact: true }).click();
    await fixture.locator(`[data-specimen][lang="${locale}"]`).waitFor();
    await check(locale);
    assert.equal(await specimen.evaluate((el) => el.clientWidth), 200);
    assert.ok(
      await specimen.evaluate((el) => {
        const style = getComputedStyle(el.querySelector("h2")!);
        return (
          el.style.fontSize === "200%" &&
          style.fontFamily.includes("system-ui") &&
          parseFloat(style.letterSpacing) > 0
        );
      }),
    );
    assert.equal(await specimen.evaluate((el) => el.getAttribute("dir")), locale === "ar" ? "rtl" : "ltr");
    assert.ok((await specimen.innerText()).includes(name));
    for (const index of [1, 0]) {
      const option = specimen.getByRole("radio").nth(index);
      await option.click();
      assert.equal(await option.getAttribute("aria-checked"), "true");
      await page.waitForFunction(
        () => {
          const group = document.querySelector("[data-specimen] .ut-segmented")!;
          const selected = group.querySelector('[aria-checked="true"]')!.getBoundingClientRect();
          const indicator = group.querySelector(".ut-segmented-indicator")!.getBoundingClientRect();
          return (
            Math.abs(indicator.left - selected.left) <= 1 && Math.abs(indicator.width - selected.width) <= 1
          );
        },
        undefined,
        { timeout: 2000 },
      );
    }
    const amount = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(1234567.89);
    assert.equal(await specimen.locator(".ut-kpi-value").textContent(), amount);
    await specimen.getByRole("checkbox").check();
    const approve = specimen.getByRole("button");
    const geometry = () =>
      approve.evaluate((el) => {
        const button = el as HTMLElement;
        return [button.offsetTop, button.offsetLeft, button.offsetWidth, button.offsetHeight];
      });
    const before = await geometry();
    await approve.press("Enter");
    assert.deepEqual(await geometry(), before, locale + " approval shifted");
    assert.equal(await approve.innerText(), await specimen.getByRole("status").innerText());
    assert.ok(await approve.isDisabled());
    await check(locale + " approved");
  }
  await fixture.getByRole("radio", { name: "Empty" }).click();
  await check("empty");
  await specimen.getByRole("button").click();
  await specimen.getByRole("checkbox").waitFor();
  await check("restored");
  await fixture.getByRole("button", { name: "Reset conditions" }).click();
  assert.equal(await fixture.getByRole("textbox").inputValue(), "");
  await check("reset");
  console.log(
    "[content] Five locales, narrow width, expanded text, fallback font, approval, empty state, reset and clipping control",
  );
}
