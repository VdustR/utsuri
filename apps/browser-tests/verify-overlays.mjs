import assert from "node:assert/strict";

export async function verifyOverlays(page, base) {
  await page.goto(new URL("?standalone&overlays", base).href, { waitUntil: "networkidle" });
  await page.locator("#overlay-ergonomics").waitFor();

  // 1. Tooltip single-child render attachment (no nested button, real onClick, aria-label rules)
  const tooltipDom = await page.evaluate(() => {
    const copyBtn = document.getElementById("tooltip-copy-btn");
    const iconBtn = document.getElementById("tooltip-icon-only-btn");
    const textBtn = document.getElementById("tooltip-text-btn");
    return {
      copyTag: copyBtn?.tagName,
      copyNestedButtons: copyBtn?.querySelectorAll("button").length,
      copyParentButton: copyBtn?.parentElement?.closest("button") !== null,
      copyAriaLabel: copyBtn?.getAttribute("aria-label"),
      iconOnlyAriaLabel: iconBtn?.getAttribute("aria-label"),
      textAriaLabel: textBtn?.getAttribute("aria-label"),
    };
  });
  assert.deepEqual(tooltipDom, {
    copyTag: "BUTTON",
    copyNestedButtons: 0,
    copyParentButton: false,
    copyAriaLabel: "Copy CSS",
    iconOnlyAriaLabel: "Download tokens",
    textAriaLabel: null,
  });

  await page.locator("#tooltip-copy-btn").hover();
  const tooltipPopup = page.locator(".ut-tooltip-content").filter({ hasText: "Copy CSS variables" });
  await tooltipPopup.waitFor({ state: "visible" });
  await page.locator("#tooltip-copy-btn").click();
  assert.equal(await page.locator("#tooltip-clicks").textContent(), "1");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator("#tooltip-text-btn").evaluate((el) => document.activeElement === el), true);
  await page
    .locator(".ut-tooltip-content")
    .filter({ hasText: "Shortcut hint" })
    .waitFor({ state: "visible" });
  await page.keyboard.press("Escape");

  // 2. Dialog warning trigger, cancelable sync false, async pending + reject + resolve false + resolve true
  const confirmTrigger = page.getByRole("button", { name: "Open Confirm Dialog" });
  assert.equal(await confirmTrigger.getAttribute("data-variant"), "warning");
  await confirmTrigger.click();
  const dialogPanel = page.locator(".ut-dialog-content:visible");
  await dialogPanel.waitFor();
  const confirmBtn = dialogPanel.getByRole("button", { name: "Confirm Action" });

  // Sync false keeps dialog open
  await confirmBtn.click();
  assert.equal(await page.locator("#dialog-status").textContent(), "blocked-sync");
  assert.equal(await dialogPanel.isVisible(), true);
  await page.keyboard.press("Escape");
  await dialogPanel.waitFor({ state: "hidden" });

  // Async mode: pending state, blocks double-click & Escape, rejection keeps open
  await page.locator("#mode-async").click();
  await confirmTrigger.click();
  await dialogPanel.waitFor();
  const attemptsBefore = await page.evaluate(() => window.__overlayErgonomics.confirmAttempts);
  await confirmBtn.click();
  assert.equal(await confirmBtn.getAttribute("aria-busy"), "true");
  assert.equal(await confirmBtn.getAttribute("aria-disabled"), "true");
  assert.equal(await confirmBtn.getAttribute("data-pending"), "");
  assert.equal(await confirmBtn.evaluate((el) => el.hasAttribute("disabled")), false);
  await confirmBtn.click({ force: true });
  await page.keyboard.press("Escape");
  assert.equal(await dialogPanel.isVisible(), true);
  assert.equal(
    await page.evaluate(() => window.__overlayErgonomics.confirmAttempts),
    attemptsBefore + 1,
    "Double-click during pending confirm must be ignored",
  );

  // Reject keeps dialog open and clears pending without unhandled rejection
  await page.evaluate(() => window.__overlayErgonomics.rejectConfirm(new Error("boom")));
  await page.waitForFunction(() => document.querySelector(".ut-dialog-content [data-pending]") === null);
  assert.equal(await page.locator("#dialog-status").textContent(), "rejected");
  assert.equal(await dialogPanel.isVisible(), true);

  // Resolve false keeps dialog open and clears pending
  await confirmBtn.click();
  assert.equal(await confirmBtn.getAttribute("aria-busy"), "true");
  await page.evaluate(() => window.__overlayErgonomics.resolveConfirm(false));
  await page.waitForFunction(() => document.querySelector(".ut-dialog-content [data-pending]") === null);
  assert.equal(await page.locator("#dialog-status").textContent(), "resolved-false");
  assert.equal(await dialogPanel.isVisible(), true);

  // Resolve true closes dialog and restores focus to trigger
  await confirmBtn.click();
  assert.equal(await confirmBtn.getAttribute("aria-busy"), "true");
  await page.evaluate(() => window.__overlayErgonomics.resolveConfirm(true));
  await dialogPanel.waitFor({ state: "hidden" });
  assert.equal(await page.locator("#dialog-status").textContent(), "resolved-ok");
  assert.equal(await confirmTrigger.evaluate((el) => el.matches(":focus")), true);

  // Sheet grabber handle & footer={null}
  await page.getByRole("button", { name: "Open Footerless Sheet" }).click();
  await dialogPanel.waitFor();
  assert.equal(await dialogPanel.getAttribute("data-presentation"), "sheet");
  const handle = dialogPanel.locator(".ut-sheet-handle");
  await handle.waitFor({ state: "visible" });
  assert.equal(await handle.getAttribute("aria-hidden"), "true");
  assert.equal(await dialogPanel.locator(".ut-dialog-actions").count(), 0);
  await page.keyboard.press("Escape");
  await dialogPanel.waitFor({ state: "hidden" });

  // 3. Popover parity (controlled open, optional title, showClose=false, side/align, triggerVariant/class/ariaLabel)
  const popTrigger = page.locator("button.custom-pop-trigger");
  assert.equal(await popTrigger.getAttribute("data-variant"), "primary");
  assert.equal(await popTrigger.getAttribute("aria-label"), "Compact filter trigger");
  await page.locator("#popover-external-open").click();
  const popPanel = page.locator(".ut-popover-content:visible");
  await popPanel.waitFor();
  assert.equal(await page.locator("#popover-state").textContent(), "true");
  assert.equal(await popPanel.locator(".ut-popover-title").count(), 0);
  assert.equal(await popPanel.locator(".ut-scroll-footer").count(), 0);
  assert.equal(await popPanel.locator("#compact-popover-body").isVisible(), true);
  await page.keyboard.press("Escape");
  await popPanel.waitFor({ state: "hidden" });
  assert.equal(await page.locator("#popover-state").textContent(), "false");

  // 4. ToastViewport tone + action + validation
  await page.evaluate(() => {
    window.__overlayErgonomics.emitToast({
      kind: "notification",
      origin: "external",
      id: "bad-tone",
      sourceId: "remote-peer",
      tone: "invalid-tone",
      title: "Should be dropped",
    });
    window.__overlayErgonomics.emitToast({
      kind: "notification",
      origin: "external",
      id: "bad-action",
      sourceId: "remote-peer",
      title: "Should be dropped",
      action: { label: "", onClick: () => {} },
    });
  });
  await page.waitForTimeout(80);
  assert.equal(await page.locator(".ut-toast").count(), 0);

  await page.locator("#emit-warning-toast").click();
  const warnToast = page.locator('.ut-toast[data-type="warning"]');
  await warnToast.waitFor({ state: "visible" });
  const actionBtn = warnToast.getByRole("button", { name: "Open thread" });
  await actionBtn.click();
  assert.equal(await page.locator("#toast-action-log").textContent(), "clicked:warning");
  assert.equal(await page.evaluate(() => window.__overlayErgonomics.toastActionClicks), 1);
  await warnToast.waitFor({ state: "hidden" });

  await page.locator("#emit-danger-toast").click();
  const dangerToast = page.locator('.ut-toast[data-type="danger"]');
  await dangerToast.waitFor({ state: "visible" });
  assert.equal(await dangerToast.locator(".ut-toast-action").count(), 0);
  await dangerToast.hover();
  await dangerToast.getByRole("button", { name: "Dismiss" }).click();
  await dangerToast.waitFor({ state: "hidden" });

  console.log(
    "PASS [overlays] Tooltip single-child render, Dialog async/cancelable/footer/handle, Popover parity, Toast tone/action",
  );
}
