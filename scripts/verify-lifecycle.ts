import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

async function trace(target: Locator, change: () => Promise<void>) {
  const handle = await target.evaluateHandle((root) => {
    const nodes = [
      root,
      ...root.querySelectorAll(
        "section, button, input, textarea, .ut-scroll-frame, .ut-control-row, .ut-progress-head, .ut-feedback",
      ),
    ];
    const measure = (node: Element) => {
      const el = node as HTMLElement;
      let x = 0;
      let y = 0;
      for (let parent: HTMLElement | null = el; parent; parent = parent.offsetParent as HTMLElement | null) {
        x += parent.offsetLeft;
        y += parent.offsetTop;
      }
      return [x, y, el.offsetWidth, el.offsetHeight];
    };
    const baseline = nodes.map(measure);
    const changes = new Map<number, string>();
    let frame = 0;
    let count = 0;
    const sample = () => {
      count++;
      nodes.forEach((node, i) => {
        if (changes.has(i)) return;
        const rect = measure(node);
        if (!node.isConnected || rect.some((v, k) => v !== baseline[i]![k])) {
          const name = node.id || node.getAttribute("aria-label") || node.className || node.tagName;
          changes.set(i, `${name} frame ${count} [${baseline[i]}] → [${rect}]`);
        }
      });
      frame = requestAnimationFrame(sample);
    };
    frame = requestAnimationFrame(sample);
    return () => {
      cancelAnimationFrame(frame);
      return { frames: count, changes: [...changes.values()] };
    };
  });
  try {
    await change();
    await target
      .page()
      .evaluate(
        () =>
          new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      );
    return await handle.evaluate((stop) => stop());
  } finally {
    await handle.evaluate((stop) => stop()).catch(() => {});
    await handle.dispose();
  }
}

export async function verifyLifecycle(page: Page, baseUrl: string) {
  page.setDefaultTimeout(5000);
  await page.setContent('<div style="height:10px"></div>');
  const proof = await trace(page.locator("div"), () =>
    page.evaluate(async () => {
      const el = document.querySelector("div")!;
      el.style.height = "14px";
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => {
          el.style.height = "10px";
          resolve();
        }),
      );
    }),
  );
  assert.equal(proof.changes.length, 1, "Missed a one-frame layout change");
  const errors: string[] = [];
  let cases = 0;
  let frames = 0;
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 860 });
    await page.emulateMedia({ colorScheme: width === 320 ? "dark" : "light" });
    const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])');
    const open = async (slug: string) => {
      await page.goto(`${baseUrl}/components/${slug}`, { waitUntil: "load" });
      await demo.waitFor({ state: "attached" });
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
    };
    const button = (name: string) => demo.getByRole("button", { name, exact: true });
    const check = async (name: string, root: Locator, change: () => Promise<void>) => {
      const result = await trace(root, change);
      frames += result.frames;
      cases++;
      if (result.changes.length) errors.push(`${width}px ${name}: ${result.changes.slice(0, 4).join(", ")}`);
    };
    await open("button");
    await check("button states", demo.locator(":scope > div").first(), async () => {
      await button("Primary").click();
      const save = button("Save Preset");
      const label = save.locator(".ut-swap").filter({ has: page.locator("[data-sample]") });
      const measured = () =>
        label.evaluate((el) => ({
          width: el.clientWidth,
          height: el.clientHeight,
          samples: [...el.querySelectorAll('[inert][aria-hidden="true"][data-sample]')].map((node) => [
            node.getAttribute("data-sample"),
            getComputedStyle(node, "::before").content,
            node.clientWidth,
          ]),
        }));
      const before = await measured();
      assert.equal(await label.textContent(), "Save Preset");
      assert.equal(before.samples.length, 4);
      assert(
        before.samples.every(([text, content, size]) => content === JSON.stringify(text) && Number(size) > 0),
      );
      await save.click();
      await label.locator(".ut-swap-enter").filter({ hasText: "Saved" }).waitFor();
      assert.equal(await label.textContent(), "Saved");
      assert.deepEqual(await measured(), before);
      const lock = demo.getByRole("switch", { name: "Lock action bar" });
      await lock.click();
      await button("Unlock Bar (Override)").click();
    });
    await open("field");
    await check("field validation", demo.locator("form").first(), async () => {
      await button("Save preset").click();
      await demo.getByText("Enter a longer preset name.").waitFor();
      await demo.getByPlaceholder("Evening sky").fill("Twilight");
      await button("Save preset").click();
      await demo.getByText("Saved Twilight").waitFor();
    });
    await open("date-range-field");
    await check("invalid and corrected date", demo.locator("form"), async () => {
      const end = demo.getByLabel("End date");
      await end.fill("2026-04-30");
      await demo.getByRole("alert").waitFor();
      await end.fill("2026-05-31");
      await demo.getByRole("alert").waitFor({ state: "detached" });
    });
    await open("input");
    await check("input adornments and validation", demo.locator(":scope > div").first(), async () => {
      await button("Clear search").click();
      const token = demo.locator("#in-secret");
      for (const type of ["text", "password"]) {
        await button("Show token").click();
        await token.and(page.locator(`[type="${type}"]`)).waitFor();
      }
      const bio = demo.locator("#in-bio");
      await bio.fill("x".repeat(81));
      await demo.getByRole("alert").waitFor();
      await bio.fill("Valid");
      await demo.getByRole("alert").waitFor({ state: "detached" });
    });
    await open("progress");
    await check("loading and pipeline", demo.locator(":scope > div").first(), async () => {
      await demo.getByRole("switch", { name: "Toggle skeleton loading" }).click();
      await demo.getByText("Ready to Run", { exact: true }).waitFor();
      await button("Run Release Pipeline").click();
      await button("Cancel run").press("Enter");
      await demo
        .getByRole("progressbar", { name: "Release Pipeline" })
        .and(page.locator('[aria-valuenow="0"]'))
        .waitFor();
      await button("Run Release Pipeline").click();
      await demo.getByText("Running Verification", { exact: true }).waitFor();
      await demo.getByText("All Checks Green", { exact: true }).waitFor();
    });
    await open("toast");
    await check("offline retry", demo.locator(":scope > div").first(), async () => {
      const offline = demo.getByRole("checkbox");
      await offline.click();
      await button("Save").click();
      await button("Retry").waitFor();
      await offline.click();
      await button("Save").click();
      await demo.getByText("Demo saved.", { exact: true }).waitFor();
    });
    await open("table");
    const density = demo.getByRole("radiogroup", { name: "Table density" });
    assert.ok(
      await density.evaluate((el) => {
        const row = el.closest("section")!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return box.left >= row.left - 1 && box.right <= row.right + 1;
      }),
      "Density control exceeds its section",
    );
    const labels = await density
      .locator("button")
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.scrollWidth > button.clientWidth)
          .map((button) => button.textContent),
      );
    assert.deepEqual(labels, [], `${width}px clipped density labels: ${labels.join(", ")}`);
    const row = demo.getByRole("checkbox", { name: "Select row 2", exact: true }).first();
    await check("batch selection", row.locator("xpath=ancestor::section[1]"), async () => {
      await row.focus();
      await row.press("Space");
      assert.ok((await row.isChecked()) && (await row.evaluate((el) => el === document.activeElement)));
      await row.press("Space");
      assert.ok(!(await row.isChecked()) && (await row.evaluate((el) => el === document.activeElement)));
    });
    await open("charts");
    await check("stream pause and resume", demo.locator(".ut-chart-stream-bar").first(), async () => {
      await button("Pause").first().click();
      await demo
        .getByRole("button", { name: /^Jump to Live/ })
        .first()
        .click();
      await button("Pause").first().waitFor();
    });
    await open("upload-queue");
    await button("Simulate first attempt failure").click();
    await demo
      .locator('input[type="file"]')
      .setInputFiles({ name: "Draft.txt", mimeType: "text/plain", buffer: Buffer.from("demo") });
    await button("Cancel Draft.txt").waitFor();
    await check("upload, failure, retry, cancel, complete", demo.locator("li").first(), async () => {
      await button("Retry Draft.txt").click();
      await button("Cancel Draft.txt").click();
      await demo.getByRole("status").filter({ hasText: "Canceled" }).waitFor();
      await button("Retry Draft.txt").click();
      await demo.getByRole("status").filter({ hasText: "Complete" }).waitFor();
    });
  }
  console.log(
    `[lifecycle] ${cases} scenarios, ${frames} sampled frames, transient shift detected in positive control`,
  );
  assert.equal(errors.length, 0, errors.join("\n"));
}
