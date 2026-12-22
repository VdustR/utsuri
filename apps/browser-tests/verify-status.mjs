import assert from "node:assert/strict";

export async function verifyStatus(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    reducedMotion: "no-preference",
  });
  try {
    await page.goto(url + "foundations/#motion-study", { waitUntil: "domcontentloaded" });
    const timing = (skip = false) =>
      page.evaluate((skip) => {
        const sample = document.createElement("div");
        sample.innerHTML =
          '<div class="ut-skeleton"></div><span class="ut-stream-cursor"></span><span class="ut-live-dot" data-live="true"></span>';
        if (skip) sample.style.setProperty("--ut-status-iterations", "0");
        document.body.append(sample);
        const result = Array.from(sample.children, (item, index) => {
          const style = getComputedStyle(item, index === 0 ? "::after" : null);
          return style.animationName === "none"
            ? 0
            : parseFloat(style.animationIterationCount) * parseFloat(style.animationDuration);
        });
        sample.remove();
        return result;
      }, skip);
    assert.deepEqual(await timing(), [3.2, 1.8, 3.6]);
    assert.deepEqual(await timing(true), [0, 0, 0]);
    const card = page.locator("#motion-study");
    await card.scrollIntoViewIfNeeded();
    await page.locator("astro-island:not([ssr]) #motion-study").waitFor();
    const review = card.getByRole("button", { name: "Review note" });
    const status = card.getByRole("status");
    const stop = card.getByRole("button", { name: "Stop" });
    const wave = () =>
      card
        .locator("i")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName);
    const open = async () => {
      await review.focus();
      await page.keyboard.press("Enter");
      await page.getByRole("dialog").waitFor();
    };
    const returned = async () => {
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      await page.waitForFunction(() => document.activeElement?.textContent === "Review note");
    };
    const start = async () => {
      await open();
      await page.getByRole("button", { name: "Summarize", exact: true }).click();
      await returned();
    };
    await open();
    await page.keyboard.press("Escape");
    await returned();
    assert.equal(await status.innerText(), "Ready to summarize.");
    await start();
    assert.equal(await wave(), "none");
    await stop.click();
    await status.getByText(/Stopped/).waitFor();
    await card.getByRole("checkbox", { name: /voice animation/ }).click();
    await card.getByRole("checkbox", { name: /failed request/ }).click();
    const height = await card.evaluate((el) => el.offsetHeight);
    await start();
    assert.equal(await wave(), "site-note-wave");
    for (const label of [/Thinking/, /Writing/, /Summary failed/]) {
      await status.getByText(label).waitFor();
      assert.equal(await card.evaluate((el) => el.offsetHeight), height);
    }
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
    await card.getByRole("checkbox", { name: /failed request/ }).click();
    await start();
    assert.equal(await wave(), "none");
    await status.getByText(/Summary ready/).waitFor();
    assert.equal(await stop.isDisabled(), true);
    assert.deepEqual(await timing(), [0, 0, 0]);
    await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
    if (await page.evaluate(() => matchMedia("(forced-colors: active)").matches)) {
      assert.deepEqual(await timing(), [0, 0, 0]);
    }
  } finally {
    await page.close();
  }
}
