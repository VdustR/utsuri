import assert from "node:assert/strict";
import { css } from "./isolated-styles.mjs";

export async function verifyFocus(page) {
  try {
    for (const forcedColors of ["none", "active"]) {
      await page.emulateMedia({ forcedColors, reducedMotion: "reduce" });
      await page.keyboard.press("Tab");
      const failures = await page.evaluate((css) => {
        const host = document.createElement("div");
        host.style.cssText = "position:fixed;left:-600px;top:0;width:300px";
        document.body.append(host);
        const root = host.attachShadow({ mode: "open" });
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        root.adoptedStyleSheets = [sheet];
        root.innerHTML = `
          <a class="ut-link" href="#test">Destination</a>
          <div class="ut-prose"><a href="#test">Reading</a></div>
          <button class="ut-btn" disabled>Disabled</button>
          <button class="ut-btn" aria-disabled="true">Unavailable</button>
          <div class="ut-input-group" data-invalid="true"><input></div>
          <div class="ut-composer"><textarea class="ut-composer-input"></textarea></div>
          <div class="ut-color-picker-control"><input class="ut-color-hex"></div>
          <span style="color:var(--ut-link);border-color:var(--ut-danger)"></span>`;
        const failures = [];
        const probe = getComputedStyle(root.querySelector("span"));
        const forced = matchMedia("(forced-colors: active)").matches;
        if (forced) {
          const backdrop = document.createElement("div");
          backdrop.className = "ut-dialog-backdrop";
          const dialog = document.createElement("dialog");
          dialog.className = "ut-native-dialog";
          root.append(backdrop, dialog);
          dialog.showModal();
          for (const style of [getComputedStyle(backdrop), getComputedStyle(dialog, "::backdrop")]) {
            if (style.backdropFilter !== "none" || !style.backgroundColor.startsWith("rgb("))
              failures.push("Forced colors require a solid backdrop");
          }
          dialog.close();
          dialog.remove();
          backdrop.remove();
        }
        for (const el of root.querySelectorAll("a, button, input, textarea")) {
          if (
            el.matches("a") &&
            (getComputedStyle(el).textDecorationLine !== "underline" ||
              getComputedStyle(el).textUnderlineOffset === "auto")
          )
            failures.push("missing link cue");
          const owner = el.matches("a") ? el : (el.parentElement ?? el);
          const before = owner.getBoundingClientRect();
          el.focus({ preventScroll: true });
          if (el.disabled) {
            if (root.activeElement === el) failures.push("native disabled");
            continue;
          }
          const s = getComputedStyle(owner);
          const after = owner.getBoundingClientRect();
          if (
            !el.matches(":focus-visible") ||
            s.outlineStyle !== "solid" ||
            s.outlineWidth !== "2px" ||
            s.outlineColor === "rgba(0, 0, 0, 0)" ||
            (forced && s.getPropertyValue("--ut-focus").trim() !== "Highlight") ||
            (!forced && s.outlineColor !== probe.color) ||
            (owner !== el && getComputedStyle(el).outlineStyle !== "none") ||
            (!forced && owner.dataset.invalid && s.borderTopColor !== probe.borderTopColor) ||
            before.width !== after.width ||
            before.height !== after.height
          ) {
            failures.push([owner.className, s.outline, getComputedStyle(el).outline, s.borderTopColor]);
          }
        }
        host.remove();
        return failures;
      }, css);
      assert.deepEqual(
        failures,
        [],
        `No-reset shadow focus in forced colors ${forcedColors}: ${JSON.stringify(failures)}`,
      );
    }
  } finally {
    await page.emulateMedia({ forcedColors: "none", reducedMotion: "no-preference" });
  }
  console.log("PASS [focus] Shadow DOM, no-reset, delegated rings, disabled, invalid and forced colors");
}
