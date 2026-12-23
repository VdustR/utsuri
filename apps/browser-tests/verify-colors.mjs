import { INTERACTIVE_CONTROLS, DELEGATED_CONTROLS } from "../../packages/utsuri/test/interaction-roles.ts";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { contrastRatio, PRESETS, resolveTheme } from "utsuri/tokens";

async function stylesheets() {
  const sheets = [];
  for (const path of ["../../packages/utsuri/src/css/", "../site/src/styles/"]) {
    const dir = new URL(path, import.meta.url);
    for (const file of await readdir(dir)) {
      if (!file.endsWith(".css")) continue;
      const css = await readFile(new URL(file, dir), "utf8");
      sheets.push({ file, css: css.replace(/@import[^;]*;/g, "") });
    }
  }
  return sheets;
}

function inspectRules({ sheets, controls }) {
  const issues = [];
  const audit = (rules, scope, file) => {
    for (const rule of rules) {
      const selector = rule.selectorText ? `${scope} ${rule.selectorText}`.trim() : scope;
      const positive = selector.replace(/:not\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, "");
      const filter = rule.style?.backdropFilter;
      if (
        file !== "tokens.css" &&
        ["--ut-scroll-blur", "--ut-scroll-tint", "--ut-scrim-blur", "--ut-scrim-color"].some((token) =>
          rule.style?.getPropertyValue(token),
        )
      ) {
        issues.push(`${file} ${selector} overrides a shared glass token`);
      }
      if (filter && filter !== "none") {
        const scrim = /::backdrop|\.ut-dialog-backdrop/.test(selector);
        const blur = scrim ? "--ut-scrim-blur" : "--ut-scroll-blur";
        const tint = scrim ? "--ut-scrim-color" : "--ut-scroll-tint";
        if (filter !== `blur(var(${blur}))` || !rule.style.getPropertyValue("background").includes(tint)) {
          issues.push(`${file} ${selector} must use ${blur} and ${tint}`);
        }
      }
      const scrollOverlay =
        /::(?:before|after)/.test(selector) &&
        rule.style?.pointerEvents === "none" &&
        filter === "blur(var(--ut-scroll-blur))" &&
        rule.style.maskImage.includes("gradient");
      if (
        filter &&
        filter !== "none" &&
        /\.ut-(?:scroll-header|scroll-footer|page-header|sticky-left|sticky-right|nav-heading)\b|\[data-sticky-header\]/.test(
          positive,
        ) &&
        !scrollOverlay
      ) {
        issues.push(`${file} ${selector} must keep blur on a separate edge`);
      }
      if (
        rule.style?.position === "sticky" &&
        !scrollOverlay &&
        !/\.(?:ut-(?:scroll-header|scroll-footer|page-header|menu-content|nav-heading|nav-summary|sticky-left|sticky-right)|site-sidebar-inner)\b|\[data-sticky-header\]/.test(
          selector,
        )
      ) {
        issues.push(`Unclassified sticky edge: ${file} ${selector}`);
      }
      if (
        rule.style?.position === "fixed" &&
        !(scrollOverlay && file === "site.css" && selector === ".site-main[data-document-edge]::after") &&
        !/\.ut-(?:dialog-backdrop|dialog-content|dialog-viewport|toast-viewport|command-dialog|drawer-content|skip-link)\b/.test(
          selector,
        )
      ) {
        issues.push(`Unclassified fixed surface: ${file} ${selector}`);
      }
      const disabled = /:disabled|\[aria-disabled="true"\]|\[data-disabled\]/.test(positive);
      if (disabled && rule.style && controls.some((cls) => positive.includes(cls))) {
        if (rule.style.opacity && rule.style.opacity !== "1")
          issues.push(`${file} ${selector} dims a disabled control`);
        if (/^(pointer|grab)$/.test(rule.style.cursor))
          issues.push(`${file} ${selector} advertises activation`);
      }
      const transient = /:hover\b|\[data-highlighted\]/.test(positive);
      const persistent =
        /\[(?:data-variant="primary"|data-tone="accent"|aria-current="page"|data-active|aria-pressed="true")\]/.test(
          positive,
        );
      if (
        rule.style &&
        /^(pointer|grab|context-menu)$/.test(rule.style.cursor) &&
        file === "components.css"
      ) {
        const classes = positive.match(/\.ut-[a-z0-9-]+/g) ?? [];
        if (!classes.some((cls) => controls.includes(cls)))
          issues.push(`Unclassified interactive selector: ${selector}`);
      }
      if (rule.style && /:focus(?:-visible|-within)?\b|\[data-focus-visible\]/.test(positive)) {
        for (const prop of new Set([...rule.style, "outline", "border"])) {
          const value = rule.style.getPropertyValue(prop);
          if (
            /^(outline|box-shadow|border)/.test(prop) &&
            /var\(\s*--ut-(accent|illumination|link|text)\b/.test(value)
          ) {
            issues.push(`${file} ${selector} ${prop} must use the focus role`);
          }
        }
      }
      if (rule.style && transient && !persistent) {
        for (const prop of rule.style) {
          const value = rule.style.getPropertyValue(prop);
          if (/var\(\s*--ut-(?:accent(?:-soft|-hover)?|surface-selected|on-accent)\b/.test(value)) {
            issues.push(`${file} ${selector} ${prop}: ${value}`);
          }
        }
      }
      if (rule.cssRules) audit(rule.cssRules, selector, file);
    }
  };
  for (const { file, css } of sheets) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    audit(sheet.cssRules, "", file);
  }
  return issues;
}

async function verifyRules(page) {
  const controls = [...INTERACTIVE_CONTROLS, ...DELEGATED_CONTROLS];
  const bad = await page.evaluate(inspectRules, {
    controls,
    sheets: [
      {
        file: "components.css",
        css: `
    .ut-btn:disabled { opacity: 0.5; cursor: pointer; }
    .ut-floating { position: fixed; }
    .ut-pinned { position: sticky; }
    .ut-scroll-header { backdrop-filter: blur(var(--ut-scroll-blur)); background: var(--ut-scroll-tint); }
    .ut-new:not([data-active]) {
      cursor: pointer;
      &:focus-visible { outline: 2px solid var(--ut-accent); }
      &:focus-within { box-shadow: inset 0 0 0 2px var(--ut-illumination); }
      @media (hover: hover) { &:hover { background-color: var(--ut-accent-soft); } }
      &[data-highlighted] { border-left-color: var(--ut-accent); }
    }
  `,
      },
    ],
  });
  assert.ok(bad.some((issue) => issue.includes("separate edge")));
  assert.equal(
    bad.length,
    10,
    "Unknown fixed and sticky surfaces, hover and keyboard violations must be detected",
  );
  assert.deepEqual(await page.evaluate(inspectRules, { controls, sheets: await stylesheets() }), []);
}

async function verifyContrast(page) {
  const themes = Object.keys(PRESETS).map((id) => resolveTheme(id));
  const samples = await page.evaluate((themes) => {
    const frame = document.createElement("div");
    frame.style.cssText = "position:fixed;inset:0 auto auto 0;pointer-events:none";
    frame.innerHTML = `<div class="ut-menu-item" data-highlighted>Preview</div>
      <div class="ut-menu-item" data-highlighted data-tone="danger">Remove</div>
      <div class="ut-menu-item" data-highlighted aria-disabled="true">Disabled</div>
      <input class="ut-input" aria-label="Focus probe">`;
    document.body.append(frame);
    const [normal, danger, disabled, input] = frame.children;
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const composite = (...layers) => {
      ctx.clearRect(0, 0, 1, 1);
      for (const layer of layers) {
        ctx.fillStyle = layer;
        ctx.fillRect(0, 0, 1, 1);
      }
      return Array.from(ctx.getImageData(0, 0, 1, 1).data, (n) => n / 255);
    };
    const root = document.documentElement;
    const original = root.style.cssText;
    const style = document.createElement("style");
    style.textContent = "[data-color-probe] * { transition: none !important; }";
    frame.dataset.colorProbe = "";
    frame.append(style);
    input.focus({ preventScroll: true });
    try {
      return themes.map(({ id, cssVars }) => {
        for (const [name, value] of Object.entries(cssVars)) root.style.setProperty(name, value);
        const base = cssVars["--ut-surface-raised"];
        const row = getComputedStyle(normal);
        const tint = row.backgroundColor;
        const bg = composite(base, tint, tint, tint);
        const destructive = getComputedStyle(danger);
        const probe = document.createElement("span");
        frame.append(probe);
        const color = (value) => {
          probe.style.backgroundColor = value;
          return getComputedStyle(probe).backgroundColor;
        };
        const actual = color("var(--ut-surface-hover)");
        const expected = color("color-mix(in oklch, var(--ut-illumination) 10%, var(--ut-surface))");
        const expectedTint = color("color-mix(in oklch, var(--ut-illumination) 8%, transparent)");
        const rail = color("var(--ut-illumination-edge)");
        const focus = getComputedStyle(input);
        const result = {
          focusMatches:
            focus.outlineWidth === "2px" &&
            focus.outlineStyle === "solid" &&
            focus.outlineColor === color("var(--ut-link)"),
          focus: [composite(focus.outlineColor), bg],
          selected: [composite(focus.outlineColor), composite(color("var(--ut-surface-selected)"))],
          id,
          consistent: actual === expected && tint === expectedTint && row.boxShadow.includes(rail),
          disabled:
            getComputedStyle(disabled).boxShadow === "none" &&
            composite(getComputedStyle(disabled).backgroundColor)[3] === 0,
          menu: [composite(row.color), bg],
          edge: [composite(rail), bg],
          danger: [composite(destructive.color), composite(base, destructive.backgroundColor)],
          table: [composite(cssVars["--ut-highlight-text"]), composite(actual)],
        };
        probe.remove();
        return result;
      });
    } finally {
      root.style.cssText = original;
      frame.remove();
    }
  }, themes);
  for (const sample of samples) {
    assert.ok(sample.focusMatches, `${sample.id} input focus diverged from Link Color`);
    assert.ok(sample.consistent && sample.disabled, sample.id);
    for (const role of ["menu", "edge", "danger", "table", "focus", "selected"]) {
      const ratio = contrastRatio(...sample[role]);
      assert.ok(
        ratio >= (["edge", "focus", "selected"].includes(role) ? 3 : 4.5),
        `${sample.id} ${role} contrast ${ratio}`,
      );
    }
  }
}

async function verifyButtonContrast(page) {
  const themes = Object.values(PRESETS).map(resolveTheme);
  const button = await page.evaluateHandle(() => {
    const el = document.createElement("button");
    el.className = "ut-btn";
    el.textContent = "Save";
    el.style.cssText = "position:fixed;inset:12px auto auto 12px;z-index:2147483647;transition:none";
    document.body.append(el);
    return el;
  });
  try {
    await button.hover();
    const samples = await button.evaluate((el, presets) => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const rgb = (color) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data, (n) => n / 255);
      };
      return presets.flatMap(({ id, cssVars }) => {
        for (const [key, value] of Object.entries(cssVars)) el.style.setProperty(key, value);
        return ["primary", "danger", "warning"].map((variant) => {
          el.dataset.variant = variant;
          const style = getComputedStyle(el);
          return { id, variant, ink: rgb(style.color), fill: rgb(style.backgroundColor) };
        });
      });
    }, themes);
    for (const { id, variant, ink, fill } of samples) {
      const ratio = contrastRatio(ink, fill);
      assert.ok(ratio >= 4.5, `${id} ${variant} hover contrast ${ratio}`);
    }
  } finally {
    await button.evaluate((el) => el.remove());
    await button.dispose();
  }
}

async function verifyShader(page) {
  await page.locator("#fixture-theme-select").selectOption("gruvbox-light");
  const theme = resolveTheme("gruvbox-light");
  const colors = await page.evaluate(async () => {
    const draws = [];
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawArrays;
    proto.drawArrays = function (...args) {
      const program = this.getParameter(this.CURRENT_PROGRAM);
      const read = (name) => {
        const location = this.getUniformLocation(program, name);
        return location && this.getUniform(program, location);
      };
      if (read("uInteractive") === 1) {
        const hex = (value) =>
          Array.from(value, (n) =>
            Math.round(255 * n)
              .toString(16)
              .padStart(2, "0"),
          ).join("");
        draws.push(["#" + hex(read("uAccent")), "#" + hex(read("uIllumination"))]);
      }
      return draw.apply(this, args);
    };
    try {
      const button = document.querySelector('[data-target="react"] .ut-select-trigger');
      button.scrollIntoView({ block: "center", behavior: "instant" });
      for (let i = 0; i < 12; i++) {
        await new Promise(requestAnimationFrame);
        button.dispatchEvent(
          new PointerEvent("pointermove", { pointerType: "mouse", clientX: 12, clientY: 12 }),
        );
        if (draws.length > 8) break;
      }
      return draws;
    } finally {
      proto.drawArrays = draw;
    }
  });
  assert.ok(
    colors.some(
      ([accent, light]) =>
        accent === theme.cssVars["--ut-accent"] && light === theme.cssVars["--ut-illumination"],
    ),
    "WebGL must keep action and illumination colors separate",
  );
}

export async function verifyColors(page) {
  await verifyRules(page);
  await verifyContrast(page);
  await verifyButtonContrast(page);
  await verifyShader(page);
  console.log("PASS [colors] CSS state roles, preset contrast, disabled highlights and WebGL uniforms");
}
