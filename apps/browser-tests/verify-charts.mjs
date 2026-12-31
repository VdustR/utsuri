import assert from "node:assert/strict";

export async function verifyCharts(page, base) {
  await page.goto(new URL("charts.html", base).href, { waitUntil: "networkidle" });
  const root = page.locator("#charts");
  {
    await root.locator("svg.ts-chart").nth(13).waitFor();
    assert.equal(await root.locator("svg.ts-chart").count(), 14);
    for (const plot of ["line", "stems"]) {
      await root.locator(`[data-direct="${plot}"] canvas.ut-optics-slot`).waitFor({ state: "attached" });
    }
    const barSurface = root.locator('.ut-chart-surface:has(svg[aria-label="Bar chart"])');
    assert.equal(await barSurface.getAttribute("data-direct"), null);
    const barWidths = await barSurface
      .locator('rect[data-ts-key^="bar-y-"]')
      .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute("width"))));
    assert.equal(barWidths.length, 3);
    assert(
      barWidths.every((w) => w > 3),
      `Expected filled default bars, got widths: ${barWidths}`,
    );

    const stemWidths = await root
      .locator('[data-direct="stems"] rect[data-ts-key^="bar-y-"]')
      .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute("width"))));
    assert.equal(stemWidths.length, 3);
    assert(
      stemWidths.every((w) => w > 0 && w <= 3),
      `Expected narrow opt-in stems, got widths: ${stemWidths}`,
    );
  }

  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() =>
      [...document.querySelectorAll("svg.ts-chart")].every(
        (svg) => Math.abs(svg.viewBox.baseVal.width - svg.clientWidth) < 2,
      ),
    );
    assert.equal(await root.evaluate((el) => el.scrollWidth - el.clientWidth), 0);
    assert.equal(await root.locator("svg.ts-chart").count(), 14);
  }

  {
    await root.getByRole("img", { name: "Sankey flow chart" }).hover();
    await root.getByText("TYO → SJC: 44", { exact: true }).waitFor();
    const button = (name) => root.getByRole("button", { name, exact: true });
    for (const [selector, first, next] of [
      ['[data-direct="line"]', "T0 · p95 10 ms · p50 4 ms", "T1 · p95 11 ms · p50 —"],
      ['.ut-chart-surface:has(svg[aria-label="Bar chart"])', "TYO: 88%", "SJC: 44%"],
      ['[data-direct="stems"]', "TYO: 88%", "SJC: 44%"],
    ]) {
      const plot = root.locator(selector);
      const readout = plot.locator("..").locator(".ut-chart-readout");
      const svg = plot.locator("svg.ts-chart");
      await plot.scrollIntoViewIfNeeded();
      await page.mouse.move(1, 1);
      await svg.focus();
      await readout.filter({ hasText: first }).waitFor();
      await svg.press("ArrowRight");
      await readout.filter({ hasText: next }).waitFor();
      await svg.press("ArrowLeft");
      await readout.filter({ hasText: first }).waitFor();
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
    await root.getByRole("button", { name: /^(?:Resume|Jump to Live)/ }).waitFor();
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
    "PASS [charts] 14 React plots, responsive labels, keyboard, legends, live updates and fallback",
  );
}
