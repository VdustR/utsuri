import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

export async function verifyCopyMenu(page: Page, analytics: boolean) {
  const trigger = page.getByRole("button", { name: analytics ? /^Actions for / : /^Actions$/ }).first();
  await trigger.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await trigger.focus();
  const geometry = () =>
    trigger.evaluate((el) => {
      const row = el.closest("tr") ?? el.parentElement!;
      return [el, row, row.nextElementSibling, row.querySelector("output, [role=status]")].map((node) => {
        if (!node) return null;
        const { x, y, width, height } = node.getBoundingClientRect();
        return [x, y, width, height];
      });
    });
  const initial = await geometry();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  try {
    await trigger.press("Enter");
    const item = page.getByRole("menuitem", { name: analytics ? /Copy Endpoint ID/ : /Copy Token CSS/ });
    await item.press("Enter");
    await page
      .getByRole("status")
      .filter({ hasText: analytics ? "ID copied" : "Copied" })
      .first()
      .waitFor();
    await item.waitFor({ state: "hidden" });
    await trigger.and(page.locator(":focus")).waitFor();
    assert.deepEqual(await geometry(), initial);
  } finally {
    await page.evaluate(() => Reflect.deleteProperty(navigator, "clipboard"));
  }
}

export async function auditKeyboardPath(page: Page) {
  const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]');
  const failures = new Set<string>();
  const counts = [];
  const virtual = page.url().split("/").filter(Boolean).at(-1) === "table";
  if (virtual) await demo.locator('tr[data-index="0"]').first().waitFor();
  let row = 0;
  for (const reverse of [false, true]) {
    if (!reverse || !virtual)
      await demo.evaluate((root, backwards) => {
        const anchor = document.createElement("button");
        if (backwards) root.after(anchor);
        else root.before(anchor);
        anchor.focus();
        anchor.remove();
      }, reverse);
    let count = 0;
    for (; count < 100; count++) {
      await page.keyboard.press(reverse ? "Shift+Tab" : "Tab");
      const issue = await demo.evaluate(async (root) => {
        await new Promise(requestAnimationFrame);
        const el = document.activeElement;
        if (!el || !root.contains(el)) return null;

        const owner = el.closest(".ut-slider-thumb, .ut-table-check") ?? el;
        const box = owner.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) return "";
        const center = () => {
          const rect = owner.getBoundingClientRect();
          return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        };
        let hit = center();
        if (hit?.closest(".ut-tooltip-content")) {
          const deadline = performance.now() + 250;
          do {
            await new Promise(requestAnimationFrame);
            if (document.activeElement !== el) return "Focus moved during tooltip dismissal";
            hit = center();
          } while (hit?.closest(".ut-tooltip-content") && performance.now() < deadline);
        }
        if (owner.contains(hit)) return "";
        return `${el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 40) || el.className} behind ${hit ? hit.localName + "." + hit.getAttribute("class") : "viewport edge"}`;
      });
      if (issue === null) break;
      if (virtual) {
        const label = await page
          .locator("tr[data-index] :focus")
          .evaluateAll((nodes) => nodes[0]?.getAttribute("aria-label"));
        if (label) {
          row += reverse ? -1 : 1;
          const expected = "Actions for utsuri-node-" + String(row).padStart(5, "0");
          if (label !== expected) failures.add(`Expected focus on ${expected}, got ${label}`);
          if (!reverse && row === 50) {
            if (issue) failures.add(issue);
            count++;
            break;
          }
        }
      }
      if (issue) failures.add((reverse ? "Shift+Tab " : "Tab ") + issue);
    }
    if (count === 100) failures.add("Keyboard path did not exit the demo");
    if (virtual && row !== (reverse ? 1 : 50)) failures.add(`Virtual table traversal ended at row ${row}`);
    counts.push(count);
  }
  return { counts, failures: [...failures] };
}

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
  const focused = (control: Locator) => control.and(page.locator(":focus")).waitFor({ timeout: 1000 });
  const output = (text: string) => demo.locator("output").filter({ hasText: text }).first().waitFor();
  const input = demo.locator("input:visible").first();
  const waitForFlip = async (lists: Locator) => {
    await lists.first().waitFor({ state: "attached" });
    await lists.and(page.locator(':not([data-ut-flip-bound="true"])')).first().waitFor({ state: "detached" });
  };
  const popup = page.locator("[data-base-ui-portal]");
  const checkPopupBoundary = async () => {
    const panel = popup.locator(".ut-menu-content, .ut-select-content");
    assert.equal(await panel.evaluate((el) => getComputedStyle(el).overscrollBehaviorY), "contain");
    assert.equal(await panel.evaluate((el) => getComputedStyle(el).overflowY), "auto");
    assert.notEqual(await panel.evaluate((el) => getComputedStyle(el).maxBlockSize), "none");
  };
  const actions = async () => {
    await checkPopupBoundary();
    const lock = popup.getByRole("menuitem", { name: "Lock" });
    await lock.waitFor();
    assert.equal(await lock.getAttribute("aria-disabled"), "true");
    await popup.getByText("Mark ready").click();
    await output("Ready");
  };
  switch (slug) {
    case "button": {
      const primary = button("Primary");
      await primary.hover();
      await page.mouse.down();
      await page.mouse.move(1, 1);
      await page.mouse.up();
      assert.equal(await demo.getByText("Clicked Primary").count(), 0);
      await primary.press("Space");
      await output("Clicked Primary");
      await focused(primary);
      break;
    }
    case "card":
      await button("Inspect").press("Enter");
      await demo.getByText("Cluster metrics opened in this demo.").first().waitFor();
      break;
    case "divider": {
      const rule = demo.getByRole("separator").filter({ hasText: "Optical Tokens" });
      assert.equal(await rule.getAttribute("aria-orientation"), "horizontal");
      assert.equal(await rule.evaluate((el) => el.tabIndex), -1);
      const link = demo.getByRole("link", { name: "Export" });
      const [file] = await Promise.all([page.waitForEvent("download"), link.click()]);
      assert.equal(file.suggestedFilename(), "color-metadata.txt");
      assert.equal(await file.failure(), null);
      break;
    }
    case "accordion": {
      const trigger = demo.getByRole("button", { name: /How do I start/ });
      const initial = await trigger.getAttribute("aria-expanded");
      await trigger.press("Enter");
      assert.notEqual(await trigger.getAttribute("aria-expanded"), initial);
      await press("Space");
      assert.equal(await trigger.getAttribute("aria-expanded"), initial);
      await focused(trigger);
      break;
    }
    case "segmented-control":
    case "radio-group": {
      const current = demo.getByRole("radio", { checked: true }).first();
      const original = await current.elementHandle();
      await current.press("ArrowRight");
      await focused(current);
      assert.equal(await original.getAttribute("aria-checked"), "false");
      await press("ArrowLeft");
      assert.equal(await original.getAttribute("aria-checked"), "true");
      break;
    }
    case "command-palette":
    case "dialog":
    case "drawer":
    case "popover": {
      const trigger = demo.getByRole("button").first();
      await trigger.press("Enter");
      const panel = page.getByRole("dialog").first();
      await panel.waitFor();
      await dismiss();
      await panel.waitFor({ state: "hidden" });
      await focused(trigger);
      break;
    }
    case "input": {
      const secret = demo.locator('input[type="password"]').first();
      await secret.fill("Example-123");
      const field = await secret.elementHandle();
      const reveal = button("Show token");
      await secret.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 5));
      await reveal.click();
      assert.deepEqual(
        await field!.evaluate((el) => {
          const input = el as HTMLInputElement;
          return [input.type, input.selectionStart, input.selectionEnd, input === document.activeElement];
        }),
        ["text", 2, 5, true],
      );
      assert.equal(await reveal.getAttribute("aria-pressed"), "true");
      await reveal.press("Enter");
      await reveal.press("Space");
      await reveal.press("Space");
      assert.equal(await secret.inputValue(), "Example-123");
      await button("Clear search").click();
      assert.equal(await demo.locator("input:focus").inputValue(), "");
      break;
    }
    case "checkbox":
    case "switch": {
      const toggle = demo.getByRole(slug).first();
      const before = await toggle.getAttribute("aria-checked");
      await toggle.press("Space");
      assert.equal(await toggle.getAttribute("aria-checked"), String(before !== "true"));
      await toggle.hover();
      await page.mouse.down();
      try {
        if (slug === "switch") {
          const thumb = await toggle.locator(".ut-switch-thumb").evaluate(async (el) => {
            await Promise.all(el.getAnimations().map((animation) => animation.finished));
            return { width: el.clientWidth, pressed: el.getBoundingClientRect().width };
          });
          assert.equal(thumb.width, 18);
          assert.ok(Math.abs(thumb.pressed - 22) < 0.1);
        }
      } finally {
        await page.mouse.up();
      }
      assert.equal(await toggle.getAttribute("aria-checked"), before);
      if (slug === "checkbox") {
        const parent = demo.getByRole("checkbox", { name: "Select all permissions" });
        const selected = demo
          .locator("section")
          .filter({ has: page.getByRole("checkbox", { name: "Select all permissions" }) })
          .getByRole("checkbox", { checked: true });
        assert.equal(await parent.getAttribute("aria-checked"), "mixed");
        const mark = parent.locator("svg > g");
        const dash = await mark.innerHTML();
        await parent.press("Space");
        assert.equal(await parent.getAttribute("aria-checked"), "true");
        assert.notEqual(await mark.innerHTML(), dash);
        assert.equal(await selected.count(), 5);
        await parent.press("Space");
        assert.equal(await parent.getAttribute("aria-checked"), "false");
        assert.equal(await selected.count(), 0);
        await demo.getByRole("checkbox", { name: "Read OKLCH tokens & presets" }).click();
        assert.equal(await parent.getAttribute("aria-checked"), "mixed");
        assert.equal(await mark.innerHTML(), dash);
      }
      break;
    }
    case "slider": {
      const slider = demo.getByRole("slider", { name: "Specular Rim Opacity" });
      await slider.press("End");
      assert.equal(await slider.inputValue(), "100");
      await press("Home");
      assert.equal(await slider.inputValue(), "0");
      break;
    }
    case "badge": {
      const name = demo.getByLabel("New tag name");
      await name.fill("Testing");
      await button("Add Tag").click();
      await button("Remove Testing").press("Enter");
      await focused(button("Undo removal"));
      await press("Enter");
      await button("Remove Testing").waitFor();
      break;
    }
    case "charts": {
      await button("Pause").click();
      const revenue = demo.locator('.ut-rolling-number:has(> .ut-sr-only:text("$"))');
      const amount = async () =>
        Number((await revenue.locator(".ut-sr-only").textContent())?.replace(/[^0-9]/g, ""));
      const before = await amount();
      await button("+$1,250").press("Enter");
      assert.equal(await amount(), before + 1250);
      await demo.getByRole("button", { name: /^(?:Resume|Jump to Live)/ }).click();
      break;
    }
    case "breadcrumb": {
      const trail = demo.getByRole("navigation", { name: "Repository path" });
      const current = trail.locator('[aria-current="page"]');
      const initial = await current.innerText();
      await button("Up One Level").press("Enter");
      assert.notEqual(await current.innerText(), initial);
      await button("Drill Down").press("Enter");
      assert.equal(await current.innerText(), initial);
      break;
    }
    case "color-picker": {
      const hex = demo.getByLabel("Accent Anchor hex");
      const initial = await hex.inputValue();
      await hex.fill("#zz");
      await press("Tab");
      assert.equal(await hex.inputValue(), initial);
      await button("Select #3a94c5").first().press("Enter");
      await output("#3a94c5");
      break;
    }
    case "virtual-list": {
      const stream = demo.locator("[data-vlist-tier1]");
      await button("Jump to #5,000").click();
      await stream.getByText("EVT-05000").waitFor();
      await button("Top").click();
      await stream.getByText("EVT-00001").waitFor();
      break;
    }
    case "progress": {
      const bar = demo.getByRole("progressbar", { name: "Package Build" });
      await button("Complete").press("Enter");
      assert.equal(await bar.getAttribute("aria-valuenow"), "100");
      await button("-20%").press("Enter");
      assert.equal(await bar.getAttribute("aria-valuenow"), "80");
      await verifyFill(bar);
      break;
    }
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
      const parent = demo.getByRole("menu", { name: "Primary nested menu" });
      await parent.getByRole("menuitem", { name: "Export Theme" }).press("Enter");
      const child = demo.getByRole("menu", { name: "Export Theme" });
      await child.getByRole("menuitem", { name: "Ghostty Config" }).press("Enter");
      await demo
        .locator("section")
        .filter({ has: page.getByRole("menu", { name: "Primary nested menu" }) })
        .getByText("Selected Export Theme → Ghostty Config")
        .waitFor();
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
      await waitForFlip(demo.locator(".ut-timeline"));
      break;
    }
    case "upload-queue": {
      await waitForFlip(demo.locator(".ut-upload > ul"));
      await button("Simulate first attempt failure").click();
      const file = { name: "Draft.txt", mimeType: "text/plain", buffer: Buffer.from("Example") };
      await demo.locator('input[type="file"]').setInputFiles(file);
      await button("Retry Draft.txt").click();
      await button("Cancel Draft.txt").click();
      await demo.getByRole("status").filter({ hasText: "Canceled" }).waitFor();
      await button("Retry Draft.txt").press("Enter");
      await demo.getByRole("status").filter({ hasText: "Complete" }).waitFor();
      await focused(button("Remove Draft.txt"));
      await button("Remove Draft.txt").press("Enter");
      assert.equal(await demo.locator("li").count(), 0);
      await focused(button("Browse files"));
      await button("Simulate first attempt failure").click();
      await demo.locator('input[type="file"]').setInputFiles(file);
      await button("Cancel Draft.txt").focus();
      await button("Browse files").focus();
      await demo.getByRole("status").filter({ hasText: "Complete" }).waitFor();
      await focused(button("Browse files"));
      await button("Remove Draft.txt").click();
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
      await waitForFlip(rows("Search services..."));
      assert.equal(await rows("Filter 10,000 nodes...").getAttribute("data-ut-flip-bound"), null);
      await search.fill("missing-service-42");
      await button("Clear filter").press("Enter");
      assert.equal(await search.inputValue(), "");
      await focused(search);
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
      await zone.and(page.locator("[data-dragging]")).waitFor({ timeout: 1000 });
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
      await waitForFlip(demo.locator("ul.ut-control-row"));
      assert.equal(await button("Undo removal").count(), 0);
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
      await button("Undo removal").waitFor({ state: "detached" });
      await button("Remove 設計").press("Space");
      assert.deepEqual(await tags(), ["Design", "Research"]);
      await focused(input);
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
      const beforeCopyBox = await copy.boundingBox();
      await copy.click();
      await page.locator(".ut-tooltip-content").filter({ hasText: "Copy failed" }).waitFor();
      await copy.click();
      await copy.locator(':scope + [role="status"]').filter({ hasText: "Copied" }).waitFor();
      assert.equal(await copy.innerText(), "Copied");
      assert.deepEqual(await copy.boundingBox(), beforeCopyBox);
      assert.equal(
        await page.locator("body").getAttribute("data-copied"),
        await page.locator(".ut-code-body code").textContent(),
      );
      break;
    }
    case "alert-dialog":
      await button("Discard draft").click();
      await page.getByRole("alertdialog").waitFor();
      await focused(page.locator("[data-cancel]"));
      await page.mouse.click(5, 5);
      await page.getByRole("alertdialog").waitFor();
      await dismiss();
      await page.getByRole("alertdialog").waitFor({ state: "hidden" });
      await output("Draft available");
      break;
    case "autocomplete":
      await input.fill("Gru");
      await checkPopupBoundary();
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
        await checkPopupBoundary();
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
      await demo.getByText("Applied · ap-east / tpe-1").waitFor();
      const apply = button("Apply Target");
      await apply.press("Enter");
      await demo.getByText("Applied · ap-northeast / tyo-1").waitFor();
      assert.ok(await apply.isDisabled());
      break;
    }
    case "combobox":
      await demo.locator(".ut-select-trigger").click();
      await popup.locator(".ut-select-input").waitFor();
      await checkPopupBoundary();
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
      await verifyFill(demo.getByRole("meter"));
      break;
    case "navigation-menu":
      await button("Foundations").press("Enter");
      await popup.getByRole("link", { name: "Colors" }).waitFor();
      await checkPopupBoundary();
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
    case "flow-view": {
      const studio = demo.getByRole("textbox", { name: "Studio name" });
      await studio.fill("Mika");
      const back = button("Back");
      await button("Continue").press("Enter");
      await demo.getByRole("heading", { name: "Choose a palette" }).waitFor();
      await focused(demo.getByRole("heading", { name: "Choose a palette" }));
      await studio.waitFor({ state: "detached" });
      await back.press("Enter");
      await focused(button("Continue"));
      assert.equal(await studio.inputValue(), "Mika");
      await back.waitFor({ state: "detached" });
      break;
    }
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
      await focused(button("Larger"));
      await press("Enter");
      await output("18px");
      break;
    case "tooltip":
      await button("Keyboard shortcut").hover();
      await page.locator(".ut-tooltip-content").filter({ hasText: "Ctrl + K" }).waitFor();
      await dismiss();
      break;
    default:
      throw new Error("Missing interaction review for " + slug);
  }
}

async function verifyFill(bar: Locator) {
  const original = await bar.getAttribute("dir");
  try {
    for (const direction of ["ltr", "rtl"]) {
      const result = await bar.evaluate(async (root, dir) => {
        root.setAttribute("dir", dir);
        const fill = root.querySelector(".ut-progress-indicator")!;
        await Promise.all(fill.getAnimations().map((animation) => animation.finished));
        const track = fill.parentElement!;
        const rect = fill.getBoundingClientRect();
        const min = Number(root.getAttribute("aria-valuemin"));
        const max = Number(root.getAttribute("aria-valuemax") ?? 100);
        const value = Number(root.getAttribute("aria-valuenow"));
        const sign = getComputedStyle(root).direction === "rtl" ? 1 : -1;
        return {
          width: rect.width,
          track: track.clientWidth,
          offset: rect.left - track.getBoundingClientRect().left - track.clientLeft,
          expected: (sign * track.clientWidth * (max - value)) / (max - min),
        };
      }, direction);
      assert.ok(result.width > 0 && Math.abs(result.width - result.track) < 1, JSON.stringify(result));
      assert.ok(Math.abs(result.offset - result.expected) < 1, JSON.stringify(result));
    }
  } finally {
    await bar.evaluate((root, dir) => {
      if (dir === null) root.removeAttribute("dir");
      else root.setAttribute("dir", dir);
    }, original);
  }
}

export async function auditForcedColors(page: Page) {
  return page.locator('astro-island[component-export="ComponentLiveDemo"]').evaluate((demo) => {
    if (!matchMedia("(forced-colors: active)").matches) return ["forced colors inactive"];
    const failures = new Set<string>();
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;background:Highlight;color:HighlightText";
    demo.append(probe);
    const { backgroundColor, color } = getComputedStyle(probe);
    probe.remove();
    const visible = (selector: string) =>
      [...demo.querySelectorAll(selector)].filter((el) => el.getClientRects().length);
    const selected = visible(`
      :is(.ut-btn, .ut-icon-btn, .ut-reaction)[aria-pressed=true],
      .ut-tab[aria-selected=true], .ut-segmented-item[aria-checked=true], .ut-pagination-btn[aria-current=page],
      :is(.ut-switch, .ut-checkbox):is([aria-checked=true], [aria-checked=mixed])
    `);
    for (const el of selected) {
      const style = getComputedStyle(el);
      if (el.matches(":disabled, [aria-disabled=true], [data-disabled]")) {
        if (style.outlineStyle === "none")
          failures.add("missing disabled selection outline: " + el.className);
      } else if (
        style.backgroundColor !== backgroundColor ||
        style.color !== color ||
        style.forcedColorAdjust !== "none"
      ) {
        failures.add("missing system selection colors: " + el.className);
      }
    }
    for (const mark of visible(
      ".ut-switch-thumb, .ut-radio-indicator, .ut-slider-indicator, .ut-progress-indicator",
    )) {
      if (getComputedStyle(mark).backgroundColor === getComputedStyle(mark.parentElement!).backgroundColor)
        failures.add("invisible indicator: " + mark.className);
    }
    for (const el of visible(".ut-skeleton")) {
      if (getComputedStyle(el).outlineStyle === "none") failures.add("invisible loading placeholder");
    }
    return [...failures];
  });
}
