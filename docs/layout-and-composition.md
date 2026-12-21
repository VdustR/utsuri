# Layout & Composition

Choose the scroll owner before placing a toolbar. Ask which content should move when someone turns the wheel over it.

| Context | Scroll owner | Use when |
| --- | --- | --- |
| Document | Browser viewport | Readers follow links, jump to headings or use browser history. |
| App pane | A bounded region inside the app | A list should move while adjacent tools stay in place. |
| Embedded widget | Host page for reading, widget for any bounded lists | Another team owns the page, its scroll position and its global styles. |

## Document

Keep prose in normal flow. Load the full stylesheet once if you own the document. Use real links and heading IDs so deep links work before hydration.

```tsx
import "utsuri/styles.css";

export function Guide() {
  return (
    <>
      <header><a href="#installation">Installation</a></header>
      <main><h1>Setup</h1><h2 id="installation">Installation</h2></main>
      <footer><a href="/support">Get help</a></footer>
    </>
  );
}
```

If the header sticks, reserve its height plus any fade in the root scroll padding. Let the footer follow the text. A fixed action bar needs its own clearance for keyboard focus and device safe areas. Give each boundary one effect.

The [Astro layout](../apps/site/src/layouts/Layout.astro) opts the reading column into a bottom edge. The [catalog styles](../apps/site/src/styles/site.css) follow the document scroll range. The top edge grows as text passes the header. The lower edge shrinks over the last 48 pixels and disappears at the end. Short pages stay clear. These are site implementation details. Importing Utsuri does not turn on the document effect.

The catalog keeps the desktop rail independent and switches to a drawer at 860px and below. The document edge follows the reading column in either direction. Full-width templates choose their own layout. Keep focused sections and independently scrolling panels above the fade. Leave native scrolling available when motion or transparency is reduced, forced colors are active or the browser cannot render the effect.

## App pane

Give a long list one bounded viewport. Keep the title and count outside it when they must remain visible. Let the rest of the page grow on small screens.

```tsx
import { ScrollArea } from "utsuri";

export function Activity({ entries }: { entries: string[] }) {
  return (
    <section>
      <h2>Recent activity</h2>
      <ScrollArea label="Recent activity" height="min(24rem, 50dvh)">
        <ol>{entries.map((entry, i) => <li key={i}>{entry}</li>)}</ol>
      </ScrollArea>
      <p>{entries.length} entries</p>
    </section>
  );
}
```

Use the default scroll chaining when reaching the last entry should continue down the page. Choose `boundary="contain"` for an independent tool pane. In a grid, use `minmax(0, 1fr)` for a flexible track and let its child shrink with `min-block-size: 0`. Avoid a second overflow wrapper around a table or virtual list that already scrolls.

## Embedded widget

Agree on the available width and height with the host. Do not set viewport height, body overflow or root scroll padding from a widget. Keep links, focus and scroll restoration local.

In ordinary DOM, load `utsuri/no-reset.css` once in the host bundle. Mount into the supplied node. For Shadow DOM, adopt the styles inside the supplied root. Both hosts can render the same Activity component.

```tsx
import { createRoot } from "react-dom/client";
import { adoptStyles } from "utsuri/shadow";
import { Activity } from "./Activity";

export function mountActivity(target: HTMLElement | ShadowRoot, entries: string[]) {
  const root = createRoot(target);
  root.render(<Activity entries={entries} />);
  return () => root.unmount();
}

// Ordinary DOM entry with utsuri/no-reset.css loaded by the host
const dispose = mountActivity(document.getElementById("activity")!, ["Build finished"]);

// Separate Shadow DOM entry
const shadow = document.getElementById("activity-panel")!.attachShadow({ mode: "open" });
adoptStyles(shadow);
const disposePanel = mountActivity(shadow, ["Review requested"]);
```

Call the corresponding cleanup function before removing a mount. The host chooses the style boundary explicitly. A shadow root alone says nothing about who owns scrolling.

### Choose what an embedded overlay can affect

For controls that open overlays in a shadow root, wrap the widget in the public `Localization` provider. Pass the same root to `adoptStyles`, `createRoot`, and `Localization`. Style adoption alone does not choose a portal destination.

```tsx
import { createRoot } from "react-dom/client";
import { DropdownMenu, Localization } from "utsuri";
import { adoptStyles } from "utsuri/shadow";

export function mountActions(target: ShadowRoot, save: () => void) {
  adoptStyles(target);
  const root = createRoot(target);
  root.render(
    <Localization root={target}>
      <DropdownMenu trigger="Actions" items={[{ id: "save", label: "Save", onSelect: save }]} />
    </Localization>,
  );
  return () => root.unmount();
}
```

- Use a visible `DropdownMenu` in this setup if the surrounding page must remain scrollable. A `ContextMenu` can still lock the document while open, even with its portal in the shadow root.
- In ordinary DOM, set `scope="container"` on a Dialog or Drawer inside a positioned panel for a local backdrop. Keep a visible trigger and check where focus returns on dismissal.
- Set `bindShortcut={false}` on CommandPalette when the host owns the shortcut. In ordinary DOM the default shortcut listens on the window.
- Use `DisabledProvider` to disable a group of Utsuri controls without changing the surrounding page. For related form fields, prefer a labeled `Fieldset`.

## Check the composition

Tab forward and backward across both edges. Follow a fragment link, resize the viewport, then grow and shrink the content. Check the first and last rows at narrow widths and in RTL. Scrolling one pane must leave its neighbor’s focus, position and edge effects unchanged.
