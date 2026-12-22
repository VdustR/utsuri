import assert from "node:assert/strict";

export async function verifyStatus(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    reducedMotion: "no-preference",
  });
  try {
    const now = Date.now();
    await page.clock.install({ time: now });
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
    const history = await card.evaluateHandle((el) => {
      const status = el.querySelector('[role="status"]');
      const bar = el.querySelector(".site-note-signal i");
      const frames = [];
      new MutationObserver(() => {
        frames.push([status.textContent, getComputedStyle(bar).animationName, el.offsetHeight]);
      }).observe(status, { subtree: true, childList: true, characterData: true });
      return frames;
    });
    const takeFrames = () => history.evaluate((frames) => frames.splice(0));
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
    await open();
    await page.clock.pauseAt(now + 120_000);
    await page.getByRole("button", { name: "Summarize", exact: true }).press("Enter");
    await page.clock.runFor(500);
    await returned();
    await stop.press("Enter");
    await page.clock.runFor(4000);
    await page.clock.resume();
    await status.getByText(/Stopped/).waitFor();
    assert.deepEqual((await takeFrames())[0].slice(0, 2), ["Reading the voice note…", "none"]);
    await card.getByRole("checkbox", { name: /voice animation/ }).click();
    await card.getByRole("checkbox", { name: /failed request/ }).click();
    const height = await card.evaluate((el) => el.offsetHeight);
    await start();
    await status.getByText(/Summary failed/).waitFor();
    assert.deepEqual(await takeFrames(), [
      ["Reading the voice note…", "site-note-wave", height],
      ["Thinking…", "none", height],
      ["Writing the summary…", "none", height],
      ["Summary failed. Review the note to retry.", "none", height],
    ]);
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
    await card.getByRole("checkbox", { name: /failed request/ }).click();
    await start();
    await status.getByText(/Summary ready/).waitFor();
    assert.deepEqual((await takeFrames())[0].slice(0, 2), ["Reading the voice note…", "none"]);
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
