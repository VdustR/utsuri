# Styling and rendering

## Decision

Ship React components and static CSS in `utsuri`. Import `utsuri/styles.css` once per document or use `utsuri/no-reset.css` when the host owns the reset. Keep the global stylesheet out of the JavaScript entry so Node can import the package without a CSS loader. Consumers can use an ordinary CSS bundler or serve the bundled stylesheet through a link.

Keep StyleX out of the production dependency graph for now. Revisit it if component-local variants become difficult to compose or measured CSS transfer becomes a problem. A candidate must preserve the public component API and work without a consumer compiler plugin.

## Rendering checks

| Mode | What the application owns | What was tested |
| --- | --- | --- |
| SSG | Generate HTML at build time and include CSS before paint. | Astro generated the catalog. A pre-rendered consumer page retained the original button after hydration. |
| SSR | Render per request with the same theme inputs on the client. | Node rendered a React sample at request time. Chrome hydrated it and retained the original DOM node. |
| CSR | Load CSS and mount React into an empty root. | Chrome created the button and handled the first click. |
| SPA | Keep shared CSS loaded during in-document navigation. | A click changed history and state in the same document. No router-specific integrations were tested. |
| MPA | Include the CSS entry in every document. | Full navigations across catalog pages and the consumer fixtures loaded styles and interactions. |

The consumer check used a local tarball, React 19.3.1, Vite production mode, and Chrome at 390 CSS pixels. The fixture imported only Card, Badge, and Button. Vite reported no TanStack modules in the emitted entry. The full stylesheet was still present. The browser fixture build measured about 117 kB of CSS, 17.4 kB gzip. These figures describe the fixture, not an estimate of StyleX savings.

## StyleX evaluation

An isolated experiment used `@stylexjs/stylex` and `@stylexjs/babel-plugin` 0.19.2 with Babel 7.29.19. A button combined a static base style with conditional padding and a background referencing an existing CSS custom property. The library build extracted rules with runtime injection disabled. The browser bundle used the transformed JavaScript and extracted CSS without running Babel. Chrome rendered the initial padding, changed it on click, and picked up the new theme variable. The same test passed on pre-rendered HTML and a client-only mount. It did not port the Utsuri catalog or compare full application performance.

- **Composition and types**. [StyleX style definitions](https://stylexjs.com/docs/learn/styling-ui/defining-styles/) can constrain local variants and centralize merging. The public Utsuri API already provides typed variants. Exposing StyleX objects would couple consumers to a second styling API.
- **Build and runtime**. [StyleX installation](https://stylexjs.com/docs/learn/installation/) describes the compiler and runtime. Precompiling inside Utsuri can keep the compiler out of consumer builds. Utsuri would still need to collect CSS, keep server and client transforms consistent, and audit overrides between generated classes and existing cascade layers.
- **Themes and optics**. [StyleX themes](https://stylexjs.com/docs/learn/theming/creating-themes/) support predefined overrides. Imported terminal palettes also need runtime values. Preserve the current CSS variables used by charts and optics. Generated class names must never become WebGL binding identifiers.
- **Maintenance and AI authoring**. Keep one typed import path and test the examples shown in the catalog. No AI completion benchmark was run. Before adopting another authoring system, compare equivalent changes to a button, a nested overlay, and a scroll frame. Check CSS transfer, build time, focus, forced colors, reduced motion, coarse pointers, masks, scroll timelines, and WebGL fallback.
