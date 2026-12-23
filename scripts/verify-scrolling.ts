import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

async function openFixture(page: Page, base: string) {
  await page.goto(base + "/fixtures/scrolling");
  await page
    .locator('astro-island[component-export="ScrollingFixture"]:not([ssr])')
    .waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready);
  const region = (name: string) => page.getByRole("region", { name, exact: true });
  return { list: region("List"), panel: region("Panel"), outer: region("Page") };
}

async function verifyGlassCorners(page: Page, list: Locator) {
  const probe = await page.addStyleTag({
    content: `
    .ut-scroll-area:has(> [aria-label="List"]) { border-radius: 24px 0 24px 0; }
    .ut-scroll-area:has(> [aria-label="List"]) .ut-scroll-thumb { visibility: hidden; }
    [aria-label="List"] > .ut-scroll-content { min-width: 150% !important; }
    [aria-label="List"]::before, [aria-label="List"]::after { background: magenta !important; }
  `,
  });
  try {
    await list.evaluate(async (el) => {
      el.scrollTo({ top: 128, left: 96, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const sample = async () => {
      const png = await list.screenshot({ scale: "css" });
      return page.evaluate(async (data) => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const canvas = document.createElement("canvas");
        const w = (canvas.width = image.width);
        const h = (canvas.height = image.height);
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const tinted = (x: number, y: number) => {
          const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
          return Math.min(r!, b!) - g! > 80;
        };
        return [
          tinted(2, 2),
          tinted(w - 3, h - 3),
          tinted(w - 3, 2),
          tinted(2, h - 3),
          tinted(w / 2, 2),
          tinted(w / 2, h - 3),
          tinted(2, h / 2),
          tinted(w - 3, h / 2),
        ];
      }, png.toString("base64"));
    };
    const radii = await list.evaluate((el) =>
      ["::before", "::after"].map((side) => getComputedStyle(el, side).borderRadius),
    );
    assert.deepEqual(radii, ["24px 0px", "24px 0px"]);
    assert.deepEqual(
      await sample(),
      [false, false, true, true, true, true, true, true],
      "Glass must follow each corner and cover all four edges",
    );
    const broken = await page.addStyleTag({
      content: '[aria-label="List"] { border-radius: 0 !important; }',
    });
    try {
      assert.deepEqual(
        (await sample()).slice(0, 2),
        [true, true],
        "Detect rectangular glass leaking past rounded corners",
      );
    } finally {
      await broken.evaluate((el) => el.parentNode?.removeChild(el));
    }
  } finally {
    await probe.evaluate((el) => el.parentNode?.removeChild(el));
    await list.evaluate((el) => el.scrollTo({ top: 0, left: 0, behavior: "instant" }));
  }
}

async function verifyNestedHeadings(page: Page) {
  const panes = page.locator("#sticky .ut-sidebar-pane");
  assert.equal(await panes.count(), 3);
  const offsets = () => panes.evaluateAll((nodes) => nodes.map((node) => node.scrollTop));
  for (const index of [0, 1, 2]) {
    const pane = panes.nth(index);
    const toolbar = pane.locator("..").locator("strong");
    const initial = await toolbar.evaluate((el) => el.getBoundingClientRect().top);
    await pane.evaluate((el) => {
      el.scrollTop = 120;
    });
    const sample = await pane.evaluate(async (el) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const title = el.querySelector(".ut-nav-heading")!;
      const child = el.querySelector("summary");
      const header = el.querySelector(".ut-scroll-header");
      const top =
        header?.getBoundingClientRect().bottom ??
        el.getBoundingClientRect().top + parseFloat(getComputedStyle(el, "::before").height);
      const rect = title.getBoundingClientRect();
      return {
        gap: rect.top - top,
        covered: document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) !== title,
        childPinned: child && getComputedStyle(child).position === "sticky",
        backdrop: getComputedStyle(title).backdropFilter,
      };
    });
    assert.ok(Math.abs(sample.gap) < 1 && !sample.covered && !sample.childPinned, JSON.stringify(sample));
    assert.equal(sample.backdrop, "none");
    assert.equal(await toolbar.evaluate((el) => el.getBoundingClientRect().top), initial);
    assert.deepEqual(
      await offsets(),
      [0, 1, 2].map((i) => (i === index ? 120 : 0)),
    );
    await pane.evaluate((el) => {
      el.scrollTop = 0;
    });
  }
}

export async function verifyWrappedEdges(page: Page, base: string) {
  await page.goto(base + "/resilience");
  await page.evaluate(() => document.fonts.ready);
  const frame = page.locator(".ut-scroll-frame").filter({ hasText: "The center stays clear" });
  const view = frame.locator(".ut-scroll-y");
  await frame.evaluate((el) => (el.style.width = "360px"));
  await view.evaluate((el) => {
    for (const row of el.querySelectorAll("p")) {
      row.style.background = "repeating-linear-gradient(90deg, black 0 2px, white 2px 4px)";
      row.style.color = "transparent";
      row.style.minHeight = "48px";
    }
    el.scrollTop = 72;
  });
  const capture = async () => {
    const png = await view.screenshot({ scale: "css" });
    return view.evaluate(async (el, data) => {
      const image = new Image();
      image.src = "data:image/png;base64," + data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      const contrast = (y: number) => {
        const pixels = ctx.getImageData(el.clientWidth / 2, y, 12, 1).data;
        const red = Array.from(pixels).filter((_, i) => i % 4 === 0);
        return Math.max(...red) - Math.min(...red);
      };
      return [false, true].map((bottom) =>
        [1, 6, 12, 18, 32].map((d) => contrast(bottom ? el.clientHeight - d - 1 : d)),
      );
    }, png.toString("base64"));
  };
  const blurred = await capture();
  await view.evaluate((el) => el.style.setProperty("--ut-scroll-blur", "0px"));
  const tinted = await capture();
  for (const [i, samples] of blurred.entries()) {
    assert.ok(
      samples.every((value, j) => !j || value > samples[j - 1]!) &&
        samples.at(-1)! > 240 &&
        samples[0]! < tinted[i]![0]!,
      `Expected progressive blur at ${i ? "bottom" : "top"}: ${JSON.stringify({ blurred, tinted })}`,
    );
  }
  const bounds = await view.evaluate((el) => {
    const overlay = getComputedStyle(el, "::before");
    return [parseFloat(overlay.width) - el.clientWidth, parseFloat(overlay.height) - el.clientHeight];
  });
  assert.ok(
    bounds.every((delta) => Math.abs(delta) <= 1),
    "The mask must fit inside the native tracks",
  );
}

export async function verifyScrolling(page: Page, base: string) {
  await page.setViewportSize({ width: 532, height: 780 });
  await verifyWrappedEdges(page, base);
  await page.goto(base + "/components/table");
  const code = page.locator(".ut-code-body").last();
  await code.scrollIntoViewIfNeeded();
  await code.locator("pre.shiki").waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const offset of [0, 0.5, 1]) {
    const view = await code.evaluate((port, fraction) => {
      const pre = port.querySelector("pre")!;
      const max = port.scrollWidth - port.clientWidth;
      port.scrollLeft = max * fraction;
      const ink = document.createRange();
      ink.selectNodeContents(pre.querySelector("code")!);
      const right = ink.getBoundingClientRect().right;
      return {
        max,
        x: port.scrollLeft,
        innerMask: getComputedStyle(pre).maskImage,
        outerMask: getComputedStyle(port).maskImage,
        rightInset: port.getBoundingClientRect().right - right,
      };
    }, offset);
    assert(view.max > 100);
    assert(Math.abs(view.x - offset * view.max) <= 1);
    assert.equal(view.innerMask, "none", "A nested mask cuts off highlighted code inside the viewport");
    assert.notEqual(view.outerMask, "none");
    if (offset === 1) assert(view.rightInset >= 13 && view.rightInset <= 20);
  }
  await page.setViewportSize({ width: 1150, height: 780 });
  const { list, panel, outer } = await openFixture(page, base);
  await verifyGlassCorners(page, list);
  const offsets = () => Promise.all([list, panel, outer].map((el) => el.evaluate((node) => node.scrollTop)));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const wheel = async (dy: number, owner: number | null) => {
    const before = await offsets();
    const doc = await page.evaluate(() => scrollY);
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 29);
    await page.mouse.wheel(0, dy);
    await page.waitForTimeout(240);
    const after = await offsets();
    const moved = after.map((value, i) => Math.sign(value - before[i]!));
    assert.deepEqual(
      moved,
      before.map((_, i) => (i === owner ? Math.sign(dy) : 0)),
      JSON.stringify({ before, after, dy, owner }),
    );
    assert.equal(await page.evaluate(() => scrollY), doc);
  };
  for (const mode of ["A", "B", "C"]) {
    await page.getByRole("radio", { name: new RegExp("^" + mode + " ·") }).click();
    await wheel(45, 0);
    await button("List end").click();
    await wheel(45, mode === "A" ? null : 1);
    await button("Panel end").click();
    await wheel(45, mode === "B" ? 2 : null);
    await button("Reset").click();
    await panel.evaluate((el) => {
      el.scrollTop = 65;
    });
    await wheel(-35, mode === "A" ? null : 1);
  }
  await button("Reset").click();
  await list.press("ArrowDown");
  await page.waitForFunction(() => document.querySelector('[aria-label="List"]')!.scrollTop > 0);
  assert.deepEqual((await offsets()).slice(1), [0, 0]);
  await button("Reset").click();
  await list.locator("li:not(:first-child)").evaluateAll((nodes) => nodes.forEach((node) => node.remove()));
  assert.equal(await list.evaluate((el) => el.scrollHeight - el.clientHeight), 0);
  await wheel(40, 1);
  await page.locator("#sticky").scrollIntoViewIfNeeded();
  await verifyNestedHeadings(page);
  await page.goto(base + "/components/virtual-list");
  const log = page.locator("[data-vlist-tier1] .ut-scroll-y");
  await log.waitFor();
  await log.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await log.press("PageDown");
  await page.waitForFunction(() => document.querySelector("[data-vlist-tier1] .ut-scroll-y")!.scrollTop > 0);
  const horizontal = page.locator(".ut-scroll-frame > .ut-scroll-x").first();
  for (const port of [log, horizontal]) {
    await port.evaluate((el) => {
      el.scrollIntoView({ block: "center", behavior: "instant" });
      el.scrollTop = el.scrollHeight;
    });
    await port.hover();
    const y = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 75);
    await page.waitForFunction((y) => scrollY > y, y);
  }
  await page.goto(base + "/templates/team-chat");
  const feed = page.locator(".ut-sidebar-shell section").first();
  await feed.evaluate((el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    el.scrollTop = el.scrollHeight;
  });
  await feed.hover();
  const room = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY);
  assert.ok(room > 0, "The page must have room to scroll behind chat");
  await page.mouse.wheel(0, 75);
  await page.waitForTimeout(240);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY),
    room,
  );
  console.log("[scrolling] Virtual list, sideways strip and independent chat");
  console.log("[scrolling] Three nested regions, both directions, keyboard and short content");
}

export async function verifyTouchBoundary(page: Page, base: string) {
  const { list, panel, outer } = await openFixture(page, base);
  await page.getByRole("button", { name: "List end" }).tap();
  await list.scrollIntoViewIfNeeded();
  const box = (await list.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const y = box.y + box.height - 24;
  const x = box.x + box.width / 2;
  const doc = await page.evaluate(() => scrollY);
  try {
    for (const dy of [0, 15, 30, 50, 75, 90]) {
      await session.send("Input.dispatchTouchEvent", {
        type: dy ? "touchMove" : "touchStart",
        touchPoints: [{ x, y: y - dy }],
      });
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForFunction(() => document.querySelector('[aria-label="Panel"]')!.scrollTop > 0);
    await page.waitForTimeout(350);
    assert.ok(await panel.evaluate((el) => el.scrollTop > 0));
    assert.equal(await outer.evaluate((el) => el.scrollTop), 0);
    assert.equal(await page.evaluate(() => scrollY), doc);
  } finally {
    await session.detach();
  }
  console.log("[scrolling] Touch hands the list to its panel without moving the page");
}
