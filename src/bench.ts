/**
 * Timing helpers shared by every handler.
 *
 * `performance.now()` in workerd returns the same monotonic clock the billing
 * subsystem watches, so wall-clock delta between two calls with no I/O in
 * between equals the CPU time the free-plan 10 ms budget is measured against.
 */

export interface BenchResult {
  strategy: string;
  runs: number;
  fixtureBytes: number;
  markdownBytes: number;
  timingsMs: number[];
  medianMs: number;
  minMs: number;
  maxMs: number;
  fitsFreeBudget: boolean;
}

function median(xs: number[]): number {
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function bench(
  strategy: string,
  fixtureBytes: number,
  runs: number,
  convert: () => string
): BenchResult {
  const timingsMs: number[] = [];
  let lastOutput = '';
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    lastOutput = convert();
    const t1 = performance.now();
    timingsMs.push(t1 - t0);
  }
  const med = median(timingsMs);
  return {
    strategy,
    runs,
    fixtureBytes,
    markdownBytes: new TextEncoder().encode(lastOutput).length,
    timingsMs,
    medianMs: med,
    minMs: Math.min(...timingsMs),
    maxMs: Math.max(...timingsMs),
    fitsFreeBudget: med < 10,
  };
}
