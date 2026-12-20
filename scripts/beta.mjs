import assert from "node:assert/strict";
const read = async () => (await Bun.file("packages/utsuri/package.json").json()).version;
const before = await read();
const state = await Bun.file(".changeset/pre.json").json();
assert(state.mode === "pre" && state.tag === "beta" && /^0\.0\.1-beta\.\d+$/.test(before));
const pending = Array.from(new Bun.Glob(".changeset/*.md").scanSync()).filter(
  (path) => !path.endsWith("/README.md"),
);
assert(pending.length, "Add a patch changeset first");
for (const path of pending) {
  const header = (await Bun.file(path).text()).split("---")[1]?.trim();
  assert(/^["']?utsuri["']?:\s*patch$/.test(header), path + " must contain one utsuri patch");
}
await Bun.$`bunx changeset version`;
assert.equal(await read(), "0.0.1-beta." + (Number(before.split(".").at(-1)) + 1));
await Bun.$`bun install --ignore-scripts`;
