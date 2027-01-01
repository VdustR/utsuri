---
"utsuri": patch
---

Add first-class theme management via `createThemeStore()` in `utsuri/tokens` and `<ThemeProvider>` / `useTheme()` in `utsuri`, sharing the canonical `utsuri-preferences` schema with `preferencesScript()`. Fix the asymmetric `pairId === "default"` migration branch in `preferencesScript()` for both dark and light modes, and skip `document.startViewTransition` in `applyThemeWithTransition()` when targeting non-root elements. Standardize root `className`, `style`, and React 19 `ref` passthrough across public components (including `VirtualList` React 19 `ref` alongside backward-compatible `listRef`). Copy CSS stylesheets into `dist/css/` and drop `src/` from the published npm tarball, reducing compressed package size by ~36%.
