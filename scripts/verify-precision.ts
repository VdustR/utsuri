import assert from "node:assert/strict";
import type { Browser, Page } from "playwright-core";
import { ICON_NAMES, renderIconSvg } from "../packages/utsuri/src/icons/index";

export async function auditOpticalGeometry(page: Page) {
  return page.evaluate(() => {
    const failures = new Set<string>();
    let icons = 0;
    let frames = 0;
    const number = parseFloat;
    const floor = number(getComputedStyle(document.documentElement).fontSize) * 0.8;
    const demo = document.querySelector('astro-island[component-export="ComponentLiveDemo"]');
    const ink = document.createElement("span");
    ink.style.cssText = "position:absolute;color:var(--ut-text-subtle)";
    for (const el of demo?.querySelectorAll("*") ?? []) {
      if (!(el instanceof HTMLElement) || el.offsetHeight <= 2 || el.offsetWidth <= 2) continue;
      if (el.matches("input[placeholder], textarea[placeholder]")) {
        el.after(ink);
        const placeholder = getComputedStyle(el, "::placeholder");
        if (placeholder.color !== getComputedStyle(ink).color || placeholder.opacity !== "1")
          failures.add("Unexpected placeholder color or opacity on " + el.className);
        ink.remove();
      }
      if (![...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()))
        continue;
      const size = number(getComputedStyle(el).fontSize);
      if (size + 0.01 < floor) failures.add(`Small text on ${el.localName}.${el.className} at ${size}px`);
    }
    for (const glyph of document.querySelectorAll<SVGSVGElement>("svg.ut-icon")) {
      const style = getComputedStyle(glyph);
      const box = glyph.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      icons++;
      if (Math.abs(number(style.width) - number(style.height)) > 0.5)
        failures.add("Distorted glyph " + glyph.outerHTML.slice(0, 75));
      const parent = glyph.parentElement!;
      const owner = getComputedStyle(parent);
      if (
        owner.alignItems !== "center" ||
        !owner.display.includes("flex") ||
        !owner.flexDirection.startsWith("row") ||
        owner.flexWrap !== "nowrap" ||
        style.position === "absolute" ||
        style.transform !== "none" ||
        parent.getAnimations().some((a) => a.playState === "running")
      )
        continue;
      const frame = parent.getBoundingClientRect();
      const inset =
        number(owner.paddingTop) +
        number(owner.borderTopWidth) -
        number(owner.paddingBottom) -
        number(owner.borderBottomWidth);
      const delta = box.top + box.height / 2 - (frame.top + (frame.height + inset) / 2);
      if (Math.abs(delta) > 1) failures.add(`${parent.className} icon y offset ${delta.toFixed(2)}`);
    }
    for (const child of document.querySelectorAll<HTMLElement>(
      ".ut-segmented > .ut-segmented-indicator, .ut-color-picker-control > .ut-color-trigger-btn, .ut-concentric > :not(canvas):first-of-type",
    )) {
      if (!child.offsetWidth) continue;
      frames++;
      const frame = getComputedStyle(child.parentElement!);
      const inset = number(frame.paddingTop) + number(frame.borderTopWidth);
      const delta =
        number(frame.borderTopLeftRadius) - number(getComputedStyle(child).borderTopLeftRadius) - inset;
      if (Math.abs(delta) > 0.51)
        failures.add(`${child.parentElement!.className} concentric error ${delta.toFixed(2)}`);
    }
    return { icons, frames, failures: [...failures] };
  });
}

async function verifyDivider(page: Page, scale: number) {
  await page.evaluate(() => {
    const host = document.createElement("div");
    host.id = "precision-divider";
    host.style.cssText =
      "position:fixed;inset:0 auto auto 0;z-index:2147483647;width:40px;height:40px;background:white;--ut-border:black";
    for (const orientation of ["horizontal", "vertical"]) {
      const rule = document.createElement("div");
      rule.className = "ut-divider";
      rule.dataset.orientation = orientation;
      rule.style.cssText =
        orientation === "horizontal"
          ? "position:absolute;top:20px;left:0;margin:0"
          : "position:absolute;top:0;left:20px;height:100%;margin:0";
      host.append(rule);
    }
    document.body.append(host);
  });
  const png = await page.locator("#precision-divider").screenshot();
  const strokes = await page.evaluate(async (data) => {
    document.getElementById("precision-divider")!.remove();
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return [
      [2, 0, 1, image.height],
      [0, 2, image.width, 1],
    ].map(([x, y, w, h]) => {
      const pixels = ctx.getImageData(x!, y!, w!, h!).data;
      let coverage = 0;
      for (let i = 0; i < pixels.length; i += 4) coverage += 1 - pixels[i]! / 255;
      return coverage;
    });
  }, png.toString("base64"));
  for (const coverage of strokes)
    assert.ok(Math.abs(coverage - scale) <= 0.51, `Divider coverage ${coverage} at ${scale}x`);
}

export async function verifyPrecision(browser: Browser, base: string) {
  const sizes = ["sm", "md", "lg", 12, 23, 32] as const;
  const labels = sizes.map((size) => renderIconSvg("gear-six", { size }));
  const ink = ICON_NAMES.flatMap((name) =>
    (["regular", "bold", "fill", "duotone"] as const).map((weight) => renderIconSvg(name, { weight })),
  );
  const failures: string[] = [];
  for (const scale of [1, 1.25, 2]) {
    const page = await browser.newPage({ deviceScaleFactor: scale, viewport: { width: 1024, height: 840 } });
    try {
      await page.goto(base + "/fixtures/motion-direction");
      await page.locator("astro-island:not([ssr]) .motion-direction").waitFor();
      const canvas = page.locator(".motion-direction .ut-segmented > canvas").first();
      await canvas.scrollIntoViewIfNeeded();
      const settled = () =>
        page.waitForFunction(
          () => {
            const slot = document.querySelector<HTMLCanvasElement>(
              ".motion-direction .ut-segmented > canvas",
            )!;
            const rect = slot.getBoundingClientRect();
            return (
              rect.width > 0 &&
              Math.abs(slot.width - rect.width * devicePixelRatio) <= 1 &&
              Math.abs(slot.height - rect.height * devicePixelRatio) <= 1
            );
          },
          undefined,
          { timeout: 4000 },
        );
      await settled();
      const result = await page.evaluate(
        async ({ labels, ink }) => {
          const failures = new Set<string>();
          const host = document.createElement("div");
          host.style.cssText = "position:fixed;inset:0;overflow:hidden;visibility:hidden";
          document.body.append(host);
          for (const font of ["sans", "display", "mono"]) {
            for (const size of [13, 16, 24]) {
              for (const [index, icon] of labels.entries()) {
                const line = document.createElement("div");
                line.style.cssText = `font: ${size}px/1.5 var(--ut-font-${font})`;
                line.dataset.size = String([14, 16, 20, 12, 23, 32][index]);
                line.innerHTML = `Aa 設定 123 <i style="display:inline-block;height:1cap;width:1px"></i>${icon}`;
                host.append(line);
              }
            }
          }
          const atlas = document.createElement("div");
          atlas.innerHTML = ink.join("");
          host.append(atlas);
          void host.offsetHeight;
          await document.fonts.ready;
          if (
            host.querySelectorAll("i").length !== labels.length * 9 ||
            atlas.querySelectorAll("svg").length !== ink.length
          ) {
            throw new Error("Missing inline or atlas specimens");
          }
          let worst = 0;
          for (const line of host.querySelectorAll<HTMLElement>("[data-size]:has(> i)")) {
            const cap = line.querySelector("i")!.getBoundingClientRect();
            const icon = line.querySelector("svg")!.getBoundingClientRect();
            if (icon.width !== Number(line.dataset.size) || icon.height !== icon.width)
              failures.add(`requested ${line.dataset.size}, got ${icon.width}×${icon.height}`);
            worst = Math.max(worst, Math.abs((cap.top + cap.bottom - icon.top - icon.bottom) / 2));
          }
          if (worst > 1) failures.add(`inline center error ${worst.toFixed(2)}px`);
          for (const [i, svg] of atlas.querySelectorAll("svg").entries()) {
            const box = svg.getBBox();
            if (
              !box.width ||
              !box.height ||
              box.x < -0.5 ||
              box.y < -0.5 ||
              box.x + box.width > 256.5 ||
              box.y + box.height > 256.5
            )
              failures.add("glyph bounds " + i);
          }
          host.remove();
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const slot = document.querySelector<HTMLCanvasElement>(".motion-direction .ut-segmented > canvas")!;
          const box = slot.getBoundingClientRect();
          const error = Math.max(
            Math.abs(slot.width - box.width * devicePixelRatio),
            Math.abs(slot.height - box.height * devicePixelRatio),
          );
          if (error > 1) failures.add(`canvas error ${error.toFixed(2)} device pixels`);
          return { worst, error, problems: [...failures] };
        },
        { labels, ink },
      );
      const report = await auditOpticalGeometry(page);
      assert.ok(report.frames > 0);
      const before = await canvas.evaluate((el) => el.getBoundingClientRect().width);
      await canvas.evaluate((el) => {
        el.parentElement!.style.width = el.getBoundingClientRect().width - 32 + "px";
      });
      await settled();
      assert.ok((await canvas.evaluate((el) => el.getBoundingClientRect().width)) < before);
      await verifyDivider(page, scale);
      const issues = [...result.problems, ...report.failures];
      failures.push(...issues.map((issue) => `${scale}x ${issue}`));
      console.log(
        `[precision] DPR ${scale} · ${ink.length} glyphs · cap error ${result.worst.toFixed(2)}px · canvas error ${result.error.toFixed(2)} device px`,
      );
    } finally {
      await page.close();
    }
  }
  assert.equal(failures.length, 0, failures.slice(0, 24).join("\n"));
}
