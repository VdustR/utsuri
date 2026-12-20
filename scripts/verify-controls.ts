import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

export async function checkPersistentHover(target: Locator, expectBorder = false) {
  const page = target.page();
  await page.mouse.move(1, 1);
  await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const read = () =>
    target.evaluate(async (el) => {
      await Promise.all(
        el
          .getAnimations()
          .filter((a) => a instanceof CSSTransition)
          .map((a) => a.finished),
      );
      const style = getComputedStyle(el);
      return {
        bg: style.backgroundColor,
        border: style.borderTopColor,
        width: el.clientWidth,
        height: el.clientHeight,
      };
    });
  const before = await read();
  await target.hover();
  const after = await read();
  assert.deepEqual({ ...after, border: before.border }, before, "Hover changed selection or geometry");
  if (expectBorder) assert.notEqual(after.border, before.border);
}

export async function verifyControl(page: Page, slug: string) {
  const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]');
  const button = (name: string) => demo.getByRole("button", { name, exact: true });
  const press = (key: string) => page.keyboard.press(key);
  const dismiss = () => press("Escape");
  const output = (text: string) => demo.locator("output").filter({ hasText: text }).first().waitFor();
  const input = demo.locator("input:visible").first();
  const popup = page.locator("[data-base-ui-portal]");
  const actions = async () => {
    const lock = popup.getByRole("menuitem", { name: "Lock" });
    await lock.waitFor();
    assert.equal(await lock.getAttribute("aria-disabled"), "true");
    await popup.getByText("Mark ready").click();
    await output("Ready");
  };
  switch (slug) {
    case "dropdown-menu": {
      const menu = demo.getByRole("menu", { name: "Grouped preferences menu" });
      const checks = menu.getByRole("menuitemcheckbox");
      const geometry = (painted: boolean) =>
        menu.evaluate(
          (el, painted) =>
            Array.from(el.children)
              .filter(
                (child) =>
                  !child.matches(".ut-glide-pill, .ut-optics-slot") ||
                  getComputedStyle(child).position !== "absolute",
              )
              .map((child) => {
                const label = child.firstElementChild;
                return [
                  child.clientWidth,
                  child.clientHeight,
                  child.scrollWidth,
                  painted ? child.getBoundingClientRect().top - el.getBoundingClientRect().top : undefined,
                  label?.clientWidth,
                  label?.clientHeight,
                ];
              }),
          painted,
        );
      await menu.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const original = await menu.evaluate((el) => el.style.width);
      assert.equal(await checks.count(), 2);
      for (const width of [original, "260px", "220px"]) {
        await menu.evaluate((el, width) => {
          el.style.width = width;
        }, width);
        const before = await geometry(false);
        const resting = await geometry(true);
        for (const item of await checks.all()) {
          for (const key of ["Space", "Enter"]) {
            const checked = (await item.getAttribute("aria-checked")) === "true";
            await item.press(key);
            assert.equal(await item.getAttribute("aria-checked"), String(!checked));
            assert.deepEqual(await geometry(false), before, "Toggling changed the menu layout");
            await item.evaluate(async (el) => {
              await Promise.all(
                el
                  .getAnimations()
                  .filter((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
                  .map((a) => a.finished),
              );
            });
            assert.deepEqual(await geometry(true), resting, "Menu rows moved after press feedback");
            assert.equal(await item.locator("svg").count(), Number(!checked));
            await page.waitForFunction(() => {
              const row = document.activeElement;
              const pill = row
                ?.closest('[role="menu"]')
                ?.querySelector('.ut-glide-pill[data-visible="true"]');
              if (!row || !pill) return false;
              const item = row.getBoundingClientRect();
              const highlight = pill.getBoundingClientRect();
              return (
                Math.abs(item.top - highlight.top) <= 1 &&
                Math.abs(item.left - highlight.left) <= 1 &&
                Math.abs(item.width - highlight.width) <= 1 &&
                Math.abs(item.height - highlight.height) <= 1
              );
            });
          }
        }
      }
      await menu.evaluate((el, width) => {
        el.style.width = width;
      }, original);
      await button("Actions").click();
      const plain = popup.getByRole("menuitem").filter({ hasText: "Copy Token CSS" });
      await plain.waitFor();
      assert.equal(await plain.locator(".ut-indicator-slot").count(), 0);
      await dismiss();
      break;
    }
    case "toast": {
      const offline = demo.getByRole("checkbox", { name: "Simulate an offline save" });
      const status = demo.getByRole("status");
      await offline.click();
      await button("Save").click();
      await status.filter({ hasText: "Saving…" }).waitFor();
      await offline.click();
      await page.waitForTimeout(550);
      assert.equal(await status.filter({ hasText: /Offline|Saving|saved/ }).count(), 0);
      await offline.click();
      await button("Save").click();
      await status.filter({ hasText: "Offline. Reconnect and retry." }).waitFor();
      await button("Retry").press("Enter");
      await status.filter({ hasText: "Offline. Reconnect and retry." }).waitFor();
      await offline.click();
      await button("Save").click();
      await status.filter({ hasText: "Demo saved." }).waitFor();
      assert.equal(await page.locator(".ut-toast").count(), 0);
      break;
    }
    case "tabs": {
      const group = demo.getByRole("tablist", { name: "Architecture overview tabs" });
      const first = group.getByRole("tab", { name: "Overview" });
      const next = group.getByRole("tab", { name: "Stylesheet" });
      const before = await Promise.all([first, next].map((tab) => tab.locator("svg > g").innerHTML()));
      await next.click();
      assert.equal(await next.getAttribute("aria-selected"), "true");
      assert.notEqual(await first.locator("svg > g").innerHTML(), before[0]);
      assert.notEqual(await next.locator("svg > g").innerHTML(), before[1]);
      break;
    }
    case "icon": {
      const pin = button("Pin");
      const glyph = pin.locator("svg > g");
      const outline = await glyph.innerHTML();
      await pin.hover();
      await pin.focus();
      assert.equal(await glyph.innerHTML(), outline);
      const size = await pin.evaluate((el) => [el.clientWidth, el.clientHeight]);
      await pin.press("Space");
      assert.equal(await pin.getAttribute("aria-pressed"), "true");
      assert.notEqual(await glyph.innerHTML(), outline);
      assert.deepEqual(await pin.evaluate((el) => [el.clientWidth, el.clientHeight]), size);
      await pin.press("Space");
      assert.equal(await glyph.innerHTML(), outline);
      const tile = demo.locator('button[aria-pressed="false"]:has(.ut-mono)').first();
      const name = (await tile.innerText()).trim();
      await tile.click();
      await demo.locator('button[aria-pressed="true"]').filter({ hasText: name }).first().waitFor();
      await demo.locator("code").filter({ hasText: name }).first().waitFor();
      assert.equal(await page.locator(".ut-toast").count(), 0);
      break;
    }
    case "timeline": {
      const lists = demo.locator(".ut-timeline");
      assert.ok((await lists.count()) > 0);
      assert.equal(await demo.locator(".ut-timeline:not([data-ut-flip-bound=true])").count(), 0);
      break;
    }
    case "upload-queue": {
      assert.equal(await demo.locator(".ut-upload > ul").getAttribute("data-ut-flip-bound"), "true");
      await button("Simulate first attempt failure").click();
      const file = { name: "Draft.txt", mimeType: "text/plain", buffer: Buffer.from("Example") };
      await demo.locator('input[type="file"]').setInputFiles(file);
      await button("Retry Draft.txt").click();
      await button("Cancel Draft.txt").click();
      await demo.getByRole("status").filter({ hasText: "Canceled" }).waitFor();
      await button("Retry Draft.txt").press("Enter");
      await demo.getByRole("status").filter({ hasText: "Complete" }).waitFor();
      await button("Remove Draft.txt").click();
      assert.equal(await demo.locator("li").count(), 0);
      assert.ok(await button("Browse files").evaluate((el) => el === document.activeElement));
      await button("Try sample files").click();
      await demo.getByRole("status").filter({ hasText: "Queued" }).waitFor();
      await button("Cancel Typography.css").click();
      break;
    }
    case "calendar": {
      const day = (n: number) => demo.locator('[data-date="2028-02-' + n + '"]');
      const values = () =>
        demo.locator("form").evaluate((el: HTMLFormElement) => [...new FormData(el).values()]);
      assert.equal(await day(22).getAttribute("aria-disabled"), "true");
      await day(26).click();
      await day(29).click();
      assert.deepEqual(await values(), ["2028-02-26", "2028-02-29"]);
      await demo.getByText("Multiple", { exact: true }).click();
      await day(29).click();
      assert.deepEqual(await values(), ["2028-02-14", "2028-02-18", "2028-02-29"]);
      await demo.getByText("Single", { exact: true }).click();
      await day(14).focus();
      await press("ArrowRight");
      await press("Enter");
      assert.deepEqual(await values(), ["2028-02-15"]);
      await demo.getByText("10:00 · Component critique").waitFor();
      await press("PageDown");
      await demo.locator('[data-date="2028-03-15"]').waitFor();
      await demo.getByText("No events").waitFor();
      const month = demo.locator("select").first();
      await month.selectOption({ label: "Feb" });
      await day(15).waitFor();
      await demo.locator("select").last().selectOption({ label: "2029" });
      await demo.locator('[data-date="2029-02-15"]').waitFor();
      assert.equal(
        await demo.locator("form").evaluate((form: HTMLFormElement) => {
          let submissions = 0;
          form.addEventListener("submit", (e) => {
            e.preventDefault();
            submissions++;
          });
          for (const button of form.querySelectorAll<HTMLButtonElement>(
            '[role="application"] button[tabindex="-1"]',
          )) {
            button.click();
          }
          return submissions;
        }),
        0,
      );
      await demo.locator('[data-date="2029-03-15"]').waitFor();
      break;
    }
    case "tree-view": {
      const row = (key: string) => demo.locator('[data-key="' + key + '"]');
      await row("Components").focus();
      await press("ArrowRight");
      await row("Forms").waitFor();
      await press("ArrowRight");
      await press("Space");
      await output("Color · Forms");
      await press("ArrowLeft");
      await press("ArrowLeft");
      await row("Forms").waitFor({ state: "hidden" });
      await press("Home");
      await press("t");
      await row("Typography").and(page.locator(":focus")).waitFor();
      await press("ArrowDown");
      await row("Components").and(page.locator(":focus")).waitFor();
      break;
    }
    case "table": {
      const search = demo.getByRole("searchbox", { name: "Search services..." });
      const rows = (name: string) =>
        demo
          .locator("section")
          .filter({
            has: page.getByRole("searchbox", { name, exact: true }),
          })
          .locator(".ut-table tbody");
      assert.equal(await rows("Search services...").getAttribute("data-ut-flip-bound"), "true");
      assert.equal(await rows("Filter 10,000 nodes...").getAttribute("data-ut-flip-bound"), null);
      await search.fill("missing-service-42");
      await button("Clear filter").press("Enter");
      assert.equal(await search.inputValue(), "");
      assert.ok(await search.evaluate((el) => el === document.activeElement));
      break;
    }
    case "file-drop-zone": {
      const picker = demo.locator('input[type="file"]');
      const file = { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("text") };
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), button("Browse files").click()]);
      await chooser.setFiles({ ...file, buffer: Buffer.alloc(1048577) });
      await demo.getByRole("status").filter({ hasText: "exceeds" }).waitFor();
      await picker.setInputFiles(file);
      await button("Clear files").click();
      await picker.setInputFiles(file);
      await demo.getByText("notes.txt").waitFor();
      const zone = demo.locator("fieldset");
      const dataTransfer = await page.evaluateHandle(() => {
        const data = new DataTransfer();
        data.items.add(new File(["a"], "A.txt"));
        data.items.add(new File(["b"], "B.txt"));
        return data;
      });
      await zone.dispatchEvent("dragover", { dataTransfer });
      assert.ok(await zone.evaluate((el) => el.hasAttribute("data-dragging")));
      await zone.dispatchEvent("drop", { dataTransfer });
      await dataTransfer.dispose();
      await demo.getByRole("status").getByText("A.txt and B.txt", { exact: true }).waitFor();
      assert.deepEqual(
        await demo
          .locator("form")
          .evaluate((el: HTMLFormElement) =>
            new FormData(el).getAll("files").map((file) => (file as File).name),
          ),
        ["A.txt", "B.txt"],
      );
      break;
    }
    case "tag-input": {
      assert.equal(await demo.locator("ul.ut-control-row").getAttribute("data-ut-flip-bound"), "true");
      const tags = () =>
        demo.locator("form").evaluate((el: HTMLFormElement) => new FormData(el).getAll("topics"));
      await input.fill("設計");
      await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
      assert.deepEqual(await tags(), ["Design", "Research"]);
      await input.press("Enter");
      await input.fill(" 設計 ");
      await button("Add").click();
      await demo.getByRole("alert").waitFor();
      assert.deepEqual(await tags(), ["Design", "Research", "設計"]);
      await button("Remove Research").press("Space");
      assert.deepEqual(await tags(), ["Design", "設計"]);
      await input.fill("Draft");
      await button("Undo removal").press("Enter");
      assert.deepEqual(await tags(), ["Design", "Research", "設計"]);
      assert.equal(await input.inputValue(), "Draft");
      assert(await button("Undo removal").isDisabled());
      await button("Remove 設計").press("Space");
      assert.deepEqual(await tags(), ["Design", "Research"]);
      assert.ok(await input.evaluate((el) => el === document.activeElement));
      break;
    }
    case "date-range-field": {
      const end = demo.getByLabel("End date");
      await end.fill("2026-04-30");
      await demo.getByRole("alert").waitFor();
      const valid = () => demo.locator("form").evaluate((el: HTMLFormElement) => el.checkValidity());
      assert.equal(await valid(), false);
      await end.fill("2027-01-01");
      assert.equal(await valid(), false);
      await end.fill("2026-05-01");
      assert.equal(await valid(), true);
      assert.deepEqual(
        await demo.locator("form").evaluate((el: HTMLFormElement) => Object.fromEntries(new FormData(el))),
        { "period.start": "2026-05-01", "period.end": "2026-05-01" },
      );
      await button("Reset dates").click();
      await page.waitForFunction(
        () => document.querySelector<HTMLInputElement>('[name="period.end"]')?.value === "2026-05-31",
      );
      break;
    }
    case "empty-state": {
      await button("Clear filter").press("Enter");
      await output("2 results");
      await button("Apply filter").click();
      await output("0 results");
      break;
    }
    case "pagination": {
      const pager = demo.getByRole("navigation", { name: "Pagination" }).first();
      const next = pager.getByRole("button", { name: "Next page" });
      const previous = pager.getByRole("button", { name: "Previous page" });
      const number = (value: number) => pager.getByRole("button", { name: `Page ${value}`, exact: true });
      const position = () => next.evaluate((el) => el.getBoundingClientRect().left);
      const baseline = await position();
      await next.press("Enter");
      assert.equal(await number(501).getAttribute("aria-current"), "page");
      assert.equal(await pager.locator(".ut-pagination-gap").count(), 2);
      await number(1).click();
      await number(2).hover();
      assert.equal(await pager.locator(".ut-pagination-gap").count(), 1);
      const gap = await number(2).evaluate(
        (el) =>
          el.getBoundingClientRect().left -
          el.closest("nav")!.querySelector('[aria-label="Page 1"]')!.getBoundingClientRect().right,
      );
      assert(Math.abs(gap - 4) <= 1);
      assert(Math.abs((await position()) - baseline) <= 1);
      await number(1000).hover();
      await number(1000).click();
      assert(await next.isDisabled());
      assert(Math.abs((await position()) - baseline) <= 1);
      await pager.evaluate((el) => {
        el.style.inlineSize = "230px";
      });
      try {
        const input = pager.getByRole("textbox", { name: "Current page of 1000" });
        await input.waitFor();
        await pager.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
        assert(
          await pager.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          "Hidden glide exceeds compact width",
        );
        await previous.hover();
        await previous.click();
        assert.equal(await input.inputValue(), "999");
        const compact = await position();
        for (const [value, key] of [
          ["0", "Enter"],
          ["1001", "Enter"],
          ["2", "Escape"],
        ] as const) {
          await input.fill(value);
          await input.press(key);
          assert.equal(await input.inputValue(), "999");
        }
        await input.fill("2");
        await input.press("Enter");
        assert.equal(await input.inputValue(), "2");
        assert(await input.evaluate((el) => el === document.activeElement));
        await next.hover();
        assert((await input.isVisible()) && (await previous.isVisible()) && (await number(1000).isHidden()));
        assert(Math.abs((await position()) - compact) <= 1);
        await previous.click();
        assert(await previous.isDisabled());
        assert.equal(await input.inputValue(), "1");
      } finally {
        await pager.evaluate((el) => el.style.removeProperty("inline-size"));
      }
      assert.equal(await number(1).getAttribute("aria-current"), "page");
      const copy = page.getByRole("button", { name: "Copy code" });
      await copy.scrollIntoViewIfNeeded();
      await page.locator('astro-island[component-export="CodeBlock"]:not([ssr])').waitFor();
      await page.evaluate(() => {
        let denied = true;
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            async writeText(value: string) {
              if (denied) {
                denied = false;
                throw new DOMException("Denied", "NotAllowedError");
              }
              document.body.dataset.copied = value;
            },
          },
        });
      });
      await copy.click();
      await copy.getByText("Copy failed", { exact: true }).filter({ visible: true }).waitFor();
      await copy.click();
      await copy.getByText("Copied", { exact: true }).filter({ visible: true }).waitFor();
      assert.equal(
        await page.locator("body").getAttribute("data-copied"),
        await page.locator(".ut-code-body code").textContent(),
      );
      break;
    }
    case "alert-dialog":
      await button("Discard draft").click();
      await page.getByRole("alertdialog").waitFor();
      assert.ok(await page.locator("[data-cancel]").evaluate((el) => el === document.activeElement));
      await page.mouse.click(5, 5);
      await page.getByRole("alertdialog").waitFor();
      await dismiss();
      await page.getByRole("alertdialog").waitFor({ state: "hidden" });
      await output("Draft available");
      break;
    case "autocomplete":
      await input.fill("Gru");
      await popup.getByRole("option", { name: "Gruvbox" }).click();
      assert.equal(await input.inputValue(), "Gruvbox");
      await input.fill("Unlisted");
      await dismiss();
      assert.equal(await input.inputValue(), "Unlisted");
      break;
    case "avatar":
      await demo.getByRole("img", { name: "Utsuri" }).waitFor();
      assert.ok(
        await demo
          .locator("img")
          .first()
          .evaluate((el) => el instanceof HTMLImageElement && el.naturalWidth > 0),
      );
      break;
    case "checkbox-group": {
      const checks = demo.getByRole("checkbox");
      await checks.nth(1).click();
      assert.ok((await checks.first().isChecked()) && (await checks.nth(1).isChecked()));
      break;
    }
    case "collapsible":
      await button("Palette details").press("Space");
      await demo.getByText(/Sixteen base colors/).waitFor();
      await press("Enter");
      await demo.getByText(/Sixteen base colors/).waitFor({ state: "hidden" });
      break;
    case "select": {
      const trigger = demo.locator(".ut-select-trigger").filter({ hasText: "Region:" });
      const capture = async () => {
        await trigger.click();
        const options = popup.locator(".ut-select-item");
        await options.first().waitFor();
        return options.evaluateAll((items) =>
          items.map((item) => {
            const label = item.firstElementChild!;
            const slot = item.lastElementChild!;
            return [
              item.clientWidth,
              item.clientHeight,
              label.clientWidth,
              label.clientHeight,
              slot.clientWidth,
            ];
          }),
        );
      };
      const initial = await capture();
      assert.equal(initial.length, 3);
      await popup.getByText("Region: AP Northeast", { exact: true }).click();
      await popup.locator(".ut-select-content").waitFor({ state: "hidden" });
      assert.deepEqual(await capture(), initial, "Selecting a different option changed row geometry");
      await dismiss();
      break;
    }
    case "combobox":
      await demo.locator(".ut-select-trigger").click();
      await popup.locator(".ut-select-input").waitFor();
      const slots = await popup
        .locator(".ut-select-item")
        .evaluateAll((options) =>
          options.map((option) => option.querySelector(".ut-indicator-slot")?.clientWidth),
        );
      assert.ok(slots.length > 1 && slots.every((width) => width && width === slots[0]));
      await popup.locator(".ut-select-input").fill("Tokyo");
      await popup.getByText("Tokyo Night").click();
      await demo.locator(".ut-select-trigger").filter({ hasText: "Tokyo Night" }).waitFor();
      break;
    case "context-menu":
      await demo.locator(".ut-context").press("Shift+F10");
      await popup.getByRole("menuitem", { name: "Mark ready" }).waitFor();
      await dismiss();
      await popup.getByRole("menuitem", { name: "Mark ready" }).waitFor({ state: "hidden" });
      await demo.locator(".ut-context").click({ button: "right" });
      await actions();
      break;
    case "field":
    case "form":
      await button("Save preset").click();
      await demo.getByText("Enter a longer preset name.").waitFor();
      await demo.getByLabel("Preset name", { exact: true }).first().fill("Twilight");
      await button("Save preset").click();
      await output("Saved Twilight");
      break;
    case "fieldset":
      await demo.getByText("Postal code").click();
      assert.equal(
        await demo.getByLabel("Postal code").evaluate((el) => document.activeElement === el),
        true,
      );
      break;
    case "menubar":
      await demo.getByText("File", { exact: true }).press("ArrowDown");
      await actions();
      break;
    case "meter":
      await button("Increase Used space (GB)").click();
      assert.equal(await demo.getByRole("meter").getAttribute("aria-valuenow"), "63");
      break;
    case "navigation-menu":
      await button("Foundations").press("Enter");
      await popup.getByRole("link", { name: "Colors" }).waitFor();
      assert.ok(
        await popup
          .getByRole("link", { name: "Private library" })
          .evaluate((el) => el.ariaDisabled === "true" && !el.hasAttribute("href") && el.tabIndex < 0),
      );
      await dismiss();
      break;
    case "number-field":
      await button("Increase Columns").click();
      assert.equal(await input.inputValue(), "5");
      await input.press("ArrowDown");
      assert.equal(await input.inputValue(), "4");
      break;
    case "otp-field":
      await input.click();
      await page.keyboard.type("123456");
      assert.deepEqual(
        await demo
          .locator(".ut-otp .ut-input")
          .evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value)),
        [..."123456"],
      );
      break;
    case "preview-card":
      await demo.getByRole("link", { name: "Color and tokens" }).hover();
      await popup.getByText("Explore the palettes and compare their contrast.").waitFor();
      await dismiss();
      break;
    case "scroll-area": {
      const viewport = demo.getByRole("region", { name: "Palette library" });
      await viewport.press("PageDown");
      await page.waitForFunction((el) => el.scrollTop > 0, await viewport.elementHandle());
      const delta = await demo
        .locator(".ut-scroll-track")
        .first()
        .evaluate(
          (el) =>
            el.closest(".ut-scroll-area")!.getBoundingClientRect().right - el.getBoundingClientRect().right,
        );
      assert.ok(Math.abs(delta) < 2);
      const thumb = demo.locator('.ut-scroll-track[data-orientation="vertical"] .ut-scroll-thumb');
      const box = await thumb.boundingBox();
      assert.ok(box && box.width >= 4 && box.height > 0, "Scroll thumb must have visible area");
      await viewport.evaluate((el) => {
        el.firstElementChild!.setAttribute("style", "width: 1800px");
      });
      const horizontal = demo.locator('.ut-scroll-track[data-orientation="horizontal"] .ut-scroll-thumb');
      await horizontal.waitFor();
      await page.waitForFunction(
        (el) =>
          ["::before", "::after"].every((part) => {
            const style = getComputedStyle(el, part);
            return (
              style.content !== "none" && style.pointerEvents === "none" && style.backdropFilter !== "none"
            );
          }),
        await viewport.elementHandle(),
        { timeout: 2000 },
      );
      const h = await horizontal.boundingBox();
      assert.ok(h && h.height >= 4 && h.width > 0, "Horizontal thumb must have visible area");
      break;
    }
    case "toggle":
    case "toggle-group": {
      const toggle = demo.locator("[aria-pressed]").first();
      const value = await toggle.getAttribute("aria-pressed");
      await toggle.press("Space");
      assert.notEqual(await toggle.getAttribute("aria-pressed"), value);
      if (value === "true") await toggle.press("Space");
      await checkPersistentHover(toggle);
      break;
    }
    case "toolbar":
      await button("Reset").press("ArrowRight");
      assert.ok(await button("Larger").evaluate((el) => document.activeElement === el));
      await press("Enter");
      await output("18px");
      break;
    case "tooltip":
      await button("Keyboard shortcut").hover();
      await page.locator(".ut-tooltip-content").filter({ hasText: "Ctrl + K" }).waitFor();
      await dismiss();
      break;
  }
}
