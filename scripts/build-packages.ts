import { rm } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../packages/utsuri");
await rm(resolve(root, "dist"), { recursive: true, force: true });
await Bun.$`bunx tsc -p ${root}/tsconfig.build.json`;
const shadow = await Bun.build({
  entrypoints: [resolve(root, "src/css/shadow.ts")],
  outdir: resolve(root, "dist/css"),
  minify: true,
  plugins: [
    {
      name: "shadow-styles",
      setup(build) {
        build.onResolve({ filter: /\.css\?inline$/ }, ({ path, resolveDir }) => ({
          path: resolve(resolveDir, path.split("?")[0]!),
          namespace: "sheet",
        }));
        build.onLoad({ filter: /.*/, namespace: "sheet" }, async ({ path }) => ({
          contents: await Bun.file(path).text(),
          loader: "text",
        }));
      },
    },
  ],
});
if (!shadow.success) throw new AggregateError(shadow.logs, "Failed to inline Shadow DOM styles");

const cssDir = resolve(root, "src/css");
for (const file of new Bun.Glob("*.css").scanSync(cssDir)) {
  await Bun.write(resolve(root, "dist/css", file), Bun.file(resolve(cssDir, file)));
}

for (const name of ["LICENSE", "NOTICE", "TRADEMARKS.md", "THIRD_PARTY_NOTICES.md"]) {
  await Bun.write(resolve(root, name), Bun.file(resolve(import.meta.dir, "..", name)));
}
