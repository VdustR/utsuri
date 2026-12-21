import assert from "node:assert/strict";

export async function verifyMenuScroll(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(url + "components/dropdown-menu/");
    const menu = page.getByRole("menu", { name: "Grouped preferences menu" });
    const action = page.getByRole("button", { name: "Actions", exact: true });
    await page
      .locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])')
      .waitFor({ state: "attached" });
    await action.press("Enter");
    const popup = page.getByRole("menu").filter({ hasText: "Copy Token CSS" });
    await popup.waitFor();
    assert.equal(await popup.evaluate((el) => getComputedStyle(el).overscrollBehaviorY), "contain");
    assert.notEqual(await popup.evaluate((el) => getComputedStyle(el).maxBlockSize), "none");
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "hidden" });
    await action.and(page.locator(":focus")).waitFor();
    const check = menu.getByRole("menuitemcheckbox").first();
    const initial = await check.getAttribute("aria-checked");
    await check.press("Space");
    assert.notEqual(await check.getAttribute("aria-checked"), initial);
    await check.press("Enter");
    assert.equal(await check.getAttribute("aria-checked"), initial);
    for (const [width, height] of [
      [1280, 800],
      [390, 740],
      [640, 240],
    ]) {
      await page.setViewportSize({ width, height });
      await menu.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      const range = await menu.evaluate((el) => el.scrollHeight - el.clientHeight);
      assert.equal(range, 0, "Inline preferences should fit without a second scrollbar");
      if (browser.browserType().name() === "chromium") {
        if (height === 240) await menu.getByRole("menuitem").last().focus();
        await menu.hover();
        const start = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, 110);
        await page.waitForFunction((y) => scrollY > y, start, { timeout: 2000 });
      }
      assert.equal(await menu.evaluate((el) => getComputedStyle(el).overscrollBehaviorY), "auto");
    }
  } finally {
    await page.close();
  }
}

export async function verifyInlineSurfaces(page) {
  for (const name of ["ut-menu-content", "ut-select-content"]) {
    await verifyInlineSurface(page, name);
  }
}

async function verifyInlineSurface(page, name) {
  const host = await page.evaluateHandle((className) => {
    const frame = document.createElement("div");
    frame.style.cssText = "position:fixed;inset:0;overflow:auto;z-index:2147483647";
    const surface = document.createElement("div");
    surface.className = className;
    surface.style.marginBottom = "200vh";
    surface.innerHTML = '<button class="ut-menu-item">First action</button>';
    frame.append(surface);
    document.body.append(frame);
    return frame;
  }, name);
  try {
    if (page.context().browser().browserType().name() === "chromium") {
      await page.getByRole("button", { name: "First action", exact: true }).hover();
      await page.mouse.wheel(0, 120);
      await page.waitForFunction((frame) => frame.scrollTop > 0, host, { timeout: 2000 });
    }
    const result = await host.evaluate((frame) => {
      const surface = frame.firstElementChild;
      const boundary = getComputedStyle(surface).overscrollBehaviorY;
      surface.innerHTML = surface.innerHTML.repeat(30);
      return [boundary, surface.scrollHeight - surface.clientHeight];
    });
    assert.deepEqual(result, ["auto", 0], `${name} alone must not trap scrolling or cap content`);
  } finally {
    await host.evaluate((frame) => frame.remove());
    await host.dispose();
  }
}
