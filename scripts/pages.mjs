import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const site = new URL("https://vdustr.github.io/utsuri/");
const root = resolve("apps/site/.pages");
await Bun.$`bun run site:build`.env({ ...process.env, PAGES_SITE: site.href });
const routes = [];
for await (const file of new Bun.Glob("**/*.html").scan(root)) {
  assert(!/^(fixtures|lab)\//.test(file));
  const html = await Bun.file(resolve(root, file)).text();
  for (const [, ref] of html.matchAll(/(?:href|src|component-url|renderer-url)="(\/[^"]*)"/g)) {
    const path = new URL(ref, site).pathname;
    assert(path.startsWith(site.pathname), file + " links outside the site: " + ref);
    const target = resolve(root, path.slice(site.pathname.length));
    assert(
      existsSync(target) && (statSync(target).isFile() || existsSync(resolve(target, "index.html"))),
      file + " missing " + ref,
    );
  }
  if (file.endsWith("index.html")) routes.push(new URL(file.replace(/index.html$/, ""), site).href);
}
assert(
  routes.includes(site.href) &&
    routes.includes(site.href + "components/button/") &&
    existsSync(resolve(root, "404.html")),
);
await Bun.write(
  resolve(root, "sitemap.xml"),
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    routes
      .sort()
      .map((url) => "<url><loc>" + url + "</loc></url>")
      .join("") +
    "</urlset>",
);
await Bun.write(
  resolve(root, "robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: " + site.href + "sitemap.xml\n",
);
const llms = resolve(root, "llms.txt");
await Bun.write(
  llms,
  (await Bun.file(llms).text()).replace(/(^|[\s\x60])\/(?=[a-z\x60])/gm, "$1" + site.href),
);
console.log("Verified links on", routes.length, "Pages routes");
