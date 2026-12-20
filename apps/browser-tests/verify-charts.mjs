import assert from "node:assert/strict";

export async function verifyCharts(page, base) {
  await page.goto(new URL("charts.html", base).href, { waitUntil: "networkidle" });
  const root = page.locator("#charts");
  {
    await root.locator("svg.ts-chart").nth(12).waitFor();
    assert.equal(await root.locator("svg.ts-chart").count(), 13);
    for (const plot of ["line", "stems"]) {
      await root.locator(`[data-direct="${plot}"] canvas.ut-optics-slot`).waitFor({ state: "attached" });
    }
  }

  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() =>
      [...document.querySelectorAll("svg.ts-chart")].every(
        (svg) => Math.abs(svg.viewBox.baseVal.width - svg.clientWidth) < 2,
      ),
    );
    assert.equal(await root.evaluate((el) => el.scrollWidth - el.clientWidth), 0);
    assert.equal(await root.locator("svg.ts-chart").count(), 13);
  }

  {
    await root.getByRole("img", { name: "Sankey flow chart" }).hover();
    await root.getByText("TYO → SJC: 44", { exact: true }).waitFor();
    const button = (name) => root.getByRole("button", { name, exact: true });
    for (const [kind, first, next] of [
      ["line", "T0 · p95 10 ms · p50 4 ms", "T1 · p95 11 ms · p50 —"],
      ["stems", "TYO: 88%", "SJC: 44%"],
    ]) {
      const plot = root.locator(`[data-direct="${kind}"]`);
      const svg = plot.locator("svg.ts-chart");
      await plot.scrollIntoViewIfNeeded();
      await page.mouse.move(1, 1);
      await svg.focus();
      await root.getByText(first, { exact: true }).waitFor();
      await svg.press("ArrowRight");
      await root.getByText(next, { exact: true }).waitFor();
      await svg.press("ArrowLeft");
      await root.getByText(first, { exact: true }).waitFor();
    }
    await button("p95").click();
    await root.getByText("p50 MA(5)", { exact: true }).waitFor();
    await button("p50").click();
    await root.locator(".ut-chart-empty").waitFor();
    assert.equal(await root.locator('[data-direct="line"] svg').count(), 0);
    await button("p95").click();
    await button("p50").click();
    await root.locator('[data-direct="line"] svg.ts-chart').waitFor();
    await button("16pts").click();
    await button("250ms").click();
    await root.getByRole("button", { name: /^Jump to Live/ }).click();
    await button("Pause").waitFor();
    await page.mouse.move(1, 1);
    await page.waitForFunction(
      (el) => Number(el.querySelector(".ut-chart-readout").textContent.match(/^T(\d+)/)?.[1]) > 39,
      await root.elementHandle(),
    );
    await button("Pause").click();
    await button("Resume").waitFor();
  }
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === "webgl2" ? null : getContext.call(this, kind, ...args);
    };
  });
  await page.reload({ waitUntil: "networkidle" });
  {
    assert.equal(await root.locator("canvas.ut-optics-slot").count(), 0);
    const plot = root.locator('[data-direct="line"]');
    await plot.hover();
    await page.waitForFunction(
      (el) => {
        const label = el.parentElement.querySelector(".ut-chart-readout").textContent;
        return /^T\d+ · p95/.test(label) && !label.startsWith("T39 ");
      },
      await plot.elementHandle(),
    );
    await root.getByRole("button", { name: "p95", exact: true }).click();
    await root.getByText("p50 MA(5)", { exact: true }).waitFor();
  }
  console.log(
    "PASS [charts] 13 React plots, responsive labels, keyboard, legends, live updates and fallback",
  );
}
