import assert from "node:assert/strict";
import { join } from "node:path";
import { comparePixels } from "./verify-motion";
import type { Locator, Page } from "playwright-core";

const settle = (page: Page) =>
  page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
const position = (el: Locator) => el.evaluate((node) => node.scrollTop);
const remaining = (el: Locator) =>
  el.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop);
const move = async (el: Locator, top: number) => {
  await el.evaluate((node, top) => node.scrollTo({ top, behavior: "instant" }), top);
  await settle(el.page());
};
const near = (a: number, b: number, reason: string) =>
  assert.ok(Math.abs(a - b) <= 1, reason + " " + a + " vs " + b);
const focused = (el: Locator) => el.and(el.page().locator(":focus")).waitFor();

export async function checkArrival(page: Page) {
  await settle(page);
  return page.evaluate(() => {
    const issues: string[] = [];
    if (Math.abs(scrollY) > 1 || Math.abs(scrollX) > 1) issues.push("Page moved on mount");
    if (document.activeElement !== document.body && document.activeElement !== document.documentElement) {
      issues.push("Focus taken on mount by " + document.activeElement?.outerHTML.slice(0, 70));
    }
    const sidebar = document.querySelector<HTMLElement>(".site-sidebar-inner");
    if (sidebar?.clientHeight) {
      const item = sidebar.querySelector<HTMLElement>('[aria-current="page"]');
      if (!item || !item.offsetHeight) issues.push("Current navigation item is missing or collapsed");
      else {
        const port = sidebar.getBoundingClientRect();
        const rect = item.getBoundingClientRect();
        if (rect.top < port.top - 1 || rect.bottom > port.bottom + 1)
          issues.push("Current navigation item is clipped");
      }
    }
    return issues;
  });
}

export async function verifySidebarBounds(page: Page, base: string) {
  for (const width of [1150, 880]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(base + "/components/data-entry");
    await page.evaluate(() => document.fonts.ready);
    const port = page.locator(".site-sidebar-inner");
    await move(port, 0);
    const heading = port.locator(".ut-nav-heading").first();
    const end = await port.evaluate(
      (el) =>
        el.querySelector(".ut-nav-group")!.getBoundingClientRect().bottom - el.getBoundingClientRect().top,
    );
    const height = await heading.evaluate((el) => el.getBoundingClientRect().height);
    const depth = await port.evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue("--ut-scroll-compact-depth")),
    );
    await heading.evaluate((el) => {
      el.style.background = "repeating-linear-gradient(90deg, black 0 2px, white 2px 4px)";
    });
    for (const remaining of [height + depth + 4, height, height / 2, height, height + depth + 4]) {
      await move(port, end - remaining);
      const state = await heading.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.filter, style.opacity];
      });
      assert.deepEqual(state, ["none", "1"], "Glass belongs to the edge, not the heading");
      if (remaining !== height) continue;
      const glass = await port.evaluate((el) => getComputedStyle(el, "::before").backdropFilter);
      assert.match(glass, /blur\([1-9]/);
      const png = await port.screenshot({ scale: "css" });
      const contrast = await page.evaluate(
        async ({ data, depth }) => {
          const image = await createImageBitmap(
            new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: "image/png" }),
          );
          const ctx = document.createElement("canvas").getContext("2d")!;
          ctx.drawImage(image, 0, 0);
          image.close();
          return [2, Math.round(depth / 2), depth - 2].map((y) => {
            const row = ctx.getImageData(140, y, 32, 1).data;
            const values = row.filter((_, index) => index % 4 === 0);
            return Math.max(...values) - Math.min(...values);
          });
        },
        { data: png.toString("base64"), depth },
      );
      const [edge = NaN, middle = NaN, clear = NaN] = contrast;
      assert.ok(edge < 12 && middle > 25 && middle < 185 && clear > 190, JSON.stringify(contrast));
    }
    await move(port, end - height);
    const railTop = await position(port);
    const link = port.locator(".ut-nav-group").nth(1).locator("a").first();
    await link.evaluate((el) => el.focus({ preventScroll: true }));
    await settle(page);
    const box = await port.boundingBox();
    assert.ok(box);
    const sample = () =>
      page.screenshot({ clip: { x: box.x + 10, y: box.y, width: 180, height: depth }, scale: "css" });
    const still = await sample();
    // Stationary blur in Chrome varied by one level per color channel across scroll positions.
    const changedPixels = async () => {
      const after = await sample();
      return { after, changed: await comparePixels(page, still, after, 1) };
    };
    for (const y of [depth, depth * 3, 0]) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await settle(page);
      assert.equal(await page.evaluate(() => scrollY), y);
      assert.equal(await position(port), railTop);
      assert.ok(await link.evaluate((el) => document.activeElement === el));
      const { after, changed } = await changedPixels();
      if (changed !== 0) {
        const prefix = join(import.meta.dir, "..", ".utsuri-snapshots", `sidebar-${width}-scroll-${y}`);
        await Bun.write(prefix + "-before.png", still);
        await Bun.write(prefix + "-after.png", after);
        assert.fail(
          `Sidebar at ${width}px, scrollY=${y}: ${changed < 0 ? "image size changed" : changed + " pixels changed"}`,
        );
      }
    }
    await heading.evaluate((el) => el.style.removeProperty("background"));
    await settle(page);
    assert.ok((await changedPixels()).changed > 0, "Removing the heading stripes should change the rail");
    const summary = port.locator("details[open] > summary").first();
    await summary.evaluate((el) => {
      const rail = el.closest(".site-sidebar-inner")!;
      rail.scrollTop += el.getBoundingClientRect().top - rail.getBoundingClientRect().top + 80;
      (el as HTMLElement).focus({ preventScroll: true });
    });
    await settle(page);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => {
      const title = document.activeElement;
      if (!title?.matches(".site-sidebar-inner details:not([open]) > summary")) return false;
      const port = title.closest(".site-sidebar-inner")!.getBoundingClientRect();
      const box = title.getBoundingClientRect();
      return box.top >= port.top && box.bottom <= port.bottom;
    });
    await move(port, 0);
    for (const offset of [0, 21, 0, 10000]) {
      await page.evaluate(
        (offset) =>
          scrollTo({
            top: document.documentElement.scrollHeight - innerHeight - offset,
            behavior: "instant",
          }),
        offset,
      );
      await settle(page);
      const bounds = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const header = box(".site-header");
        const brand = box(".site-brand");
        const nav = box(".site-sidebar-inner");
        const footer = box(".site-footer");
        return {
          top: nav.top - header.bottom,
          bottom: nav.bottom - Math.min(innerHeight, footer.top),
          exposed: [0.2, 0.5, 0.8].every(
            (y) =>
              !!document
                .elementFromPoint(brand.left + brand.width / 2, brand.top + brand.height * y)
                ?.closest(".site-brand"),
          ),
        };
      });
      assert.ok(
        bounds.exposed && bounds.top >= -1 && bounds.bottom <= 1 && bounds.bottom >= -17,
        JSON.stringify(bounds),
      );
    }
  }
  console.log("[continuity] Sidebar stays between header and footer during reverse scrolling");
}

export async function verifyContinuity(page: Page, base: string) {
  page.setDefaultTimeout(6000);
  await verifySidebarBounds(page, base);
  const go = async (path: string) => {
    await page.goto(base + path);
    await page.locator("main astro-island:not([ssr])").first().waitFor({ state: "attached" });
    await page.evaluate(() => document.fonts.ready);
  };
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    await go("/fixtures/spatial-continuity");
    const feed = page.getByRole("region", { name: "Conversation history" });
    await move(feed, 157);
    await button("Add message").click();
    await settle(page);
    near(await position(feed), 157, "An append moved the reader");
    await page.getByRole("radio", { name: "Review" }).click();
    near(await position(feed), 0, "A new view inherited an offset");
    await move(feed, 83);
    await page.getByRole("radio", { name: "Studio" }).click();
    near(await position(feed), 157, "Lost the original view");
    await move(feed, 10000);
    await button("Add message").click();
    await settle(page);
    near(await remaining(feed), 0, "Lost the end of a live feed");
    const list = page.locator("#records .ut-scroll-y");
    await move(list, 465);
    const record = list.getByText("#509", { exact: true });
    const offset = () =>
      record.evaluate(
        (el) => el.getBoundingClientRect().top - el.closest(".ut-scroll-y")!.getBoundingClientRect().top,
      );
    const before = await offset();
    await button("Insert records").click();
    await settle(page);
    near(await offset(), before, "Prepending lost the visible record");
    const dialog = page.getByRole("alertdialog");
    const middle = button("Remove Ink on paper");
    await middle.press("Enter");
    await focused(dialog.getByRole("button", { name: "Cancel" }));
    await page.keyboard.press("Escape");
    await focused(middle);
    for (const [from, to] of [
      ["Remove Ink on paper", "Remove Evening sky"],
      ["Remove Evening sky", "Remove Morning light"],
      ["Remove Morning light", "Reset"],
    ] as const) {
      await button(from).press("Enter");
      await dialog.getByRole("button", { name: "Remove", exact: true }).click();
      await focused(button(to));
    }
    await button("Reset").click();
    await middle.waitFor();
    const link = page.getByRole("link", { name: /Visit Foundations/ });
    await link.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => scrollY);
    await link.click();
    await page.waitForURL("**/foundations#interaction");
    await page.goBack();
    await link.waitFor();
    await settle(page);
    near(await page.evaluate(() => scrollY), y, "History did not restore the document");
    console.log(`[continuity] ${width}px feed, keyed prepend, cancel, next, previous, empty and Back`);
  }
  await go("/components/table");
  const inspect = button("Inspect").first();
  await inspect.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await focused(inspect);
  const rows = page.getByRole("button", { name: /^Actions for utsuri-node/ });
  const next = await rows.nth(1).getAttribute("aria-label");
  await rows.first().press("Enter");
  await page.getByRole("menuitem", { name: "Decommission" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Decommission" }).click();
  await focused(button(next!));
  const first = page.getByRole("checkbox", { name: "Select row 1", exact: true });
  await first.check();
  const filter = page.locator(".ut-select-trigger").filter({ hasText: "Status:" });
  const choose = async (name: string) => {
    await filter.click();
    await page.getByRole("option", { name }).click();
  };
  await choose("Status: Degraded");
  assert.ok(!(await first.isChecked()), "Selection leaked to another service at index zero");
  await choose("Status: All");
  assert.ok(await first.isChecked(), "Selection lost after clearing a filter");

  await go("/components/upload-queue");
  await button("Try sample files").click();
  await button("Remove Typography.css").waitFor();
  await button("Remove Palette.json").press("Enter");
  await focused(button("Remove Spacing.css"));
  console.log("[continuity] Drawer, menu handoff, table identity and queue removal");

  for (const slug of ["team-chat", "ai-chat"]) {
    await go("/templates/" + slug);
    const port = page.locator(".ut-sidebar-shell section").first();
    const input = port.locator("textarea").first();
    await port.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await input.fill("Continuity check");
    await settle(page);
    const top = await page.evaluate(() => scrollY);
    await input.press("Enter");
    await page.waitForFunction(() => {
      const el = document.querySelector(".ut-sidebar-shell section")!;
      return el.scrollHeight > el.clientHeight && el.scrollHeight - el.clientHeight - el.scrollTop <= 1;
    });
    near(await page.evaluate(() => scrollY), top, slug + " scrolled the page");
    await move(port, 50);
    if (slug === "team-chat") await port.getByText(/Got it — tracking "Continuity check"/).waitFor();
    else await port.getByRole("button", { name: /Send/ }).waitFor();
    await settle(page);
    near(await position(port), 50, slug + " pulled the reader back to the latest message");
  }
  console.log("[continuity] Both composers scroll locally and respect reading during incoming updates");
}
