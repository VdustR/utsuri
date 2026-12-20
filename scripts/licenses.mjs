import assert from "node:assert/strict";
import { resolve } from "node:path";
const allowed = /^(Apache-2\.0|MIT|BSD(-[234]-Clause)?|ISC|OFL-1\.1|CC0-1\.0)$/;
const root = await Bun.file("package.json").json();
for (const workspace of [".", ...root.workspaces]) {
  for (const file of new Bun.Glob(workspace + "/package.json").scanSync()) {
    const path = resolve(file, "..");
    const manifest = await Bun.file(file).json();
    for (const name of Object.keys({
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.peerDependencies,
    })) {
      const local = Bun.file(resolve(path, "node_modules", name, "package.json"));
      const dependency = await (
        (await local.exists()) ? local : Bun.file(resolve("node_modules", name, "package.json"))
      ).json();
      assert(allowed.test(dependency.license), name + " requires review: " + dependency.license);
    }
  }
}
