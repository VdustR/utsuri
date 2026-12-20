import assert from "node:assert/strict";
import { css, components } from "./isolated-styles.mjs";

export async function verifyWrap(page) {
  const failures = await page.evaluate(
    ({ css, components }) => {
      const failures = [];
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;top:0;left:0;visibility:hidden;width:210px";
      document.body.append(host);
      function isolatedRoot(source) {
        const isolated = document.createElement("div");
        host.append(isolated);
        const shadow = isolated.attachShadow({ mode: "open" });
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(source);
        shadow.adoptedStyleSheets = [sheet];
        return shadow;
      }

      const title = "Responsive layouts for narrow screens";
      const text = "讓中英文在不同寬度都保持易讀。Choose the right layout for a small screen.";
      for (const [name, root] of [
        ["full", host],
        ["no-reset", isolatedRoot(css)],
        ["components", isolatedRoot(components)],
        ["adopted", document.querySelector("#fixture-shadow-host").shadowRoot],
      ]) {
        const sample = document.createElement("div");
        sample.style.cssText = "width:210px;position:absolute;visibility:hidden";
        sample.innerHTML = `
        <h5 data-mode="${name === "full" ? "balance" : "auto"}">${title}</h5>
        <p data-mode="${name === "full" ? "pretty" : "auto"}">${text}</p>
        <article class="ut-prose">
          <h6 data-mode="balance">${title}</h6>
          <p data-mode="pretty">${text}</p>
          <pre data-mode="auto">one  two\nthree</pre>
        </article>
        <div class="ut-dialog-title" data-mode="balance">${title}</div>
        <div class="ut-description" data-mode="pretty">${text}</div>
        <div class="ut-msg-row"><p data-mode="pretty">${text}</p></div>
        <div class="ut-msg-text" data-mode="pretty" style="white-space:pre-line">${text}</div>
        <div class="ut-callout"><strong data-mode="balance">${title}</strong><span data-mode="pretty">${text}</span></div>
        <div class="ut-toast-title" data-mode="balance">${"A".repeat(80)}</div>
        <div class="ut-toast-desc" data-mode="pretty">${text}</div>
        <div class="ut-field-error" data-mode="pretty">${text}</div>
        <div class="ut-chat-bubble"><p data-mode="pretty">${text}</p></div>
        <div class="ut-accordion-panel"><textarea data-mode="auto"></textarea></div>`;
        if (name !== "components") {
          sample.querySelector(".ut-prose").insertAdjacentHTML(
            "beforeend",
            `
          <p class="ut-display" data-mode="balance">${title}</p>
          <p class="ut-wrap-auto" data-mode="auto">${text}</p>
          <p class="ut-mono ut-num" data-mode="auto">1234.56</p>
          <p class="ut-wrap-balance" data-mode="balance" style="white-space:nowrap">${title}</p>
          <div class="ut-wrap-pretty" data-mode="pretty" style="white-space:pre-line">One\nTwo</div>
          <div class="ut-wrap-pretty" data-mode="pretty">https://example.com/${"a".repeat(96)}</div>
          <div class="ut-wrap-auto" data-mode="auto">https://example.com/${"b".repeat(96)}</div>`,
          );
        }
        root.append(sample);
        for (const message of sample.querySelectorAll(".ut-msg-text, .ut-chat-bubble")) {
          message.setAttribute("aria-busy", "true");
          const content = message.querySelector("p") ?? message;
          if (getComputedStyle(content).textWrapStyle !== "auto")
            failures.push(`${name} busy message reflow`);
          message.setAttribute("aria-busy", "false");
        }
        for (const el of sample.querySelectorAll("[data-mode]")) {
          const style = getComputedStyle(el);
          if (style.textWrapStyle !== el.dataset.mode) {
            failures.push(
              `${name} ${el.className || el.tagName} expected ${el.dataset.mode}, got ${style.textWrapStyle}`,
            );
          }
          if (el.style.whiteSpace && style.whiteSpace !== el.style.whiteSpace)
            failures.push(`${name} whitespace changed`);
        }
        for (const block of sample.querySelectorAll("div[data-mode], h5, h6, p:not([style])")) {
          if (block.scrollWidth > block.clientWidth + 1)
            failures.push(`${name} ${block.className} overflowed`);
        }
        if (name === "full") {
          const row = document.createElement("div");
          row.style.display = "flex";
          const link = document.createElement("a");
          link.href = "#";
          link.textContent = "https://example.org/" + "a".repeat(96);
          row.append(link);
          sample.append(row);
          if (row.scrollWidth > row.clientWidth + 1) failures.push("A long link expanded a flex row");
        }
        for (const cls of [
          "ut-btn",
          "ut-badge",
          "ut-tag",
          "ut-menu-item",
          "ut-select-item",
          "ut-field-error",
          "ut-toast-title",
        ]) {
          const label = document.createElement("div");
          label.className = cls;
          label.textContent = "國際化 👩🏽‍💻 " + "Kundendienst".repeat(8);
          sample.append(label);
          if (
            label.scrollWidth > label.clientWidth + 1 ||
            label.offsetWidth > sample.clientWidth + 1 ||
            label.scrollHeight > label.clientHeight + 1
          )
            failures.push(`${name} clipped ${cls}`);
        }
        if (getComputedStyle(sample.querySelector("pre")).whiteSpace !== "pre")
          failures.push(`${name} code wrapped`);
        sample.remove();
      }
      host.remove();
      return failures;
    },
    { css, components },
  );
  assert.deepEqual(failures, []);
  console.log("PASS [wrap] semantic defaults, isolated hosts, overrides, and whitespace");
}
