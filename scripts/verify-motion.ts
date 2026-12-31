import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function comparePixels(page: Page, before: Buffer, after: Buffer, tolerance = 8) {
  return page.evaluate(
    async ([a, b, threshold]) => {
      const decode = async (png: string) => {
        const image = new Image();
        image.src = "data:image/png;base64," + png;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, canvas.width, canvas.height);
      };
      const [first, last] = await Promise.all([decode(a), decode(b)]);
      if (first.width !== last.width || first.height !== last.height) return -1;
      let pixels = 0;
      for (let i = 0; i < first.data.length; i += 4) {
        for (let c = i; c < i + 4; c++) {
          if (Math.abs(first.data[c]! - last.data[c]!) > threshold) {
            pixels++;
            break;
          }
        }
      }
      return pixels;
    },
    [before.toString("base64"), after.toString("base64"), tolerance] as const,
  );
}

export async function verifyMotion(page: Page, base: string) {
  page.setDefaultTimeout(6000);
  const probe = await page.context().browser()!.newPage();
  try {
    probe.setDefaultTimeout(6000);
    await probe.addInitScript(() => {
      const attempts: string[] = [];
      const record = (channel: string) => {
        attempts.push(channel);
        document.documentElement.dataset.attempts = attempts.join(",");
      };
      Object.defineProperty(navigator, "vibrate", {
        value: () => {
          record("vibration");
          return false;
        },
      });
      Object.defineProperty(window, "AudioContext", {
        value: class {
          constructor() {
            record("sound");
            throw new Error("Audio unavailable");
          }
        },
      });
    });
    await probe.goto(base + "/fixtures/interaction");
    const fixture = probe.locator("astro-island:not([ssr]) .interaction-fixture");
    // Astro removes [ssr] immediately after scheduling React's startTransition(hydrateRoot);
    // wait for useSensoryFeedback's mount effect to enable the switches so click #1 hits hydrated React.
    await fixture
      .locator(
        '[role="switch"][aria-label="Vibration"]:not([aria-disabled="true"]):not([disabled]):not([data-disabled])',
      )
      .waitFor();
    const preview = fixture.getByRole("button", { name: "Preview", exact: true });
    const attempts = () => probe.locator("html").getAttribute("data-attempts");
    await preview.click();
    await fixture.getByText("Previews · 1").waitFor();
    assert.equal(await attempts(), null);
    for (const name of ["Vibration", "Sound"]) {
      const toggle = fixture.getByRole("switch", { name });
      await toggle.click();
      await preview.click();
      assert.ok(await toggle.isDisabled());
      assert.equal(await attempts(), name === "Vibration" ? "vibration" : "vibration,sound");
    }
    await fixture.getByText("Previews · 3").waitFor();
    console.log(
      "[motion] Silent by default, independent opt-ins and visible feedback after device rejection",
    );
  } finally {
    await probe.close();
  }
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({
      colorScheme: width === 320 ? "dark" : "light",
      reducedMotion: "no-preference",
    });
    await page.goto(base + "/fixtures/interaction");
    const fixture = page.locator("astro-island:not([ssr]) .interaction-fixture");
    const list = fixture.locator('ol[data-ut-flip-bound="true"]');
    await list.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const initial = await page.locator("html").getAttribute("data-ut-optics");
    const result = await list.evaluate(async (el) => {
      const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
      const row = el.firstElementChild as HTMLElement;
      row.style.transform = "scale(0.95)";
      const style = row.style.cssText;
      await frame();
      const origin = row.getBoundingClientRect().top;
      const start = performance.now();
      el.append(row);
      await Promise.resolve();
      const first = row.getBoundingClientRect().top;
      const time = performance.now() - start;
      const animation = row
        .getAnimations()
        .find(
          (a) => a.effect instanceof KeyframeEffect && a.effect.getKeyframes().some((key) => key.translate),
        );
      if (!animation) throw new Error("List displacement never started");
      animation.pause();
      animation.currentTime = 65;
      const middle = row.getBoundingClientRect().top;
      el.prepend(row);
      await Promise.resolve();
      const reverse = row.getBoundingClientRect().top;
      await Promise.all(row.getAnimations().map((a) => a.finished));
      const end = row.getBoundingClientRect().top;
      const intact = row.style.cssText === style;
      row.style.removeProperty("transform");
      return {
        first: first - origin,
        travel: middle - origin,
        jump: reverse - middle,
        end: end - origin,
        intact,
        time,
      };
    });
    assert.ok(
      result.intact &&
        result.travel > 2 &&
        [result.first, result.jump, result.end].every((d) => Math.abs(d) < 1),
      `${width}px interrupted list ${JSON.stringify(result)}`,
    );
    if (initial === "on") {
      const group = fixture.getByRole("radiogroup", { name: "Time range" });
      const sample = await group.evaluate(async (root) => {
        const canvas = root.querySelector("canvas")!;
        const context = canvas.getContext("2d")!;
        const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
        const center = () => {
          const { data } = context.getImageData(0, Math.floor(canvas.height / 2), canvas.width, 1);
          let sum = 0;
          let mass = 0;
          for (let x = 0; x < canvas.width; x++) {
            const alpha = data[x * 4 + 3]!;
            sum += x * alpha;
            mass += alpha;
          }
          return sum / mass;
        };
        const buttons = root.querySelectorAll("button");
        const origin = center();
        const started = performance.now();
        buttons[2]!.click();
        const positions = [origin];
        let firstResponse = 0;
        for (let i = 0; i < 5; i++) {
          await frame();
          const x = center();
          if (!firstResponse && x > origin + 1) firstResponse = performance.now() - started;
          positions.push(x);
        }
        const middle = center();
        buttons[0]!.click();
        await frame();
        const reverse = center();
        for (let i = 0; i < 60 && Math.abs(center() - origin) > 1; i++) await frame();
        return { origin, middle, reverse, end: center(), firstResponse, positions };
      });
      assert.ok(
        sample.firstResponse > 0 &&
          sample.positions.every((x, i, xs) => !i || x >= xs[i - 1]! - 1) &&
          sample.reverse <= sample.middle + 1 &&
          Math.abs(sample.end - sample.origin) <= 1,
        `${width}px wrong indicator direction: ${JSON.stringify(sample)}`,
      );
      console.log(`[morph] ${width}px first observed change ${sample.firstResponse.toFixed(1)}ms`);
    }
    const month = fixture.getByRole("radio", { name: "Month" });
    await month.click();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await fixture.locator('[role="radio"][aria-checked="true"]').filter({ hasText: "Day" }).waitFor();
    assert.equal(await fixture.locator(".ut-swap-item:not(.ut-swap-ghost)").count(), 1);
    assert.equal(await fixture.locator(".ut-swap-item:not([aria-hidden])").innerText(), "day");
    const trigger = fixture.getByRole("button", { name: "View details" });
    await trigger.click();
    await page.getByRole("dialog").waitFor({ state: "attached" });
    await page.keyboard.press("Escape");
    await page.locator(".ut-dialog-content").waitFor({ state: "detached" });
    assert.ok(await trigger.evaluate((e) => e === document.activeElement), "Escape lost the trigger");
    const button = fixture.getByRole("button", { name: "Reverse order" });
    await button.click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator('html[data-ut-optics="off"]').waitFor();
    await button.click();
    await list.getByText("Kyoto").waitFor();
    assert.equal(await list.locator("li").first().locator("span").first().textContent(), "Kyoto");
    assert.equal(
      await list.evaluate(
        (e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
      ),
      0,
    );
    const capture = () => list.screenshot({ animations: "disabled" });
    const before = await capture();
    await button.click();
    const changed = await comparePixels(page, before, await capture());
    assert.ok(changed > 100, "Pixel comparison missed reversed rows");
    await button.click();
    const pixels = await comparePixels(page, before, await capture());
    assert.equal(pixels, 0, `${width}px list did not return to the original pixels`);
    assert.equal(await fixture.locator('[role="switch"][aria-checked="true"]').count(), 0);
    await fixture.getByRole("button", { name: "Preview", exact: true }).click();
    await fixture.getByText("Previews · 1").waitFor();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator(`html[data-ut-optics="${initial}"]`).waitFor();
    const clean = await fixture.evaluate(async (root) => {
      const wrapper = document.createElement("div");
      wrapper.innerHTML =
        '<div class="ut-nav-list"><button class="ut-nav-link">Test</button></div><ol data-utsuri-flip></ol>';
      root.after(wrapper);
      await Promise.resolve();
      const item = wrapper.querySelector("button")!;
      item.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
      const host = item.parentElement!;
      const active = host.hasAttribute("data-ut-glide-active");
      item.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true }));
      const canceled = !host.hasAttribute("data-ut-glide-active");
      wrapper.remove();
      await Promise.resolve();
      return active && canceled && !wrapper.querySelector(".ut-glide-pill, [data-ut-flip-bound]");
    });
    assert.ok(clean, "Glide cancellation or nested list teardown failed");
    console.log(
      `[motion] ${width}px reversal ${result.jump.toFixed(2)}px, initial layout sample ${result.time.toFixed(2)}ms, pixel control ${changed}, restored ${pixels}`,
    );
  }
}

export async function auditMotion(page: Page, reduced: boolean) {
  return page.evaluate(async (reduce) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const failures = new Set<string>();
    const scope = reduce
      ? document
      : document.querySelector('astro-island[component-export="ComponentLiveDemo"]')!;
    for (const el of scope.querySelectorAll('[class*="ut-"]')) {
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(el, pseudo);
        if (pseudo && style.content === "none") continue;
        const label = el.getAttribute("class") + (pseudo ?? "");
        if (style.animationIterationCount.includes("infinite") && style.animationName !== "none") {
          failures.add(`loop: ${label} ${style.animationName}`);
        }
        const durations = style.transitionDuration.split(",").map((value) => parseFloat(value));
        if (!durations.some((value) => value > 0)) continue;
        const limit = reduce ? 0.001 : el.classList.contains("ut-rolling-reel") ? 0.42 : 0.26;
        if (
          durations.some((value) => value > limit) ||
          /\ball\b/.test(style.transitionProperty) ||
          style.transitionDelay.split(",").some((value) => parseFloat(value) !== 0)
        ) {
          failures.add(
            `transition: ${label} ${style.transitionProperty} ${style.transitionDuration} delay ${style.transitionDelay}`,
          );
        }
      }
    }
    return [...failures];
  }, reduced);
}
