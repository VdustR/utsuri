import assert from "node:assert/strict";

export async function verifyAdoption(page, base) {
  await page.goto(new URL("?standalone", base).href);
  const root = page.locator("#fixture-react");
  const list = root.locator(".ut-timeline");
  await list.waitFor();
  assert.equal(await list.getAttribute("data-ut-flip-bound"), "true");
  const survivor = list.locator("li").first();
  const item = await survivor.elementHandle();
  await root.getByRole("button", { name: "Reverse timeline" }).click();
  assert.ok(
    await item.evaluate((el) => el.getAnimations().length === 1 && el === el.parentElement.lastElementChild),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await root.getByRole("button", { name: "Reverse timeline" }).click();
  assert.equal(await item.evaluate((el) => el.getAnimations().length), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await root.getByRole("button", { name: "⌘K" }).click();
  const input = page.locator(".ut-command-input");
  await input.press("ArrowDown");
  const host = page.locator(".ut-command-list");
  await host.locator(".ut-glide-pill[data-visible=true]").waitFor();
  assert.equal(await host.locator(".ut-glide-pill").count(), 1);
  await input.fill("no-match-xyz");
  await host.locator(".ut-glide-pill[data-visible=true]").waitFor({ state: "hidden" });
  await input.press("Escape");
  console.log("PASS [standalone] Keyed reorder, reduced motion and filtered command highlights");
}
