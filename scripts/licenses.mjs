import assert from "node:assert/strict";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const PERMISSIVE_IDS = new Set([
  "Apache-2.0",
  "MIT",
  "BSD",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BSD-4-Clause",
  "0BSD",
  "ISC",
  "OFL-1.1",
  "CC0-1.0",
  "Unlicense",
  "BlueOak-1.0.0",
]);

// Build/dev-only tool dependencies outside published packages that are never bundled into utsuri.
const DEV_ONLY_ALLOWLIST = [
  { match: /^lightningcss(-.+)?$/, licenses: new Set(["MPL-2.0"]) },
  { match: /^@img\/sharp-libvips-.+$/, licenses: new Set(["LGPL-3.0-or-later"]) },
];

function normalizeLicense(manifest) {
  if (typeof manifest.license === "string" && manifest.license.trim()) {
    return manifest.license.trim();
  }
  if (manifest.license && typeof manifest.license === "object" && typeof manifest.license.type === "string") {
    return manifest.license.type.trim();
  }
  if (Array.isArray(manifest.licenses) && manifest.licenses.length > 0) {
    const types = manifest.licenses
      .map((entry) => (typeof entry === "string" ? entry : entry?.type))
      .filter((entry) => typeof entry === "string" && entry.trim().length > 0)
      .map((entry) => entry.trim());
    if (types.length > 0) return types.join(" OR ");
  }
  return "";
}

function tokenizeSpdx(expr) {
  const tokens = [];
  const pattern = /\(|\)|\b(?:AND|OR)\b|[^\s()]+/gi;
  let match;
  while ((match = pattern.exec(expr)) !== null) {
    tokens.push(match[0]);
  }
  return tokens;
}

function isAllowedId(id, pkgName, allowDevExceptions) {
  if (PERMISSIVE_IDS.has(id)) return true;
  if (!allowDevExceptions) return false;
  return DEV_ONLY_ALLOWLIST.some((rule) => rule.match.test(pkgName) && rule.licenses.has(id));
}

function evaluateSpdx(expr, pkgName, allowDevExceptions) {
  const tokens = tokenizeSpdx(expr);
  if (tokens.length === 0) return false;
  let pos = 0;

  function parseOr() {
    let left = parseAnd();
    while (pos < tokens.length && tokens[pos].toUpperCase() === "OR") {
      pos++;
      const right = parseAnd();
      left = left || right;
    }
    return left;
  }

  function parseAnd() {
    let left = parsePrimary();
    while (pos < tokens.length && tokens[pos].toUpperCase() === "AND") {
      pos++;
      const right = parsePrimary();
      left = left && right;
    }
    return left;
  }

  function parsePrimary() {
    const token = tokens[pos];
    if (token === undefined) return false;
    if (token === "(") {
      pos++;
      const val = parseOr();
      if (tokens[pos] !== ")") return false;
      pos++;
      return val;
    }
    if (token === ")" || /^(?:AND|OR)$/i.test(token)) return false;
    pos++;
    return isAllowedId(token, pkgName, allowDevExceptions);
  }

  const ok = parseOr();
  return ok && pos === tokens.length;
}

function resolvePackageJson(name, fromDir) {
  let dir = fromDir;
  while (true) {
    const candidate = join(dir, "node_modules", name, "package.json");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function verifyWorkspace(workspaceDir, manifest, allowDevExceptions) {
  const visited = new Set();
  const queue = [];
  const direct = allowDevExceptions
    ? { ...manifest.dependencies, ...manifest.devDependencies, ...manifest.peerDependencies }
    : { ...manifest.dependencies, ...manifest.peerDependencies };

  for (const name of Object.keys(direct)) {
    queue.push({ name, fromDir: workspaceDir, chain: `${manifest.name} -> ${name}` });
  }

  while (queue.length > 0) {
    const { name, fromDir, chain } = queue.shift();
    const pkgPath = resolvePackageJson(name, fromDir);
    if (!pkgPath) continue;
    const real = realpathSync(pkgPath);
    if (visited.has(real)) continue;
    visited.add(real);

    const dep = JSON.parse(readFileSync(real, "utf8"));
    const license = normalizeLicense(dep);
    assert(
      evaluateSpdx(license, dep.name ?? name, allowDevExceptions),
      `${dep.name ?? name}@${dep.version ?? "unknown"} requires review: ${license || "MISSING"} (${chain})`,
    );

    const nextDir = dirname(real);
    for (const child of Object.keys({ ...dep.dependencies, ...dep.optionalDependencies })) {
      queue.push({ name: child, fromDir: nextDir, chain: `${chain} > ${child}` });
    }
  }
}

const root = await Bun.file("package.json").json();
for (const workspace of [".", ...root.workspaces]) {
  for (const file of new Bun.Glob(`${workspace}/package.json`).scanSync()) {
    const workspaceDir = resolve(file, "..");
    const manifest = await Bun.file(file).json();
    const isPrivate = Boolean(manifest.private);
    // Published packages must satisfy strict permissive purity with zero dev exceptions.
    if (!isPrivate) {
      verifyWorkspace(workspaceDir, manifest, false);
    }
    verifyWorkspace(workspaceDir, manifest, true);
  }
}
