import type { MatchScoreInput } from "../../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * A = Advantage (moat/defensibility) — comes from intel signal
 * LLM/parsing produces advantageSignal01, deterministic engine consumes it.
 */
export function scoreA(input: MatchScoreInput): number {
  const a = input.intel?.advantageSignal01;

  // If not available yet, stay neutral (do not punish)
  if (a == null || !Number.isFinite(a)) return 0.55;

  // small baseline so 0 doesn't nuke
  return clamp01(0.15 + 0.85 * clamp01(a));
}
