import { adoptStyles } from "utsuri/shadow";
import { enableOptics } from "utsuri/optics";

export function mountShadowShowcase(host: HTMLElement) {
  const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  adoptStyles(shadow);

  shadow.innerHTML = `
    <div class="ut-card" style="display:flex;flex-direction:column;gap:12px;">
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <h3 class="ut-display" style="font-size:1.05rem;">Shadow DOM Isolated Widget</h3>
        <span class="ut-badge" data-tone="accent">adoptedStyleSheets</span>
      </div>
      <p class="ut-muted" style="font-size:0.84rem;">
        Rendered inside an open <code>ShadowRoot</code>. Theme tokens (<code>--ut-*</code>) pierce the boundary, styles stay encapsulated, and WebGL2 Studio Specular runs natively inside.
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="ut-btn" data-variant="primary">Shadow Primary</button>
        <button type="button" class="ut-btn" data-variant="warning">Shadow Warning</button>
        <button type="button" class="ut-btn" data-variant="danger">Shadow Danger</button>
      </div>
    </div>
  `;

  enableOptics(shadow);
}
