import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function auditRelationships(page: Page) {
  return page.evaluate(() => {
    const errors: string[] = [];
    const ids = new Set<string>();
    for (const el of document.querySelectorAll("[id]")) {
      if (ids.has(el.id)) errors.push("Duplicate id " + el.id);
      ids.add(el.id);
    }
    for (const el of document.querySelectorAll("main *")) {
      for (const attr of [
        "aria-labelledby",
        "aria-describedby",
        "aria-activedescendant",
        "aria-errormessage",
        "aria-owns",
        "aria-details",
        "for",
      ]) {
        for (const id of el.getAttribute(attr)?.match(/\S+/g) ?? []) {
          if (!ids.has(id)) errors.push(`${attr} references missing #${id}`);
        }
      }
      if (el.matches("[aria-expanded=true][aria-controls]")) {
        for (const id of el.getAttribute("aria-controls")!.match(/\S+/g) ?? [])
          if (!ids.has(id)) errors.push("Missing expanded target #" + id);
      }
      if (el.matches('img:not([alt]):not([role="none"],[role="presentation"],[aria-hidden=true])'))
        errors.push("Missing image alternative " + el.getAttribute("src"));
      if (el instanceof HTMLElement && el.tabIndex > 0) errors.push("Positive tab index " + el.localName);
    }
    return errors;
  });
}

export async function verifyAssurance(page: Page, base: string) {
  const go = async (slug: string) => {
    await page.goto(base + "/components/" + slug + "/");
    await page
      .locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr]) > *')
      .first()
      .waitFor({ state: "attached" });
  };
  await page.goto("about:blank");
  await page.setContent(
    `<main><label for="missing">Label</label><input id="dup"><button id="dup" tabindex="2" aria-describedby="hint" aria-expanded="true" aria-controls="list"></button><img></main>`,
  );
  assert.deepEqual(
    (await auditRelationships(page)).sort(),
    [
      "Duplicate id dup",
      "for references missing #missing",
      "aria-describedby references missing #hint",
      "Missing expanded target #list",
      "Missing image alternative null",
      "Positive tab index button",
    ].sort(),
  );
  await go("button");
  const trigger = page.locator("main button:visible").first();
  await page.locator('astro-island[component-export="SiteSearch"]:not([ssr])').waitFor({ state: "attached" });
  await trigger.focus();
  await page.keyboard.press("/");
  assert.ok(await page.locator(".site-search-dialog").isHidden(), "A bare slash opened site search");
  for (const shortcut of ["Control+k", "Meta+k"]) {
    await page.keyboard.press(shortcut);
    const field = page.getByRole("combobox", { name: "Search Utsuri" });
    await field.and(page.locator(":focus")).waitFor();
    await field.fill("");
    const list = page.getByRole("listbox", { name: "Search results" });
    assert.equal(await field.getAttribute("aria-controls"), await list.getAttribute("id"));
    const first = await field.getAttribute("aria-activedescendant");
    await field.press("ArrowDown");
    const selected = list.getByRole("option", { selected: true });
    const id = await selected.getAttribute("id");
    assert.ok(id);
    assert.notEqual(id, first);
    assert.equal(await field.getAttribute("aria-activedescendant"), id);
    assert.equal(await selected.evaluate((el) => el.tabIndex), -1);
    await field.fill("nothing-should-match-2375");
    assert.equal(await field.getAttribute("aria-activedescendant"), null);
    await page
      .getByRole("dialog")
      .getByRole("status")
      .filter({ hasText: "0 results" })
      .first()
      .waitFor({ timeout: 2000 });
    await field.press("Escape");
    await trigger.and(page.locator(":focus")).waitFor();
  }
  await go("badge");
  await page.getByRole("button", { name: /\+4 maintainers/ }).waitFor();
  await go("virtual-list");
  await page.addStyleTag({
    content:
      "[data-vlist-tier1] * { letter-spacing: .12em !important; word-spacing: .16em !important; line-height: 1.5 !important; }",
  });
  const log = page.locator("[data-vlist-tier1]");
  const message = log.getByText("Validated WCAG contrast >= 4.5:1", { exact: true }).first();
  await message.waitFor();
  assert.ok(
    await message.evaluate(
      (el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
    ),
    "The log clips text at increased spacing",
  );
  await page.getByRole("button", { name: "Jump to #5,000" }).click();
  await log.getByText("EVT-05000").waitFor();
  await page.getByRole("button", { name: "Top", exact: true }).click();
  await log.getByText("EVT-00001").waitFor();
  const picker = page.locator("[data-vlist-tier4]");
  const toggle = picker.locator("button[aria-expanded]");
  await toggle.click();
  const filter = picker.getByRole("searchbox");
  await filter.fill("04200");
  const match = picker.getByRole("button", { name: /Token Option #04200/ });
  await match.waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await match.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Enter");
  await toggle.and(page.locator(":focus")).waitFor();
  assert.match(await toggle.innerText(), /04200/);
  await toggle.press("Space");
  await filter.press("Escape");
  await toggle.and(page.locator(":focus")).waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
}
