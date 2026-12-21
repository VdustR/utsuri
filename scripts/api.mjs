import ts from "typescript";
import assert from "node:assert/strict";
import manifest from "../packages/utsuri/package.json" with { type: "json" };
const files = Object.entries(manifest.exports)
  .filter(([, entry]) => entry.types)
  .map(([name, entry]) => [name, "packages/utsuri/" + entry.types]);
const program = ts.createProgram(
  files.map(([, file]) => file),
  { moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext, skipLibCheck: true },
);
const checker = program.getTypeChecker();
const snapshot = {};
for (const [name, file] of files) {
  const mod = checker.getSymbolAtLocation(program.getSourceFile(file));
  snapshot[name] = checker
    .getExportsOfModule(mod)
    .map((item) => item.name)
    .sort();
}
snapshot.styles = Object.keys(manifest.exports)
  .filter((name) => name.endsWith(".css"))
  .sort();
const path = "packages/utsuri/api.json";
if (process.argv.includes("--record")) {
  await Bun.write(path, JSON.stringify(snapshot, null, 2) + "\n");
  await Bun.$`bun run format ${path}`;
} else
  assert.deepEqual(
    snapshot,
    await Bun.file(path).json(),
    "Review public exports and run bun scripts/api.mjs --record",
  );
