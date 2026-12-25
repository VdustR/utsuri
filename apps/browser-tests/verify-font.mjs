import assert from "node:assert/strict";

const trace = () => {
  window.heights = [];
  const sample = () => {
    const heading = document.querySelector("h1");
    const next = heading?.nextElementSibling;
    const visible = heading && getComputedStyle(heading).visibility === "visible";
    if (next && visible && heights.at(-1) !== heading.offsetHeight) heights.push(heading.offsetHeight);
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
};
const embedded = () =>
  [...document.fonts]
    .filter(
      (face) => /Signature|Mincho/.test(face.family) && !face.unicodeRange.toUpperCase().includes("U+5149"),
    )
    .map((face) => face.status);
const boxes = () =>
  [...document.querySelectorAll("main :is(h1, h2, h3, p)")].map((el) => {
    const { top, height } = el.getBoundingClientRect();
    return [el.textContent.trim().slice(0, 40), Math.round(top), Math.round(height)];
  });

export async function verifyFont(browser, url) {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const requests = [];
    page.on("request", (request) => {
      if (request.resourceType() === "font" && !request.url().startsWith("data:"))
        requests.push(request.url());
    });
    await page.addInitScript(trace);
    for (const path of ["", "why-utsuri/", ""]) {
      await page.goto(url + path);
      await page.waitForFunction(() => window.heights.length > 0);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const heights = await page.evaluate(() => window.heights);
      assert.equal(heights.length, 1, `${path || "home"} title changed height at ${width}px: ${heights}`);
      assert.deepEqual(await page.evaluate(embedded), ["loaded", "loaded"]);
    }
    assert.deepEqual(requests, [], "Latin headings need no font request");
    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, reducedMotion: "reduce" });
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route("**/shippori-mincho-han-700*.woff2", async (route) => {
    await held;
    await route.continue();
  });
  const requested = page.waitForRequest(/shippori-mincho-han-700/);
  await page.goto(url + "foundations/", { waitUntil: "domcontentloaded" });
  await requested;
  const before = await page.evaluate(boxes);
  release();
  await page.waitForFunction(() => [...document.fonts].every((face) => face.status === "loaded"));
  assert.deepEqual(await page.evaluate(boxes), before, "Chinese headings move when their font arrives");
  await page.unrouteAll();

  await page.route("**/*.css", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replaceAll(
      /data:font\/woff2;base64,[\w+/=]+/g,
      "data:font/woff2;base64,AAAA",
    );
    await route.fulfill({ response, body });
  });
  await page.goto(url);
  await page.waitForFunction(() => [...document.fonts].some((face) => face.status === "error"));
  const fallback = await page.evaluate(() => ({
    height: document.querySelector("h1").offsetHeight,
    state: document.documentElement.dataset.fonts ?? null,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  assert.equal(fallback.state, null, "A decoding error shows the page at once");
  assert(fallback.height > 0 && fallback.overflow <= 0, "Titles use a system font when the download fails");
  await page.close();

  for (const late of [false, true]) await verifyDelay(browser, url, late);
}

async function verifyDelay(browser, url, late) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.addInitScript(trace);
  await page.addInitScript(() => {
    window.states = [];
    new MutationObserver(() => {
      const state = document.documentElement.dataset.fonts ?? "ready";
      states.push([state, performance.now()]);
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-fonts"] });
  });
  await page.route("**/*.css", async (route) => {
    const response = await route.fetch();
    let index = 0;
    const body = (await response.text()).replaceAll(
      /data:font\/woff2;base64,([\w+/=]+)/g,
      (_, data) => `/held-${index++}.woff2?${encodeURIComponent(data)}`,
    );
    // The next page must load the original stylesheet, not this one from the browser cache.
    await route.fulfill({ response, body, headers: { ...response.headers(), "cache-control": "no-store" } });
  });
  await page.route("**/held-*", async (route) => {
    await held;
    const data = decodeURIComponent(route.request().url().split("?")[1]);
    await route.fulfill({ body: Buffer.from(data, "base64"), contentType: "font/woff2" });
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.fonts === "fallback", null, {
    timeout: 5000,
  });
  const states = await page.evaluate(() => window.states);
  const [pending, fallback] = states.slice(-2);
  assert.deepEqual([pending[0], fallback[0]], ["pending", "fallback"]);
  assert(fallback[1] - pending[1] < 1500, `Page stayed hidden for ${fallback[1] - pending[1]} ms`);
  await page.waitForFunction(() => window.heights.length > 0);
  const family = await page.locator("h1").evaluate((el) => getComputedStyle(el).fontFamily);
  assert(!family.includes("Shippori"), "A stalled font must not leave headings invisible");

  if (late) {
    const before = await page.evaluate(boxes);
    release();
    await page.waitForLoadState("load");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    assert.deepEqual(await page.evaluate(boxes), before, "A late font moves visible content");
    assert.equal(await page.evaluate(() => window.heights.length), 1);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.fonts), "fallback");
  }
  await page.getByRole("link", { name: "Get started", exact: true }).click();
  assert.equal(new URL(page.url()).hash, "#get-started");

  if (late) {
    await page.unrouteAll();
    await page.goto(url + "why-utsuri/");
    await page.waitForFunction(() => !document.documentElement.dataset.fonts);
    assert((await page.locator("h1").evaluate((el) => getComputedStyle(el).fontFamily)).includes("Shippori"));
    assert.deepEqual(await page.evaluate(embedded), ["loaded", "loaded"]);
  } else {
    release();
  }
  await page.close();
}
