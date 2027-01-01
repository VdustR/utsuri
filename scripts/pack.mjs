import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = await mkdtemp(join(tmpdir(), "utsuri-consumer-"));
try {
  await Bun.$`bun pm pack --quiet --destination ${folder}`.cwd("packages/utsuri");
  const manifest = await Bun.file("packages/utsuri/package.json").json();
  const archive = "utsuri-" + manifest.version + ".tgz";
  const bytes = Bun.file(join(folder, archive)).size;
  console.log("Compressed package size", bytes);
  assert(bytes > 0 && bytes < 500000);
  await Bun.write(
    join(folder, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: { utsuri: "file:./" + archive, react: "19", "react-dom": "19" },
    }),
  );
  await Bun.$`bun install --ignore-scripts`.cwd(folder);
  await Bun.write(
    join(folder, "test.mjs"),
    `
    import assert from "node:assert/strict";
    import { createElement } from "react";
    import { renderToString } from "react-dom/server";
    import { Button, ThemeProvider, useTheme } from "utsuri";
    import { enableOptics } from "utsuri/optics";
    import { adoptStyles } from "utsuri/shadow";
    import { createThemeStore, inspectContrast, preferencesScript, resolveTheme } from "utsuri/tokens";
    import { existsSync } from "node:fs";
    import { createRequire } from "node:module";
    const resolve=createRequire(import.meta.url).resolve;
    assert(!existsSync("node_modules/utsuri/src"), "published tarball must not include src/");
    for(const file of ["LICENSE","NOTICE","THIRD_PARTY_NOTICES.md","TRADEMARKS.md","dist/index.d.ts","dist/css/index.css","dist/css/no-reset.css"]) assert(existsSync("node_modules/utsuri/"+file),file);
    for(const css of ["utsuri/styles.css","utsuri/no-reset.css"]) assert(existsSync(resolve(css)));
    for(const fn of [enableOptics,adoptStyles,preferencesScript,createThemeStore,ThemeProvider,useTheme]) assert.equal(typeof fn,"function");
    assert.equal(inspectContrast(resolveTheme("gruvbox-dark"), "AAA").minimum, 7);
    const store = createThemeStore();
    assert.equal(store.getState().polarity, "dark");
    store.dispose();
    assert.match(renderToString(createElement(ThemeProvider,null,createElement(Button,null,"Save"))),/Save/);
  `,
  );
  await Bun.$`node test.mjs`.cwd(folder);
} finally {
  await rm(folder, { recursive: true, force: true });
}
