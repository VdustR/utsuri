import { verifyFills } from "./verify-fills.mjs";
import assert from "node:assert/strict";

export async function verifyDefaults(page, base) {
  await page.goto(new URL("?standalone&defaults", base).href);
  const form = page.getByRole("form", { name: "Preferences" });
  const data = () => form.evaluate((el) => Object.fromEntries(new FormData(el)));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const result = page.locator("#result");
  await form.waitFor();
  const sharp = async (selector) => {
    const indicator = page.locator(selector).first();
    await indicator.waitFor();
    assert.ok(
      await indicator.evaluate(
        (el) =>
          getComputedStyle(el).filter === "none" &&
          !getComputedStyle(el).transitionProperty.includes("filter") &&
          !el.getAnimations({ subtree: true }).some((a) => a.animationName === "ut-replace"),
      ),
      selector,
    );
  };
  await sharp(".ut-checkbox-indicator");
  await sharp(".ut-radio-indicator");
  const before = await data();
  assert.equal(before.view, "a");
  assert.equal(before.mode, "a");
  assert.equal(before.scale, "4");
  assert.ok(before.updates);
  await form.getByRole("checkbox").click();
  await form.getByRole("switch").click();
  await form.locator(".ut-select-trigger").click();
  await page.getByRole("option", { name: "Beta" }).waitFor();
  assert.equal(await page.locator(".ut-select-input").count(), 0, "Select must not open a search field");
  await page.keyboard.press("Escape");
  await form.locator(".ut-select-trigger:focus").waitFor();
  assert.equal((await data()).city, before.city);
  await page.locator(".ut-select-content").waitFor({ state: "hidden" });
  await page.keyboard.press("Enter");
  await page.locator('[role="option"]:focus').waitFor();
  await page.keyboard.press("End");
  await page.locator('[role="option"]:focus').filter({ hasText: "Beta" }).waitFor();
  await page.keyboard.press("Enter");
  await form.locator(".ut-select-trigger:focus").waitFor();
  await form.locator(".ut-select-trigger").click();
  await sharp(".ut-select-check");
  await page.keyboard.press("Escape");
  await form.locator(".ut-select-trigger:focus").waitFor();
  for (const name of ["Mode", "View"]) {
    await form.getByRole("radiogroup", { name }).getByRole("radio", { name: "Beta" }).click();
  }
  await form.getByRole("slider").press("ArrowRight");
  await form.getByLabel("Color hex").fill("#abcdef");
  await form.getByRole("searchbox").fill("Tokyo");
  assert.equal(await result.innerText(), "Tokyo");
  const edited = await data();
  assert.equal(edited.updates, undefined);
  assert.ok(edited.offline);
  for (const key of ["city", "mode", "view"]) assert.equal(edited[key], "b", key);
  assert.equal(edited.scale, "5");
  assert.equal(edited.color, "#abcdef");
  await form.evaluate((el) => el.addEventListener("reset", (e) => e.preventDefault(), { once: true }));
  await button("Reset preferences").click();
  assert.deepEqual(await data(), edited);
  await button("Reset preferences").click();
  await form.locator('[aria-checked="true"].ut-checkbox').waitFor();
  assert.deepEqual(await data(), before);
  await page.getByRole("tab", { name: "Beta" }).click();
  await page.getByRole("tab", { selected: true, name: "Beta" }).waitFor();
  await form.getByRole("radiogroup", { name: "View" }).getByRole("radio", { name: "Beta" }).click();
  await button("Remove Beta").click();
  await page.getByRole("tab", { selected: true, name: "Alpha" }).waitFor();
  assert.equal((await data()).view, "a");
  await button("Inspect").click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("button:focus").filter({ hasText: "Inspect" }).waitFor();
  await button("Commands").click();
  await page.getByRole("option", { name: "Save" }).click();
  await page.locator("#result", { hasText: "Saved" }).waitFor();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await button("Next page").click();
  assert.equal(await result.innerText(), "2");
  await button("Next page").click();
  assert.equal(await result.innerText(), "3");
  await verifyFills(page);
  console.log("PASS [defaults] form entries, reset, cancellation, dynamic options, overlays and pagination");
}
