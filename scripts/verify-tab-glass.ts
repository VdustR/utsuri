import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function verifyTabGlass(page: Page, base: string) {
  await page.goto("about:blank");
  await page.goto(base + "/components/tabs");
  const list = page.getByRole("tablist", { name: "Overflow workspace sections" });
  const bar = list.locator("..");
  await bar.locator("button[aria-label='Scroll to later tabs']").waitFor();
  assert.equal(await page.evaluate(() => window.scrollY), 0, "Tabs scrolled the document on mount");
  await list.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.evaluate(() => document.fonts.ready);
  const stripes = await page.addStyleTag({
    content: `
    .ut-tabs-list { background: repeating-linear-gradient(90deg, black 0 3px, white 3px 6px) !important; }
    .ut-tabs-list > * { opacity: 0 !important; }
    .ut-tabs-bar::before, .ut-tabs-bar::after { transition: none !important; }
  `,
  });
  const width = await list.evaluate((el) => el.clientWidth);
  for (const dir of ["ltr", "rtl"] as const) {
    await bar.evaluate((el, dir) => el.setAttribute("dir", dir), dir);
    for (const position of [0, 0.5, 1]) {
      const noTint =
        position === 0.5
          ? await page.addStyleTag({
              content: `
        .ut-tabs-bar::before, .ut-tabs-bar::after { background: transparent !important; }
      `,
            })
          : null;
      await list.evaluate(
        async (el, offset) => {
          el.scrollTo({ left: (el.scrollWidth - el.clientWidth) * offset, behavior: "instant" });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        },
        dir === "rtl" ? -position : position,
      );
      assert.ok(
        await bar.evaluate((el) =>
          ["::before", "::after"].every((part) => {
            const style = getComputedStyle(el, part);
            return parseFloat(style.marginInlineStart) >= 0 && parseFloat(style.marginInlineEnd) >= 0;
          }),
        ),
        "The fade must stay inside the list track",
      );
      const png = await bar.screenshot({ scale: "css" });
      await noTint?.evaluate((el) => el.parentNode?.removeChild(el));
      const sample = await list.evaluate(async (el, data) => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const left = Math.round(
          el.getBoundingClientRect().left - el.parentElement!.getBoundingClientRect().left,
        );
        const contrast = (x: number) => {
          const row = ctx.getImageData(x, 10, 6, 1).data;
          const red = Array.from(row).filter((_, i) => i % 4 === 0);
          return Math.max(...red) - Math.min(...red);
        };
        return {
          width: el.clientWidth,
          left: [2, 11, 28].map((d) => contrast(left + d)),
          right: [2, 11, 28].map((d) => contrast(left + el.clientWidth - d - 6)),
        };
      }, png.toString("base64"));
      assert.equal(sample.width, width, "Tabs changed width while scrolling");
      const sides = dir === "rtl" ? [sample.right, sample.left] : [sample.left, sample.right];
      for (const [index, side] of sides.entries()) {
        const [edge, near, inside] = side;
        const clear = position === index;
        assert.ok(
          inside! > 240 && (clear ? edge! > 240 : edge! < 100 && edge! < near! && near! < inside!),
          `${dir} position ${position} edge ${index}: ${side.join(", ")}`,
        );
      }
    }
  }
  await stripes.evaluate((el) => el.parentNode?.removeChild(el));
  await bar.evaluate((el) => el.removeAttribute("dir"));
  const tabs = list.getByRole("tab");
  await tabs.first().press("End");
  assert.ok(await tabs.last().evaluate((el) => document.activeElement === el));
  await tabs.last().press("Home");
  assert.ok(await tabs.first().evaluate((el) => document.activeElement === el));
  console.log("[tabs] Pixel gradients at start, middle and end in LTR and RTL, stable controls and focus");
}
