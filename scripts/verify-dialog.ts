import type { Locator } from "playwright-core";

export async function openDestructiveDialog(trigger: Locator) {
  await trigger.click();
  const dialog = trigger.page().locator(".ut-dialog-content:visible");
  await dialog.locator("[data-cancel]:focus").waitFor({ timeout: 1500 });
  return async () => {
    const page = trigger.page();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden", timeout: 1500 });
    await trigger.and(page.locator(":focus")).waitFor({ timeout: 1500 });
  };
}
