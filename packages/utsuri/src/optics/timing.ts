export function frameSeconds(previous: number, now: number) {
  return Math.max(0, Math.min(0.05, (now - previous) / 1000));
}
