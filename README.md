# Utsuri

[Documentation](https://vdustr.github.io/utsuri/) · [Contributing](CONTRIBUTING.md) · [Changelog](packages/utsuri/CHANGELOG.md)

Utsuri is in beta. Use the workspace or a local archive during this preview. Registry publishing is deferred.

Use React 19 and React DOM 19. For server rendering, use Node.js 22 or newer. Import the stylesheet once in the app shell.

```tsx
import "utsuri/styles.css";
import { Button, Card } from "utsuri";

export function Actions() {
  return <Card><Button variant="primary">Save</Button></Card>;
}
```

Use `utsuri/no-reset.css` instead when the host owns global styles. All components come from the package root. The optional subpaths provide palette generation (`/tokens`), optics setup (`/optics`), and Shadow DOM stylesheet adoption (`/shadow`).

See [Layout & Composition](docs/layout-and-composition.md), [design](DESIGN.md), [styling and rendering](STYLING.md), and [accessibility assurance](docs/accessibility.md).

## Development

```bash
bun install
bun run build:packages
bun test
bun run typecheck
bun run site:dev
bun run verify
```

The catalog ships component examples, templates and foundations. `bun run verify` builds the standalone browser tests and the catalog, then runs interaction scenarios from `apps/site/tests` on a loopback server. The scenarios have their own build directory and stay out of `apps/site/dist`.

## License

Original code, examples and documentation use the [Apache License 2.0](LICENSE). The [Utsuri name and artwork](TRADEMARKS.md) are reserved. See [third-party notices](THIRD_PARTY_NOTICES.md).
