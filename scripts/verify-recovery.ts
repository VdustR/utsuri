import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

export async function verifyRecovery(page: Page, base: string) {
  page.setDefaultTimeout(6000);
  const button = (name: string, root: Locator | Page = page) =>
    root.getByRole("button", { name, exact: true });
  const region = (name: string) => page.getByRole("region", { name, exact: true });
  const focused = (el: Locator) => el.and(page.locator(":focus")).waitFor();
  const modal = page.getByRole("alertdialog");
  const close = async () => {
    await button("Delete", modal).click();
    await modal.waitFor({ state: "hidden" });
  };
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    await page.goto(base + "/fixtures/recovery");
    await page
      .locator('astro-island[component-export="RecoveryFixture"]:not([ssr])')
      .waitFor({ state: "attached" });
    const a = region("Confirm first");
    const b = region("Undo first");
    const c = region("By consequence");
    const remove = (root: Locator) => button("Remove Cover proof", root);
    await remove(a).press("Enter");
    await focused(button("Cancel", modal));
    await page.keyboard.press("Escape");
    await focused(remove(a));
    await remove(a).click();
    await close();
    await focused(button("Reset", a));
    assert(await button("Deleted Cover proof", a).isDisabled());
    await button("Reset", a).click();
    const geometry = (el: Locator) =>
      el.evaluate((node: HTMLElement) => [node.offsetWidth, node.offsetHeight, node.offsetTop]);
    const box = await geometry(remove(b));
    await remove(b).press("Enter");
    await focused(button("Undo Cover proof", b));
    assert.deepEqual(await geometry(button("Undo Cover proof", b)), box);
    await button("Remove Source archive", b).click();
    await button("Undo Cover proof", b).click();
    await button("Apply changes", b).click();
    assert.match(await modal.innerText(), /Source archive/);
    assert.doesNotMatch(await modal.innerText(), /Cover proof/);
    await close();
    assert(await remove(b).isEnabled());
    await remove(c).click();
    assert(await modal.isHidden());
    await button("Remove Source archive", c).click();
    await close();
    await button("Undo Cover proof", c).click();
    assert(await remove(c).isEnabled());
    assert(await button("Deleted Source archive", c).isDisabled());

    const note = page.getByLabel("Delivery note");
    await note.fill("Keep this edit");
    const results = region("Delivery results");
    const status = results.getByRole("status");
    const counts = () => results.locator(".ut-mono").allInnerTexts();
    await button("Send set").click();
    await status.filter({ hasText: "Index failed" }).waitFor();
    assert.deepEqual(await counts(), ["× 1", "× 1", "× 1"]);
    await button("Retry failed").press("Enter");
    await status.filter({ hasText: "All proofs sent" }).waitFor();
    assert.deepEqual(await counts(), ["× 1", "× 2", "× 1"]);
    assert(await button("Retry failed").isDisabled());
    const slow = page.getByRole("checkbox", { name: "Slow delivery" });
    await slow.click();
    await button("Send set").click();
    await button("Cancel").click();
    assert.match(await status.innerText(), /Stopped/);
    await slow.click();
    await page.getByRole("checkbox", { name: "Fail Index once" }).click();
    await button("Send set").click();
    await status.filter({ hasText: "All proofs sent" }).waitFor();
    await page.waitForTimeout(1650);
    assert.deepEqual(await counts(), ["× 1", "× 1", "× 1"]);
    assert.equal(await note.inputValue(), "Keep this edit");
    await button("Reset jobs").click();
    assert.deepEqual(await counts(), ["× 0", "× 0", "× 0"]);
    assert.equal(await page.locator(".ut-toast").count(), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.goto(base + "/templates/store", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Bag \(1\)/ }).click();
  const decrease = button("Decrease Everforest Linen Desk Mat");
  const bagLayout = (el: Locator) =>
    el.evaluate((node) => {
      const box = node.parentElement!.getBoundingClientRect();
      return [box.left, box.top, box.width, box.height];
    });
  await decrease.evaluate(async (el) => {
    await Promise.allSettled(
      el
        .closest(".ut-drawer-content")!
        .getAnimations()
        .map((a) => a.finished),
    );
  });
  const original = await bagLayout(decrease);
  await decrease.press("Enter");
  const restore = button("Undo removal of Everforest Linen Desk Mat");
  await focused(restore);
  assert.deepEqual(await bagLayout(restore), original);
  assert(await button("Checkout ($0)").isDisabled());
  await restore.press("Enter");
  await focused(decrease);
  assert(await button("Checkout ($54)").isEnabled());
  await button("Checkout ($54)").click();
  await page.getByRole("button", { name: /Bag \(0\)/ }).click();
  await page.getByText("Your bag is empty").waitFor();
  assert(await restore.isHidden());
  await page.goto(base + "/components/table", { waitUntil: "networkidle" });
  const table = page
    .locator("section")
    .filter({ has: page.getByRole("searchbox", { name: "Search services..." }) })
    .last();
  const order = () => table.locator("tbody tr").allInnerTexts();
  const before = await order();
  const undo = button("Undo removal", table);
  for (let i = 0; i < 2; i++) {
    await table.getByRole("checkbox", { name: "Select row 1", exact: true }).click();
    await button("Remove (1)", table).click();
    await focused(undo);
  }
  assert.equal((await order())[0], before[2]);
  await undo.press("Enter");
  assert.equal((await order())[0], before[1]);
  await undo.press("Enter");
  assert.deepEqual(await order(), before);
  assert(await undo.isDisabled());
  await page.goto(base + "/components/badge", { waitUntil: "networkidle" });
  await button("Remove React").click();
  await page.getByLabel("New tag name").fill("React");
  await button("Add Tag").click();
  assert(await button("Undo removal").isDisabled());
  assert.equal(await button("Remove React").count(), 1);
  console.log("[recovery] confirmation, staged changes, undo, partial retry, late delivery and focus passed");
}
