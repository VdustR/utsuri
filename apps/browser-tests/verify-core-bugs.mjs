import assert from "node:assert/strict";

export async function verifyCoreBugs(page, base) {
  await page.goto(new URL("?standalone&core-bugs", base).href, { waitUntil: "networkidle" });
  await page.locator("#ref-harness").waitFor();
  await page.waitForTimeout(150);

  // 1. Verify consumer refs received actual DOM elements AND internal hooks still attached
  const initialRefs = await page.evaluate(() => {
    const state = window.__coreBugs;
    const refs = state.refs;
    return {
      buttonTag: refs.button?.tagName,
      buttonHasOptics: !!refs.button?.querySelector("canvas.ut-optics-slot"),
      groupTag: refs.group?.tagName,
      groupHasOptics: !!refs.group?.querySelector("canvas.ut-optics-slot"),
      cardTag: refs.card?.tagName,
      cardHasOptics: !!refs.card?.querySelector("canvas.ut-optics-slot"),
      morphTag: refs.morph?.tagName,
      morphReady: refs.morph?.dataset.utSizeReady,
      shellTag: refs.shell?.tagName,
      shellCompact: refs.shell?.dataset.compact ?? null,
      pwTag: refs.password?.tagName,
      pwType: refs.password?.getAttribute("type"),
    };
  });
  assert.equal(initialRefs.buttonTag, "BUTTON");
  assert.equal(initialRefs.buttonHasOptics, true, "Button optics must still attach with consumer ref");
  assert.equal(initialRefs.groupTag, "DIV");
  assert.equal(initialRefs.groupHasOptics, true, "ButtonGroup optics must still attach with consumer ref");
  assert.equal(initialRefs.cardTag, "DIV");
  assert.equal(initialRefs.cardHasOptics, true, "Card optics must still attach with consumer ref");
  assert.equal(initialRefs.morphTag, "SPAN");
  assert.equal(initialRefs.shellTag, "DIV");
  assert.equal(initialRefs.shellCompact, null);
  assert.equal(initialRefs.pwTag, "INPUT");
  assert.equal(initialRefs.pwType, "password");

  // SizeMorph auto-size still works alongside consumer ref
  const morphBefore = await page.locator("#ref-morph").evaluate((el) => el.getBoundingClientRect().width);
  await page.locator("#toggle-morph").click();
  await page.waitForTimeout(250);
  const morphAfter = await page.locator("#ref-morph").evaluate((el) => el.getBoundingClientRect().width);
  assert.ok(morphAfter > morphBefore + 20, `SizeMorph should expand: ${morphBefore} -> ${morphAfter}`);

  // SidebarShell ResizeObserver still works alongside consumer ref
  await page.locator("#toggle-shell").click();
  await page.locator('#ref-shell[data-compact="true"]').waitFor();

  // PasswordInput reveal + caret selection restoration still works alongside consumer ref
  const pwInput = page.locator("#ref-pw");
  await pwInput.focus();
  await pwInput.evaluate((el) => el.setSelectionRange(2, 4));
  await page.locator("#pw-form button.ut-icon-btn").click();
  const pwState = await pwInput.evaluate((el) => ({
    type: el.type,
    start: el.selectionStart,
    end: el.selectionEnd,
  }));
  assert.deepEqual(pwState, { type: "text", start: 2, end: 4 });

  // Unmounting runs React 19 callback ref cleanups and clears refs
  await page.locator("#toggle-refs").click();
  await page.locator("#ref-harness").waitFor({ state: "detached" });
  const afterUnmount = await page.evaluate(() => ({
    cleanups: [...window.__coreBugs.cleanups].sort(),
    allNull: Object.values(window.__coreBugs.refs).every((v) => v === null),
  }));
  assert.deepEqual(afterUnmount.cleanups, ["button", "card", "group", "morph", "password", "shell"]);
  assert.equal(afterUnmount.allNull, true);

  // 2. Verify useFormReset listener stability & unmount timeout cleanup
  const beforeRerenders = await page.evaluate(() => window.__coreBugs.formAddCounts);
  for (let i = 0; i < 4; i++) await page.locator("#rerender-reset").click();
  const afterRerenders = await page.evaluate(() => window.__coreBugs.formAddCounts);
  assert.equal(afterRerenders, beforeRerenders, "useFormReset must not re-attach listeners on every render");
  await page.locator("#reset-and-unmount").click();
  await page.waitForTimeout(80);
  const tagResetCalls = await page.evaluate(() => window.__coreBugs.tagResetCalls);
  assert.equal(tagResetCalls, 0, "useFormReset must cancel pending reset timeout on unmount");

  // 3. Verify useRetryableBatch.retry identity stability across unrelated re-renders
  await page.locator("#bump-noise").click();
  await page.locator("#bump-noise").click();
  const retryStable = await page.evaluate(() => {
    const list = window.__coreBugs.retryRefs;
    return list.length >= 3 && list.every((fn) => fn === list[0]);
  });
  assert.equal(retryStable, true, "useRetryableBatch.retry must stay stable across unrelated renders");

  // 4. Verify useScrollContinuity observes dynamically appended children when pinned to end
  await page.locator("#scroll-viewport").evaluate((el) => {
    el.scrollTop = el.scrollHeight - el.clientHeight;
    el.dispatchEvent(new Event("scroll"));
  });
  await page.locator("#append-child").click();
  await page.waitForTimeout(80);
  const afterAppend = await page.locator("#scroll-viewport").evaluate((el) => ({
    gap: el.scrollHeight - el.clientHeight - el.scrollTop,
  }));
  assert.ok(afterAppend.gap <= 2, `Expected viewport pinned after append: ${JSON.stringify(afterAppend)}`);
  await page.locator("#grow-last").click();
  await page.waitForTimeout(120);
  const afterGrow = await page.locator("#scroll-viewport").evaluate((el) => ({
    gap: el.scrollHeight - el.clientHeight - el.scrollTop,
  }));
  assert.ok(
    afterGrow.gap <= 2,
    `Expected viewport pinned after growing appended child: ${JSON.stringify(afterGrow)}`,
  );

  // 5. Verify Input secret latch persists when type switches from password to text
  assert.equal(await page.locator("#secret-latch-input").getAttribute("data-agent-secret"), "");
  await page.locator("#toggle-secret-type").click();
  assert.equal(await page.locator("#secret-latch-input").getAttribute("type"), "text");
  assert.equal(await page.locator("#secret-latch-input").getAttribute("data-agent-secret"), "");

  // 6. Verify ScatterChart renders all 8 ChartTone points in SVG
  const dotCount = await page.locator("#scatter-8-tones svg circle").count();
  assert.ok(dotCount >= 8, `Expected at least 8 scatter dots for 8 ChartTones, got ${dotCount}`);

  console.log(
    "PASS [core-bugs] React 19 refs, hooks lifecycle, scroll continuity, secret latch, and 8-tone scatter",
  );
}
