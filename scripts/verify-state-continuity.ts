import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function verifyStateContinuity(page: Page, base: string) {
  page.setDefaultTimeout(6000);
  const secret = "Unpublished proof 37";
  const checkStorage = async () =>
    assert.equal(
      await page.evaluate(
        (value) => JSON.stringify([localStorage, sessionStorage, location.href]).includes(value),
        secret,
      ),
      false,
    );
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const project = (name: string) => page.getByRole("radio", { name, exact: true }).click();
  const note = page.locator(".state-fixture textarea");
  const filter = page.getByRole("searchbox", { name: "Filter proofs" });
  const selected = page.getByRole("checkbox", { name: "Select row 1", exact: true });
  const guide = button("Review guide");
  const margins = page.getByRole("checkbox", { name: "Margins checked" });
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    await page.goto(base + "/fixtures/state-continuity");
    const hydrated = page.locator('astro-island[component-export="StateContinuityFixture"]:not([ssr])');
    await hydrated.waitFor({ state: "attached" });
    await note.fill(secret);
    await filter.fill("Mika");
    await selected.click();
    await guide.click();
    await page.getByRole("tab", { name: "Checklist" }).click();
    await button("Print review").click();
    await margins.click();
    assert.equal(await note.inputValue(), secret);
    assert(await note.isHidden());
    const firstView = await page
      .getByRole("radio", { name: "Press", exact: true })
      .evaluateHandle((radio) => {
        const snapshot: string[] = [];
        const observer = new MutationObserver(() => {
          if (radio.getAttribute("aria-checked") !== "true") return;
          const fixture = radio.closest(".state-fixture")!;
          snapshot.push(
            fixture.querySelector("textarea")!.value,
            fixture.querySelector<HTMLInputElement>('input[type="search"]')!.value,
          );
          observer.disconnect();
        });
        observer.observe(radio, { attributes: true, attributeFilter: ["aria-checked"] });
        return snapshot;
      });
    await project("Press");
    assert.deepEqual(await firstView.jsonValue(), ["", ""]);
    await firstView.dispose();
    assert.equal(await note.inputValue(), "");
    assert.equal(await filter.inputValue(), "");
    assert.equal(await selected.isChecked(), false);
    assert.equal(await guide.getAttribute("aria-expanded"), "false");
    await note.fill("Press draft");
    const proof = page.locator("th").filter({ hasText: "Proof" });
    await proof.locator("button").click();
    await button("Page 2").click();
    const sorted = await page.locator("tbody").innerText();
    await project("Studio");
    assert(await margins.isChecked());
    assert.equal(await guide.getAttribute("aria-expanded"), "true");
    assert.equal(await filter.inputValue(), "Mika");
    assert(await selected.isChecked());
    await page.getByRole("tab", { name: "Draft" }).click();
    assert.equal(await note.inputValue(), secret);
    await checkStorage();
    await button("Clear draft").click();
    assert.equal(await note.inputValue(), "");
    await button("Undo clear").click();
    assert.equal(await note.inputValue(), secret);
    await button("Clear draft").click();
    assert.equal(await note.inputValue(), "");
    await project("Press");
    assert.equal(await note.inputValue(), "Press draft");
    assert.equal(await proof.getAttribute("aria-sort"), "ascending");
    assert.equal(await page.locator("tbody").innerText(), sorted);
    await button("Reset both projects").click();
    await button("Reset projects").click();
    await page.getByRole("alertdialog").waitFor({ state: "hidden" });
    assert.equal(await selected.isChecked(), false);
    assert.equal(await filter.inputValue(), "");
    await project("Press");
    assert.equal(await note.inputValue(), "");
    await project("Studio");
    await note.fill(secret);
    await page.reload();
    await hydrated.waitFor({ state: "attached" });
    assert.equal(await note.inputValue(), "");
  }
  const wide = { width: 1500, height: 950 };
  await page.setViewportSize(wide);
  const nav = page.locator(".ut-sidebar-pane .ut-nav-link");
  const composer = page.locator("section textarea").first();
  await page.goto(base + "/templates/team-chat", { waitUntil: "networkidle" });
  const reply = page.locator("aside.tpl-team-thread textarea");
  const search = page.getByLabel("Search messages in channel");
  const pinned = button("Pinned");
  await reply.fill("Private reply");
  await composer.fill(secret);
  await pinned.click();
  await search.fill("contrast");
  await nav.nth(1).click();
  assert.equal(await composer.inputValue(), "");
  assert.equal(await search.inputValue(), "");
  assert.equal(await pinned.getAttribute("aria-pressed"), "false");
  await composer.fill("Other channel");
  await nav.first().click();
  assert.equal(await composer.inputValue(), secret);
  assert.equal(await search.inputValue(), "contrast");
  assert.equal(await pinned.getAttribute("aria-pressed"), "true");
  await search.fill("");
  await pinned.click();
  await page
    .getByRole("button", { name: /2 replies/ })
    .first()
    .click();
  assert.equal(await reply.inputValue(), "Private reply");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".tpl-team-shell[data-compact]").waitFor();
  assert(await composer.isHidden());
  assert.equal(await reply.inputValue(), "Private reply");
  await button("Close thread").click();
  await button("Open channels drawer").waitFor();
  assert.equal(await composer.inputValue(), secret);
  await page.setViewportSize(wide);
  await nav.first().waitFor();
  await checkStorage();
  assert.equal(await composer.inputValue(), secret);
  await composer.click();
  await composer.press("Enter");
  assert.equal(await composer.inputValue(), "");
  await nav.nth(1).click();
  assert.equal(await composer.inputValue(), "Other channel");

  await page.goto(base + "/templates/ai-chat", { waitUntil: "networkidle" });
  const attachment = button("Remove gruvbox-medium.itermcolors");
  const approval = page.locator(".ai-approval-btn");
  const workspace = page.locator(".ai-workspace-btn");
  await composer.fill(secret);
  await button("Attach").click();
  await approval.click();
  await workspace.click();
  assert.equal(await composer.inputValue(), "");
  assert(await attachment.isHidden());
  assert.match(await approval.innerText(), /Ask on writes/);
  await composer.fill("Worktree draft");
  await nav.nth(1).click();
  assert.equal(await composer.inputValue(), "");
  await nav.first().click();
  assert.equal(await composer.inputValue(), "Worktree draft");
  await workspace.click();
  assert.equal(await composer.inputValue(), secret);
  assert(await attachment.isVisible());
  await checkStorage();
  await nav.first().hover();
  const remove = button("Delete OKLCH Contrast Solver Math");
  await remove.click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cancel" })
    .and(page.locator(":focus"))
    .waitFor();
  await page.keyboard.press("Escape");
  await remove.and(page.locator(":focus")).waitFor();
  assert.equal(await composer.inputValue(), secret);
  assert(await attachment.isVisible());
  await remove.click();
  await button("Delete conversation").click();
  await page.getByLabel("Search conversation history").and(page.locator(":focus")).waitFor();
  assert.equal(await composer.inputValue(), "");
  assert(await attachment.isHidden());
  await button("New Chat").click();
  assert.equal(await composer.inputValue(), "");
  console.log("State continuity passed for scoped views, resets, drafts and attachments");
}
