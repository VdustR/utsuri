import type { ContrastLevel } from "utsuri/tokens";
export function download(report: { level: ContrastLevel; rows: unknown[]; palette?: unknown[] }) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `utsuri-contrast-${report.level}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ratioText(ratio: number) {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
}
