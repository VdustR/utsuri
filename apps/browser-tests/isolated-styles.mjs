import { readFileSync } from "node:fs";

const entry = new URL(import.meta.resolve("utsuri/no-reset.css"));
export const css = readFileSync(entry, "utf8").replace(/@import "(.+?)";/g, (_, file) =>
  readFileSync(new URL(file, entry), "utf8"),
);
export const components = readFileSync(new URL("./components.css", entry), "utf8");
