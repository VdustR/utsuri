import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import { setTransparency } from "./verify-media";

export async function auditSurfaces(page: Page) {
  return page.evaluate(() => {
    const problems = new Set<string>();
    const surfaces = document.querySelectorAll<HTMLElement>(
      ".ut-card,.ut-app-frame,.ut-slide-frame,.ut-menu-content,.ut-select-content,.ut-popover-content,.ut-tooltip-content,.ut-dialog-content,.ut-drawer-content,.ut-command-dialog,.ut-toast,dialog.ut-native-dialog",
    );
    let count = 0;
    for (const panel of surfaces) {
      if (!panel.offsetWidth || !panel.offsetHeight) continue;
      count++;
      const style = getComputedStyle(panel);
      const name = panel.className;
      if (/^rgba\(|\//.test(style.backgroundColor) || style.backdropFilter !== "none")
        problems.add(name + " needs a solid reading surface");
      if (style.borderLeftStyle === "none" && style.borderRightStyle === "none")
        problems.add(name + " has no edge");
      if (/ 0px 0px 0px 1px/.test(style.boxShadow)) problems.add(name + " has a duplicate perimeter");
    }
    return { count, problems: [...problems] };
  });
}

export async function verifySurfaceStudy(page: Page) {
  const study = page.locator(".site-surface-study");
  const trigger = study.getByRole("button", { name: "Change background" });
  const panel = page.locator(".ut-dialog-content:visible");
  const backdrop = page.locator(".ut-dialog-backdrop:visible");
  for (const reduce of [false, true]) {
    await setTransparency(page, reduce ? "reduce" : "no-preference");
    await trigger.click();
    await panel.waitFor();
    const glass = await backdrop.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.backdropFilter, style.backgroundColor];
    });
    if (reduce) {
      assert.equal(glass[0], "none");
      assert.match(glass[1]!, /^rgb\(/);
    } else assert.match(glass[0]!, /^blur\(/);
    await panel.locator(".ut-select-trigger").click();
    const choice = page.getByRole("option", { name: reduce ? "Raised" : "Canvas", exact: true });
    await choice.waitFor();
    const report = await auditSurfaces(page);
    assert.deepEqual(report.problems, []);
    await choice.click();
    await panel.getByRole("button", { name: reduce ? "Cancel" : "Apply" }).click();
    await panel.waitFor({ state: "hidden" });
    assert.match(await study.locator("output").innerText(), /--ut-canvas$/);
  }
  await setTransparency(page);
}
