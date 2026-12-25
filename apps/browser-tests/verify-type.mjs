import assert from "node:assert/strict";
import { css, components } from "./isolated-styles.mjs";

export async function verifyType(page) {
  const failures = await page.evaluate(
    ({ css, components }) => {
      const failures = [];
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;top:0;left:0;visibility:hidden;width:900px";
      document.body.append(host);
      const isolate = (source) => {
        const el = document.createElement("div");
        host.append(el);
        const shadow = el.attachShadow({ mode: "open" });
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(source);
        shadow.adoptedStyleSheets = [sheet];
        return shadow;
      };
      for (const [name, root] of [
        ["full", host],
        ["no-reset", isolate(css)],
        ["components", isolate(components)],
        ["adopted", document.querySelector("#fixture-shadow-host").shadowRoot],
      ]) {
        const sample = document.createElement("div");
        sample.style.cssText = "position:absolute;visibility:hidden;width:900px";
        sample.innerHTML = `
          <article class="ut-card ut-prose">
            <h2>Heading <code>value</code></h2><p>First <code>value</code></p><p>Second</p>
            <h2>Next</h2><p>Third</p><pre><code>block</code></pre>
          </article>
          <div class="ut-dialog-title">Title</div>
          <div class="ut-callout"><strong>Title</strong><span>${"A readable sentence. ".repeat(20)}</span></div>
          <section lang="zh-Hant"><div class="ut-dialog-title">標題</div>
            <section lang="en"><div class="ut-dialog-title">Title</div></section></section>
          <div style="display:flex;width:60px"><span class="ut-badge">Live</span><span style="flex:none;width:50px"></span></div>`;
        root.append(sample);
        const get = (selector) => sample.querySelector(selector);
        const px = (el, property) => parseFloat(getComputedStyle(el)[property]);
        const check = (ok, label) => ok || failures.push(name + ": " + label);
        const probe = document.createElement("span");
        probe.style.cssText = "font-family:var(--ut-font-mono);font-size:var(--ut-type-caption)";
        sample.append(probe);
        const mono = getComputedStyle(probe).fontFamily;

        for (const code of sample.querySelectorAll("code")) {
          check(getComputedStyle(code).fontFamily === mono, "code uses the mono role");
          check(px(code, "fontSize") >= px(probe, "fontSize") - 0.01, "code stays above the caption size");
        }
        check(px(get("pre code"), "fontSize") === px(get("pre"), "fontSize"), "block code shrinks once");

        const titles = sample.querySelectorAll(".ut-dialog-title");
        for (const title of [get("h2"), ...titles]) {
          const ratio = px(title, "lineHeight") / px(title, "fontSize");
          check(ratio >= 1.2 && ratio <= 1.45, "title leading " + ratio);
        }
        check(px(titles[0], "letterSpacing") < 0, "Latin title tracking");
        // The components entry inherits tokens from the document, including language overrides.
        if (name !== "components") check(!px(titles[1], "letterSpacing"), "CJK title tracking");
        check(px(titles[2], "letterSpacing") < 0, "nested Latin title tracking");

        const article = get("article");
        const [first, second] = article.querySelectorAll("h2");
        const before = first.offsetTop;
        const canvas = document.createElement("canvas");
        canvas.className = "ut-optics-slot";
        canvas.style.cssText = "position:absolute;inset:0";
        article.prepend(canvas);
        check(first.offsetTop === before, "optics moved prose by " + (first.offsetTop - before));
        const gap = (a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
        const above = gap(second.previousElementSibling, second);
        const below = gap(second, second.nextElementSibling);
        check(above > below * 1.5, `heading belongs to its section, ${above} above and ${below} below`);

        const line = get(".ut-callout span");
        check(line.offsetWidth < 760, "callout measure " + line.offsetWidth);
        const badge = get(".ut-badge");
        // Without calc-size the badge keeps its previous shrinking behavior.
        if (CSS.supports("width", "calc-size(max-content, size)"))
          check(badge.offsetHeight < 1.9 * px(badge, "lineHeight"), "badge split a short word");
        sample.remove();
      }
      host.remove();
      return failures;
    },
    { css, components },
  );
  assert.deepEqual(failures, []);

  const sizes = await page.evaluate(() => {
    const root = document.documentElement;
    const rules = [];
    const walk = (list) => {
      for (const rule of list) {
        if (rule.selectorText === ":where(html)" && rule.style.fontSize) rules.push(rule.style.fontSize);
        if (rule.cssRules) walk(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules);
    return { rules, computed: getComputedStyle(root).fontSize };
  });
  assert(sizes.rules.length > 0 && sizes.rules.every((size) => size.endsWith("%")), "Root text must scale");
  assert.equal(sizes.computed, "15px");
}
