const base =
  (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL?.replace(/\/$/, "") ?? "";

export function sitePath(path: string) {
  return base + path;
}
