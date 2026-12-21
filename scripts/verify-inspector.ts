import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import {
  type ThemeSource,
  hexToRgb,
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
  await editor
    .locator("input[type=file]")
    .setInputFiles({ name: "Neutral.itermcolors", mimeType: "application/xml", buffer: Buffer.from(xml) });
  await inspector.getByText(/Neutral ·/).waitFor();
  const saved = () => page.evaluate(() => localStorage.getItem("utsuri-preferences"));
  const original = await saved();
  assert.ok(original);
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
  assert.equal(await inspector.locator("details").count(), 14);
  const download = page.waitForEvent("download");
  await inspector.getByRole("button", { name: /Export report/ }).click();
  const report = await Bun.file(await (await download).path()).json();
  assert.equal(report.level, "AA");
  assert.equal(report.rows.length, 14);
  assert.equal(report.rows[0].background, "#777777");
  assert.equal(report.rows[0].suggestion.background, "#777777");
  assert.equal(await saved(), original);
  const palette = page.waitForEvent("download");
  await editor.getByRole("button", { name: "Export .itermcolors" }).click();
  assert.deepEqual(
    parseItermColors(await Bun.file(await (await palette).path()).text()).swatches,
    parseItermColors(xml).swatches,
  );
  await editor.getByRole("button", { name: "Reset Defaults" }).click();
  await inspector.getByText(/Neutral ·/).waitFor({ state: "hidden" });
}
