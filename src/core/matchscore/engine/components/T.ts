import type { MatchScoreInput } from "../../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function logScore(x: number, maxLog: number) {
  const v = Math.log10(1 + Math.max(0, x));
  return clamp01(v / maxLog);
}

export function scoreT(input: MatchScoreInput): number {
  const t = input.startup.traction;

  const mrr = t?.mrrUsd ?? null;
  const mom = t?.momGrowthPct ?? null;
  const users = t?.activeUsers ?? null;
  const ret = t?.retentionPct ?? null;

  let parts = 0;
  let sum = 0;

  if (mrr != null) { sum += 0.35 * logScore(mrr, 5); parts += 0.35; }    // ~100k MRR => ~1
  if (mom != null) { sum += 0.25 * clamp01(mom / 30); parts += 0.25; }   // 30% MoM => 1
  if (users != null){ sum += 0.20 * logScore(users, 6); parts += 0.20; } // 1M users => ~1
  if (ret != null) { sum += 0.20 * clamp01(ret / 60); parts += 0.20; }   // 60% => 1

  if (parts <= 0) return 0.35; // traction hiç yoksa “early neutral”

  const normalized = sum / parts;

  // baseline: early stage’leri öldürme
  return clamp01(0.15 + 0.85 * normalized);
}
