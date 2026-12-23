import assert from "node:assert/strict";

export async function verifyDialog(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  try {
    await page.goto(url + "components/dialog/", { waitUntil: "networkidle" });
    const trigger = page.getByRole("button", { name: "Release Notes (FLIP Left)" });
    await trigger.tap();
    const panel = page.getByRole("dialog").filter({ has: page.locator("[data-cancel]") });
    await panel.waitFor({ timeout: 3000 });
    assert.equal(await panel.getAttribute("data-presentation"), "sheet");
    const box = await panel.boundingBox();
    assert.ok(box.height <= 400 && Math.abs(box.y + box.height - 800) < 2);
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate((el) => el.matches(":focus")));
    await page.setViewportSize({ width: 1100, height: 820 });
    const edit = page.getByRole("button", { name: "Edit project" });
    const host = page.locator('div:has(> button:text-is("Edit project"))');
    await host.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await edit.tap();
    const frame = page.locator(".ut-dialog-viewport");
    const expand = panel.getByRole("button", { name: "Expand" });
    const collapse = panel.getByRole("button", { name: "Collapse" });
    await expand.waitFor({ timeout: 3000 });
    const bounds = await frame.boundingBox();
    const checkTop = async (fraction) => {
      await page.waitForFunction(
        ({ top }) =>
          Math.abs(document.querySelector(".ut-dialog-content").getBoundingClientRect().top - top) < 2,
        { top: bounds.y + bounds.height * fraction },
        { timeout: 3000 },
      );
      const cancel = await panel.locator("[data-cancel]").boundingBox();
      assert.ok(cancel.y + cancel.height <= bounds.y + bounds.height);
    };
    await checkTop(0.5);
    assert.equal(await panel.evaluate((el) => el.scrollTop), 0);
    await expand.focus();
    await page.keyboard.press("Enter");
    await checkTop(0);
    await collapse.tap();
    await checkTop(0.5);
    if (browser.browserType().name() !== "chromium") {
      const pull = async (distance) => {
        const title = await panel.getByRole("heading").boundingBox();
        const x = title.x + 10;
        const y = title.y + 10;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + distance, { steps: 12 });
        await page.mouse.up();
      };
      await pull(-192);
      await checkTop(0);
      await pull(192);
      await checkTop(0.5);
    } else {
      const client = await page.context().newCDPSession(page);
      const drag = async (dy, target = panel.getByRole("heading")) => {
        const header = await target.boundingBox();
        const start = { x: Math.round(header.x + 15), y: Math.round(header.y + 10) };
        await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
        for (let i = 1; i <= 12; i++) {
          await client.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ ...start, y: start.y + (dy * i) / 12 }],
          });
        }
        await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      await drag(-192);
      await checkTop(0);
      const body = panel.locator(".ut-scroll-body");
      await body.evaluate((el) => {
        el.scrollTop = 340;
      });
      await drag(96, body);
      await checkTop(0);
      assert.ok(await body.evaluate((el) => el.scrollTop < 340));
      await body.evaluate((el) => {
        el.scrollTop = 0;
      });
      await drag(192, body);
      await checkTop(0.5);
      await drag(192);
      await panel.waitFor({ state: "hidden", timeout: 3000 });
      await edit.tap();
      await expand.waitFor({ timeout: 3000 });
      await client.detach();
    }
    const field = panel.getByRole("textbox").first();
    await field.fill("Keep this draft");
    await host.evaluate((el) => {
      el.style.maxWidth = "none";
      el.style.width = "700px";
    });
    await page.locator('[data-presentation="center"]').waitFor({ timeout: 3000 });
    assert.equal(await field.inputValue(), "Keep this draft");
    assert.ok(await field.evaluate((el) => el.matches(":focus")));
    await host.evaluate((el) => {
      el.style.width = "360px";
    });
    await expand.waitFor({ timeout: 3000 });
    assert.equal(await field.inputValue(), "Keep this draft");
    assert.ok(await field.evaluate((el) => el.matches(":focus")));
    await host.evaluate((el) => {
      el.style.height = "360px";
    });
    await page.locator('[data-presentation="fullscreen"]').waitFor({ timeout: 3000 });
    assert.equal(await field.inputValue(), "Keep this draft");
    assert.ok(await field.evaluate((el) => el.matches(":focus")));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
  } finally {
    await page.close();
  }
}
