import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function auditLinks(page: Page) {
  const failures = await page.evaluate(() => {
    const issues: string[] = [];
    const owned = [
      ".ut-btn",
      ".ut-icon-btn",
      ".ut-tag",
      ".ut-badge",
      ".ut-card",
      ".ut-skip-link",
      ".ut-nav-link",
      ".ut-nav-heading",
      ".ut-breadcrumb a",
      ".site-brand",
      ".site-header-nav a",
      ".site-footer-links a",
    ].join(",");
    for (const link of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
      const style = getComputedStyle(link);
      if (link.matches('[aria-disabled="true"], [data-disabled], [disabled]'))
        issues.push("Live disabled " + link.href);
      if (link.style.textDecorationLine === "none") issues.push("Inline exception " + link.href);
      if (
        !link.matches(owned) &&
        (!style.textDecorationLine.includes("underline") || style.textDecorationColor === "rgba(0, 0, 0, 0)")
      )
        issues.push("Missing underline " + link.href);
      if (
        link.matches(".ut-card") &&
        getComputedStyle(link.querySelector(":scope > strong") ?? link).textDecorationLine !== "underline"
      ) {
        issues.push("Missing card cue " + link.href);
      }
      if (link.matches('.ut-tag[aria-current="page"]') && style.textDecorationLine !== "underline") {
        issues.push("Missing current tag cue " + link.href);
      }
      if (link.querySelector("button, input, select, textarea, a[href], [tabindex='0']"))
        issues.push("Nested control " + link.href);
    }
    for (const link of document.querySelectorAll<HTMLElement>('[role="link"][aria-disabled="true"]')) {
      if (link.hasAttribute("href") || link.tabIndex >= 0)
        issues.push("Active placeholder " + link.textContent);
    }
    for (const link of document.querySelectorAll<HTMLAnchorElement>(
      '.site-header-nav a[aria-current="page"]',
    )) {
      if (!getComputedStyle(link).textDecorationLine.includes("underline"))
        issues.push("Missing header current marker " + link.href);
    }
    for (const link of document.querySelectorAll<HTMLAnchorElement>(".site-footer-links a")) {
      const current = link.pathname === (location.pathname.replace(/\/$/, "") || "/");
      if (current !== (link.ariaCurrent === "page")) issues.push("Incorrect footer state " + link.href);
      if (current && getComputedStyle(link).textDecorationLine !== "underline")
        issues.push("Missing footer marker");
    }
    for (const nav of document.querySelectorAll("nav")) {
      if (nav.querySelectorAll('[aria-current="page"]').length > 1)
        issues.push("Multiple current pages " + nav.ariaLabel);
    }
    return issues;
  });
  assert.deepEqual(failures, [], page.url() + " " + failures.join(", "));
}

export async function verifyLinks(page: Page, baseUrl: string) {
  const url = baseUrl + "/foundations#link-affordance";
  await page.goto(url, { waitUntil: "networkidle" });
  const link = page.locator('#link-affordance a[href="#input-intelligence"]');
  const disabled = page.locator('#link-affordance [role="link"]');
  await page.mouse.move(0, 0);
  await link.scrollIntoViewIfNeeded();
  const state = () =>
    link.evaluate((el) => {
      const s = getComputedStyle(el);
      return [
        s.textDecorationLine,
        s.textDecorationStyle,
        s.textDecorationThickness,
        el.getBoundingClientRect().width,
        el.getBoundingClientRect().height,
      ];
    });
  const initial = await state();
  assert.deepEqual(initial.slice(0, 3), ["underline", "solid", "1px"]);
  await link.hover();
  assert.deepEqual(await state(), ["underline", "solid", "2px", ...initial.slice(3)]);
  await page.mouse.down();
  assert.deepEqual(await state(), ["underline", "double", "1px", ...initial.slice(3)]);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await disabled.evaluate((el: HTMLElement) => {
    el.focus();
    el.click();
  });
  assert.equal(await disabled.evaluate((el) => el.matches(":focus")), false);
  assert.equal(page.url(), url);
  const [tab] = await Promise.all([page.context().waitForEvent("page"), link.click({ button: "middle" })]);
  try {
    await tab.waitForURL("**/foundations#input-intelligence");
    assert.equal(page.url(), url);
  } finally {
    await tab.close();
  }
  const current = page.locator('.ut-nav-link[aria-current="page"]:visible').first();
  assert.match(await current.evaluate((el) => getComputedStyle(el).boxShadow), / 2px 0px .*inset/);
  await current.hover();
  await page.mouse.down();
  assert.equal(await current.getAttribute("aria-current"), "page");
  assert.equal(await current.evaluate((el) => getComputedStyle(el).textDecorationThickness), "2px");
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await current.evaluate((el) => el.setAttribute("dir", "rtl"));
  assert.match(await current.evaluate((el) => getComputedStyle(el).boxShadow), / -2px 0px .*inset/);
  await page.emulateMedia({ forcedColors: "active" });
  try {
    assert.equal(await current.evaluate((el) => getComputedStyle(el).textDecorationLine), "underline");
    await link.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    assert.ok(
      await link.evaluate(
        (el) => el.matches(":focus-visible") && getComputedStyle(el).outlineWidth === "2px",
      ),
    );
    await page.keyboard.press("Enter");
    await page.waitForURL("**/foundations#input-intelligence");
  } finally {
    await page.emulateMedia({ forcedColors: "none" });
  }
  console.log("[links] Inline, disabled, current, RTL, press and forced-color keyboard navigation");
}

export async function verifyTouchLinks(page: Page) {
  const link = page.locator('#link-affordance a[href="#input-intelligence"]');
  await link.evaluate((el) => {
    el.textContent = "Read the input guidance for keyboard and touch interactions";
  });
  const lines = await link.evaluate((el) => el.getClientRects().length);
  assert.ok(lines > 1);
  await link.tap();
  await page.waitForURL("**/foundations#input-intelligence");
  assert.equal(await link.evaluate((el) => getComputedStyle(el).textDecorationThickness), "1px");
  assert.equal(await link.evaluate((el) => el.getClientRects().length), lines);
}
