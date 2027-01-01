import assert from "node:assert/strict";

export async function verifyPrimitives(page, base) {
  await page.goto(new URL("?standalone&primitives", base).href, { waitUntil: "networkidle" });
  await page.locator("#wave5-harness").waitFor();
  await page.waitForTimeout(150);

  // 1. Textarea autosize + Ctrl/Cmd+Enter commit + IME guard
  const ta = page.locator("#ta-autosize");
  const initialHeight = await ta.evaluate((el) => el.getBoundingClientRect().height);
  await ta.focus();
  await ta.fill("Line 1\nLine 2\nLine 3\nLine 4\nLine 5\nLine 6");
  const grownHeight = await ta.evaluate((el) => el.getBoundingClientRect().height);
  assert.ok(grownHeight > initialHeight, `Textarea autosize should grow: ${initialHeight} -> ${grownHeight}`);

  // Plain Enter inserts newline without committing
  await ta.press("Enter");
  assert.equal(await page.evaluate(() => window.__wave5.committed.length), 0);

  // Composing Ctrl+Enter must NOT commit
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.imeSetComposition", { text: "測試", selectionStart: 2, selectionEnd: 2 });
  await page.keyboard.press("Control+Enter");
  assert.equal(await page.evaluate(() => window.__wave5.committed.length), 0);
  await cdp.send("Input.insertText", { text: "完成" });

  // Normal Ctrl+Enter commits
  await page.keyboard.press("Control+Enter");
  assert.equal(await page.evaluate(() => window.__wave5.committed.length), 1);

  // Tab focus into a Textarea near the bottom viewport edge reveals the full box (not just caret line 1)
  const edgeReveal = await page.evaluate(async () => {
    const el = document.querySelector("#ta-autosize");
    const rect = el.getBoundingClientRect();
    const targetScrollY = Math.max(0, window.scrollY + rect.top - (window.innerHeight - 24));
    const spacer = document.createElement("div");
    spacer.style.height = "1200px";
    document.body.prepend(spacer);
    const updatedRect = el.getBoundingClientRect();
    window.scrollTo({
      top: window.scrollY + updatedRect.top - (window.innerHeight - 24),
      behavior: "instant",
    });
    const anchor = document.createElement("button");
    el.before(anchor);
    anchor.focus();
    anchor.remove();
    return { targetScrollY };
  });
  assert.ok(edgeReveal);
  await page.keyboard.press("Tab");
  const afterEdgeTab = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    const el = document.activeElement;
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const ok = el.id === "ta-autosize" && el.contains(hit) && r.bottom <= window.innerHeight;
    document.body.firstElementChild?.remove();
    window.scrollTo({ top: 0, behavior: "instant" });
    return { ok, id: el.id, bottom: Math.round(r.bottom), innerHeight: window.innerHeight };
  });
  assert.equal(
    afterEdgeTab.ok,
    true,
    `Textarea Tab focus should reveal full box: ${JSON.stringify(afterEdgeTab)}`,
  );

  // 2. IconButton optics, tooltip, and focusableWhenDisabled
  const ibPrimary = page.locator("#ib-primary");
  const ibGhost = page.locator("#ib-ghost");
  const ibDisabled = page.locator("#ib-disabled");
  assert.equal(await ibPrimary.evaluate((el) => !!el.querySelector("canvas.ut-optics-slot")), true);
  assert.equal(await ibGhost.evaluate((el) => !!el.querySelector("canvas.ut-optics-slot")), false);

  await ibPrimary.hover();
  await page.locator(".ut-tooltip-content", { hasText: "Create a new item" }).waitFor({ state: "visible" });
  await ibPrimary.click();
  assert.equal(await page.evaluate(() => window.__wave5.iconClicks), 1);

  await ibDisabled.focus();
  assert.equal(await ibDisabled.evaluate((el) => document.activeElement === el), true);
  await ibDisabled.click({ force: true });
  assert.equal(await page.evaluate(() => window.__wave5.iconClicks), 1);

  // 3. Spinner reduced-motion, Stepper progression, Avatar status
  const spinAnimNormal = await page
    .locator("#w5-spinner")
    .evaluate((el) => getComputedStyle(el).animationName);
  assert.notEqual(spinAnimNormal, "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const spinAnimReduced = await page
    .locator("#w5-spinner")
    .evaluate((el) => getComputedStyle(el).animationName);
  assert.equal(spinAnimReduced, "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  assert.equal(await page.locator("#wave5-stepper .ut-stepper-item[aria-current='step']").count(), 1);
  assert.equal(await page.locator("#wave5-stepper .ut-stepper-item[data-state='complete'] svg").count(), 1);
  await page.locator("#w5-next-step").click();
  assert.equal(await page.locator("#wave5-stepper .ut-stepper-item[data-state='complete'] svg").count(), 2);

  const onlineBg = await page
    .locator("#w5-avatar-online .ut-avatar-status")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const busyBg = await page
    .locator("#w5-avatar-busy .ut-avatar-status")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.notEqual(onlineBg, busyBg);

  // 4. DatePicker open, select, close, focus return, and form reset
  const dpTrigger = page.locator("#wave5-datepicker button.ut-select-trigger");
  assert.equal(await page.locator('#w5-date-form input[name="targetDate"]').inputValue(), "2028-02-14");
  await dpTrigger.click();
  await page.locator(".ut-date-picker-popup").waitFor({ state: "visible" });
  await page.locator('.ut-date-picker-popup [data-date="2028-02-20"]').click();
  await page.locator(".ut-date-picker-popup").waitFor({ state: "hidden" });
  assert.equal(await page.locator('#w5-date-form input[name="targetDate"]').inputValue(), "2028-02-20");
  assert.equal(
    await dpTrigger.evaluate((el) => document.activeElement === el),
    true,
    "DatePicker should return focus to trigger",
  );
  await page.locator("#w5-date-reset").click();
  await page.waitForTimeout(50);
  assert.equal(await page.locator('#w5-date-form input[name="targetDate"]').inputValue(), "2028-02-14");

  // 5. FileDropZone and UploadQueue accept validation
  const fileInput = page.locator('#wave5-files input[name="themeFile"]');
  await fileInput.setInputFiles({
    name: "bad.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("pdf"),
  });
  await page.locator("#wave5-files .ut-drop-zone .ut-field-error").first().waitFor({ state: "visible" });
  assert.deepEqual(await page.evaluate(() => window.__wave5.droppedFiles), []);

  await fileInput.setInputFiles({
    name: "gruvbox.itermcolors",
    mimeType: "application/xml",
    buffer: Buffer.from("<plist/>"),
  });
  assert.deepEqual(await page.evaluate(() => window.__wave5.droppedFiles), ["gruvbox.itermcolors"]);

  await page.locator("#w5-enqueue-bad").click();
  await page.locator("#wave5-files .ut-upload .ut-field-error").waitFor({ state: "visible" });
  assert.deepEqual(await page.evaluate(() => window.__wave5.enqueuedFiles), []);

  await page.locator("#w5-enqueue-good").click();
  await page.waitForTimeout(50);
  assert.deepEqual(await page.evaluate(() => window.__wave5.enqueuedFiles), ["palette.json"]);

  // 6. DataTable production features
  const tableSection = page.locator("#wave5-table");
  assert.match(
    (await tableSection.locator('span[role="status"]').textContent()) ?? "",
    /42 rows · page 1\/5/,
  );

  // Controlled pagination
  await tableSection.getByRole("button", { name: "Page 2" }).click();
  assert.deepEqual(await page.evaluate(() => window.__wave5.pageChanges), [1]);
  assert.match(
    (await tableSection.locator('span[role="status"]').textContent()) ?? "",
    /42 rows · page 2\/5/,
  );

  // Controlled sorting & global filter
  await tableSection.locator("thead th", { hasText: "Service" }).locator("button").click();
  assert.equal(await page.evaluate(() => window.__wave5.sortingChanges.length), 1);

  await tableSection.locator('input[type="search"]').fill("optics");
  assert.equal(await page.evaluate(() => window.__wave5.filterChanges.at(-1)), "optics");

  // Multi-column left pinning & right pinning stay anchored on horizontal scroll
  const pinGeometry = await tableSection.evaluate(() => {
    const scroller = document.querySelector("#wave5-table .ut-scroll-x");
    const firstLeft = document.querySelector('#wave5-table thead th[data-col-id="id"]');
    const secondLeft = document.querySelector('#wave5-table thead th[data-col-id="name"]');
    const rightCol = document.querySelector('#wave5-table thead th[data-col-id="actions"]');
    scroller.scrollLeft = 200;
    const scrollerRect = scroller.getBoundingClientRect();
    const r1 = firstLeft.getBoundingClientRect();
    const r2 = secondLeft.getBoundingClientRect();
    const rr = rightCol.getBoundingClientRect();
    return {
      scrolled: scroller.scrollLeft > 0,
      firstPinned: Math.abs(r1.left - scrollerRect.left) <= 2,
      secondAdjacent: Math.abs(r2.left - r1.right) <= 2,
      rightPinned: Math.abs(rr.right - scrollerRect.right) <= 2,
    };
  });
  assert.equal(
    pinGeometry.scrolled,
    true,
    `Expected horizontal scroll in narrow table: ${JSON.stringify(pinGeometry)}`,
  );
  assert.equal(
    pinGeometry.firstPinned,
    true,
    `First left pinned col shifted: ${JSON.stringify(pinGeometry)}`,
  );
  assert.equal(
    pinGeometry.secondAdjacent,
    true,
    `Second left pinned col offset mismatch: ${JSON.stringify(pinGeometry)}`,
  );
  assert.equal(pinGeometry.rightPinned, true, `Right pinned col shifted: ${JSON.stringify(pinGeometry)}`);

  // Column visibility toggle
  await tableSection.getByRole("button", { name: "Toggle columns" }).click();
  const colPopover = page.locator(".ut-table-columns-popover");
  await colPopover.waitFor({ state: "visible" });
  await colPopover.getByRole("checkbox", { name: "Notes" }).click();
  assert.equal(await tableSection.locator('thead th[data-col-id="notes"]').count(), 0);
  await colPopover.getByRole("checkbox", { name: "Notes" }).click();
  assert.equal(await tableSection.locator('thead th[data-col-id="notes"]').count(), 1);
  await page.keyboard.press("Escape");
  await colPopover.waitFor({ state: "hidden" });

  // Row activation: click cell, Enter, Space, and ignore nested controls
  await tableSection.locator("tbody tr").first().locator("td").nth(2).click();
  assert.deepEqual(await page.evaluate(() => window.__wave5.rowClicks), ["s1"]);

  // Clicking nested button inside cell must NOT fire onRowClick
  await tableSection.locator('button[data-row-action="s2"]').click();
  assert.deepEqual(await page.evaluate(() => window.__wave5.nestedClicks), ["s2"]);
  assert.deepEqual(await page.evaluate(() => window.__wave5.rowClicks), ["s1"]);

  // Clicking nested checkbox inside cell must NOT fire onRowClick
  await tableSection.locator("tbody tr").nth(1).locator('input[type="checkbox"]').click();
  assert.deepEqual(await page.evaluate(() => window.__wave5.rowClicks), ["s1"]);

  // Keyboard Enter and Space on focused row fire onRowClick
  const thirdRow = tableSection.locator("tbody tr").nth(2);
  await thirdRow.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  assert.deepEqual(await page.evaluate(() => window.__wave5.rowClicks), ["s1", "s3", "s3"]);

  // Loading skeleton toggle
  await page.locator("#w5-toggle-loading").click();
  assert.equal(await tableSection.locator("table.ut-table").getAttribute("aria-busy"), "true");
  assert.equal(await tableSection.locator("tbody tr[data-loading]").count(), 3);

  await page.mouse.move(0, 0);
  console.log(
    "PASS [primitives] Wave 5B primitives, FileDropZone accept, DatePicker, and DataTable production features",
  );
}
