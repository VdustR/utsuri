import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function verifyPerformance(page: Page, base: string) {
  page.setDefaultTimeout(6000);
  const fixture = page.locator(".performance-fixture");
  const refresh = fixture.locator(".performance-actions button").first();
  const status = fixture.getByRole("status");
  const retained = fixture.locator('[data-policy="C"] .performance-data');
  const geometry = () =>
    fixture.evaluate((el) =>
      Array.from(el.querySelectorAll(".performance-actions button, [data-policy]"), (element) => {
        const r = element.getBoundingClientRect();
        return [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round);
      }),
    );
  const speed = (name: string) => fixture.getByRole("radio", { name, exact: true }).click();
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    await page.goto(base + "/fixtures/perceived-performance");
    await page
      .locator('astro-island[component-export="PerformanceFixture"]:not([ssr])')
      .waitFor({ state: "attached" });
    await page.evaluate(() => document.fonts.ready);
    const initial = await geometry();
    await speed("80 ms");
    const trace = await fixture.evaluateHandle((root) => {
      const frames: string[] = [];
      const record = () => {
        const skeletons = Array.from(
          root.querySelectorAll(".ut-skeleton"),
          (el) => el.closest<HTMLElement>("[data-policy]")!.dataset.policy,
        ).join("");
        frames.push(skeletons + "/" + root.querySelector('[role="status"]')!.textContent);
      };
      const observer = new MutationObserver(record);
      observer.observe(root, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
      return () => {
        observer.disconnect();
        return [...new Set(frames)];
      };
    });
    await refresh.press("Enter");
    await retained.filter({ hasText: "Report 2" }).waitFor();
    const frames = await trace.evaluate((stop) => stop());
    await trace.dispose();
    assert.ok(
      frames.includes("A/") && !frames.some((f) => f.includes("B/") || f.includes("Refreshing")),
      frames.join(", "),
    );
    assert.equal(await status.textContent(), "Report updated.");
    await speed("850 ms");
    const color = await refresh.evaluate((el) => getComputedStyle(el).backgroundColor);
    await refresh.press("Enter");
    assert.equal(await refresh.getAttribute("aria-busy"), "true");
    assert.equal(await refresh.getAttribute("aria-disabled"), "true");
    await page.keyboard.press("Enter");
    await status.filter({ hasText: "Refreshing the report" }).waitFor();
    assert.equal(await refresh.evaluate((el) => getComputedStyle(el).backgroundColor), color);
    assert.equal(await fixture.locator(".ut-skeleton[inert][aria-hidden=true]").count(), 2);
    assert.ok(await retained.isVisible());
    assert.equal(await fixture.locator(".performance-reports").getAttribute("aria-busy"), "true");
    assert.deepEqual(await geometry(), initial);
    await retained.filter({ hasText: "Report 3" }).waitFor();
    assert.ok(await refresh.evaluate((el) => document.activeElement === el));
    assert.equal(await refresh.getAttribute("aria-busy"), null);
    await speed("80 ms");
    await fixture.getByRole("checkbox").click();
    await refresh.press("Enter");
    await status.filter({ hasText: "Refresh failed" }).waitFor();
    assert.match(await retained.innerText(), /Report 3/);
    await fixture.getByRole("button", { name: "Retry" }).press("Enter");
    await retained.filter({ hasText: "Report 4" }).waitFor();
    await speed("4.5 s");
    await refresh.press("Enter");
    await status.filter({ hasText: "Still refreshing" }).waitFor();
    await fixture.getByRole("button", { name: "Cancel" }).press("Enter");
    await status.filter({ hasText: "Refresh canceled" }).waitFor();
    await page.waitForTimeout(1600);
    assert.match(await status.innerText(), /canceled/);
    assert.match(await retained.innerText(), /Report 4/);
    assert.deepEqual(await geometry(), initial);
    assert.equal(await page.locator(".ut-toast").count(), 0);
    console.log(`[performance] ${width}px fast, retained, slow, cancel, retry, keyboard and layout`);
  }
}
