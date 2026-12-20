import assert from "node:assert/strict";

export async function verifyAvailability(page, widget) {
  const scope = widget.locator("[data-availability]");
  const button = (name) => scope.getByRole("button", { name, exact: true });
  const lock = button("Lock");
  const on = scope.getByRole("switch", { name: "On" });
  const off = scope.getByRole("switch", { name: "Off" });
  const sample = async () =>
    scope.evaluate(async (el) => {
      await Promise.all(
        el
          .getAnimations({ subtree: true })
          .filter((a) => a instanceof CSSTransition)
          .map((a) => a.finished),
      );
      const nodes = [...el.querySelectorAll("button, .ut-switch, .ut-radio, .ut-checkbox, .ut-slider-thumb")];
      const fill = (sel) => getComputedStyle(el.querySelector(sel)).backgroundColor;
      const rect = el.querySelector(".ut-switch").getBoundingClientRect();
      const thumb = el.querySelector(".ut-switch-thumb").getBoundingClientRect();
      return {
        boxes: nodes.map((node) => [node.offsetWidth, node.offsetHeight, node.offsetLeft, node.offsetTop]),
        values: nodes.map((node) =>
          ["aria-checked", "aria-selected", "aria-pressed"].map((key) => node.getAttribute(key)),
        ),
        tones: ["primary", "warning", "danger"].map((role) => fill('[data-variant="' + role + '"]')),
        on: fill('.ut-switch[aria-checked="true"]'),
        off: fill('.ut-switch[aria-checked="false"]'),
        ghost: fill('[data-variant="ghost"]'),
        checked: [
          ".ut-checkbox",
          ".ut-segmented-indicator",
          ".ut-tabs-indicator",
          '[aria-pressed="true"]',
        ].map(fill),
        inside:
          thumb.left >= rect.left && thumb.right <= rect.right && thumb.left < rect.left + rect.width / 2,
        canvas: [...el.querySelectorAll("[data-disabled] > canvas")].some(
          (node) => getComputedStyle(node).visibility === "visible",
        ),
      };
    });
  const distinct = (state) => new Set(state.tones).size === 3 && state.on !== state.off;
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await lock.scrollIntoViewIfNeeded();
    const before = await sample();
    assert.equal(await button("Saving").getAttribute("aria-busy"), "true");
    await lock.click();
    await scope.locator('.ut-tab[data-disabled][aria-selected="true"]').waitFor();
    const after = await sample();
    assert.deepEqual(after.boxes, before.boxes);
    assert.deepEqual(after.values, before.values);
    assert.ok(after.inside && distinct(after) && !after.canvas, JSON.stringify(after));
    assert.ok(after.tones.every((value, i) => value !== before.tones[i]));
    assert.equal(after.on, after.tones[0]);
    assert.ok(
      after.checked.every((fill) => fill === after.on),
      JSON.stringify(after.checked),
    );
    assert.equal(after.ghost, "rgba(0, 0, 0, 0)");
    assert.equal(await button("Saving").getAttribute("data-pending"), null);
    for (const target of [button("Publish"), button("Delete"), button("Blocked"), on, off]) {
      assert.ok(await target.isDisabled());
      await target.click({ force: true });
    }
    await button("Delete").press("Enter");
    await button("Blocked").press("Space");
    assert.equal(await scope.locator("output").first().textContent(), "0");
    assert.deepEqual((await sample()).values, before.values);
    await button("Pause").evaluate(
      (el) =>
        (el.style.background = getComputedStyle(
          el.parentElement.querySelector("[data-variant=primary]"),
        ).backgroundColor),
    );
    assert.ok(!distinct(await sample()), "Regression control failed to detect a collapsed warning color");
    await button("Pause").evaluate((el) => el.style.removeProperty("background"));
    await lock.click();
    await scope.locator('.ut-tab:not([data-disabled])[aria-selected="true"]').waitFor();
    assert.deepEqual((await sample()).tones, before.tones);
  }
  await lock.click();
  await page.emulateMedia({ forcedColors: "active" });
  assert.ok(
    await on.evaluate(
      (el) =>
        getComputedStyle(el).backgroundColor !==
        getComputedStyle(el.querySelector(".ut-switch-thumb")).backgroundColor,
    ),
  );
  await page.emulateMedia({ forcedColors: "none", reducedMotion: "no-preference" });
  await lock.click();
  await button("Publish").click();
  assert.equal(await scope.locator("output").first().textContent(), "1");
  console.log(
    "PASS [availability] RTL shadow root, value and geometry retention, tones, keyboard and activation",
  );
}
