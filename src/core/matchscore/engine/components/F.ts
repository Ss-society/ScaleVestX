import type { MatchScoreInput } from "../../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function ratioFit(value: number, min: number, max: number) {
  // in range => 1, below/above => falls off smoothly
  if (value <= 0 || min <= 0 || max <= 0 || min > max) return 0.55; // unknown-ish
  if (value >= min && value <= max) return 1;
  if (value < min) return clamp01(value / min);
  return clamp01(max / value);
}

/**
 * F = ticket(min/max) vs raisingUsd fit
 * - ticket yoksa neutral (0.60)
 * - raising yoksa neutral (0.55)
 */
export function scoreF(input: MatchScoreInput): number {
  const raise = input.startup.raisingUsd ?? null;
  const min = input.investor.ticket?.minUsd ?? null;
  const max = input.investor.ticket?.maxUsd ?? null;

  if (raise == null) return 0.55;
  if (min == null || max == null) return 0.60;

  const fit = ratioFit(raise, min, max);
  // baseline + fit
  return clamp01(0.20 + 0.80 * fit);
}
