import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import {
  type ThemeSource,
  hexToRgb,
  rgbToHex,
  PRESETS,
  serializeItermColors,
  parseItermColors,
} from "../packages/utsuri/src/tokens/index";

export async function verifyInspector(page: Page, base: string) {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(base + "/tokens/", { waitUntil: "networkidle" });
  const inspector = page.getByRole("region", { name: "Accessibility Inspector" });
  const gray: ThemeSource = structuredClone(PRESETS["gruvbox-dark"]);
  for (const key of Object.keys(gray.swatches) as (keyof typeof gray.swatches)[])
    gray.swatches[key] = hexToRgb("#777777")!;
  const xml = serializeItermColors(gray);
  const editor = page.locator('astro-island[component-export="ThemeEditorBody"]:not([ssr])');
  const reset = editor.getByRole("button", { name: "Reset Defaults" });
  assert.equal(await reset.getAttribute("data-low-contrast"), null);
  await editor
    .locator("input[type=file]")
    .setInputFiles({ name: "Neutral.itermcolors", mimeType: "application/xml", buffer: Buffer.from(xml) });
  await inspector.getByText(/Neutral ·/).waitFor();
  const saved = () => page.evaluate(() => localStorage.getItem("utsuri-preferences"));
  const original = await saved();
  assert.ok(original);
  const fidelity = inspector.locator("summary").filter({ hasText: "Theme fidelity" });
  await fidelity.click();
  await inspector.getByText("Adjusted for text contrast on surfaces.").first().waitFor();
  assert.ok(await inspector.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await fidelity.click();
  const summary = inspector.locator("summary").filter({ hasText: "Body on canvas" });
  await summary.focus();
  await page.keyboard.press("Enter");
  await inspector
    .getByText(/Text alone cannot/)
    .first()
    .waitFor();
  assert.ok(await inspector.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.ok(await inspector.getByText("Fill #777777", { exact: false }).first().isVisible());
  await page.keyboard.press("Enter");
  assert.equal(await inspector.locator("details[open]").count(), 0);
  await inspector.getByRole("radio", { name: "AA", exact: true }).check();
  await summary.click();
  await inspector.getByText("Adjust text only.").first().waitFor();
  await inspector.getByRole("checkbox").check();
  assert.equal(await inspector.locator("details").count(), 15);
  const download = page.waitForEvent("download");
  await inspector.getByRole("button", { name: /Export report/ }).click();
  const report = await Bun.file(await (await download).path()).json();
  assert.equal(report.level, "AA");
  assert.equal(report.palette.length, 11);
  assert.equal(report.palette[1].input, "#777777");
  assert.notEqual(report.palette[1].output, "#777777");
  assert.ok(!JSON.stringify(report).includes("<plist"));
  assert.equal(report.rows.length, 14);
  assert.equal(report.rows[0].background, "#777777");
  assert.equal(report.rows[0].suggestion.background, "#777777");
  assert.equal(await saved(), original);
  const palette = page.waitForEvent("download");
  await editor.getByRole("button", { name: "Export .itermcolors" }).click();
  assert.equal(await Bun.file(await (await palette).path()).text(), xml);
  await editor.getByRole("textbox", { name: "Accent hex" }).fill("#ff9492");
  await inspector.getByText(/Neutral \(Custom\) ·/).waitFor();
  const edited = page.waitForEvent("download");
  await editor.getByRole("button", { name: "Export .itermcolors" }).click();
  const exported = parseItermColors(await Bun.file(await (await edited).path()).text());
  assert.equal(rgbToHex(exported.swatches.accent), "#ff9492");
  assert.equal(rgbToHex(exported.swatches.link), "#777777");
  await reset.click();
  await inspector.getByText(/Neutral/).waitFor({ state: "hidden" });
  assert.equal(await reset.getAttribute("data-low-contrast"), null);
  await verifyPreview(page);
  for (const slug of ["avatar", "switch", "color-picker", "charts"]) {
    await page.goto(base + "/components/" + slug + "/#inspect", { waitUntil: "networkidle" });
    const panel = page.locator("#inspect");
    await panel.getByRole("button", { name: "Recheck preview" }).click();
    await panel.getByRole("radio", { name: "AA", exact: true }).check();
    const readings = panel.locator(".inspection-reading");
    await readings.first().waitFor();
    if (slug === "charts") {
      const labels = page.locator("[data-label-backdrop] .ts-chart__text text");
      await labels.first().waitFor();
      assert.ok(
        await labels.evaluateAll((nodes) =>
          nodes.every(
            (el) =>
              getComputedStyle(el).stroke !== "none" && getComputedStyle(el).paintOrder.startsWith("stroke"),
          ),
        ),
      );
      await panel
        .getByText(/Check the label stroke/)
        .first()
        .waitFor();
      await panel
        .getByText(/Chart ·/)
        .first()
        .waitFor();
    } else {
      assert.equal(
        await readings
          .filter({ hasText: /Text ·/ })
          .filter({ hasText: "Below" })
          .count(),
        0,
        slug,
      );
      if (slug === "switch") {
        const thumbs = readings.filter({ hasText: "ut-switch-thumb" });
        assert.ok((await thumbs.count()) > 0);
        assert.equal(await thumbs.filter({ hasText: "Below" }).count(), 0);
        await panel.getByRole("button", { name: /Selected \([1-9]/ }).click();
        await panel
          .getByText(/ut-switch-thumb/)
          .first()
          .waitFor();
      }
    }
  }
}

async function verifyPreview(page: Page) {
  const directory = page.locator(".inspection-directory");
  await directory.locator("summary").click();
  await directory.getByRole("link", { name: "Button", exact: true }).click();
  const inspector = page.locator("#inspect");
  await inspector.locator(".inspection-reading").first().waitFor();
  const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])');
  const button = demo.locator("button:enabled").first();
  await page.keyboard.press("Tab");
  await button.focus();
  await inspector.getByRole("button", { name: /Focus \([1-9]/ }).waitFor();
  await button.hover();
  await inspector.getByRole("button", { name: /Hover \([1-9]/ }).waitFor();
  await page.mouse.down();
  try {
    await inspector.getByRole("button", { name: /Pressed \([1-9]/ }).waitFor();
  } finally {
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
  assert.ok(await inspector.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await demo.evaluate((root) => {
    const panel = document.createElement("div");
    panel.style.backgroundColor = "white";
    const label = document.createElement("span");
    label.className = "ut-test-sample";
    label.textContent = "Do not export sample text";
    label.style.cssText = "font:24px sans-serif;color:black;background:rgba(0,0,0,.5)";
    panel.append(label);
    const gradient = label.cloneNode(true) as HTMLElement;
    gradient.style.background = "linear-gradient(black, white)";
    panel.append(gradient);
    root.append(panel);
  });
  await inspector.getByRole("button", { name: "Recheck preview" }).click();
  await inspector
    .getByText(/Large text · ut-test-sample/)
    .first()
    .waitFor();
  await inspector.getByRole("radio", { name: "AA", exact: true }).check();
  const download = page.waitForEvent("download");
  await inspector.getByRole("button", { name: /Export all states/ }).click();
  const raw = await Bun.file(await (await download).path()).text();
  assert.ok(!raw.includes("Do not export"));
  const report = JSON.parse(raw);
  assert.equal(report.level, "AA");
  assert.ok(report.unobserved.includes("Pressed"));
  const samples = report.rows.filter((row: { part: string }) => row.part === "ut-test-sample");
  assert.equal(samples.length, 2);
  assert.equal(samples[0].minimum, 3);
  assert.equal(samples[0].colors.blended, true);
  assert.match(samples[0].colors.surface, /^#(7f7f7f|808080)$/);
  assert.equal(samples[1].outcome, "Manual");
  await inspector.locator("summary").click();
  await inspector.locator(".inspection-reading").first().waitFor({ state: "detached" });
}
