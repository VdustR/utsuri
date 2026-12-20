import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function verifyGlyphChanges(page: Page, base: string) {
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "none" });
  await page.goto(base + "/components/button");
  const group = page.getByRole("group", { name: "Polarity mode group" });
  await page.locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])').waitFor();
  await group.scrollIntoViewIfNeeded();
  const sample = (next: number) =>
    group.evaluate(async (root, index) => {
      const controls = Array.from(root.querySelectorAll("button"));
      const icons = controls.map((el) => el.querySelector("svg")!);
      const shapes = icons.map((icon) => icon.querySelector("g"));
      const paths = icons.map((icon) => icon.innerHTML);
      const selected = controls.findIndex((el) => el.getAttribute("aria-pressed") === "true");
      const rect = () => controls.map((el) => [el.offsetWidth, el.offsetHeight, el.offsetLeft, el.offsetTop]);
      const before = rect();
      controls[index]!.focus({ preventScroll: true });
      controls[index]!.click();
      await new Promise(requestAnimationFrame);
      const blur = icons.map((icon) =>
        icon
          .getAnimations({ subtree: true })
          .filter(
            (animation) =>
              animation.effect instanceof KeyframeEffect &&
              animation.effect.getKeyframes().some((frame) => String(frame.filter).includes("blur(")),
          ),
      );
      return {
        stable:
          icons.every(
            (icon, i) =>
              controls[i]!.querySelector("svg") === icon &&
              icon.querySelector("g") === shapes[i] &&
              (icon.innerHTML !== paths[i]) === (selected !== index && (i === selected || i === index)),
          ) &&
          document.activeElement === controls[index] &&
          JSON.stringify(rect()) === JSON.stringify(before),
        selected: controls.findIndex((el) => el.getAttribute("aria-pressed") === "true"),
        effects: blur.map((anims) => anims.length),
      };
    }, next);
  assert.deepEqual(await sample(0), { stable: true, selected: 0, effects: [0, 0, 0] });
  assert.deepEqual(await sample(1), { stable: true, selected: 1, effects: [0, 0, 0] });
  assert.deepEqual(await sample(0), { stable: true, selected: 0, effects: [0, 0, 0] });
  await group.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  assert.deepEqual(await sample(0), { stable: true, selected: 0, effects: [0, 0, 0] });
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.deepEqual(await sample(2), { stable: true, selected: 2, effects: [0, 0, 0] });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(base + "/templates/ai-chat");
  const composer = page.locator("astro-island:not([ssr]) .ut-composer");
  await composer.locator("textarea").fill("Check status");
  const send = composer.getByRole("button", { name: "Send", exact: true });
  const changes = await send.evaluate(async (button) => {
    if (!(button instanceof HTMLButtonElement)) throw new Error("Expected a native send button");
    const svg = button.querySelector("svg");
    const toggle = async () => {
      const initial = button.textContent;
      await new Promise<void>((resolve, reject) => {
        const observer = new MutationObserver(() => {
          if (button.textContent === initial) return;
          observer.disconnect();
          clearTimeout(timeout);
          resolve();
        });
        const timeout = window.setTimeout(() => {
          observer.disconnect();
          reject(new Error("Composer did not replace " + initial));
        }, 1000);
        observer.observe(button, { subtree: true, childList: true, characterData: true });
        button.click();
      });
      return {
        value: button.textContent!.trim(),
        stable: button.isConnected && button.querySelector("svg") === svg,
        effects: button
          .getAnimations({ subtree: true })
          .filter((a) => a instanceof CSSAnimation && a.animationName === "ut-replace").length,
      };
    };
    return [await toggle(), await toggle()];
  });
  assert.deepEqual(changes, [
    { value: "Stop", stable: true, effects: 2 },
    { value: "Send", stable: true, effects: 2 },
  ]);
  console.log("[replacement] Selection changes stay sharp and Send/Stop replacements animate");
}

export async function verifyDirection(page: Page, base: string) {
  page.setDefaultTimeout(5000);
  await verifyGlyphChanges(page, base);
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 920 });
    await page.emulateMedia({
      colorScheme: width === 320 ? "dark" : "light",
      reducedMotion: "no-preference",
    });
    await page.goto(base + "/fixtures/motion-direction");
    const fixture = page.locator("astro-island:not([ssr]) .motion-direction");
    await fixture.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const geometry = () =>
      fixture.evaluate((root) =>
        Array.from(
          root.querySelectorAll<HTMLElement>(".ut-card, .ut-switch, .md-signal svg, .md-dock, section p"),
          (el) => {
            const box = el.getBoundingClientRect();
            return [box.x + scrollX, box.y + scrollY, box.width, box.height].map(Math.round);
          },
        ),
      );
    const before = await geometry();
    const switches = fixture.getByRole("switch");
    assert.equal(await switches.count(), 2);
    const state = async (checked: boolean) => {
      await fixture.locator(`.ut-switch[aria-checked="${checked}"]`).nth(1).waitFor();
      assert.equal(await fixture.locator(`.md-detail[aria-hidden="${!checked}"]`).count(), 2);
      assert.deepEqual(await fixture.locator('.ut-swap-item:not([aria-hidden="true"])').allTextContents(), [
        "Kyoto",
        checked ? "Live" : "Paused",
      ]);
    };
    await state(false);
    const stableLabel = await fixture.getByText("Kyoto", { exact: true }).elementHandle();
    await fixture.getByRole("radio", { name: "¼×" }).click();
    const sample = await fixture.evaluate(async (root) => {
      const trigger = root.querySelector<HTMLButtonElement>(".md-tools button")!;
      trigger.click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      return Array.from(root.querySelectorAll("section"), (section) => {
        const thumb = section.querySelector(".ut-switch-thumb")!;
        const animation = thumb
          .getAnimations()
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform");
        if (!animation) throw new Error("No thumb movement");
        const duration = animation.effect!.getComputedTiming().duration;
        animation.pause();
        animation.currentTime = 480;
        const x = new DOMMatrix(getComputedStyle(thumb).transform).m41;
        animation.play();
        const label = section.querySelector('.ut-swap-item:not([aria-hidden="true"])')!;
        const replacement = label
          .getAnimations()
          .find((a) => a instanceof CSSAnimation && a.animationName === "ut-replace");
        if (replacement) replacement.currentTime = 40;
        const stale = section.querySelector('.ut-swap-item[aria-hidden="true"]:not(.ut-swap-ghost)');
        const detail = section.querySelector(".md-detail")!;
        const reveal = detail
          .getAnimations()
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform");
        return {
          duration,
          x,
          stale: Boolean(stale),
          label: getComputedStyle(label).animationDuration,
          filter: getComputedStyle(label).filter,
          reveal: reveal?.effect?.getComputedTiming().duration,
        };
      });
    });
    assert.deepEqual(
      sample.map((s) => s.duration),
      [800, 800],
    );
    assert.deepEqual(
      sample.map((s) => s.reveal),
      [960, 960],
    );
    assert.equal(sample[0]!.filter, "none");
    assert.equal(sample[0]!.label, "0s");
    assert.ok(await stableLabel!.evaluate((el) => el.isConnected), "Equal labels must keep their DOM node");
    assert.equal(sample[1]!.stale, false, "The outgoing label overlaps the new status");
    assert.match(sample[1]!.filter, /^blur\(/);
    assert.equal(sample[1]!.label, "0.48s");
    assert.ok(sample[0]!.x > 18 && Math.abs(sample[0]!.x - sample[1]!.x) < 0.01, JSON.stringify(sample));
    await state(true);
    await switches.first().press("Space");
    await state(false);
    assert.ok(await switches.first().evaluate((e) => e === document.activeElement));
    await switches.last().press("Space");
    await state(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fixture.locator(".md-reduced").waitFor();
    await fixture.getByRole("button", { name: "Toggle both" }).click();
    await state(false);
    assert.equal(
      await fixture
        .locator("section")
        .evaluateAll(
          (sections) =>
            sections
              .flatMap((section) => section.getAnimations({ subtree: true }))
              .filter((a) => a.playState === "running").length,
        ),
      0,
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await fixture.getByRole("radio", { name: "1×" }).click();
    await fixture.getByRole("button", { name: "Toggle both" }).click();
    await state(true);
    await fixture.evaluate((root) =>
      Promise.all(
        Array.from(root.querySelectorAll("section")).flatMap((section) =>
          section.getAnimations({ subtree: true }).map((a) => a.finished),
        ),
      ),
    );
    assert.deepEqual(await geometry(), before, "Motion changed control or chart placement");
    assert.ok(
      await fixture.evaluate(
        (el) =>
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(el.querySelectorAll(".md-detail")).every(
            (panel) =>
              panel.getBoundingClientRect().top >=
              panel.closest(".md-signal")!.querySelector("svg")!.getBoundingClientRect().bottom,
          ),
      ),
    );
    console.log(
      `[direction] ${width}px, thumb offsets at 120ms equivalent ${sample.map((s) => s.x.toFixed(2)).join(" / ")}px`,
    );
  }
  await verifyAnchors(page, base);
}

async function verifyAnchors(page: Page, base: string) {
  await page.goto(base + "/components/popover");
  const trigger = page
    .locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])')
    .getByRole("button", { name: "Open Popover", exact: true });
  await trigger.click();
  const popup = page.locator("[data-base-ui-portal] .ut-popover-content").first();
  await popup.and(page.locator("[data-open]:not([data-starting-style])")).waitFor({ timeout: 1500 });
  assert.deepEqual(
    await popup.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.transitionProperty, style.transitionDuration];
    }),
    ["opacity, transform", "0.14s, 0.24s"],
  );
  await page.keyboard.press("Escape");
  await popup.waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Open Popover");

  const errors = await page.evaluate(() => {
    const expected = { bottom: [0, -4], top: [0, 4], left: [4, 0], right: [-4, 0] };
    const failures: string[] = [];
    const fixture = document.createElement("div");
    fixture.style.cssText = "position:fixed;visibility:hidden;inset:0;pointer-events:none";
    document.body.append(fixture);
    try {
      for (const kind of ["menu", "popover", "select", "tooltip"]) {
        for (const [side, offset] of Object.entries(expected)) {
          const surface = document.createElement("div");
          surface.className = `ut-${kind}-content`;
          surface.dataset.side = side;
          surface.dataset.endingStyle = "";
          fixture.append(surface);
          const style = getComputedStyle(surface);
          const matrix = new DOMMatrix(style.transform);
          if (
            matrix.m11 !== 1 ||
            matrix.m22 !== 1 ||
            matrix.m41 !== offset[0] ||
            matrix.m42 !== offset[1] ||
            style.opacity !== "0" ||
            style.transitionDuration !== "0.13s"
          )
            failures.push(`${kind} ${side}: ${style.transform}`);
        }
      }
    } finally {
      fixture.remove();
    }
    return failures;
  });
  assert.deepEqual(errors, [], "Anchored displacement changed");
  console.log("[anchors] real popover and 16 surface/side combinations");
}
