import assert from "node:assert/strict";
import { resolveTheme } from "utsuri/tokens";

export async function verifyInitialSegmentedPaint(page) {
  const segmented = page.locator('[data-target="react"] .ut-segmented').first();
  await segmented.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () => {
      const seg = document.querySelector('[data-target="react"] .ut-segmented');
      const canvas = seg?.querySelector("canvas.ut-optics-slot");
      if (!seg || !canvas) return false;
      const rect = canvas.getBoundingClientRect();
      return (
        rect.width > 0 &&
        Math.abs(canvas.width - rect.width * Math.min(devicePixelRatio || 1, 2)) <= 2 &&
        Math.abs(canvas.height - rect.height * Math.min(devicePixelRatio || 1, 2)) <= 2
      );
    },
    undefined,
    { timeout: 3000 },
  );

  const initial = await segmented.evaluate((seg) => {
    const canvas = seg.querySelector("canvas.ut-optics-slot");
    const active = seg.querySelector('[aria-checked="true"], [data-state="checked"]');
    if (!canvas || !active) return { ok: false, reason: "missing canvas or active item" };
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const cr = canvas.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    const sx = canvas.width / cr.width;
    const sy = canvas.height / cr.height;
    const px = Math.round((ar.left - cr.left + 6) * sx);
    const py = Math.round((ar.top - cr.top + ar.height / 2) * sy);
    const [r, g, b, a] = ctx.getImageData(px, py, 1, 1).data;
    return { ok: a > 200, width: canvas.width, height: canvas.height, rgba: [r, g, b, a] };
  });
  assert.equal(
    initial.ok,
    true,
    `SegmentedControl initial morph pill was not painted on mount: ${JSON.stringify(initial)}`,
  );
}

export async function verifyOpticsSegmented(page) {
  const segmented = page.locator('[data-target="react"] .ut-segmented').first();
  await segmented.scrollIntoViewIfNeeded();
  const originalState = await page.evaluate(() => ({
    cssText: document.documentElement.style.cssText,
    polarity: document.documentElement.dataset.utPolarity ?? "",
    theme: document.documentElement.dataset.utTheme ?? "",
    optics: document.documentElement.dataset.utOptics ?? "",
  }));

  const presets = ["github-light", "rose-pine-dawn", "gruvbox-dark"];
  try {
    for (const presetId of presets) {
      const theme = resolveTheme(presetId);
      for (const opticsEnabled of [true, false]) {
        await page.evaluate(
          ({ theme, opticsEnabled }) => {
            const root = document.documentElement;
            root.dataset.utPolarity = theme.polarity;
            root.dataset.utTheme = theme.id;
            root.style.colorScheme = theme.polarity;
            for (const [k, v] of Object.entries(theme.cssVars)) root.style.setProperty(k, v);
            window.__utsuriOptics.setTheme(theme.optics);
            window.__utsuriOptics.setEnabled(opticsEnabled);
          },
          { theme, opticsEnabled },
        );

        // Verify clicking a segment moves the visible indicator
        const targetLabel = opticsEnabled ? "Editorial" : "Operate";
        await segmented.locator(`.ut-segmented-item:has-text("${targetLabel}")`).click();
        await page.waitForTimeout(320);

        const png = await segmented.screenshot();
        const probe = await segmented.evaluate(
          async (seg, { base64, isDark }) => {
            const items = [...seg.querySelectorAll(".ut-segmented-item")];
            const active = items.find(
              (el) =>
                el.getAttribute("aria-checked") === "true" || el.getAttribute("data-state") === "checked",
            );
            const inactive = items.find((el) => el !== active);
            const segRect = seg.getBoundingClientRect();
            const actRect = active.getBoundingClientRect();
            const inactRect = inactive.getBoundingClientRect();

            const img = new Image();
            img.src = "data:image/png;base64," + base64;
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            ctx.drawImage(img, 0, 0);
            const sx = img.width / segRect.width;
            const sy = img.height / segRect.height;

            const sample = (rect, dx, dy) => {
              const x = Math.max(
                0,
                Math.min(img.width - 1, Math.round((rect.left - segRect.left + dx) * sx)),
              );
              const y = Math.max(0, Math.min(img.height - 1, Math.round((rect.top - segRect.top + dy) * sy)));
              const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
              return [r, g, b];
            };

            const activeFill = sample(actRect, 6, 6);
            const inactiveTrack = sample(inactRect, 6, 6);
            // Sample across the top edge of the active pill to capture the rim stroke
            let edgeDarkest = 255;
            let edgeBrightest = 0;
            for (let dy = -2; dy <= 2; dy += 0.5) {
              const [r, g, b] = sample(actRect, actRect.width * 0.25, dy);
              const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              if (luma < edgeDarkest) edgeDarkest = luma;
              if (luma > edgeBrightest) edgeBrightest = luma;
            }
            const activeLuma = 0.2126 * activeFill[0] + 0.7152 * activeFill[1] + 0.0722 * activeFill[2];
            const trackLuma =
              0.2126 * inactiveTrack[0] + 0.7152 * inactiveTrack[1] + 0.0722 * inactiveTrack[2];
            const delta = Math.abs(activeLuma - trackLuma);
            const rimVisible = isDark ? edgeBrightest > activeLuma + 4 : edgeDarkest < activeLuma - 14;
            return {
              activeFill,
              inactiveTrack,
              activeLuma,
              trackLuma,
              delta,
              edgeDarkest,
              edgeBrightest,
              rimVisible,
            };
          },
          { base64: png.toString("base64"), isDark: theme.polarity === "dark" },
        );

        assert.ok(
          probe.delta >= 12,
          `[${presetId} optics=${opticsEnabled}] active pill vs track luminance delta too small: ${JSON.stringify(probe)}`,
        );
        assert.ok(
          probe.rimVisible,
          `[${presetId} optics=${opticsEnabled}] active pill rim not visible: ${JSON.stringify(probe)}`,
        );
      }
    }

    // Verify attach() ref-counting in live browser
    const refCountOk = await page.evaluate(() => {
      const engine = window.__utsuriOptics;
      engine.setEnabled(true);
      const box = document.createElement("div");
      box.className = "ut-card";
      box.style.cssText = "position:fixed;inset:8px auto auto 8px;width:80px;height:40px;pointer-events:none";
      document.body.append(box);
      const stopA = engine.attach(box, "ambient");
      const stopB = engine.attach(box, "ambient");
      const countAfterBoth = box.querySelectorAll("canvas.ut-optics-slot").length;
      stopA();
      stopA();
      const countAfterFirst = box.querySelectorAll("canvas.ut-optics-slot").length;
      stopB();
      const countAfterSecond = box.querySelectorAll("canvas.ut-optics-slot").length;
      box.remove();
      return countAfterBoth === 1 && countAfterFirst === 1 && countAfterSecond === 0;
    });
    assert.equal(refCountOk, true, "OpticsEngine.attach() ref-counting failed in browser");
    console.log(
      "PASS [optics-segmented] Initial paint, pill/rim pixel separation across GitHub Light, Rosé Pine Dawn & Gruvbox Dark (WebGL + CSS), and attach ref-counting",
    );
  } finally {
    await page.evaluate((orig) => {
      const root = document.documentElement;
      root.style.cssText = orig.cssText;
      if (orig.polarity) root.dataset.utPolarity = orig.polarity;
      if (orig.theme) root.dataset.utTheme = orig.theme;
      if (orig.optics) root.dataset.utOptics = orig.optics;
      window.__utsuriOptics.setEnabled(true);
    }, originalState);
    // Restore active theme from the select dropdown so downstream tests see consistent state
    const selected = await page.locator("#fixture-theme-select").inputValue();
    await page.locator("#fixture-theme-select").selectOption(selected);
  }
}
