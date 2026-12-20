import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import { comparePixels } from "./verify-motion";

const subjects = [
  ["dropdown-menu", '[aria-label="Grouped preferences menu"]'],
  ["table", '[aria-label="Table density"]'],
  ["interaction", ".interaction-fixture .ut-card"],
] as const;

export async function verifyVisual(browser: Browser, base: string, directory: string, record: boolean) {
  const baseline = join(import.meta.dir, "baseline");
  const actual = join(directory, "actual");
  const failures: string[] = [];
  if (record) mkdirSync(baseline, { recursive: true });
  else if (!existsSync(baseline))
    throw new Error("Record reference images with bun run site:visual:record first.");
  for (const width of [320, 1150]) {
    for (const colorScheme of ["light", "dark"] as const) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        colorScheme,
        reducedMotion: "reduce",
      });
      try {
        for (const [subject, selector] of subjects) {
          const route = subject === "interaction" ? "/fixtures/interaction" : "/components/" + subject;
          await page.goto(base + route);
          const target = page.locator(`astro-island:not([ssr]) ${selector}`).first();
          await target.waitFor();
          await page.addStyleTag({
            content: `
            :root {
              --ut-font-sans: Arial, sans-serif !important;
              --ut-font-display: Georgia, serif !important;
              --ut-font-mono: Menlo, monospace !important;
            }
          `,
          });
          await page.evaluate(() => document.fonts.ready);
          const image = await target.screenshot({ animations: "disabled" });
          const name = `${subject}-${width}-${colorScheme}.png`;
          const path = join(baseline, name);
          if (record) {
            writeFileSync(path, image, { flag: "wx" });
            continue;
          }
          const count = await comparePixels(page, readFileSync(path), image);
          if (count !== 0) {
            mkdirSync(actual, { recursive: true });
            writeFileSync(join(actual, name), image);
            failures.push(`${name} — ${count < 0 ? "changed size" : count + " changed pixels"}`);
          }
        }
      } finally {
        await page.close();
      }
    }
  }
  if (failures.length) throw new Error(failures.join("\n"));
  console.log(`[visual] ${record ? "recorded" : "matched"} ${subjects.length * 4} images`);
}
