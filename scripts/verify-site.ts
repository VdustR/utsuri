import { auditRelationships, verifyAssurance } from "./verify-assurance";
import { verifyInspector } from "./verify-inspector";
import { openDestructiveDialog } from "./verify-dialog";
import { setTransparency } from "./verify-media";
import { auditSurfaces, verifySurfaceStudy } from "./verify-surfaces";
import { verifyLocalization } from "./verify-localization";
import { auditLinks, verifyLinks, verifyTouchLinks } from "./verify-links";
import { verifyInputIntelligence } from "./verify-input-intelligence";
import { verifyRecovery } from "./verify-recovery";
import { verifyStateContinuity } from "./verify-state-continuity";
import { verifyPerformance } from "./verify-performance";
import { verifyScrolling, verifyTouchBoundary } from "./verify-scrolling";
import { checkArrival, verifyContinuity } from "./verify-continuity";
import { auditTargets, verifyGestures, verifyPortalTargets } from "./verify-targets";
import { verifyTabGlass } from "./verify-tab-glass";
import { auditContent, verifyContentFixture } from "./verify-content";
import { auditOpticalGeometry, verifyPrecision } from "./verify-precision";
import { CATEGORY_LABELS, COMPONENT_DOCS } from "../apps/site/src/data/components";
import { verifyVisual } from "./verify-visual";
import { verifyDirection } from "./verify-direction";
import { verifyMotion, auditMotion } from "./verify-motion";
import { verifyLifecycle } from "./verify-lifecycle";
import { verifyType } from "./verify-type";
import {
  auditForcedColors,
  auditKeyboardPath,
  verifyCopyMenu,
  verifyControl,
  checkPersistentHover,
} from "./verify-controls";
import path from "node:path";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const ROOT = path.resolve(import.meta.dir, "..");
const DIST_DIR = path.join(ROOT, "apps/site/dist");
const SAVE_SNAPSHOTS = process.argv.includes("--snapshots");
const SNAPSHOT_DIR = path.join(ROOT, ".utsuri-snapshots");

if (!existsSync(DIST_DIR)) {
  console.error("apps/site/dist not found. Run `bun run site:build` first.");
  process.exit(1);
}

if (SAVE_SNAPSHOTS) {
  mkdirSync(SNAPSHOT_DIR, { recursive: true });
}

const requireFromTests = createRequire(path.join(ROOT, "apps/browser-tests/package.json"));
const { chromium } = requireFromTests("playwright-core") as typeof import("playwright-core");

const catalog = COMPONENT_DOCS.map((doc) => `/components/${doc.slug}`);
const ROUTES = [
  "/",
  "/overview",
  "/why-utsuri",
  "/templates",
  "/templates/marketing",
  "/templates/store",
  "/templates/ai-chat",
  "/templates/team-chat",
  "/templates/analytics",
  "/templates/auth",
  "/foundations",
  "/tokens",
  "/resilience",
  "/components",
  ...Object.keys(CATEGORY_LABELS).map((category) => `/components/${category}`),
  ...catalog,
];

const SNAPSHOT_ROUTES = [
  "/",
  "/tokens",
  "/components/table",
  "/components/dropdown-menu",
  "/components/dialog",
];

const fixtureDir = path.join(ROOT, "apps/site/tests/dist");
if (existsSync(path.join(DIST_DIR, "lab")) || existsSync(path.join(DIST_DIR, "fixtures"))) {
  throw new Error("The catalog build must exclude experiments and test fixtures");
}
await Bun.$`bun --filter @utsuri/site build:fixtures`;

const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req) {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname);
    const root = /^\/(fixtures|_fixtures)\//.test(pathname) ? fixtureDir : DIST_DIR;
    let filePath = path.resolve(root, "." + pathname);
    if (!filePath.startsWith(root + path.sep) && filePath !== root)
      return new Response(null, { status: 404 });
    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    } else if (!existsSync(filePath) && existsSync(`${filePath}/index.html`)) {
      filePath = `${filePath}/index.html`;
    } else if (!existsSync(filePath) && existsSync(`${filePath}.html`)) {
      filePath = `${filePath}.html`;
    }
    if (existsSync(filePath) && statSync(filePath).isFile()) {
      return new Response(Bun.file(filePath));
    }
    return new Response("Not Found", { status: 404 });
  },
});

const baseUrl = `http://127.0.0.1:${server.port}`;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors: string[] = [];
let snapshotsSaved = 0;

type BrowserPage = Awaited<ReturnType<typeof browser.newPage>>;

async function loadRoute(page: BrowserPage, route: string) {
  if (!catalog.includes(route)) return page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
  const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "load" });
  if (response?.ok()) {
    await page
      .locator('astro-island[component-export="ComponentLiveDemo"]:not([ssr])')
      .waitFor({ state: "attached", timeout: 5000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const invalid = await page
      .locator(`main :is(
      .ut-btn[data-pending]:not([aria-busy=true][aria-disabled=true]),
      .ut-skeleton:not([inert][aria-hidden=true]),
      .ut-feedback:not([role=status])
    )`)
      .count();
    const unexpected = await page.evaluate(() =>
      [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(
        (key) => !/^utsuri-preferences(-vars)?$/.test(key),
      ),
    );
    if (unexpected.length)
      errors.push(`[continuity] ${route} unexpected stored keys: ${unexpected.join(", ")}`);
    if (invalid) errors.push(`[performance] ${route} has ${invalid} invalid waiting states`);
    for (const issue of await checkArrival(page)) errors.push(`[arrival] ${route} ${issue}`);
  }
  return response;
}

let icons = 0;
let frames = 0;
let surfaces = 0;
async function checkPrecision(page: BrowserPage) {
  const material = await auditSurfaces(page);
  surfaces += material.count;
  for (const issue of material.problems) errors.push(`[surface] ${page.url()} ${issue}`);
  const report = await auditOpticalGeometry(page);
  icons += report.icons;
  frames += report.frames;
  for (const issue of report.failures) errors.push(`[precision] ${page.url()} ${issue}`);
}

async function checkScrollEdges(page: BrowserPage) {
  const issues = await page.evaluate(async () => {
    const failures: string[] = [];
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const hasEdge = (el: Element, part: string) => {
      const style = getComputedStyle(el, part);
      return (
        style.content !== "none" &&
        style.pointerEvents === "none" &&
        style.backdropFilter !== "none" &&
        style.maskImage !== "none"
      );
    };
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      if (!el.clientWidth || !el.clientHeight) continue;
      const x = el.scrollWidth > el.clientWidth + 1;
      const y = el.scrollHeight > el.clientHeight + 1;
      const style = getComputedStyle(el);
      const inline = x && /^(auto|scroll)$/.test(style.overflowX);
      const block = y && /^(auto|scroll)$/.test(style.overflowY);
      if (/^(auto|scroll|hidden)$/.test(style.overflowY) || inline) {
        const isolated = el.matches(
          ".ut-native-dialog, .ut-dialog-content, .ut-drawer-content, .ut-popover-content, .ut-command, .ut-sidebar-pane, .site-sidebar-inner, .ut-sidebar-shell section:has(> .ut-scroll-body), .tpl-team-thread, [data-scroll-boundary=contain]",
        );
        const expected = isolated ? "contain" : "auto";
        if (style.overscrollBehaviorY !== expected) {
          failures.push((el.className || el.tagName) + " expected vertical boundary " + expected);
        }
        if (el.matches(".ut-scroll-x, .ut-tabs-list") && style.overscrollBehaviorX !== "contain") {
          failures.push(el.className + " must isolate horizontal scrolling");
        }
      }
      if (!inline && !block) continue;
      if (el.matches("pre, code, .ut-code-body, .ut-code-block, input, textarea, [contenteditable=true]"))
        continue;
      const label = el.className || el.tagName;
      if (el.matches(".ut-tabs-list") && el.parentElement?.matches(".ut-tabs-bar")) {
        if (!hasEdge(el.parentElement, "::before") || !hasEdge(el.parentElement, "::after"))
          failures.push("Missing tab glass");
        continue;
      }
      const grid = style.display === "grid";
      if (grid && ((inline && !hasEdge(el, "::after")) || (block && !hasEdge(el, "::before")))) {
        failures.push(`${label} missing axis overlay`);
      }
      if (
        !grid &&
        !hasEdge(el, "::before") &&
        !hasEdge(el, "::after") &&
        ![
          ...el.querySelectorAll(
            ":scope > :is(.ut-scroll-header, .ut-scroll-footer, .ut-sticky-left, .ut-sticky-right)",
          ),
        ].some((bar) => hasEdge(bar, "::before"))
      ) {
        failures.push(`${label} scrolls without an edge effect`);
      }
    }
    const table = document.querySelector<HTMLElement>("[data-tier2-frame] > .ut-scroll-y");
    if (table) {
      const left = table.querySelector("thead .ut-sticky-left")!;
      const right = table.querySelector("thead .ut-sticky-right")!;
      const narrow = table.clientWidth < 30 * parseFloat(getComputedStyle(document.documentElement).fontSize);
      if (
        (getComputedStyle(left).left === "auto") !== narrow ||
        (getComputedStyle(right).right === "auto") !== narrow ||
        getComputedStyle(left).position !== "sticky"
      ) {
        failures.push("Sticky columns must release on narrow tables while the header stays pinned");
      }
    }
    for (const bar of document.querySelectorAll<HTMLElement>(
      ".ut-scroll-header, .ut-scroll-footer, .ut-page-header",
    )) {
      const base = getComputedStyle(bar);
      if (!bar.clientHeight || !["sticky", "fixed"].includes(base.position)) continue;
      const border = bar.matches(".ut-scroll-footer") ? base.borderTopWidth : base.borderBottomWidth;
      if (parseFloat(border) > 0) failures.push(`${bar.className} has a hard divider`);
      const effect = getComputedStyle(bar, "::before");
      const start = bar.matches(".ut-scroll-footer") ? effect.bottom : effect.top;
      if (
        base.backgroundColor === "rgba(0, 0, 0, 0)" ||
        base.backdropFilter !== "none" ||
        (effect.content !== "none" && Number(effect.opacity) > 0 && parseFloat(start) < bar.clientHeight - 1)
      ) {
        failures.push(`${bar.className} must stay opaque with its fade outside the bar`);
      }
    }
    const targets = document.querySelectorAll<HTMLElement>(
      ".ut-scroll-x, .ut-scroll-y, .ut-scroll-body, .ut-drawer-body, .ut-command-list, .ut-select-list, .ut-composer-input, .ut-code-body",
    );
    for (const el of targets) {
      if (!el.clientHeight) continue;
      const frame = el.parentElement;
      if (!frame) continue;
      if (el.matches(".ut-scroll-body, .ut-drawer-body, .ut-command-list, .ut-select-list")) {
        if (
          !/^(auto|scroll)$/.test(getComputedStyle(frame).overflowY) ||
          getComputedStyle(el).overflowY !== "visible" ||
          el.scrollTop !== 0 ||
          frame.scrollWidth > frame.clientWidth + 1
        ) {
          failures.push(`${el.className} must use its outer frame as the only vertical scrollport`);
        }
        continue;
      }
      const box = el.getBoundingClientRect();
      const parent = frame.getBoundingClientRect();
      const start = parent.left + frame.clientLeft;
      if (
        (el.matches(".ut-scroll-x") || el.querySelector(":scope > .ut-table")) &&
        getComputedStyle(el).overscrollBehaviorY !== "auto"
      ) {
        failures.push(`${el.className} traps vertical scrolling at its boundary`);
      }
      const pre = el.querySelector(":scope > pre");
      if (
        pre &&
        getComputedStyle(pre).overflowX === "visible" &&
        getComputedStyle(pre).maskImage !== "none"
      ) {
        failures.push(`${el.className} clips code with a second mask`);
      }
      const vertical = !el.matches(".ut-scroll-x, .ut-code-body");
      const horizontal = !vertical || el.scrollWidth > el.clientWidth;
      if (
        vertical &&
        (Math.abs(box.left - start) > 1 || Math.abs(box.right - start - frame.clientWidth) > 1)
      ) {
        failures.push(`${el.className} inset from ${frame.className} inline edge`);
      }
      if (horizontal && Math.abs(box.bottom - parent.top - frame.clientTop - frame.clientHeight) > 1) {
        failures.push(`${el.className} inset from ${frame.className} bottom edge`);
      }
    }
    return failures;
  });
  for (const issue of issues) errors.push(`[scroll] ${page.url()} ${issue}`);
}

async function checkTableWheel(page: BrowserPage, selector: string, owner: "page" | "table") {
  const viewport = page.locator(selector).first();
  await viewport.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await viewport.hover();
  const read = () => viewport.evaluate((el) => ({ page: window.scrollY, table: el.scrollTop }));
  const before = await read();
  await page.mouse.wheel(0, 100);
  await page.waitForFunction(
    ({ selector, owner, before }) => {
      const top = owner === "page" ? window.scrollY : document.querySelector(selector)!.scrollTop;
      return top > before[owner];
    },
    { selector, owner, before },
    { timeout: 3000 },
  );
  const after = await read();
  const other = owner === "page" ? "table" : "page";
  if (after[other] !== before[other])
    errors.push(`[wheel] ${page.url()} expected only ${owner} to scroll over ${selector}`);
}

const checkHeader = async (page: BrowserPage, selector: string) => {
  const body = page.locator(selector).first();
  const covered = await body.evaluate(async (el) => {
    const header = el.previousElementSibling;
    if (!header?.matches(".ut-scroll-header") || getComputedStyle(header).borderBottomWidth !== "0px")
      return false;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const top = header.getBoundingClientRect().top;
    const frame = el.parentElement!;
    const footer = el.nextElementSibling;
    const bottom = footer?.getBoundingClientRect().bottom;
    frame.scrollTop = 120;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const glass = getComputedStyle(header, "::before");
    return (
      frame.scrollTop > 0 &&
      el.scrollTop === 0 &&
      Math.abs(header.getBoundingClientRect().top - top) < 1 &&
      (!footer || bottom === undefined || Math.abs(footer.getBoundingClientRect().bottom - bottom) < 1) &&
      Number(glass.opacity) > 0 &&
      glass.content !== "none" &&
      glass.backdropFilter !== "none"
    );
  });
  if (!covered)
    errors.push(`[${page.viewportSize()?.width}px] ${page.url()} missing header edge fade on ${selector}`);
};

if (process.argv.includes("--visual") || process.argv.includes("--record-visual")) {
  try {
    await verifyVisual(browser, baseUrl, SNAPSHOT_DIR, process.argv.includes("--record-visual"));
  } finally {
    await browser.close();
    server.stop(true);
  }
  process.exit(0);
}

try {
  const preferences = await browser.newPage({
    colorScheme: "light",
    storageState: {
      cookies: [],
      origins: [
        {
          origin: baseUrl,
          localStorage: [
            { name: "utsuri-preferences", value: JSON.stringify({ mode: "dark", opticsEnabled: false }) },
          ],
        },
      ],
    },
  });
  await preferences.goto(baseUrl, { waitUntil: "networkidle" });
  const restored = await preferences.evaluate(
    () =>
      document.documentElement.dataset.utPolarity === "dark" &&
      document.documentElement.dataset.utOptics === "off" &&
      Array.from(document.querySelectorAll(".ut-optics-slot")).every(
        (el) => getComputedStyle(el).display === "none",
      ) &&
      localStorage.getItem("utsuri-preferences") !== null,
  );
  if (!restored) errors.push("[preferences] saved theme was not restored");
  await preferences.evaluate(() =>
    localStorage.setItem("utsuri-preferences", JSON.stringify({ mode: "light" })),
  );
  await preferences.reload({ waitUntil: "networkidle" });
  if ((await preferences.locator("html").getAttribute("data-ut-polarity")) !== "light") {
    errors.push("[preferences] an existing preference was overwritten");
  }
  await verifyInspector(preferences, baseUrl);
  await preferences.close();

  for (const scheme of ["light", "dark"] as const) {
    const context = await browser.newContext({
      viewport: { width: 1360, height: 920 },
      colorScheme: scheme,
    });
    const page = await context.newPage();
    await setTransparency(page);

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(`[${scheme}] [${page.url()}] console.error: ${msg.text()}`);
      }
    });
    page.on("pageerror", (err) => {
      errors.push(`[${scheme}] [${page.url()}] pageerror: ${err.message}`);
    });

    for (const route of ROUTES) {
      const res = await loadRoute(page, route);
      if (!res || res.status() >= 400) {
        errors.push(`[${scheme}] [${route}] HTTP ${res?.status()}`);
        continue;
      }
      await auditLinks(page);
      await checkScrollEdges(page);
      await checkPrecision(page);
      if (catalog.includes(route)) {
        const specialized = await page.evaluate(() =>
          performance.getEntriesByType("resource").flatMap((entry) => {
            const match = new URL(entry.name).pathname.match(
              /\/(Calendar|TreeView|UploadQueue)Showcase\.[^/]+\.js$/,
            );
            return match ? [match[1]] : [];
          }),
        );
        const expected: Record<string, string> = {
          "/components/calendar": "Calendar",
          "/components/tree-view": "TreeView",
          "/components/upload-queue": "UploadQueue",
        };
        if (specialized.length !== (expected[route] ? 1 : 0) || specialized[0] !== expected[route]) {
          errors.push(`[catalog] ${route} loaded unexpected specialized demos: ${specialized.join(", ")}`);
        }
        const demo = page.locator('astro-island[component-export="ComponentLiveDemo"]');
        if (
          await demo
            .locator("h3, code")
            .filter({ hasText: /\.ut-[a-z]/ })
            .count()
        ) {
          errors.push(`[catalog] ${route} presents an internal selector as usage guidance`);
        }
        if (!(await demo.locator(":scope > :not(style, script, astro-slot)").count())) {
          errors.push(`[catalog] Missing live demo for ${route}`);
        }
        if (scheme === "dark") {
          page.setDefaultTimeout(3500);
          try {
            for (const failure of await auditMotion(page, false)) errors.push(`[motion] ${route} ${failure}`);
            await verifyControl(page, route.slice("/components/".length));
          } catch (error) {
            errors.push(`[interaction] ${route} ${error instanceof Error ? error.stack : String(error)}`);
          } finally {
            page.setDefaultTimeout(30000);
          }
        }
      }
      if (route === "/") {
        for (const href of ["/why-utsuri#action-feedback", "/foundations#optical-precision"]) {
          if (!(await page.locator(`#design-principles a[href="${href}"]`).count()))
            errors.push(`Missing principle link ${href}`);
        }
        const hero = await page.locator(".site-hero").innerText();
        if (/\d+\s+(?:live )?(?:components|templates)/i.test(hero))
          errors.push("Remove catalog totals from the hero");
      }
      if (route === "/why-utsuri") {
        const feedback = page.locator("#action-feedback");
        if (
          !(await feedback
            .locator('a[href="https://primer.style/product/ui-patterns/notification-messaging/"]')
            .count()) ||
          !(await feedback.locator('a[href="/components/toast"]').count())
        )
          errors.push("Missing feedback references");
      }
      if (route === "/foundations" && !(await page.locator("#optical-precision").count()))
        errors.push("Missing optical precision section");
      const uncovered = await page.evaluate(() => {
        const ranges = [...document.fonts]
          .filter((face) => face.family.includes("Shippori Mincho"))
          .flatMap((face) => face.unicodeRange.split(","))
          .map((range) =>
            range
              .trim()
              .slice(2)
              .split("-")
              .map((point) => parseInt(point, 16)),
          );
        const missing = new Set<string>();
        for (const el of document.querySelectorAll("main .ut-display, main :is(h1, h2, h3)")) {
          if (!getComputedStyle(el).fontFamily.includes("Shippori")) continue;
          for (const char of el.textContent.match(
            /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu,
          ) ?? []) {
            const point = char.codePointAt(0)!;
            if (!ranges.some(([from = 0, to = from]) => point >= from && point <= to)) missing.add(char);
          }
        }
        return [...missing].join("");
      });
      if (uncovered) errors.push(`[font] ${route} heading subset lacks ${uncovered}`);
      const textLen = await page.evaluate(() => document.body.innerText.trim().length);
      if (textLen < 40) {
        errors.push(`[${scheme}] [${route}] unexpectedly empty body (${textLen} chars)`);
      }
      if (SAVE_SNAPSHOTS && SNAPSHOT_ROUTES.includes(route)) {
        const slug = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
        await page.screenshot({ path: path.join(SNAPSHOT_DIR, `${slug}-${scheme}.png`), fullPage: true });
        snapshotsSaved++;
      }
      if (route === "/templates/team-chat" || route === "/templates/ai-chat") {
        await checkHeader(page, ".ut-sidebar-shell > section > .ut-scroll-body");
        if (route === "/templates/team-chat") {
          await checkPersistentHover(page.locator('.ut-reaction[aria-pressed="true"]').first(), true);
          await page.setViewportSize({ width: 1150, height: 680 });
          await checkHeader(page, ".ut-sidebar-shell > section > .ut-scroll-body");
          await page.setViewportSize({ width: 1360, height: 920 });
        }
      }
      if (route === "/templates/ai-chat" && scheme === "light") {
        const helpful = page.getByRole("button", { name: "Helpful response", exact: true }).first();
        const unhelpful = page.getByRole("button", { name: "Unhelpful response", exact: true }).first();
        const outline = await helpful.locator("svg > g").innerHTML();
        await helpful.click();
        if (
          (await helpful.getAttribute("aria-pressed")) !== "true" ||
          (await helpful.locator("svg > g").innerHTML()) === outline
        ) {
          errors.push("[chat] A selected reaction must expose its pressed state and filled icon");
        }
        const readable = await helpful.evaluate((el) => {
          const probe = document.createElement("span");
          probe.style.color = "var(--ut-highlight-text)";
          el.append(probe);
          const matches = getComputedStyle(el).color === getComputedStyle(probe).color;
          probe.remove();
          return matches;
        });
        if (!readable) errors.push("[chat] Selected reactions must use the highlighted foreground");
        await unhelpful.click();
        if (
          (await helpful.getAttribute("aria-pressed")) !== "false" ||
          (await helpful.locator("svg > g").innerHTML()) !== outline
        ) {
          errors.push("[chat] Changing a reaction must restore the previous icon");
        }
        await unhelpful.click();
        const copy = page.getByRole("button", { name: "Copy response", exact: true }).first();
        await page.evaluate(() =>
          Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined }),
        );
        await copy.press("Enter", { timeout: 3000 });
        await copy
          .locator(':scope + [role="status"]')
          .filter({ hasText: "Copy failed" })
          .waitFor({ timeout: 3000 });
        if (await page.locator(".ut-toast").count()) errors.push("[chat] Local copy opened a notification");
        await page.evaluate(() => {
          Reflect.deleteProperty(navigator, "clipboard");
        });
        const sessions = page.getByLabel("Conversation sessions");
        const remove = sessions.getByRole("button", { name: /^Delete / });
        const count = await remove.count();
        if (!count) errors.push("[chat] No conversations to delete");
        const composer = page.getByLabel("Message Utsuri Assistant");
        await composer.fill("Draft for the old conversation");
        for (let remaining = count; remaining > 0; remaining--) {
          await remove.first().click({ timeout: 3000 });
          await page.getByRole("alertdialog").getByRole("button", { name: "Delete conversation" }).click();
        }
        await sessions.getByRole("button", { name: "Delete New conversation" }).waitFor({ timeout: 3000 });
        if ((await remove.count()) !== 1 || (await composer.inputValue())) {
          errors.push("[chat] Deleting the last conversation left stale state");
        }
      }
      if (route === "/components/charts") {
        const line = page.locator('.ut-chart-surface[data-direct="line"]');
        const cpuBars = page.locator('.ut-chart-surface:has(svg[aria-label="Live edge node CPU load (%)"])');
        const labels = 'text[font-weight="650"]';
        await line.locator(labels).nth(1).waitFor();
        await cpuBars.locator('rect[data-ts-key^="bar-y-"]').nth(4).waitFor();
        for (const name of ["Pause", "Pause Fleet"]) {
          await page.getByRole("button", { name, exact: true }).click();
        }
        for (const [plot, kind] of [
          [line, "line"],
          [cpuBars, "bar"],
        ] as const) {
          await plot.scrollIntoViewIfNeeded();
          await page.mouse.move(1, 1);
          const svg = plot.locator("svg.ts-chart");
          const readout = plot.locator("..").locator(".ut-chart-readout");
          const read = () =>
            readout.evaluate(
              (node) =>
                new Promise<string>((resolve) =>
                  requestAnimationFrame(() => resolve(node.textContent ?? "")),
                ),
            );
          await svg.focus();
          const start = await read();
          await svg.press("ArrowRight");
          const next = await read();
          await svg.press("ArrowLeft");
          if (!start || !next || start === next || start !== (await read())) {
            errors.push(`[${scheme}] Chart keyboard navigation failed on ${kind} (${start} → ${next})`);
          }
        }
        const bars = await cpuBars
          .locator('rect[data-ts-key^="bar-y-"]')
          .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute("width"))));
        if (bars.length !== 5 || bars.some((width) => width <= 3)) {
          errors.push(`[${scheme}] Expected five filled bars on the live CPU chart`);
        }
        const legend = page.getByRole("button", { name: "p95", exact: true });
        await legend.click();
        await line.locator(labels).nth(1).waitFor({ state: "detached" });
        if ((await line.locator(labels).count()) !== 1) errors.push(`[${scheme}] Wrong visible end labels`);
        const median = page.getByRole("button", { name: "p50", exact: true });
        await median.click();
        await line.locator(".ut-chart-empty").waitFor();
        if (await line.locator("svg.ts-chart").count())
          errors.push(`[${scheme}] Hidden series still plotted`);
        await median.click();
        await legend.click();
        await line.locator(labels).nth(1).waitFor();
        await page
          .getByRole("button", { name: /^Jump to Live/ })
          .first()
          .click();
        await page.getByRole("button", { name: "Pause", exact: true }).waitFor();
      }
      if (scheme === "light" && route === "/components/charts") {
        await checkTableWheel(page, ".ut-scroll-x:has(> .ut-table)", "page");
      }
      if (route === "/components/dropdown-menu") {
        await page.getByRole("button", { name: "Actions", exact: true }).click();
        const copy = page.getByRole("menuitem", { name: /Copy Token CSS/ });
        const menu = page.locator(".ut-menu-content").filter({ has: copy });
        await menu.evaluate((el) => {
          el.style.scale = "0.97";
        });
        await copy.hover();
        await menu.evaluate((el) => {
          el.style.removeProperty("scale");
        });
        await page.waitForFunction(
          (el) => {
            const pill = el.querySelector('.ut-glide-pill[data-visible="true"]');
            const active = el.querySelector(".ut-menu-item[data-highlighted]");
            if (!pill || !active) return false;
            const a = active.getBoundingClientRect();
            const b = pill.getBoundingClientRect();
            return (
              Math.max(
                Math.abs(a.x - b.x),
                Math.abs(a.y - b.y),
                Math.abs(a.width - b.width),
                Math.abs(a.height - b.height),
              ) < 1
            );
          },
          await menu.elementHandle(),
          { timeout: 2500 },
        );
        await page.keyboard.press("Escape");
        await copy.waitFor({ state: "hidden" });
      }
      if (route === "/components/table") {
        await checkPersistentHover(page.locator('.ut-nav-link[aria-current="page"]:visible').first());
        const select = page.getByRole("checkbox", { name: "Select row 2", exact: true }).first();
        await select.check();
        await checkPersistentHover(page.locator('tr[data-selected="true"]').first());
        await select.uncheck();
        const evenRow = page.locator("[data-tier2-frame] [data-striped] tbody tr").nth(1);
        await evenRow.hover();
        await page.waitForFunction(
          (row) => {
            const probe = document.createElement("span");
            probe.style.backgroundColor = "var(--ut-surface-hover)";
            row.firstElementChild!.append(probe);
            const expected = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return (
              getComputedStyle(row).backgroundColor === expected &&
              [...row.querySelectorAll(".ut-sticky-left, .ut-sticky-right")].every(
                (el) => getComputedStyle(el).backgroundColor === expected,
              )
            );
          },
          await evenRow.elementHandle(),
          { timeout: 2500 },
        );
      }
      if (scheme === "light" && route === "/components/table") {
        await checkTableWheel(page, "[data-tier2-frame] > .ut-scroll-y", "table");
      }
      if (route === "/foundations") {
        await verifySurfaceStudy(page);
        const comparison = page.locator("#text-wrapping");
        const slider = comparison.getByRole("slider");
        await slider.press("Home");
        const wraps = await comparison
          .locator(".wrap-sample > *")
          .evaluateAll((blocks) =>
            blocks.map((block) => [getComputedStyle(block).textWrapStyle, block.clientWidth]),
          );
        if (
          wraps.map(([mode]) => mode).join() !== "auto,auto,balance,pretty" ||
          wraps.some(([, width]) => width !== 180)
        ) {
          errors.push(`[${scheme}] Line wrapping comparison failed at the narrowest width`);
        }
        await slider.press("End");
        if ((await comparison.locator("output").textContent()) !== "380px") {
          errors.push(`[${scheme}] Line width control failed to update`);
        }
      }
      if (route === "/components/virtual-list") {
        const strip = page.locator("[data-vlist-tier3] .ut-scroll-x");
        const ok = await strip.evaluate(async (el) => {
          window.scrollTo(0, 180);
          const edges = async (x: number) => {
            el.scrollLeft = x;
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const style = getComputedStyle(el, "::after");
            if (style.backdropFilter === "none" || style.maskImage === "none") return [NaN, NaN];
            return ["--ut-fade-start", "--ut-fade-end"].map((key) => parseFloat(style.getPropertyValue(key)));
          };
          const start = await edges(0);
          const middle = await edges(120);
          const end = await edges(el.scrollWidth);
          const header = document.querySelector(".ut-page-header");
          return (
            start[0] === 0 &&
            start[1] === 24 &&
            middle.every((value) => value === 24) &&
            end[0] === 24 &&
            end[1] === 0 &&
            header &&
            header.getBoundingClientRect().top === 0 &&
            getComputedStyle(header, "::before").backdropFilter ===
              "blur(" + getComputedStyle(header).getPropertyValue("--ut-scroll-blur").trim() + ")" &&
            getComputedStyle(header, "::before").content !== "none"
          );
        });
        if (!ok) errors.push(`[${scheme}] Virtual list edges or site header failed`);
        const picker = page.locator("[data-vlist-tier4]");
        await picker.locator("button.ut-select-trigger").click();
        const frame = picker.locator(".ut-scroll-frame");
        await frame.evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        });
        await frame.locator('[data-index="9999"]').waitFor();
        const aligned = await frame.evaluate((el) => {
          const header = el.querySelector(".ut-scroll-header")!;
          const end = el.querySelector('[data-index="9999"]')!;
          const top = el.getBoundingClientRect().top + el.clientTop;
          return (
            getComputedStyle(el).overscrollBehaviorY === "auto" &&
            el.scrollTop > 0 &&
            Math.abs(header.getBoundingClientRect().top - top) < 1 &&
            Math.abs(end.getBoundingClientRect().bottom - top - el.clientHeight) < 1
          );
        });
        if (!aligned) errors.push(`[${scheme}] Virtual list header or last row moved outside the frame`);
      }
    }

    // 2. Keyboard A11y checks (run once in light mode)
    if (scheme === "light") {
      // Dialog: Cancel-first focus + Escape dismissal + trigger focus restore
      await page.goto(`${baseUrl}/components/dialog`, { waitUntil: "networkidle" });
      const delTrigger = page.getByRole("button", { name: /Delete Preset/i });
      const dismissDialog = await openDestructiveDialog(delTrigger);
      await dismissDialog();

      await page.getByRole("button", { name: "Region & Accent Config" }).click();
      const dialog = page.locator(".ut-dialog-content:visible");
      await dialog.waitFor({ state: "visible" });
      await dialog.evaluate(async (el) => {
        const transitions = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
        await Promise.allSettled(transitions.map((animation) => animation.finished));
      });
      const region = dialog.locator(".ut-select-trigger");
      await region.click();
      const option = page.getByRole("option", { name: /Frankfurt/ });
      await option.waitFor({ state: "visible" });
      await page.locator(".ut-select-content:visible").evaluate(async (el) => {
        const transitions = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
        await Promise.allSettled(transitions.map((animation) => animation.finished));
      });
      await option.click({ timeout: 3000 });
      if (!(await region.textContent())?.includes("Frankfurt")) errors.push("[dialog] nested Select failed");
      await page.keyboard.press("Escape");
      await region.waitFor({ state: "hidden" });

      await page.locator(".site-search-trigger").click();
      const search = page.getByRole("listbox", { name: "Search results" });
      await search.waitFor({ state: "visible" });
      await page.locator(".site-search-dialog").evaluate(async (dialog) => {
        await Promise.all(dialog.getAnimations().map((animation) => animation.finished));
      });
      await checkScrollEdges(page);
      await checkHeader(page, ".site-search-dialog .ut-command-list");
      const focusCoversIcon = await page.locator(".site-search-input").evaluate((input) => {
        const row = input.closest(".ut-scroll-header");
        return (
          row &&
          input.matches(":focus-visible") &&
          row.getBoundingClientRect().left < input.getBoundingClientRect().left &&
          getComputedStyle(row).outlineStyle === "solid" &&
          getComputedStyle(input).outlineStyle === "none" &&
          getComputedStyle(input).boxShadow === "none"
        );
      });
      if (!focusCoversIcon) errors.push("[a11y] Search focus must include the icon and input");
      await page.keyboard.press("ArrowUp");
      await search.locator('[aria-selected="true"]:last-child').waitFor();
      const lastVisible = await search.evaluate((list) => {
        const bottom = list.lastElementChild?.getBoundingClientRect().bottom;
        const footer = list.nextElementSibling?.getBoundingClientRect().top;
        return bottom !== undefined && footer !== undefined && bottom <= footer + 1;
      });
      if (!lastVisible) errors.push("[a11y] Search navigation hid the last result behind the footer");
      const searchWidth = () => page.locator(".site-search-input").evaluate((el) => el.clientWidth);
      const emptyWidth = await searchWidth();
      await page.locator(".site-search-input").fill("no-match-123456");
      if ((await searchWidth()) !== emptyWidth) errors.push("[layout] Clear action resized search");
      const emptyResults = page.locator(".site-search-dialog .ut-command-list");
      await emptyResults.locator(".ut-command-empty").waitFor();
      await search.waitFor({ state: "hidden" });
      const reset = await emptyResults.evaluate(async (el) => {
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        const edge = getComputedStyle(el.previousElementSibling!, "::before");
        return el.parentElement!.scrollTop === 0 && (edge.content === "none" || edge.opacity === "0");
      });
      if (!reset) errors.push("[scroll] Empty search retained the previous scroll position or blur");
      await page.keyboard.press("Escape");

      // Accordion: keyboard Space toggles aria-expanded
      await page.goto(`${baseUrl}/components/accordion`, { waitUntil: "networkidle" });
      const firstAccTrigger = page.locator(".ut-accordion-trigger").first();
      const beforeExp = await firstAccTrigger.getAttribute("aria-expanded");
      await firstAccTrigger.focus();
      await page.keyboard.press("Space");
      await page.waitForTimeout(160);
      const afterExp = await firstAccTrigger.getAttribute("aria-expanded");
      if (beforeExp === afterExp) {
        errors.push(
          `[a11y] /components/accordion: Space key did not toggle aria-expanded (stayed ${beforeExp})`,
        );
      }

      // Skip-to-content link present
      const hasSkipLink = (await page.locator('a.ut-skip-link[href="#main-content"]').count()) > 0;
      if (!hasSkipLink) {
        errors.push("[a11y] Missing .ut-skip-link targeting #main-content");
      }

      // Table: keyboard Enter on sortable header updates aria-sort
      await page.goto(`${baseUrl}/components/table`, { waitUntil: "networkidle" });
      const sortableTh = page.locator("th[aria-sort]").first();
      const sortBefore = await sortableTh.getAttribute("aria-sort");
      const sortBtn = sortableTh.locator("button").first();
      const sortSize = () =>
        sortBtn.evaluate((button) => [button.clientWidth, button.clientHeight].join("x"));
      const initialSize = await sortSize();
      await sortBtn.focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(120);
      const sortAfter = await sortableTh.getAttribute("aria-sort");
      if ((await sortSize()) !== initialSize)
        errors.push("[table] Sort arrow changed header button geometry");
      if (!sortBefore || sortBefore === sortAfter) {
        errors.push(
          `[a11y] /components/table: Enter on sortable header did not change aria-sort (${sortBefore} -> ${sortAfter})`,
        );
      }
    }

    await context.close();
  }

  const hcCtx = await browser.newContext({
    viewport: { width: 1360, height: 920 },
    forcedColors: "active",
    reducedMotion: "reduce",
  });
  const hcPage = await hcCtx.newPage();
  hcPage.on("pageerror", (err) => errors.push(`[forced-colors] [${hcPage.url()}] pageerror: ${err.message}`));
  for (const colorScheme of ["light", "dark"] as const) {
    await hcPage.emulateMedia({ colorScheme });
    for (const route of catalog) {
      await loadRoute(hcPage, route);
      for (const failure of await auditForcedColors(hcPage))
        errors.push(`[forced-colors] ${colorScheme} ${route} ${failure}`);
    }
  }
  await hcCtx.close();

  // 3. Mobile 390px Responsive Overflow Audit
  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const mobilePage = await mobileCtx.newPage();
  await setTransparency(mobilePage);
  mobilePage.on("pageerror", (err) =>
    errors.push(`[mobile] [${mobilePage.url()}] pageerror: ${err.message}`),
  );
  let targetCount = 0;
  for (const route of ROUTES) {
    await loadRoute(mobilePage, route);
    await mobilePage.waitForTimeout(150);
    await checkScrollEdges(mobilePage);
    await checkPrecision(mobilePage);
    await auditLinks(mobilePage);
    if (route === "/components/dropdown-menu" || route === "/templates/analytics") {
      await mobilePage.setViewportSize({ width: 320, height: 740 });
      await verifyCopyMenu(mobilePage, route === "/templates/analytics");
      await mobilePage.setViewportSize({ width: 390, height: 844 });
    }
    if (route === "/foundations") await verifyTouchLinks(mobilePage);
    if (route === "/components/tabs") {
      const tabs = mobilePage.getByRole("tablist", { name: "Architecture overview tabs" }).getByRole("tab");
      await tabs.first().press("End");
      const visible = await tabs.last().evaluate(async (el) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const tab = el.getBoundingClientRect();
        const list = el.closest('[role="tablist"]')!.getBoundingClientRect();
        return el === document.activeElement && tab.left >= list.left - 1 && tab.right <= list.right + 1;
      });
      if (!visible || (await tabs.first().getAttribute("aria-selected")) !== "true") {
        errors.push("[mobile] Keyboard focus must reveal the complete tab without changing selection");
      }
      await mobilePage.keyboard.press("Enter");
      if ((await tabs.last().getAttribute("aria-selected")) !== "true")
        errors.push("[mobile] Enter must select the focused tab");
    }
    if (route === "/") {
      await mobilePage.setViewportSize({ width: 320, height: 740 });
      const header = mobilePage.locator(".site-header-inner");
      await header.getByRole("link", { name: "Utsuri", exact: true }).waitFor();
      const fits = await header.evaluate((el) => {
        const controls = [...el.querySelectorAll("button")].filter((button) => button.clientWidth);
        return (
          controls.length >= 4 &&
          controls.every((button) => {
            const rect = button.getBoundingClientRect();
            return (
              rect.width >= 44 &&
              rect.height >= 44 &&
              Math.abs(rect.y - controls[0]!.getBoundingClientRect().y) < 2
            );
          }) &&
          el.scrollWidth <= el.clientWidth
        );
      });
      if (!fits) errors.push("[mobile] Keep the brand and 44px touch controls on one line at 320px");
      await mobilePage.setViewportSize({ width: 390, height: 844 });
    }
    if (["/components/tree-view", "/components/calendar", "/components/upload-queue"].includes(route)) {
      await mobilePage.setViewportSize({ width: 320, height: 740 });
      const demo = mobilePage.locator('astro-island[component-export="ComponentLiveDemo"]');
      if (route === "/components/upload-queue") {
        await demo.getByRole("button", { name: "Try sample files" }).tap();
        await demo.locator("li").nth(2).waitFor();
      }
      const fits = await demo.evaluate((el) => {
        const body = el.firstElementChild!;
        return (
          body.scrollWidth <= body.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1
        );
      });
      if (!fits) errors.push(`[mobile] ${route} overflows at 320px`);
      await mobilePage.setViewportSize({ width: 390, height: 844 });
    }
    if (route === "/components/table") {
      await mobilePage.setViewportSize({ width: 320, height: 740 });
      const fits = await mobilePage.evaluate(() => document.documentElement.scrollWidth <= 321);
      const density = mobilePage.getByRole("radiogroup", { name: "Table density" });
      const readable = await density.evaluate((el) => {
        const buttons = el.querySelectorAll("button");
        return (
          buttons.length === 3 &&
          [...buttons].every((button) => {
            const label = document.createRange();
            label.selectNodeContents(button);
            return (
              label.getBoundingClientRect().height <= parseFloat(getComputedStyle(button).lineHeight) + 1 &&
              button.scrollWidth <= button.clientWidth &&
              button.getBoundingClientRect().right <= el.closest("section")!.getBoundingClientRect().right
            );
          })
        );
      });
      if (!readable) errors.push("[mobile] Density labels must fit on one line at 320px");
      if (!fits) errors.push("[mobile] Table cells and hidden statuses must stay inside the 320px viewport");
      const selector = "[data-tier2-frame] > .ut-scroll-y";
      await mobilePage.locator(selector).evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await checkTableWheel(mobilePage, selector, "page");
      await mobilePage.setViewportSize({ width: 390, height: 844 });
    }
    if (route === "/components/virtual-list") {
      await mobilePage.setViewportSize({ width: 390, height: 640 });
      await mobilePage.getByRole("button", { name: "Open navigation menu" }).click();
      const drawer = mobilePage.locator(".ut-drawer-content:visible").filter({
        has: mobilePage.getByRole("navigation", { name: "Mobile documentation navigation" }),
      });
      await drawer.waitFor();
      const aligned = await drawer.evaluate((panel) => {
        const body = panel.querySelector(".ut-drawer-body");
        const header = panel.querySelector(".ut-scroll-header");
        const nav = body?.querySelector("nav");
        if (!body || !nav || !header) return false;
        panel.scrollTop = 65;
        const left =
          panel.getBoundingClientRect().left +
          panel.clientLeft +
          parseFloat(getComputedStyle(panel).paddingLeft);
        const box = body.getBoundingClientRect();
        return (
          Math.abs(box.left - left) < 1 &&
          Math.abs(box.right - left - header.clientWidth) < 1 &&
          Math.abs(nav.getBoundingClientRect().left - header.getBoundingClientRect().left) < 1 &&
          panel.scrollTop > 0 &&
          body.scrollTop === 0 &&
          panel.scrollWidth === panel.clientWidth
        );
      });
      if (!aligned) errors.push("[mobile] Drawer scrollbar or navigation inset is misaligned");
      const continuous = await drawer.evaluate(async (panel) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const slot = panel.querySelector(":scope > .ut-optics-slot");
        const header = panel.querySelector(":scope > .ut-scroll-header");
        if (!slot || !header) return false;
        const style = getComputedStyle(slot);
        const glass = getComputedStyle(header);
        const edge = slot.getBoundingClientRect();
        const box = panel.getBoundingClientRect();
        return (
          Number(style.zIndex) > Number(glass.zIndex) &&
          style.pointerEvents === "none" &&
          Math.abs(edge.top - box.top - panel.clientTop) < 1 &&
          Math.abs(edge.right - box.left - panel.clientLeft - panel.clientWidth) < 1
        );
      });
      if (!continuous)
        errors.push("[mobile] Drawer reflection must span the header and stop before the scrollbar");
      await mobilePage.keyboard.press("Escape");
      await drawer.waitFor({ state: "hidden" });
      await mobilePage.setViewportSize({ width: 390, height: 844 });
    }
    if (route === "/templates/team-chat" || route === "/templates/ai-chat") {
      await checkHeader(mobilePage, "section > .ut-scroll-body");
      await mobilePage.setViewportSize({ width: 320, height: 568 });
      const composer = mobilePage.locator("section .ut-composer-input");
      await composer.fill("Line\n".repeat(18));
      const bounded = await mobilePage.locator(".ut-sidebar-shell").evaluate((shell) => {
        const body = shell.querySelector("section > .ut-scroll-body");
        const top = body?.previousElementSibling?.getBoundingClientRect().bottom;
        const bottom = body?.nextElementSibling?.getBoundingClientRect().top;
        return (
          shell.clientHeight <= innerHeight &&
          shell.scrollHeight <= shell.clientHeight + 1 &&
          top !== undefined &&
          bottom !== undefined &&
          bottom - top > 80
        );
      });
      await checkScrollEdges(mobilePage);
      const singleLine = await mobilePage
        .locator('section .ut-composer button[type="submit"]')
        .evaluate((button) => {
          const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
          for (let text = walker.nextNode(); text; text = walker.nextNode()) {
            if (text.textContent?.trim() !== "Send") continue;
            const range = document.createRange();
            range.selectNodeContents(text);
            return range.getClientRects().length === 1;
          }
          return false;
        });
      if (!singleLine) errors.push(`[mobile] ${route} Send must stay on one line`);
      await composer.fill("");
      await mobilePage.locator(".ut-sidebar-shell section header button").first().click();
      const nav = mobilePage.locator(".ut-drawer-content:visible nav.ut-nav");
      await nav.waitFor();
      await checkScrollEdges(mobilePage);
      await mobilePage.keyboard.press("Escape");
      await nav.waitFor({ state: "hidden" });
      await mobilePage.setViewportSize({ width: 390, height: 844 });
      if (!bounded) errors.push(`[mobile] ${route} conversation expanded the chat frame`);
      if (route === "/templates/team-chat") {
        const reply = mobilePage.getByRole("button", { name: /2 replies/ }).first();
        await reply.click();
        await mobilePage
          .getByRole("button", { name: "Close thread" })
          .and(mobilePage.locator(":focus"))
          .waitFor();
        if (await reply.isVisible()) errors.push("[mobile] Thread stacked below the channel");
        await mobilePage.keyboard.press("Escape");
        await reply.and(mobilePage.locator(":focus")).waitFor();
      }
    }
    const overflow = await mobilePage.evaluate(() => {
      const hasScrollAncestor = (el: Element, stopAt: Element) => {
        let cur: Element | null = el.parentElement;
        while (cur && cur !== stopAt) {
          const ox = getComputedStyle(cur).overflowX;
          if (ox === "auto" || ox === "scroll") return true;
          cur = cur.parentElement;
        }
        return false;
      };
      const childOverflows: string[] = [];
      for (const box of document.querySelectorAll(".ut-kpi, .ut-card, .ut-tab-panel")) {
        const br = box.getBoundingClientRect();
        if (br.width === 0) continue;
        for (const child of box.querySelectorAll("svg, table, pre")) {
          if (child.closest(".ut-table-wrap, .ut-code-body, .ut-scroll-x") || hasScrollAncestor(child, box))
            continue;
          const cr = child.getBoundingClientRect();
          if (cr.width > 0 && cr.right > br.right + 2) {
            childOverflows.push(
              `${box.className.split(" ")[0]}>${child.tagName.toLowerCase()} (+${Math.round(cr.right - br.right)}px)`,
            );
          }
        }
      }
      return {
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
        childOverflows,
      };
    });
    if (overflow.sw > overflow.iw + 1) {
      errors.push(
        `[mobile-390] [${route}] horizontal overflow: scrollWidth=${overflow.sw} > innerWidth=${overflow.iw}`,
      );
    }
    if (overflow.childOverflows.length > 0) {
      errors.push(
        `[mobile-390] [${route}] child overflow: ${overflow.childOverflows.slice(0, 3).join(", ")}`,
      );
    }
    if (SAVE_SNAPSHOTS && SNAPSHOT_ROUTES.includes(route)) {
      const slug = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
      await mobilePage.screenshot({ path: path.join(SNAPSHOT_DIR, `${slug}-mobile390.png`) });
      snapshotsSaved++;
    }
    if (route.startsWith("/components/")) {
      const trail = await auditTargets(mobilePage, "main nav[aria-label=Breadcrumb]");
      if (!trail.count) errors.push(`[breadcrumb] ${route} has no destinations`);
      targetCount += trail.count;
      for (const failure of trail.failures) errors.push(`[breadcrumb] ${route} ${failure}`);
    }
    if (catalog.includes(route) || route.startsWith("/templates/")) {
      const result = await auditTargets(mobilePage, route.startsWith("/templates/") ? "main" : undefined);
      targetCount += result.count;
      for (const failure of result.failures) errors.push(`[targets] ${route} ${failure}`);
    }
  }
  console.log(`[targets] ${targetCount} controls across ${catalog.length} catalog routes and live templates`);
  await mobilePage.setViewportSize({ width: 320, height: 740 });
  await verifyGestures(mobilePage, baseUrl);
  await verifyPortalTargets(mobilePage, baseUrl);
  await verifyTouchBoundary(mobilePage, baseUrl);
  await mobileCtx.close();

  // 3b. Mid-Width (960px) Card/Panel Child-Overflow Audit (catches fixed-width SVGs breaking out of grid cards)
  const midCtx = await browser.newContext({ viewport: { width: 960, height: 900 } });
  const midPage = await midCtx.newPage();
  await setTransparency(midPage);
  const MID_WIDTH_ROUTES = [
    "/templates/analytics",
    "/templates/auth",
    "/templates/marketing",
    "/templates/store",
    "/templates/ai-chat",
    "/templates/team-chat",
    "/components/tabs",
    "/components/card",
  ];
  for (const route of MID_WIDTH_ROUTES) {
    await midPage.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
    await midPage.waitForTimeout(120);
    const bad = await midPage.evaluate(() => {
      const hasScrollAncestor = (el: Element, stopAt: Element) => {
        let cur: Element | null = el.parentElement;
        while (cur && cur !== stopAt) {
          const ox = getComputedStyle(cur).overflowX;
          if (ox === "auto" || ox === "scroll") return true;
          cur = cur.parentElement;
        }
        return false;
      };
      const hits: string[] = [];
      for (const box of document.querySelectorAll(".ut-kpi, .ut-card, .ut-tab-panel")) {
        const br = box.getBoundingClientRect();
        if (br.width === 0) continue;
        for (const child of box.querySelectorAll("svg, table, pre")) {
          if (child.closest(".ut-table-wrap, .ut-code-body, .ut-scroll-x") || hasScrollAncestor(child, box))
            continue;
          const cr = child.getBoundingClientRect();
          if (cr.width > 0 && cr.right > br.right + 2) {
            hits.push(
              `${box.className.split(" ")[0]}>${child.tagName.toLowerCase()} (+${Math.round(cr.right - br.right)}px)`,
            );
          }
        }
      }
      return hits;
    });
    if (bad.length > 0) {
      errors.push(`[mid-960] [${route}] child overflow: ${bad.slice(0, 3).join(", ")}`);
    }
  }
  await midCtx.close();

  // 4. prefers-reduced-motion: reduce Audit
  const reducedCtx = await browser.newContext({
    viewport: { width: 1360, height: 920 },
    reducedMotion: "reduce",
  });
  const reducedPage = await reducedCtx.newPage();
  reducedPage.on("pageerror", (err) =>
    errors.push(`[reduced-motion] [${reducedPage.url()}] pageerror: ${err.message}`),
  );
  for (const route of ROUTES) {
    await loadRoute(reducedPage, route);
    for (const failure of await auditMotion(reducedPage, true)) {
      errors.push(`[reduced-motion] [${route}] ${failure}`);
    }
    const matches = await reducedPage.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    if ((await reducedPage.locator("html").getAttribute("data-ut-optics")) !== "off") {
      errors.push(`[reduced-motion] [${route}] optics remained enabled`);
    }
    if (!matches) {
      errors.push(`[reduced-motion] [${route}] matchMedia(prefers-reduced-motion: reduce) returned false`);
    }
  }
  console.log(`[reduced-motion] audited ${ROUTES.length} routes`);
  await reducedPage.setViewportSize({ width: 390, height: 568 });
  await verifyAssurance(reducedPage, baseUrl);
  let stops = 0;
  for (const route of catalog) {
    await loadRoute(reducedPage, route);
    for (const issue of await auditRelationships(reducedPage))
      errors.push(`[relationships] ${route} ${issue}`);
    const { counts, failures } = await auditKeyboardPath(reducedPage);
    for (const count of counts) stops += count;
    for (const failure of failures) errors.push(`[keyboard] ${route} ${failure}`);
  }
  console.log(`[keyboard] ${stops} forward and reverse stops across ${catalog.length} demos`);
  await reducedCtx.close();

  console.log(
    `[precision] checked ${surfaces} surfaces, ${icons} rendered icons and ${frames} nested frames`,
  );
  await verifyPrecision(browser, baseUrl);
  await verifyType(browser, baseUrl);
  const stress = await browser.newPage({ viewport: { width: 320, height: 790 } });
  await setTransparency(stress);
  stress.on("pageerror", (error) => errors.push(`[content] ${stress.url()} ${error.message}`));
  try {
    let replaced = 0;
    for (const route of catalog) {
      await loadRoute(stress, route);
      const report = await auditContent(stress);
      if (!report.count) errors.push(`[content] ${route} missing specimens`);
      for (const issue of report.issues) errors.push(`[content] ${route} ${issue}`);
      replaced += report.replaced;
    }
    console.log(`[content] ${catalog.length} catalog pages at 320px, ${replaced} labels expanded`);
    await verifyContentFixture(stress, baseUrl);
    await verifyTabGlass(stress, baseUrl);
    await stress.setViewportSize({ width: 1150, height: 840 });
    await verifyTabGlass(stress, baseUrl);
  } finally {
    await stress.close();
  }
  const lifecycle = await browser.newPage();
  await setTransparency(lifecycle);
  lifecycle.on("pageerror", (error) => errors.push(`[lifecycle] ${lifecycle.url()} ${error.message}`));
  try {
    await verifyLifecycle(lifecycle, baseUrl);
    await verifyContinuity(lifecycle, baseUrl);
    await verifyScrolling(lifecycle, baseUrl);
    await verifyPerformance(lifecycle, baseUrl);
    await verifyStateContinuity(lifecycle, baseUrl);
    await verifyRecovery(lifecycle, baseUrl);
    await verifyInputIntelligence(lifecycle, baseUrl);
    await verifyLinks(lifecycle, baseUrl);
    await verifyLocalization(lifecycle, baseUrl);
    await verifyMotion(lifecycle, baseUrl);
    await verifyDirection(lifecycle, baseUrl);
  } finally {
    await lifecycle.close();
  }

  // 5. Interactive State Feedback Audit (:hover, :active, :focus-visible) via CDP CSS.forcePseudoState
  // Catches dead interactive controls (e.g. static .ut-tag wrapped in <a>/<button> without hover/active/focus styles)
  const INTERACTIVE_AUDIT_ROUTES = [
    "/",
    "/overview",
    "/why-utsuri",
    "/templates",
    "/templates/marketing",
    "/templates/store",
    "/templates/ai-chat",
    "/templates/team-chat",
    "/templates/analytics",
    "/templates/auth",
    ...catalog,
  ];

  const auditCtx = await browser.newContext({
    viewport: { width: 1360, height: 920 },
    colorScheme: "dark",
  });
  const auditPage = await auditCtx.newPage();
  const cdp = await auditCtx.newCDPSession(auditPage);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");

  for (const route of INTERACTIVE_AUDIT_ROUTES) {
    await loadRoute(auditPage, route);
    await auditPage.addStyleTag({
      content:
        "*, *::before, *::after { transition-duration: 0s !important; transition-delay: 0s !important; }",
    });
    await auditPage.waitForTimeout(100);

    // Tag deduplicated visible, enabled interactive elements on this route
    const targets = await auditPage.evaluate(() => {
      const selector = [
        "a[href]",
        "button:not(:disabled)",
        '[role="button"]',
        '[role="tab"]',
        '[role="radio"]',
        '[role="switch"]',
        '[role="checkbox"]',
      ].join(",");
      const seen = new Set<string>();
      const out: Array<{
        auditId: string;
        desc: string;
        tag: string;
        role: string;
        isActiveSelected: boolean;
        isPlanarItem: boolean;
        checkActive: boolean;
      }> = [];

      let idx = 0;
      for (const el of document.querySelectorAll<HTMLElement>(selector)) {
        if (el.closest("[hidden], [aria-hidden='true']")) continue;
        if (
          el.hasAttribute("disabled") ||
          el.getAttribute("aria-disabled") === "true" ||
          el.hasAttribute("data-disabled")
        )
          continue;
        if (el.classList.contains("ut-skip-link")) continue;
        // Check shared header controls once.
        if (window.location.pathname !== "/" && el.closest("header")) continue;
        if (window.location.pathname.replace(/\/$/, "") !== "/overview" && el.closest("aside")) continue;

        const rect = el.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.opacity === "0" || cs.pointerEvents === "none") continue;

        const cls = [...el.classList]
          .filter((c) => !c.startsWith("astro-"))
          .sort()
          .join(".");
        const role = el.getAttribute("role") ?? "";
        const isCurrent =
          el.getAttribute("aria-current") === "page" ||
          el.getAttribute("aria-selected") === "true" ||
          el.getAttribute("aria-checked") === "true" ||
          el.getAttribute("aria-pressed") === "true" ||
          el.getAttribute("data-state") === "active" ||
          el.getAttribute("data-state") === "checked";
        const sig = [
          el.tagName,
          cls,
          role,
          el.dataset.variant ?? "",
          el.dataset.tone ?? "",
          isCurrent ? "cur" : el.getAttribute("aria-checked") === "mixed" ? "mixed" : "",
        ].join("|");
        if (seen.has(sig)) continue;
        seen.add(sig);

        const auditId = `ut-audit-${idx++}`;
        el.setAttribute("data-ut-audit-id", auditId);
        const text = (el.textContent ?? "").trim().slice(0, 28);
        const desc = `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}${text ? ` ("${text}")` : ""}`;
        const isPlanarItem =
          el.classList.contains("ut-nav-link") ||
          el.classList.contains("ut-menu-item") ||
          el.classList.contains("ut-select-item") ||
          el.classList.contains("ut-command-item");
        const checkActive =
          el.tagName === "BUTTON" ||
          el.matches("a[href]:not(.ut-skip-link)") ||
          el.classList.contains("ut-btn") ||
          el.classList.contains("ut-icon-btn") ||
          el.classList.contains("ut-tag") ||
          el.classList.contains("ut-badge") ||
          role === "tab" ||
          role === "radio" ||
          role === "switch" ||
          role === "checkbox";

        out.push({
          auditId,
          desc,
          tag: el.tagName,
          role,
          isActiveSelected: isCurrent,
          isPlanarItem,
          checkActive,
        });
      }
      return out;
    });

    const { root } = await cdp.send("DOM.getDocument", { depth: -1 });

    const readSnap = async (auditId: string) =>
      auditPage.evaluate((id) => {
        const el = document.querySelector<HTMLElement>(`[data-ut-audit-id="${id}"]`);
        if (!el) return null;
        const s = getComputedStyle(el);
        const thumb = el.querySelector<HTMLElement>(".ut-switch-thumb");
        const ts = thumb ? getComputedStyle(thumb) : null;
        return {
          bg: s.backgroundColor,
          bc: s.borderTopColor,
          color: s.color,
          shadow: s.boxShadow,
          opacity: s.opacity,
          transform: s.transform,
          deco: s.textDecoration,
          focusColor: s.outlineColor,
          expectedFocus: s
            .getPropertyValue(
              el.matches(
                ".ut-day[data-selected]:is([data-selection-start], [data-selection-end]), .react-aria-Calendar .ut-day[data-selected]",
              )
                ? "--ut-on-accent"
                : "--ut-link",
            )
            .trim(),
          dimensions: [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join("x"),
          outlineStyle: s.outlineStyle,
          outlineWidth: s.outlineWidth,
          thumbW: ts?.width ?? "",
          thumbT: ts?.transform ?? "",
        };
      }, auditId);

    const diffVisual = (
      a: NonNullable<Awaited<ReturnType<typeof readSnap>>>,
      b: NonNullable<Awaited<ReturnType<typeof readSnap>>>,
    ) =>
      a.bg !== b.bg ||
      a.bc !== b.bc ||
      a.color !== b.color ||
      a.shadow !== b.shadow ||
      a.opacity !== b.opacity ||
      a.transform !== b.transform ||
      a.deco !== b.deco ||
      a.thumbW !== b.thumbW ||
      a.thumbT !== b.thumbT;

    for (const t of targets) {
      const { nodeId } = await cdp.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: `[data-ut-audit-id="${t.auditId}"]`,
      });
      if (!nodeId) continue;

      const rest = await readSnap(t.auditId);
      if (!rest) continue;

      // 5a. :hover check (skip already-selected tabs/segmented/pagination)
      if (!t.isActiveSelected && !t.isPlanarItem) {
        await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["hover"] });
        const hov = await readSnap(t.auditId);
        if (hov && hov.dimensions !== rest.dimensions) {
          errors.push(`[layout] [${route}] ${t.desc} changed its layout box on hover`);
        }
        if (hov && !diffVisual(rest, hov)) {
          errors.push(`[interactive-hover] [${route}] ${t.desc} has zero visual change on :hover`);
        }
      }

      // 5b. :active check (clickable buttons/controls must give press feedback)
      if (t.checkActive && !t.isActiveSelected) {
        await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["active"] });
        const act = await readSnap(t.auditId);
        if (act && act.dimensions !== rest.dimensions) {
          errors.push(`[layout] [${route}] ${t.desc} changed its layout box on active`);
        }
        if (act && !diffVisual(rest, act)) {
          errors.push(`[interactive-active] [${route}] ${t.desc} has zero visual change on :active`);
        }
      }

      // 5c. :focus-visible check (every focusable interactive control must display a visible ring)
      await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["focus-visible"] });
      const foc = await readSnap(t.auditId);
      if (foc) {
        const expected =
          "rgb(" +
          foc.expectedFocus
            .slice(1)
            .match(/../g)
            ?.map((hex) => parseInt(hex, 16))
            .join(", ") +
          ")";
        if (foc.outlineStyle !== "solid" || foc.outlineWidth !== "2px" || foc.focusColor !== expected) {
          errors.push(
            `[interactive-focus-visible] [${route}] ${t.desc} expected 2px Link ring ${expected}, got ${foc.outlineStyle} ${foc.outlineWidth} ${foc.focusColor}`,
          );
        }
        if (foc.dimensions !== rest.dimensions) {
          errors.push(`[interactive-focus-visible] [${route}] ${t.desc} changed dimensions on focus`);
        }
      }

      await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
    }
  }
  await auditCtx.close();

  const AX_ROUTES = catalog;
  const axContext = await browser.newContext({
    viewport: { width: 1360, height: 920 },
    colorScheme: "dark",
  });
  const axPage = await axContext.newPage();
  let controlsAudited = 0;

  const session = await axContext.newCDPSession(axPage);
  const roles = new Set([
    "button",
    "switch",
    "tab",
    "radio",
    "checkbox",
    "combobox",
    "slider",
    "textbox",
    "searchbox",
    "spinbutton",
    "progressbar",
    "meter",
    "menuitem",
  ]);
  const expectedPreview: Record<string, [string, string]> = {
    "/components/avatar": ["image", "Utsuri"],
    "/components/context-menu": ["group", "Draft actions"],
    "/components/preview-card": ["link", "Color and tokens"],
    "/components/scroll-area": ["region", "Palette library"],
  };
  for (const route of AX_ROUTES) {
    await loadRoute(axPage, route);
    if (route === "/components/avatar") await axPage.getByRole("img", { name: "Utsuri" }).waitFor();
    const { nodes } = await session.send("Accessibility.getFullAXTree");
    const byId = new Map(nodes.map((node) => [node.nodeId, node]));
    const preview = expectedPreview[route];
    const controls = nodes.filter(
      (node) =>
        !node.ignored &&
        (roles.has(node.role?.value) ||
          (preview &&
            String(node.role?.value).toLowerCase() === preview[0] &&
            node.name?.value === preview[1])),
    );
    controlsAudited += controls.length;
    const seen = new Set<string>();
    let inMain = 0;
    for (const control of controls) {
      const role = control.role?.value;
      const label = control.name?.value?.trim();
      if (!label) errors.push(`[accessibility] [${route}] unnamed ${role} (#${control.backendDOMNodeId})`);
      const scope = [];
      for (let id = control.parentId; id;) {
        const parent = byId.get(id);
        if (!parent) break;
        if (parent.role?.value === "main") inMain++;
        if (parent.name?.value || parent.role?.value === "row") scope.push(parent.nodeId);
        id = parent.parentId;
      }
      const key = JSON.stringify([scope, role, label?.toLowerCase()]);
      if (seen.has(key)) errors.push(`[accessibility] [${route}] ambiguous ${role} "${label}"`);
      seen.add(key);
    }
    if (!inMain) errors.push(`[accessibility] [${route}] no controls in main`);
  }
  await axContext.close();

  console.log(`[accessibility] audited ${controlsAudited} controls across ${AX_ROUTES.length} routes`);
} finally {
  await browser.close();
  server.stop(true);
}

console.log(
  JSON.stringify(
    {
      checkedRoutesPerPolarity: ROUTES.length,
      totalDesktopLoads: ROUTES.length * 2,
      mobileRoutesChecked: ROUTES.length,
      keyboardA11yChecked: true,
      reducedMotionChecked: true,
      interactiveAuditChecked: true,
      accessibilitySnapshotChecked: true,
      snapshotsSaved,
      errorsCount: errors.length,
    },
    null,
    2,
  ),
);

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
