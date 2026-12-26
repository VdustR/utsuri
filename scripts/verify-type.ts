import assert from "node:assert/strict";
import type { Browser } from "playwright-core";

const routes = [
  "/",
  "/overview",
  "/why-utsuri",
  "/foundations",
  "/tokens",
  "/resilience",
  "/components",
  "/components/toast",
  "/templates",
  "/templates/marketing",
  "/templates/store",
  "/templates/ai-chat",
  "/templates/team-chat",
  "/templates/analytics",
  "/templates/auth",
];

export async function verifyType(browser: Browser, base: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  try {
    for (const route of routes) {
      await page.goto(base + route);
      await page.evaluate(() => document.fonts.ready);
      const report = await page.evaluate(() => {
        const small = new Set<string>();
        const floor = 0.8 * parseFloat(getComputedStyle(document.documentElement).fontSize) - 0.01;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const el = node.parentElement!;
          if (!node.textContent?.trim() || !el.offsetWidth) continue;
          if (el.closest("svg, script, style, [aria-hidden=true]")) continue;
          const size = parseFloat(getComputedStyle(el).fontSize);
          if (size < floor) small.add(`${size}px ${node.textContent.trim().slice(0, 40)}`);
        }
        const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
        const inverted = Array.from(document.querySelectorAll(".site-main .ut-card:has(h2):has(h3)")).filter(
          (card) => {
            const heading = size(card.querySelector("h2")!);
            return Array.from(card.querySelectorAll("h3")).some((el) => size(el) >= heading);
          },
        ).length;
        return { small: [...small], inverted };
      });
      assert.deepEqual(report, { small: [], inverted: 0 }, route);
    }

    for (const scale of ["", "200%"]) {
      await page.goto(base + "/fixtures/type");
      const fixture = page.locator("astro-island:not([ssr]) .type-fixture");
      await fixture.waitFor();
      if (scale) await page.addStyleTag({ content: `html { font-size: ${scale} !important }` });
      for (const spacing of [false, true]) {
        if (spacing)
          await page.addStyleTag({
            content:
              "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }",
          });
        const failures = await fixture.evaluate((root) => {
          const failures: string[] = [];
          for (const section of root.querySelectorAll<HTMLElement>("[data-locale]")) {
            const fail = (label: string) => failures.push(section.dataset.locale + " " + label);
            for (const selector of [".ut-metric-tile", ".ut-divider-labeled", ".ut-nav-heading"]) {
              const el = section.querySelector<HTMLElement>(selector)!;
              if (el.scrollWidth > el.clientWidth + 1 && !el.querySelector(".ut-rolling-number"))
                fail(`${selector} ${el.scrollWidth} inside ${el.clientWidth}`);
              const label = el.matches(".ut-nav-heading") ? el : el.querySelector("span")!;
              const bounds = section.getBoundingClientRect();
              const box = label.getBoundingClientRect();
              if (box.left < bounds.left - 1 || box.right > bounds.right + 1)
                fail(selector + " label escaped");
            }
            const delta = section.querySelector<HTMLElement>(".ut-metric-tile .ut-badge")!;
            const tile = section.querySelector(".ut-metric-tile")!.getBoundingClientRect();
            const edge = delta.getBoundingClientRect();
            if (edge.left < tile.left || edge.right > tile.right) fail("delta escaped");
            const text = delta.querySelector("bdi")!;
            const first = document.createRange();
            first.selectNodeContents(text.firstChild!);
            if (first.getBoundingClientRect().left > text.getBoundingClientRect().left + 1)
              fail("delta sign moved");
            for (const digit of section.querySelectorAll<HTMLElement>(".ut-rolling-digit")) {
              const cell = digit.getBoundingClientRect();
              const visible = Array.from(digit.querySelectorAll(".ut-rolling-reel > span")).some((el) => {
                const box = el.getBoundingClientRect();
                return Math.abs(box.top - cell.top) < 1 && Math.abs(box.bottom - cell.bottom) < 1;
              });
              if (!visible) {
                fail("digit is clipped");
                break;
              }
            }
          }
          return failures;
        });
        assert.deepEqual(failures, [], `type fixture ${scale || "default"} spacing ${spacing}`);
      }
    }

    await page.goto(base + "/fixtures/type");
    const morphs = page.locator("astro-island:not([ssr]) [data-morph]");
    await morphs.waitFor();
    await morphs.locator('[data-ut-size-ready="true"]').nth(3).waitFor();
    const geometry = () =>
      morphs.evaluate((root) =>
        Array.from(root.querySelectorAll<HTMLElement>(".ut-size-morph"), (outer) => {
          const inner = outer.firstElementChild as HTMLElement;
          const text = document.createRange();
          text.selectNodeContents(inner);
          const [a, b, limit] = [text, outer, root].map((el) => el.getBoundingClientRect());
          const lines = new Set(Array.from(text.getClientRects(), (box) => Math.round(box.top))).size;
          const inside =
            a!.right <= b!.right + 1 && a!.bottom <= b!.bottom + 1 && b!.right <= limit!.right + 1;
          return { lines, inside };
        }),
      );
    const settle = async (style: Record<string, string>, wraps: boolean, label: string) => {
      await morphs.evaluate((el, style) => Object.assign(el.style, style), style);
      await page.waitForTimeout(500);
      const result = await geometry();
      assert.ok(
        result.every(({ inside }) => inside),
        label + " " + JSON.stringify(result),
      );
      assert.deepEqual(
        result.map(({ lines }) => lines > 1),
        [false, false, false, wraps],
        label,
      );
    };
    for (const reducedMotion of ["reduce", "no-preference"] as const) {
      await page.emulateMedia({ reducedMotion });
      await settle({ fontFamily: "Arial", fontSize: "14px", inlineSize: "240px" }, true, "narrow");
      await settle({ fontFamily: "Courier New" }, true, "wider font");
      await settle({ fontSize: "20px" }, true, "larger text");
      await settle({ inlineSize: "700px" }, false, "wider container");
      await settle({ inlineSize: "240px" }, true, "narrow again");
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    const arabic = page.locator('astro-island:not([ssr]) [data-locale="ar"]');
    await arabic.waitFor();
    const cells = arabic.locator(".ut-otp .ut-input");
    // Six cells wrap in the narrow sample. Compare neighbors that share a row.
    const ordered = await cells.evaluateAll((els) =>
      els.every((el, i) => {
        const box = el.getBoundingClientRect();
        const next = els[i + 1]?.getBoundingClientRect();
        return !next || next.top > box.top + 1 || next.left > box.left;
      }),
    );
    assert.ok(ordered, "Verification codes read from left to right");
    await cells.first().focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await cells.evaluateAll((els) => els.indexOf(document.activeElement as HTMLElement)), 1);
    assert.equal(
      await arabic.locator(".ut-color-hex").evaluate((el) => getComputedStyle(el).direction),
      "ltr",
    );
    const english = page.locator('[data-locale="en"] .ut-metric-tile');
    assert.match(await english.ariaSnapshot(), /\$48,210\.5/);
    console.log("[type] Readable sizes, heading order, narrow labels, text spacing, digits and RTL codes");
  } finally {
    await page.close();
  }
}
