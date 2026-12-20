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
  assert.deepEqual(errors, []);
  console.log(name, "passed", url);
} finally {
  await browser.close();
  server?.stop(true);
}
