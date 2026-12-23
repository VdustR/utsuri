# Contributing to Utsuri

Use Bun 1.5.0, Node 26 and Chrome. Run `bun install --frozen-lockfile` from the repository root to install the toolchain and Husky hooks. Run `bun run dev` for the catalog.

1. Start with the smallest reproducible example. For component work, review [the design principles](DESIGN.md) and add a catalog example or a regression test.
2. Run `bun run quality` for Vite+ formatting, lint, direct dependency licenses and Bun type checks. Use `bun run format` to apply formatting. The pre-commit hook fixes staged scripts and configuration. The pre-push hook runs TypeScript and unit tests.
3. Run `bun run verify` for the library build, tests, TypeScript, browser fixtures and catalog. Check the narrow layout, keyboard navigation, themes and reduced motion in Chrome.
4. For changes that can affect the menu, table or interaction reference images, build the packages and site, then run `bun run site:visual` locally on macOS with Chrome. This optional comparison covers 12 images. CI runs the catalog behavior and scroll pixel tests on Ubuntu. Compare failures under `.utsuri-snapshots/actual` against the macOS references (Arial, Georgia and Menlo) in `scripts/baseline`. To replace intentional changes, move only those references out of the directory before recording. Review image diffs before staging.
5. Run `bun run pack:check` for the 500,000-byte compressed archive limit, clean consumer install, server render and public export names. For intentional API changes, build the package, run `bun scripts/api.mjs --record` and review the diff. Run `bun run pages:check` for subpath links and navigation.

For user-visible changes, run `bun run changeset` and choose a patch for utsuri. Keep the summary short and describe migration steps. Documentation-only changes need no changeset. Open a draft pull request with the checks you ran.

## Reviewing typography

Choose a [type role](DESIGN.md#type-roles-for-components) before adding a component size. Run `bun test packages/utsuri/test/typography.test.ts` for source checks. Build the package before the site and let `bun run pack:check` finish before starting a site build because packaging rebuilds the same output. Run `bun run site:verify` to catch inherited size reductions and keyboard obstructions. For a small-text failure, inspect the named element and its parents in the reported route. Fix the shared rule when multiple pages shrink the same content.

## Beta iterations

The package stays on the 0.0.1 beta line. The first snapshot is in [the changelog](packages/utsuri/CHANGELOG.md). Run the **Prepare beta** workflow on main after merging pending patch changesets. It prepares a version branch and links to the pull request form. Opening the pull request manually starts normal CI. Locally, use `bun run beta` on a new branch for the same version change.

Nothing publishes to a registry or creates a tag. Leaving prerelease mode requires a separate decision. See [the release checklist](TODO.md).
