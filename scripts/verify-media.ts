import assert from "node:assert/strict";
import type { Page, CDPSession } from "playwright-core";

const sessions = new WeakMap<Page, CDPSession>();

export async function setTransparency(page: Page, value: "reduce" | "no-preference" = "no-preference") {
  let session = sessions.get(page);
  if (!session) {
    session = await page.context().newCDPSession(page);
    sessions.set(page, session);
  }
  await session.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value }],
  });
  assert.equal(
    await page.evaluate(() => matchMedia("(prefers-reduced-transparency: reduce)").matches),
    value === "reduce",
  );
}
