import assert from "node:assert/strict";

async function contrast(page, x, y) {
  const png = await page.screenshot({ clip: { x, y, width: 64, height: 48 } });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.drawImage(image, 0, 0);
    return [2, 24, 45].map((row) => {
      const reds = ctx.getImageData(0, row, 64, 1).data.filter((_, i) => i % 4 === 0);
      return Math.max(...reds) - Math.min(...reds);
    });
  }, png.toString("base64"));
}

export async function verifyDocument(browser, url) {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  try {
    await page.goto(url + "components/virtual-list/");
    const main = page.locator("main");
    const list = page.locator("[data-vlist-tier1] .ut-scroll-y").first();
    const listTop = await list.evaluate((el) => {
      el.scrollTop = 100;
      return scrollY;
    });
    assert.equal(await page.evaluate(() => scrollY), listTop);
    const supported = await page.evaluate(() => {
      return (
        CSS.supports(
          "(animation-timeline: scroll()) and (animation-range: 0px 24px) and (backdrop-filter: blur(1px)) and (mask-image: linear-gradient(black, transparent))",
        ) &&
        matchMedia(
          "(forced-colors: none) and (prefers-reduced-motion: no-preference) and (not (prefers-reduced-transparency: reduce))",
        ).matches
      );
    });
    if (supported) {
      assert.ok(
        await list.evaluate(
          (el) =>
            Number(getComputedStyle(el.closest("main > section")).zIndex) >
            Number(getComputedStyle(document.querySelector("main"), "::after").zIndex),
        ),
      );
    }
    await page.goto(url + "foundations/");
    await page.locator('main a[href="#input-intelligence"]').click();
    await page.waitForURL("**/#input-intelligence");
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector("#input-intelligence").getBoundingClientRect().top >=
          document.querySelector(".site-header").getBoundingClientRect().bottom - 1,
      ),
    );
    await page.evaluate(() => {
      document.activeElement.blur();
      const probe = document.createElement("div");
      probe.id = "edge-probe";
      probe.style.cssText =
        "position:fixed;inset-block:0;width:96px;background:repeating-linear-gradient(90deg,black 0 2px,white 2px 4px)";
      document.body.append(probe);
    });
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      for (const scheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: scheme });
        const x = await main.evaluate((el, rtl) => {
          document.documentElement.dir = rtl ? "rtl" : "ltr";
          const box = el.getBoundingClientRect();
          const x = Math.floor(box.left + box.width / 2);
          document.querySelector("#edge-probe").style.left = x - 16 + "px";
          return x;
        }, scheme === "dark");
        for (const fraction of [0, 0.5, 1]) {
          const header = await page.evaluate(async (f) => {
            scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * f, behavior: "instant" });
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            return Math.ceil(document.querySelector(".site-header").getBoundingClientRect().bottom);
          }, fraction);
          if (fraction === 0.5) {
            assert.equal(
              await page.evaluate((left) => document.elementFromPoint(left, innerHeight - 4)?.id, x),
              "edge-probe",
            );
          }
          const top = await contrast(page, x, header);
          const bottom = await contrast(page, x, 752);
          const check = (values, active) => {
            const [near, mid, far] = values;
            assert.ok(
              active ? near < mid && mid < far && near < 100 && far > 180 : near > 220,
              JSON.stringify({ width, scheme, fraction, top, bottom, supported }),
            );
          };
          check(top, supported && fraction > 0);
          check(bottom.reverse(), supported && fraction < 1);
          if (supported && fraction === 0.5) {
            const clear = await page.addStyleTag({
              content: "main::after { backdrop-filter: none !important }",
            });
            const sharp = await contrast(page, x, 752);
            await clear.evaluate((el) => el.remove());
            assert.ok(sharp[1] > bottom[1] + 10, "Tint alone cannot replace diffusion");
          }
        }
      }
    }
    await main.evaluate((el) => el.replaceChildren());
    await page.evaluate(() => scrollTo(0, 0));
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), 800);
    const depth = () => main.evaluate((el) => getComputedStyle(el, "::after").height);
    assert.ok(["auto", "0px"].includes(await depth()));
    await main.evaluate((el) => (el.style.minHeight = "200vh"));
    if (supported) {
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector("main"), "::after").height === "48px",
      );
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight - innerHeight - 16));
      await page.waitForFunction(
        () =>
          Math.abs(parseFloat(getComputedStyle(document.querySelector("main"), "::after").height) - 16) < 1,
      );
    }
    if (browser.browserType().name() === "chromium") {
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(await main.evaluate((el) => getComputedStyle(el, "::after").content), "none");
      await page.emulateMedia({ forcedColors: "none" });
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await main.evaluate((el) => getComputedStyle(el, "::after").content), "none");
  } finally {
    await page.close();
  }
}
