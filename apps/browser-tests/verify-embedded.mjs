import { verifyAvailability } from "./verify-availability.mjs";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { CopyButton, Localization } from "utsuri";

export async function verifyEmbedded(page, base) {
  const url = new URL("embedded.html", base).href;
  await page.goto(url);
  const widget = page.locator("#widget");
  await widget.getByRole("button", { name: "نسخ" }).waitFor();
  const outside = page.locator("#server");
  await outside.getByRole("button", { name: "Kopieren" }).waitFor();
  await page.evaluate(() => (document.documentElement.lang = "ja"));
  await outside.getByRole("button", { name: "コピー" }).waitFor();
  const host = () =>
    page.evaluate(() => [
      document.documentElement.dataset.utOptics ?? "",
      document.documentElement.style.cssText,
      document.body.style.overflow,
      document.querySelectorAll("[data-base-ui-portal]").length,
      getComputedStyle(document.querySelector("#host")).borderTopWidth,
    ]);
  const before = await host();
  assert.deepEqual(before, ["", "", "", 0, "9px"]);
  assert.equal(await widget.evaluate((el) => el.shadowRoot.adoptedStyleSheets.length), 1);
  const localDay = await widget.locator("time").textContent();
  assert.equal(
    localDay,
    await page.evaluate(() =>
      new Intl.DateTimeFormat("ar-EG", { dateStyle: "long", calendar: "gregory", timeZone: "UTC" }).format(
        new Date("2028-02-29T00:00Z"),
      ),
    ),
  );
  const visit = widget.locator('[name="visit"]');
  await widget.locator('[data-date="2028-02-25"]').click();
  assert.equal(await visit.inputValue(), "2028-02-25");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  assert.equal(await visit.inputValue(), "2028-02-24");
  await widget.locator('[data-key="a"]').press("ArrowLeft");
  await widget.locator('[data-key="b"]').waitFor();
  for (const reducedMotion of ["reduce", "no-preference"]) {
    await page.emulateMedia({ reducedMotion });
    for (const [button, role] of [
      ["Actions", "menu"],
      ["Details", "dialog"],
      ["Review", "alertdialog"],
    ]) {
      const trigger = widget.getByRole("button", { name: button });
      await trigger.click();
      const popup = widget.getByRole(role);
      await popup.waitFor();
      assert.deepEqual(await host(), before);
      await page.keyboard.press("Escape");
      await popup.waitFor({ state: "hidden" });
    }
  }
  await verifyAvailability(page, widget);
  const replacement = widget.locator("[data-replacement]");
  for (const [reducedMotion, forcedColors, count] of [
    ["no-preference", "none", 1],
    ["reduce", "none", 0],
    ["no-preference", "active", 0],
  ]) {
    await page.emulateMedia({ reducedMotion, forcedColors });
    const result = await replacement.evaluate(async (el) => {
      const button = el.querySelector("button");
      const previous = button.textContent;
      button.click();
      await new Promise(requestAnimationFrame);
      const effects = [button, el.querySelector("svg")].map(
        (node) =>
          node.getAnimations({ subtree: true }).filter((a) => a.animationName === "ut-replace").length,
      );
      return [previous !== button.textContent, ...effects];
    });
    assert.deepEqual(result, [true, count, count]);
  }
  await page.emulateMedia({ forcedColors: "none" });
  await page.locator("#dispose").click();
  await widget.locator("time").waitFor({ state: "detached" });
  assert.deepEqual(await host(), before);
  const markup = renderToString(
    createElement(Localization, { locale: "ja-JP" }, createElement(CopyButton, { value: "ID" })),
  );
  assert.ok(markup.includes("コピー"));
  await page.route(
    url,
    async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          '<div id="server"></div>',
          '<div id="server">' + markup + "</div>",
        ),
      });
    },
    { times: 1 },
  );
  await page.addInitScript(() => {
    Reflect.deleteProperty(globalThis, "Temporal");
  });
  await page.goto(url);
  await outside.getByRole("button", { name: "コピー" }).waitFor();
  await widget.locator("time").waitFor();
  assert.equal(await widget.locator("time").textContent(), localDay);
  console.log(
    "PASS [embed] Foreign host, RTL tree and calendar, portal isolation, disposal, SSR and Temporal fallback",
  );
}
