import { verifyInlineSurfaces } from "./verify-menu-scroll.mjs";
import { verifyAvailability } from "./verify-availability.mjs";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { CopyButton, Localization } from "utsuri";

async function verifyEntry(page, widget) {
  const trigger = widget.getByRole("button", { name: "Actions" });
  await trigger.press("Enter");
  const menu = widget.getByRole("menu");
  assert.equal(await menu.evaluate((el) => getComputedStyle(el).overscrollBehaviorY), "contain");
  assert.notEqual(await menu.evaluate((el) => getComputedStyle(el).maxBlockSize), "none");
  await widget.getByRole("menuitem", { name: "Edit" }).press("Enter");
  const dialog = widget.getByRole("dialog", { name: "Edit" });
  const tag = dialog.getByRole("textbox", { name: "Topics" });
  await tag.and(page.locator(":focus")).waitFor();
  await tag.fill("Design");
  await tag.press("Enter");
  const picker = dialog.locator("input[type=file]");
  const file = { name: "test.txt", mimeType: "text/plain", buffer: Buffer.from("test") };
  await picker.setInputFiles(file);
  assert.equal(await picker.evaluate((el) => el.files.length), 0);
  for (const [lang, duplicate, size] of [
    ["ar-EG", "هذا الوسم موجود بالفعل.", "يتجاوز الملف الحجم المسموح."],
    ["en-US", "This tag already exists.", "A file exceeds the size limit."],
    ["zh-TW", "這個標籤已存在。", "檔案超過大小限制。"],
    ["ja-JP", "このタグはすでにあります。", "ファイルサイズが上限を超えています。"],
    ["de-DE", "Dieses Tag ist bereits vorhanden.", "Eine Datei ist zu groß."],
  ]) {
    await widget.evaluate((el, lang) => (el.lang = lang), lang);
    await dialog.getByRole("alert").filter({ hasText: duplicate }).waitFor({ timeout: 2000 });
    await dialog.getByRole("status").getByText(size, { exact: true }).waitFor({ timeout: 2000 });
    await tag.and(page.locator(":focus")).waitFor({ timeout: 2000 });
    assert.equal(await tag.getAttribute("aria-invalid"), "true");
    assert.equal(await tag.inputValue(), "Design");
    assert.equal(
      await tag.evaluate(
        (el) => el.getRootNode().getElementById(el.getAttribute("aria-describedby")).textContent,
      ),
      duplicate,
    );
  }
  const zone = dialog.locator(".ut-drop-zone");
  await zone.evaluate((el) => {
    const dataTransfer = new DataTransfer();
    for (const name of ["a", "b"]) dataTransfer.items.add(new File(["x"], name));
    el.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer }));
  });
  await zone
    .getByRole("status")
    .getByText("Wählen Sie jeweils nur eine Datei aus.", { exact: true })
    .waitFor();
  assert.equal(await picker.evaluate((el) => el.files.length), 0);
  await picker.setInputFiles({ ...file, buffer: Buffer.from("abc") });
  await zone.getByRole("status").getByText(file.name).waitFor();
  await tag.fill("Research");
  await tag.press("Enter");
  assert.equal(await tag.getAttribute("aria-invalid"), null);
  assert.equal(await tag.getAttribute("aria-describedby"), null);
  await page.keyboard.press("Escape");
  await trigger.and(page.locator(":focus")).waitFor();
  await widget.evaluate((el) => (el.lang = "ar-EG"));
}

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
  const plain = page.locator("#plain");
  await plain.getByRole("radio", { name: "List" }).waitFor();
  const before = await host();
  await verifyInlineSurfaces(page);
  assert.deepEqual(before, ["", "", "", 0, "9px"]);
  assert.equal(await widget.evaluate((el) => el.shadowRoot.adoptedStyleSheets.length), 1);
  for (const reducedMotion of ["reduce", "no-preference"]) {
    await page.emulateMedia({ reducedMotion });
    await page.waitForFunction(
      (reduced) => {
        const roots = [document.querySelector("#plain"), document.querySelector("#widget").shadowRoot];
        return roots.every((root) => {
          const indicator = root.querySelector(".ut-segmented-indicator");
          const canvas = root.querySelector(".ut-segmented > canvas");
          const active = canvas && getComputedStyle(canvas).display !== "none";
          if (canvas && active === reduced) return false;
          return getComputedStyle(indicator).opacity === (active ? "0" : "1");
        });
      },
      reducedMotion === "reduce",
      { timeout: 3000 },
    );
    assert.deepEqual(await host(), before);
    const cascade = await page.evaluate((reduced) => {
      const parseDurations = (value) => value.split(",").map((part) => parseFloat(part));
      const hostButton = document.querySelector("#host");
      const hostHidden = document.querySelector("#host-hidden");
      const plainItem = document.querySelector("#plain .ut-segmented-item");
      const plainRoot = document.querySelector("#plain");
      const shadowRoot = document.querySelector("#widget").shadowRoot;

      const hiddenUt = document.createElement("button");
      hiddenUt.className = "ut-btn";
      hiddenUt.hidden = true;
      const plainDialog = document.createElement("dialog");
      plainDialog.className = "ut-native-dialog";
      const shadowDialog = document.createElement("dialog");
      shadowDialog.className = "ut-native-dialog";
      const shadowPopover = document.createElement("div");
      shadowPopover.setAttribute("popover", "manual");

      plainRoot.append(hiddenUt, plainDialog);
      shadowRoot.append(shadowDialog, shadowPopover);
      try {
        const plainDialogStyle = getComputedStyle(plainDialog);
        const shadowDialogStyle = getComputedStyle(shadowDialog);
        const shadowPopoverStyle = getComputedStyle(shadowPopover);
        return {
          reduced,
          hostTransition: getComputedStyle(hostButton).transitionDuration,
          hostHiddenDisplay: getComputedStyle(hostHidden).display,
          utHiddenDisplay: getComputedStyle(hiddenUt).display,
          plainItemDurations: parseDurations(getComputedStyle(plainItem).transitionDuration),
          plainDialogRadius: plainDialogStyle.borderTopLeftRadius,
          plainDialogPadding: plainDialogStyle.paddingTop,
          plainDialogDurations: parseDurations(plainDialogStyle.transitionDuration),
          shadowDialogRadius: shadowDialogStyle.borderTopLeftRadius,
          shadowDialogPadding: shadowDialogStyle.paddingTop,
          shadowDialogDurations: parseDurations(shadowDialogStyle.transitionDuration),
          shadowPopoverReset: [
            shadowPopoverStyle.borderTopWidth,
            shadowPopoverStyle.marginTop,
            shadowPopoverStyle.paddingTop,
            shadowPopoverStyle.backgroundColor,
          ],
        };
      } finally {
        hiddenUt.remove();
        plainDialog.remove();
        shadowDialog.remove();
        shadowPopover.remove();
      }
    }, reducedMotion === "reduce");
    assert.equal(cascade.hostTransition, "0.32s", "utsuri/no-reset.css must not override host transitions");
    assert.equal(cascade.hostHiddenDisplay, "flex", "utsuri/no-reset.css must not override host [hidden]");
    assert.equal(cascade.utHiddenDisplay, "none", "utsuri/no-reset.css must still hide .ut-*[hidden]");
    assert.equal(cascade.plainDialogRadius, "14px");
    assert.equal(cascade.plainDialogPadding, "0px");
    assert.equal(cascade.shadowDialogRadius, "14px");
    assert.equal(cascade.shadowDialogPadding, "0px");
    assert.deepEqual(cascade.shadowPopoverReset, ["0px", "0px", "0px", "rgba(0, 0, 0, 0)"]);
    if (reducedMotion === "reduce") {
      assert.ok(
        cascade.plainItemDurations.every((d) => d === 0),
        `no-reset.css Utsuri item should snap under reduced motion: ${cascade.plainItemDurations}`,
      );
      assert.ok(
        cascade.plainDialogDurations.every((d) => d === 0),
        `no-reset.css native dialog should snap under reduced motion: ${cascade.plainDialogDurations}`,
      );
      assert.ok(
        cascade.shadowDialogDurations.every((d) => d === 0),
        `shadow.ts native dialog should snap under reduced motion: ${cascade.shadowDialogDurations}`,
      );
    } else {
      assert.ok(
        cascade.plainItemDurations.some((d) => d > 0),
        `no-reset.css Utsuri item should keep transitions when motion is allowed: ${cascade.plainItemDurations}`,
      );
      assert.ok(
        cascade.plainDialogDurations.some((d) => d > 0),
        `no-reset.css native dialog should keep transitions when motion is allowed: ${cascade.plainDialogDurations}`,
      );
      assert.ok(
        cascade.shadowDialogDurations.some((d) => d > 0),
        `shadow.ts native dialog should keep transitions when motion is allowed: ${cascade.shadowDialogDurations}`,
      );
    }
  }
  for (const root of [widget, plain]) {
    const pane = root.getByRole("region", { name: "Activity" });
    await pane.scrollIntoViewIfNeeded();
    const state = () =>
      page.evaluate(() => [
        scrollY,
        ...[document.documentElement, document.body].flatMap((el) => [
          getComputedStyle(el).scrollPaddingBottom,
          getComputedStyle(el, "::after").content,
          getComputedStyle(el).overflowY,
        ]),
      ]);
    const start = await state();
    assert.deepEqual(start.slice(1), ["auto", "none", "visible", "auto", "none", "visible"]);
    await pane.evaluate((el) => (el.scrollTop = 80));
    assert.equal(await pane.evaluate((el) => el.scrollTop), 80);
    assert.deepEqual(await state(), start);
  }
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
  await verifyEntry(page, widget);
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
  const row = widget.locator("[data-copy-row]");
  await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const snapshot = () =>
    row.evaluate((el) =>
      Array.from(el.querySelectorAll("button"), (button) => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return [x, y, width, height, button.innerText];
      }),
    );
  const initial = await snapshot();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined }),
  );
  for (const button of await row.getByRole("button").all()) {
    await button.press("Enter");
    await widget.locator(".ut-tooltip-content").filter({ hasText: "Kopieren fehlgeschlagen" }).waitFor();
    assert.equal(await button.evaluate((el) => el.getRootNode().activeElement === el), true);
    assert.deepEqual(await snapshot(), initial);
    await page.keyboard.press("Escape");
    await widget.locator(".ut-copy-detail").waitFor({ state: "hidden" });
  }
  assert.equal(await row.getByRole("status").filter({ hasText: "Kopieren fehlgeschlagen" }).count(), 2);
  await page.evaluate(() => Reflect.deleteProperty(navigator, "clipboard"));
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
