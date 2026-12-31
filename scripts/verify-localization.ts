import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function verifyLocalization(page: Page, base: string) {
  await page.setViewportSize({ width: 1200, height: 950 });
  await page.goto(base + "/fixtures/localization", { waitUntil: "networkidle" });
  const pair = page.locator(".localization-pair");
  const first = pair.locator("[data-widget]").first();
  const other = pair.locator("[data-widget]").last();
  const current = first.locator("article");
  await current.waitFor();
  const language = (tag: string, dir: string) =>
    first.locator(`[lang="${tag}"][dir="${dir}"] article`).waitFor();
  await language("zh-TW", "ltr");
  await other.locator('[lang="ar-EG"][dir="rtl"] article').waitFor();
  const checkSliderEdge = async (widget: typeof first, dir: "ltr" | "rtl") => {
    const geom = await widget.evaluate((el) => {
      const root = el.shadowRoot!;
      const track = root.querySelector<HTMLElement>(".ut-slider-track")!.getBoundingClientRect();
      const indicator = root.querySelector<HTMLElement>(".ut-slider-indicator")!.getBoundingClientRect();
      const thumb = root.querySelector<HTMLElement>(".ut-slider-thumb")!.getBoundingClientRect();
      const thumbCenter = thumb.left + thumb.width / 2;
      return {
        trackLeft: track.left,
        trackRight: track.right,
        indLeft: indicator.left,
        indRight: indicator.right,
        indWidth: indicator.width,
        thumbCenter,
      };
    });
    assert.ok(geom.indWidth > 10, `Expected visible slider fill width (${dir}): ${JSON.stringify(geom)}`);
    if (dir === "ltr") {
      assert.ok(
        Math.abs(geom.indLeft - geom.trackLeft) <= 2,
        `LTR slider fill must anchor to track left: ${JSON.stringify(geom)}`,
      );
      assert.ok(
        Math.abs(geom.indRight - geom.thumbCenter) <= 3,
        `LTR slider fill must meet thumb center: ${JSON.stringify(geom)}`,
      );
    } else {
      assert.ok(
        Math.abs(geom.indRight - geom.trackRight) <= 2,
        `RTL slider fill must anchor to track right: ${JSON.stringify(geom)}`,
      );
      assert.ok(
        Math.abs(geom.indLeft - geom.thumbCenter) <= 3,
        `RTL slider fill must meet thumb center: ${JSON.stringify(geom)}`,
      );
    }
  };
  await checkSliderEdge(first, "ltr");
  await checkSliderEdge(other, "rtl");
  const switchTo = async (index: number, label: string) => {
    await pair.locator(".localization-options").first().locator(".ut-select-trigger").nth(index).click();
    await page.getByRole("option", { name: label, exact: true }).click();
    await page.getByRole("option", { name: label, exact: true }).waitFor({ state: "hidden" });
  };
  const host = () =>
    page.evaluate(() => [
      document.documentElement.lang,
      document.documentElement.dir,
      document.body.style.overflow,
      document.querySelectorAll("[data-base-ui-portal] [data-open]").length,
    ]);
  const baseline = await host();
  const selection = first.locator('.ut-calendar input[type="hidden"]');
  assert.equal(await selection.inputValue(), "2028-02-29");
  await first.getByRole("button", { name: "增加預約人數" }).click();
  await first.locator('[data-date="2028-02-25"]').click();
  await first.getByRole("button", { name: "第 2 頁", exact: true }).click();
  const alternate = await other.locator("[data-price]").textContent();
  for (const [label, tag, next, role] of [
    ["English", "en-US", "Next page", "Number field"],
    ["日本語", "ja-JP", "次のページ", "数値入力欄"],
    ["Deutsch", "de-DE", "Nächste Seite", "Zahlenfeld"],
    ["العربية", "ar-EG", "الصفحة التالية", "حقل رقمي"],
    ["繁體中文", "zh-TW", "下一頁", "數字欄位"],
  ] as const) {
    await switchTo(0, label);
    await language(tag, tag === "ar-EG" ? "rtl" : "ltr");
    await first.locator("nav").getByRole("button", { name: next, exact: true }).waitFor();
    const quantity = first.locator(".ut-stepper input:visible");
    assert.equal(await quantity.getAttribute("aria-roledescription"), role);
    assert.equal(await quantity.inputValue(), new Intl.NumberFormat(tag).format(3));
    assert.equal(
      await first.locator("[data-price]").textContent(),
      new Intl.NumberFormat(tag, { style: "currency", currency: "TWD", minimumFractionDigits: 2 }).format(
        1875.75,
      ),
    );
    assert.equal(await selection.inputValue(), "2028-02-25");
    assert.equal(
      await first.locator('nav [aria-current="page"]').textContent(),
      new Intl.NumberFormat(tag).format(2),
    );
    assert.equal(await other.locator("[data-price]").textContent(), alternate);
  }
  const visit = first.locator("time").first();
  const day = await visit.textContent();
  const booking = first.locator("time").last();
  const before = await booking.textContent();
  await switchTo(1, "America/Los_Angeles");
  await page.waitForFunction(
    (before) =>
      document.querySelector("[data-widget]")?.shadowRoot?.querySelectorAll("time")[1]?.textContent !==
      before,
    before,
  );
  assert.equal(await visit.textContent(), day);
  assert.match(await booking.innerText(), /28/);
  const select = other.locator(".ut-select-trigger");
  await select.click();
  await other.locator('[data-base-ui-portal][dir="rtl"] [role=listbox]').waitFor();
  assert.deepEqual(await host(), baseline);
  await page.keyboard.press("Escape");
  const trigger = first.getByRole("button", { name: "檢視預約" });
  await trigger.click();
  const popup = first.getByRole("dialog");
  await popup.getByRole("button", { name: "取消" }).waitFor();
  assert.deepEqual(await host(), baseline);
  const fits = await first.evaluate((el) => {
    const host = el.getBoundingClientRect();
    const glass = el.shadowRoot!.querySelector(".ut-dialog-backdrop")!.getBoundingClientRect();
    return glass.left >= host.left - 1 && glass.right <= host.right + 1;
  });
  assert.ok(fits);
  const origin = await trigger.evaluate((el) => {
    const root = el.getRootNode() as ShadowRoot;
    const host = root.host.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const panel = root.querySelector<HTMLElement>(".ut-dialog-content")!;
    return [
      Math.round((rect.left + rect.width / 2 - host.left - host.width / 2) * 0.32),
      parseFloat(panel.style.getPropertyValue("--ut-flip-x")),
    ];
  });
  assert.equal(origin[0], origin[1]);
  await page.keyboard.press("Escape");
  await popup.waitFor({ state: "hidden" });
  await trigger.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Control+k");
  await first.locator(".ut-command-input").waitFor();
  assert.equal(await other.locator(".ut-command-input").count(), 0);
  assert.deepEqual(await host(), baseline);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 320, height: 840 });
  const jump = other.locator(".ut-pagination-jump input");
  await jump.fill("١٠");
  await jump.press("Enter");
  assert.equal(await jump.inputValue(), "١٠");
  for (const widget of [first, other]) {
    assert.ok(
      await widget.evaluate((el) => {
        const root = el.shadowRoot!;
        const style = getComputedStyle(root.querySelector("button")!);
        return (
          root.adoptedStyleSheets.length === 1 &&
          el.scrollWidth <= el.clientWidth + 1 &&
          style.color !== "rgb(255, 0, 255)" &&
          style.borderTopWidth !== "8px"
        );
      }),
    );
  }
  await page.setViewportSize({ width: 1200, height: 950 });
  console.log(
    "[localization] Five locales, two roots, state, dates, local overlays, shortcuts and Arabic input",
  );
}
