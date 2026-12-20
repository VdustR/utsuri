import { verifyPinnedPixels } from "./verify-scroll.mjs";
import assert from "node:assert/strict";

export async function verifyNav(page) {
  const frame = await page.evaluateHandle(() => {
    const panel = document.createElement("section");
    panel.className = "ut-sidebar-pane";
    panel.style.cssText = "position:fixed;inset:0 auto auto 0;z-index:9999;height:300px;width:240px";
    const links = Array.from(
      { length: 12 },
      (_, i) => `<a class="ut-nav-link" href="#row-${i}">Topic ${i}</a>`,
    ).join("");
    panel.innerHTML = `<header class="ut-scroll-header" style="padding:10px">Navigation</header>
      <nav class="ut-nav">
        <div class="ut-nav-group">
          <span class="ut-nav-heading">Parent</span>
          <a class="ut-nav-link" href="#home">Home</a>
          <details class="ut-nav-details" open>
            <summary class="ut-nav-summary">Child</summary>
            <div class="ut-nav-list">${links}</div>
          </details>
          ${links}
        </div>
        <div class="ut-nav-group"><span class="ut-nav-heading">Next</span>${links}</div>
      </nav>`;
    document.querySelector(".fixture-shell").append(panel);
    return panel;
  });
  const paint = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
        ),
    );
  const read = async () => {
    await paint();
    await page.waitForFunction(
      (panel) =>
        !panel
          .querySelector("nav")
          .getAnimations({ subtree: true })
          .some((a) => a instanceof CSSTransition && a.playState === "running"),
      frame,
      { timeout: 1500 },
    );
    return frame.evaluate((panel) => {
      const nav = panel.querySelector("nav");
      const header = panel.querySelector("header");
      const parent = panel.querySelector(".ut-nav-heading");
      const child = panel.querySelector("summary");
      const next = panel.querySelector(".ut-nav-group:last-child .ut-nav-heading");
      const glass = (el) => getComputedStyle(el, "::before");
      const box = (el) => el.getBoundingClientRect();
      return {
        parent: Math.abs(box(parent).top - box(header).bottom) < 1,
        child: getComputedStyle(child).position,
        next: Math.abs(box(next).top - box(header).bottom) < 1,
        range: panel.scrollHeight,
        blur: [header, nav].map((el) => glass(el).backdropFilter),
        fade: getComputedStyle(parent, "::after").backgroundImage,
        titleFilters: [parent, child].map((el) => glass(el).backdropFilter),
        visible: box(child).top >= box(parent).bottom - 1 && box(child).bottom < box(panel).bottom,
        focused: document.activeElement === child,
      };
    });
  };
  const viewport = page.viewportSize();
  try {
    await paint();
    const range = await frame.evaluate((panel) => panel.scrollHeight);
    await frame.evaluate((panel) => {
      panel.scrollTop = 190;
    });
    const pinned = await read();
    assert.ok(pinned.parent && !pinned.visible, JSON.stringify(pinned));
    assert.equal(pinned.child, "relative");
    assert.equal(pinned.range, range);
    assert.match(pinned.fade, /linear-gradient/);
    assert.deepEqual(pinned.titleFilters, ["none", "none"]);
    assert.deepEqual(pinned.blur, ["none", "none"]);
    await verifyPinnedPixels(frame.asElement(), "navigation");
    await page.setViewportSize({ ...viewport, height: 400 });
    const short = await read();
    assert.ok(short.parent && !short.visible);
    await page.setViewportSize(viewport);
    await frame.evaluate((panel) => {
      panel.querySelector("header").style.paddingBlock = "18px";
      panel.querySelector(".ut-nav-heading").textContent = "Parent with a title that wraps onto another line";
    });
    const wrapped = await read();
    assert.ok(wrapped.parent && !wrapped.visible, JSON.stringify(wrapped));
    const clear = await frame.evaluate((panel) => {
      const link = panel.querySelector(".ut-nav-list a");
      link.focus();
      return (
        link.getBoundingClientRect().top >=
        panel.querySelector(".ut-nav-heading").getBoundingClientRect().bottom - 1
      );
    });
    assert.ok(clear, "focused link must clear the group heading");
    await frame.evaluate((panel) => {
      panel.querySelector("summary").focus();
    });
    await paint();
    await page.keyboard.press("Enter");
    await page.waitForFunction((el) => !el.querySelector("details").open, frame, { timeout: 1500 });
    await page.waitForFunction(
      (el) =>
        !el
          .querySelector("details")
          .getAnimations({ subtree: true })
          .some((animation) => animation instanceof CSSTransition && animation.playState === "running"),
      frame,
      { timeout: 1500 },
    );
    const collapsed = await read();
    assert.ok(collapsed.visible && collapsed.focused, JSON.stringify(collapsed));
    await frame.evaluate((panel) => {
      panel.scrollTop = panel.scrollHeight;
    });
    const pushed = await read();
    assert.ok(pushed.next);
    await frame.evaluate((panel) => {
      panel.scrollTop = 0;
    });
    const initial = await read();
    assert.ok(!initial.next);
    assert.equal(initial.fade, "none");
    await frame.evaluate((panel) => {
      panel.style.setProperty("--_bar-pad", "20px");
      panel.style.padding = "20px";
      panel.scrollTop = 80;
    });
    await paint();
    const seams = await frame.evaluate((panel) => {
      const header = getComputedStyle(panel.querySelector("header"), "::before");
      const bottom = getComputedStyle(panel, "::after");
      const link = panel.querySelector(".ut-nav-link");
      return {
        join: header.content,
        edge: parseFloat(bottom.bottom),
        width: parseFloat(bottom.width) - panel.clientWidth,
        before: getComputedStyle(link, "::before").content,
        after: getComputedStyle(link, "::after").content,
      };
    });
    assert.deepEqual(seams, { join: "none", edge: -20, width: 0, before: "none", after: "none" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await paint();
    const solid = await frame.evaluate((panel) => {
      const header = panel.querySelector("header");
      const title = panel.querySelector(".ut-nav-heading");
      return {
        gap: title.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
        shadow: getComputedStyle(header).boxShadow,
        blur: getComputedStyle(panel.querySelector("nav"), "::before").backdropFilter,
      };
    });
    assert.ok(Math.abs(solid.gap) < 1);
    assert.match(solid.shadow, /0px -20px 0px 20px/);
    assert.equal(solid.blur, "none");
  } finally {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await frame.evaluate((el) => el.remove());
    await frame.dispose();
    await page.setViewportSize(viewport);
  }
  console.log("PASS [navigation] solid toolbar and heading, local fade, wrap, focus, collapse and push-off");
}
