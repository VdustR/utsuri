import { openDestructiveDialog } from "../../scripts/verify-dialog.ts";
import { verifyEmbedded } from "./verify-embedded.mjs";
import { verifyCoreBugs } from "./verify-core-bugs.mjs";
import { verifyOverlays } from "./verify-overlays.mjs";
import { verifyPrimitives } from "./verify-primitives.mjs";
import { verifyDefaults } from "./verify-defaults.mjs";
import { verifyAdoption } from "./verify-adoption.mjs";
import { verifyFeedback } from "./verify-feedback.mjs";
import { verifyNav } from "./verify-nav.mjs";
import { verifyFocus } from "./verify-focus.mjs";
import { verifyColors } from "./verify-colors.mjs";
import { verifyCharts } from "./verify-charts.mjs";
import { verifyWrap } from "./verify-wrap.mjs";
import { verifyType } from "./verify-type.mjs";
import { verifyInitialSegmentedPaint, verifyOpticsSegmented } from "./verify-optics.mjs";
import { verifyOpenEdges, verifyPinnedEdges, verifyScroll } from "./verify-scroll.mjs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";

const server = await preview({
  root: process.cwd(),
  preview: { host: "127.0.0.1", port: 0 },
});

const pageErrors = [];
const consoleErrors = [];
let browser;

async function checkPanelEdges(body, label) {
  await body.waitFor();
  const result = await body.evaluate((el) => {
    const panel = el.parentElement;
    const header = panel.querySelector(".ut-scroll-header");
    const rect = el.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    const scale = bounds.width / panel.offsetWidth;
    const start = bounds.left + (panel.clientLeft + parseFloat(getComputedStyle(panel).paddingLeft)) * scale;
    const padding = parseFloat(getComputedStyle(el).paddingLeft);
    return {
      left: Math.abs(rect.left - start) < 1,
      right:
        Math.abs(
          rect.right -
            bounds.left -
            (panel.clientLeft + panel.clientWidth - parseFloat(getComputedStyle(panel).paddingRight)) * scale,
        ) < 1,
      inset: Math.abs(rect.left + padding * scale - header.getBoundingClientRect().left) < 1,
      contained: getComputedStyle(panel).overscrollBehaviorY === "contain",
      noOverflow:
        panel.scrollWidth === panel.clientWidth &&
        getComputedStyle(el).overflowY === "visible" &&
        getComputedStyle(panel).overflowY === "auto",
      type:
        el.matches(".ut-select-list") ||
        (getComputedStyle(header).textWrapStyle === "balance" &&
          getComputedStyle(el.querySelector(".ut-description") ?? el).textWrapStyle === "pretty"),
    };
  });
  assert.deepEqual(
    result,
    { left: true, right: true, inset: true, contained: true, noOverflow: true, type: true },
    label,
  );
}

try {
  browser = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });

  await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  // Verify 12-step OKLCH neutral ramp rendered
  const swatchCount = await page.locator("#fixture-neutral-ramp .fixture-swatch").count();
  assert.equal(swatchCount, 12, "Expected 12 OKLCH neutral swatches");

  {
    const target = "react";
    const cap = "React";
    const root = page.locator(`[data-target="${target}"]`);

    const trigger = root.locator(".ut-select-trigger");
    await trigger.click();
    await page.waitForTimeout(100);
    const input = page.locator(`input[aria-label="${cap} Search Preset"]`).first();
    await input.waitFor({ state: "visible" });
    const popup = page.locator(".ut-select-content:visible").filter({ has: input });
    const choices = popup.locator(".ut-scroll-header + .ut-select-list");
    assert.equal(await choices.count(), 1, `${target}: Combobox needs a fixed search row`);
    await popup.evaluate((el) => {
      el.style.maxHeight = "84px";
      el.scrollTop = 28;
    });
    await page.waitForFunction(
      (el) =>
        el.scrollTop > 0 &&
        Number(getComputedStyle(el.querySelector(".ut-scroll-header"), "::before").opacity) > 0,
      await popup.elementHandle(),
    );
    await popup.evaluate((el) => {
      el.style.removeProperty("max-height");
      el.scrollTop = 0;
    });
    await checkPanelEdges(choices, `${target}: Combobox edges`);
    await input.focus();
    await cdp.send("Input.imeSetComposition", { text: "ㄖㄡˊ", selectionStart: 3, selectionEnd: 3 });
    await page.keyboard.press("Enter");
    assert.equal(
      await input.isVisible(),
      true,
      `${target}: Combobox should stay open during IME composition`,
    );
    await cdp.send("Input.insertText", { text: "柔和淺色" });
    await page.waitForTimeout(100);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(120);
    assert.match(
      (await trigger.textContent()) ?? "",
      /柔和淺色/,
      `${target}: Combobox should commit IME choice`,
    );

    // 2. Dialog: default focus Cancel, Escape closes & restores focus
    const delBtn = root.locator('button:has-text("Delete Preset")').first();
    const dismissDialog = await openDestructiveDialog(delBtn);
    const body = page.locator(
      ".ut-dialog-content:visible > .ut-scroll-header + .ut-scroll-body:has(+ .ut-scroll-footer)",
    );
    assert.equal(
      await body.count(),
      1,
      `${target}: Dialog title and actions must flank the scrolling content`,
    );
    assert.equal(await page.locator(".ut-dialog-content:visible").getAttribute("data-agent-hidden"), "");
    assert.equal(
      await page
        .locator(".ut-dialog-content:visible [data-agent-confirm]")
        .getAttribute("data-agent-confirm"),
      "Delete the active preset",
    );
    await checkPanelEdges(body, `${target}: Dialog edges`);
    await dismissDialog();

    const command = page.locator(".ut-command-dialog .ut-command-input");
    await page.keyboard.press("Control+k");
    await command.fill("missing command");
    await page.getByText("No matching commands").waitFor();
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: undefined,
      }),
    );
    await command.fill("copy");
    await page.getByRole("option", { name: /Copy CSS Tokens/ }).waitFor();
    await command.press("Enter");
    await command.waitFor({ state: "hidden" });
    await root.getByRole("status").filter({ hasText: "Copy failed" }).waitFor();
    assert.equal(await page.locator(".ut-toast").count(), 0);
    await page.keyboard.press("Control+k");
    await command.waitFor();
    assert.equal(await command.inputValue(), "");
    await command.press("Escape");
    await command.waitFor({ state: "hidden" });

    await root.getByRole("button", { name: /Actions/ }).click();
    const item = page.getByRole("menuitem", { name: /Copy/ }).first();
    await item.hover();
    const checkHighlight = async (target, keyboard, danger = false) => {
      await page.waitForFunction(
        ({ el, keyboard, danger }) => {
          const styles = getComputedStyle(el);
          const probe = document.createElement("span");
          probe.style.color = keyboard ? "var(--ut-link)" : "var(--ut-illumination-edge)";
          probe.style.background = danger ? "var(--_highlight)" : "var(--ut-highlight)";
          el.append(probe);
          const expected = getComputedStyle(probe).color;
          const matches =
            (keyboard
              ? styles.outlineColor === expected &&
                styles.outlineOffset === "-2px" &&
                styles.outlineWidth === "2px"
              : styles.boxShadow.includes(expected)) &&
            styles.backgroundColor === getComputedStyle(probe).backgroundColor;
          probe.style.color = danger ? "var(--ut-danger-text)" : "var(--ut-highlight-text)";
          const readable = styles.color === getComputedStyle(probe).color;
          probe.remove();
          return (
            matches &&
            readable &&
            el.hasAttribute("data-highlighted") &&
            (!keyboard || el.matches(":focus-visible"))
          );
        },
        { el: await target.elementHandle(), keyboard, danger },
        { timeout: 2000 },
      );
    };
    await checkHighlight(item, false);
    await page.keyboard.press("ArrowDown");
    await checkHighlight(page.getByRole("menuitem", { name: /Command Palette/ }), true);
    await page.keyboard.press("ArrowDown");
    await checkHighlight(page.getByRole("menuitem", { name: /Reset Preset/ }), true, true);
    await page.waitForFunction(
      (el) => getComputedStyle(el).backgroundColor === "rgba(0, 0, 0, 0)",
      await item.elementHandle(),
    );
    await verifyFeedback(page, root, item);

    await root.getByRole("button", { name: "Info", exact: true }).click();
    const popover = page.locator(".ut-popover-content:visible > .ut-scroll-body");
    await checkPanelEdges(popover, `${target}: Popover edges`);
    await page.keyboard.press("Escape");
    await popover.waitFor({ state: "hidden" });

    // 3. SegmentedControl + Tabs keyboard nav
    await verifyInitialSegmentedPaint(page);
    await root.locator('.ut-segmented-item:has-text("Editorial")').click();
    await page.keyboard.press("ArrowRight");
    const stageChecked = await root
      .locator('.ut-segmented-item:has-text("Stage")')
      .evaluate(
        (el) => el.getAttribute("aria-checked") === "true" || el.getAttribute("data-state") === "checked",
      );
    assert.equal(stageChecked, true, `${target}: SegmentedControl ArrowRight should activate Stage`);

    await root.locator('.ut-tab:has-text("Optics")').click();
    assert.equal(
      await root.locator('.ut-tab-panel:has-text("0-FPS")').isVisible(),
      true,
      `${target}: Optics tab panel should be visible`,
    );

    const opticsSlotsOnTriggers = await root
      .locator(
        '.ut-select-trigger > canvas.ut-optics-slot, .ut-btn:not([data-variant="ghost"]) > canvas.ut-optics-slot',
      )
      .count();
    assert.ok(
      opticsSlotsOnTriggers >= 3,
      `${target}: expected >=3 interactive optics slots, got ${opticsSlotsOnTriggers}`,
    );

    console.log(
      `PASS [${target}] Combobox (IME) + Dialog + SegmentedControl + Tabs + Optics (${opticsSlotsOnTriggers} slots)`,
    );
  }

  const inherited = page.getByRole("button", { name: "Inherited action" });
  const override = page.getByRole("button", { name: "Unlock override" });
  assert.ok(await inherited.isEnabled());
  await page.getByRole("switch", { name: "Fieldset Lock" }).click();
  assert.ok(await inherited.isDisabled());
  assert.ok(await override.isEnabled());
  await override.click();
  assert.ok(await inherited.isEnabled());

  // Verify Shadow DOM isolation, adoptedStyleSheets, theme piercing, and WebGL2 optics inside ShadowRoot
  const shadowCheck = await page.evaluate(() => {
    const host = document.getElementById("fixture-shadow-host");
    const sr = host?.shadowRoot;
    if (!sr) return { ok: false, reason: "missing shadowRoot" };
    const sheets = sr.adoptedStyleSheets.length;
    const slots = sr.querySelectorAll("canvas.ut-optics-slot").length;
    const card = sr.querySelector(".ut-card");
    const bg = card ? getComputedStyle(card).backgroundColor : "";
    return { ok: sheets >= 1 && slots >= 4 && bg !== "rgba(0, 0, 0, 0)", sheets, slots, bg };
  });
  assert.equal(shadowCheck.ok, true, `Shadow DOM verification failed: ${JSON.stringify(shadowCheck)}`);
  console.log(`PASS [shadow-dom] adoptedStyleSheets=${shadowCheck.sheets}, opticsSlots=${shadowCheck.slots}`);

  // Verify Defensive CSS under 320px Worst-Case Stress (zero horizontal overflow)
  await page.locator("#fixture-stress-toggle").click();
  await page.waitForTimeout(240);
  const overflowCheck = await page.evaluate(() => {
    const box = document.getElementById("fixture-stress-box");
    if (!box) return { ok: false, reason: "missing stress box" };
    const offenders = [];
    for (const el of [box, ...box.querySelectorAll("*")]) {
      if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
        // Ignore intentionally truncated single-line ellipsis elements
        const style = getComputedStyle(el);
        if (style.textOverflow === "ellipsis" && style.overflowX === "hidden") continue;
        offenders.push({ tag: el.tagName, cls: el.className, sw: el.scrollWidth, cw: el.clientWidth });
      }
    }
    return { ok: offenders.length === 0 && box.scrollWidth <= box.clientWidth + 1, offenders };
  });
  assert.equal(overflowCheck.ok, true, `Defensive CSS overflow failed: ${JSON.stringify(overflowCheck)}`);
  console.log("PASS [defensive-css] Zero horizontal overflow under 320px worst-case stress");

  await verifyColors(page);
  await verifyOpticsSegmented(page);
  await verifyFocus(page);

  // Verify 0-FPS idle sleep & automatic CSS fallback when optics is disabled
  await page.waitForTimeout(450);
  assert.match((await page.locator("#fixture-fps-text").textContent()) ?? "", /0 FPS/);
  const budget = await page.evaluate(async () => {
    const engine = window.__utsuriOptics;
    const large = document.createElement("div");
    large.style.cssText = "position:fixed;inset:0;width:2000px;height:1500px;pointer-events:none";
    document.body.append(large);
    const detach = engine.attach(large, "ambient");
    try {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const canvas = large.querySelector("canvas");
      for (let i = 0; i < 30 && canvas.width === 300; i++) await frame();
      const area = canvas.width * canvas.height;
      const sleep = engine.totalFrames;
      for (let i = 0; i < 6; i++) await frame();
      return { area, idleDraws: engine.totalFrames - sleep };
    } finally {
      detach();
      large.remove();
    }
  });
  assert.ok(budget.area > 2_000_000 && budget.area <= 2_097_152, JSON.stringify(budget));
  assert.equal(budget.idleDraws, 0, "WebGL kept drawing an idle surface");
  console.log("PASS [optics budget]", budget);
  await page.evaluate(() => window.__utsuriOptics?.setEnabled(false));
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.utOptics), "off");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  assert.equal(
    await page.evaluate(() => window.__utsuriOptics.isEnabled),
    false,
    "Lost the explicit optics opt-out",
  );
  console.log("PASS [optics] Studio Specular WebGL2 0-FPS sleep + CSS fallback");

  await verifyWrap(page);
  await verifyType(page);
  await verifyScroll(page);
  await verifyPinnedEdges(page);
  await verifyOpenEdges(page);
  await verifyNav(page);
  await verifyAdoption(page, server.resolvedUrls.local[0]);
  await verifyDefaults(page, server.resolvedUrls.local[0]);
  await verifyCoreBugs(page, server.resolvedUrls.local[0]);
  await verifyOverlays(page, server.resolvedUrls.local[0]);
  await verifyPrimitives(page, server.resolvedUrls.local[0]);
  await verifyCharts(page, server.resolvedUrls.local[0]);
  await verifyEmbedded(page, server.resolvedUrls.local[0]);
  assert.deepEqual(pageErrors, [], `Unexpected pageerrors: ${pageErrors.join("; ")}`);
  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join("; ")}`);
  console.log("ALL BROWSER CHECKS PASSED");
} finally {
  await browser?.close();
  await server.close();
}
