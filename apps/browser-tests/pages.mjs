import { verifyAuth } from "./verify-auth.mjs";
import { verifyFont } from "./verify-font.mjs";
import { verifyReading } from "./verify-reading.mjs";
import { verifyDialog } from "./verify-dialog.mjs";
import { verifyStatus } from "./verify-status.mjs";
import { verifyMenuScroll, verifyInlineSurfaces } from "./verify-menu-scroll.mjs";
import { verifyDocument } from "./verify-document.mjs";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright-core";
import { resolve } from "node:path";
import { statSync } from "node:fs";
const root = resolve(import.meta.dir, "../site/.pages");
const server = process.env.LIVE_URL
  ? null
  : Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const path = new URL(req.url).pathname;
        if (!path.startsWith("/utsuri/")) return new Response(null, { status: 404 });
        let file = resolve(root, "." + path.slice(7));
        if (file !== root && !file.startsWith(root + "/")) return new Response(null, { status: 404 });
        if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = resolve(file, "index.html");
        return new Response(Bun.file(file));
      },
    });
const url = process.env.LIVE_URL ?? "http://127.0.0.1:" + server.port + "/utsuri/";
const name = process.argv[2] ?? "chromium";
const browser = await { chromium, firefox, webkit }[name].launch(
  name === "chromium" ? { channel: "chrome" } : {},
);
try {
  await verifyFont(browser, url);
  await verifyReading(browser, url);
  await verifyDialog(browser, url);
  await verifyAuth(browser, url);
  await verifyStatus(browser, url);
  await verifyMenuScroll(browser, url);
  const surface = await browser.newPage();
  await surface.goto(url);
  await verifyInlineSurfaces(surface);
  await surface.close();
  await verifyDocument(browser, url);
  const html = await browser.newPage({ javaScriptEnabled: false });
  for (const [slug, role, labels] of [
    ["progress", "progressbar", ["Package Build", "Release Pipeline"]],
    ["meter", "meter", ["Disk usage"]],
    ["checkbox-group", "checkbox", ["Email", "Push", "Digest"]],
  ]) {
    assert((await html.goto(url + "components/" + slug + "/")).ok());
    for (const label of labels) {
      const control = html.getByRole(role, { name: label, exact: true });
      assert.equal(await control.count(), 1, slug + " needs a static accessible name for " + label);
    }
  }
  await html.close();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.url());
  });
  assert((await page.goto(url)).ok());
  await page.getByRole("link", { name: "Get started", exact: true }).click();
  assert.equal(new URL(page.url()).hash, "#get-started");
  assert(
    await page
      .locator("#get-started")
      .getByRole("heading", { name: "Run Utsuri locally", exact: true })
      .isVisible(),
  );
  assert.equal(
    await page.locator('meta[property="og:image"]').getAttribute("content"),
    "https://vdustr.github.io/utsuri/home.png",
  );
  assert((await page.request.get(url + "home.png")).ok());
  const proof = page.getByRole("region", { name: "Palette preview" });
  const accent = () =>
    proof
      .getByRole("button", { name: "Copy hex" })
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--ut-accent"));
  await page
    .locator('astro-island[component-export="PalettePreview"]:not([ssr])')
    .waitFor({ state: "attached" });
  const polarity = await page.locator("html").getAttribute("data-ut-polarity");
  const expectedInitial = polarity === "light" ? "Dawn" : "Gruvbox";
  await proof.getByRole("radio", { name: expectedInitial, checked: true }).waitFor();
  const initial = await accent();
  await proof.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("ArrowRight");
  const expectedNext = polarity === "light" ? "Gruvbox" : "Wave";
  await proof.getByRole("radio", { name: expectedNext, checked: true }).waitFor();
  assert.notEqual(await accent(), initial);
  await page.getByRole("link", { name: "Explore Components" }).click();
  await page.locator('main a[href="/utsuri/components/button"]').first().click();
  await page
    .locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])')
    .waitFor({ state: "attached" });
  const button = page.locator('astro-island[component-export="ComponentLiveDemo"] button:enabled').first();
  await button.hover();
  await button.click();
  assert(page.url().startsWith(url + "components/button"));
  await page.setViewportSize({ width: 375, height: 800 });
  await page.locator("footer a").last().scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".utsuri-snapshots/pages-" + name + ".png" });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 320, height: 740 });
  assert((await page.goto(url + "components/input/")).ok());
  const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])');
  const query = demo.getByRole("searchbox", { name: "Query documentation" });
  await query.fill("Checkbox");
  await query.press("Enter");
  const match = demo.getByRole("link", { name: "Checkbox", exact: true });
  await match.waitFor();
  assert.equal(await match.getAttribute("href"), "/utsuri/components/checkbox");
  await page.evaluate(() => document.fonts.ready);
  assert(
    await query.evaluate((input) => {
      const toolbar = input.closest("form").getBoundingClientRect();
      const rect = input.getBoundingClientRect();
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        rect.left >= toolbar.left &&
        rect.right <= toolbar.right
      );
    }),
    "The search field must fit its toolbar at 320px",
  );
  await query.fill("no-such-component-42");
  await demo.getByRole("button", { name: "Search", exact: true }).click();
  await demo.getByText("No matches. Try another term or scope.").waitFor();
  assert.equal(await match.count(), 0);
  assert((await page.goto(url + "components/otp-field/")).ok());
  const cells = demo
    .getByRole("group", { name: "Sample verification code", exact: true })
    .getByRole("textbox");
  await cells.first().click();
  await page.keyboard.type("12");
  for (const [lang, first, third] of [
    ["en-US", "1 of 6", "3 of 6"],
    ["zh-TW", "第 1 位，共 6 位", "第 3 位，共 6 位"],
    ["ja-JP", "全 6 桁中 1 桁目", "全 6 桁中 3 桁目"],
    ["de-DE", "1 von 6", "3 von 6"],
    ["ar-EG", "١ من ٦", "٣ من ٦"],
  ]) {
    await page.evaluate((tag) => {
      document.documentElement.lang = tag;
    }, lang);
    for (const [index, position] of [
      [0, first],
      [2, third],
    ]) {
      await cells
        .nth(index)
        .and(demo.getByRole("textbox", { name: "Sample verification code, " + position, exact: true }))
        .waitFor({ timeout: 4000 });
    }
    assert(await cells.nth(2).evaluate((el) => el === document.activeElement));
    assert.equal(await cells.first().inputValue(), "1");
    assert.equal(await cells.nth(1).inputValue(), "2");
  }
  assert.deepEqual(errors, []);
  console.log(name, "passed", url);
} finally {
  await browser.close();
  server?.stop(true);
}
