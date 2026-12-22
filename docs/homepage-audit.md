# Utsuri homepage audit

Can a React developer see what a terminal palette changes, try it without changing site preferences, and start using the version available today?

Record the commit, build command, browser, viewport, color scheme, and motion preference. Mark each check **pass**, **fail**, or **unverified**. Attach screenshots for visual checks and the failing URL or reproduction steps for any gap. Separate local evidence from live deployment checks.

## Acceptance checks

| Area | Pass condition | Evidence |
| --- | --- | --- |
| First visit | The opening names React, explains what an `.itermcolors` palette changes, and offers a demo and a clear next step. Product claims match visible behavior or documented capabilities. | Read the first screen at desktop and phone widths. |
| Palette preview | Pointer, touch, and keyboard selection change the artwork, palette name, accent value, and copy button together. Copy returns the displayed hex value. The site theme and saved preferences remain unchanged. | Select all three presets, switch back, copy, and reload. Check visible focus and stable control dimensions. |
| Getting started | Get started reaches `/#get-started`. The commands work from a clean checkout and the example uses the public React API. | Follow the displayed steps and compare them with the [README](../README.md#development). |
| Navigation | The header, drawer, search, and footer lead to the intended destinations. The brand returns home. The original overview remains at `/overview`, and `/#design-principles` still reaches the principle links. All five template links open the advertised examples. | Follow links on the Pages build under `/utsuri/`, including direct loads and browser Back. |
| Layout and motion | Text and controls remain legible in light and dark mode. No page overflow, clipped focus, or layout shift on hover or press. Reduced motion preserves all actions. | Capture 320, 390, 1440, and both sides of the 860 px navigation breakpoint. Check keyboard traversal in both directions. |
| Sharing | Static HTML includes a descriptive title, description, canonical URL, and absolute preview image URL. The image loads from the Pages base path and represents the current product. | Inspect built HTML and the 1200 × 630 PNG. Check the public URL separately after deployment. |

Run `bun run quality`, `bun run build:packages`, `bun run typecheck`, `bun test`, `bun run site:build`, `bun run site:verify`, and `bun run pages:check`. Record which revision each run covered. Browser checks complement the manual checks above.

## When to change the primary action

Keep **Run Utsuri locally** while the supported path is a workspace or local archive. A GitHub release alone does not establish npm availability.

Switch to **Install Utsuri** when the intended public package and version are available from npm and a clean React 19 project can install the advertised command, load the stylesheet, render the example, and use its control. Verify the exact version or distribution tag the command resolves to. Check each package manager shown on the page.

Keep `#get-started` stable. Update the homepage, search entry, README, and [Pages test](../apps/browser-tests/pages.mjs) together. Retain the local catalog workflow in the development documentation.
