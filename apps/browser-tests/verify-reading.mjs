import assert from "node:assert/strict";

export async function verifyReading(browser, url) {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    for (const path of ["", "overview/", "why-utsuri/", "foundations/"]) {
      assert((await page.goto(url + path)).ok());
      const layout = await page.evaluate(() => {
        const px = (el, property) => parseFloat(getComputedStyle(el)[property]);
        const leading = (el) => px(el, "lineHeight") / px(el, "fontSize");
        const probe = document.body.appendChild(document.createElement("span"));
        probe.style.fontFamily = "var(--ut-font-mono)";
        const mono = getComputedStyle(probe).fontFamily;
        probe.remove();
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          titles: [...document.querySelectorAll(".site-main :is(h1, h2, h3)")]
            .filter((el) => el.offsetWidth && leading(el) > 1.45)
            .map((el) => el.textContent.trim() + " " + leading(el)),
          code: [...document.querySelectorAll(".site-main :is(p, li, h3) code")]
            .filter((el) => getComputedStyle(el).fontFamily !== mono || px(el, "fontSize") < 11.99)
            .map((el) => el.textContent),
        };
      });
      assert(layout.overflow <= 0, `${path || "home"} overflows ${width}px by ${layout.overflow}`);
      assert.deepEqual(layout.titles, [], path + " title leading");
      assert.deepEqual(layout.code, [], path + " code font");
    }
    await page.goto(url + "why-utsuri/");
    const lefts = await page
      .locator(".convictions > article")
      .evaluateAll((items) => items.map((el) => Math.round(el.getBoundingClientRect().left)));
    assert.equal(lefts.length, 6);
    assert.equal(new Set(lefts).size, width === 1280 ? 2 : 1);

    await page.goto(url + "components/otp-field/");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const cells = page
      .locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])')
      .getByRole("group", { name: "Sample verification code", exact: true })
      .getByRole("textbox");
    const [first, second] = [await cells.nth(0).boundingBox(), await cells.nth(1).boundingBox()];
    assert(first.x < second.x, "OTP digits keep their order in RTL");
    await page.close();
  }
}
