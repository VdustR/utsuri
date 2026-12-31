import assert from "node:assert/strict";

export async function verifyFeedback(page, root, item) {
  const notifications = page.locator(".ut-toast");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (value) =>
          new Promise((resolve, reject) => {
            window.pendingWrite = { value, resolve, reject, count: (window.pendingWrite?.count ?? 0) + 1 };
          }),
      },
    });
  });
  await item.click();
  await root.getByText("Copying…", { exact: true }).filter({ visible: true }).waitFor();
  assert.equal(await notifications.count(), 0);
  assert.equal(await page.evaluate(() => window.pendingWrite.value), "var(--ut-link)");
  await page.evaluate(() => window.pendingWrite.reject(new DOMException("Denied", "NotAllowedError")));
  await root.getByText("Copy failed", { exact: true }).filter({ visible: true }).waitFor();
  assert.equal(await notifications.count(), 0);
  const actions = root.getByRole("button", { name: /Actions/ });
  await actions.click();
  await item.click();
  const stale = await page.evaluateHandle(() => window.pendingWrite);
  await actions.click();
  await item.click();
  await page.evaluate(() => window.pendingWrite.resolve());
  await root.getByText("Copied CSS tokens", { exact: true }).waitFor();
  await stale.evaluate((write) => write.reject(new Error("Superseded")));
  await stale.dispose();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  assert.equal(await root.getByText("Copied CSS tokens", { exact: true }).count(), 1);
  const copy = root.getByRole("button", { name: "Copy preset" });
  const status = copy.locator(':scope + [role="status"]');
  const geometry = () =>
    copy.evaluate((el) => {
      const rect = (node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return [x, y, width, height];
      };
      return [
        rect(el),
        rect(el.querySelector("svg")),
        rect(el.previousElementSibling),
        rect(el.parentElement),
      ];
    });
  await copy.focus();
  const initial = await geometry();
  assert.equal(await copy.innerText(), "Copy preset");
  const icon = () => copy.locator("svg > g").innerHTML();
  const original = await icon();
  await page.keyboard.press("Enter");
  assert.equal(await copy.getAttribute("aria-busy"), "true");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => window.pendingWrite.count), 4);
  await status.filter({ hasText: "Copying…" }).waitFor();
  assert.equal(await copy.innerText(), "Copy preset");
  assert.deepEqual(await geometry(), initial);
  await page.evaluate(() => window.pendingWrite.reject(new Error("Denied")));
  await status.filter({ hasText: "Copy failed" }).waitFor();
  await page.locator(".ut-tooltip-content").filter({ hasText: "Copy failed" }).waitFor();
  assert.equal(await copy.innerText(), "Copy preset");
  assert.deepEqual(await geometry(), initial);
  await page.keyboard.press("Escape");
  await page.locator(".ut-copy-detail").waitFor({ state: "hidden" });
  assert.equal(await status.textContent(), "Copy failed");
  const warning = await icon();
  assert.notEqual(warning, original);
  await page.keyboard.press("Enter");
  await page.evaluate(() => window.pendingWrite.resolve());
  await status.filter({ hasText: "Copied" }).waitFor();
  assert.notEqual(await icon(), original);
  assert.notEqual(await icon(), warning);
  assert.equal(await copy.innerText(), "Copied");
  assert.deepEqual(await geometry(), initial);
  await status.filter({ hasText: "Copied" }).waitFor({ state: "detached" });
  assert.equal(await icon(), original);
  assert.equal(await copy.innerText(), "Copy preset");
  assert.deepEqual(await geometry(), initial);
  assert.equal(await copy.evaluate((el) => document.activeElement === el), true);

  assert.equal(await notifications.count(), 0);
  await page.evaluate(() => {
    delete navigator.clipboard;
    delete window.pendingWrite;
  });

  const send = (overrides) =>
    page.evaluate((overrides) => {
      const detail = {
        id: "42",
        sourceId: "teammate",
        kind: "notification",
        origin: "external",
        title: "New mention",
        ...overrides,
      };
      window.dispatchEvent(new CustomEvent("fixture:incoming", { detail }));
    }, overrides);
  await send({ sourceId: "fixture-client" });
  await send({ origin: "local" });
  await send({ requestId: "export-123" });
  await send({ kind: "result" });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  assert.equal(await notifications.count(), 0);
  await send({});
  await send({});
  await notifications.first().waitFor();
  assert.equal(await notifications.count(), 1);
  assert.equal(await copy.evaluate((el) => document.activeElement === el), true);
  assert.deepEqual(
    await notifications.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.borderStyle, style.borderWidth, style.backdropFilter];
    }),
    ["solid", "1px", "none"],
  );
  await notifications.hover();
  await notifications.getByRole("button", { name: "Dismiss" }).click();
  await notifications.waitFor({ state: "hidden" });
  await send({});
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  assert.equal(await notifications.count(), 0);
  console.log(
    "PASS [feedback] local pending, failure and success, stable focus, external delivery, echoes and replay",
  );
}
