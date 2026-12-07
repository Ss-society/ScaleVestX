import type { MatchScoreInput } from "../../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * D = Deal quality: consistency + trust + team signal + constraints
 * - mustHaveDeck constraint burada uygulanır (hard dampening)
 */
export function scoreD(
  input: MatchScoreInput,
  ctx: { consistency: number; riskScore01: number } // riskScore01 = 1 - risk01
): number {
  const team = input.intel?.teamSignal01;
  const team01 = team == null || !Number.isFinite(team) ? 0.55 : clamp01(team);

  // core blend (weights stable)
  let D = 0.45 * clamp01(ctx.consistency) + 0.35 * clamp01(ctx.riskScore01) + 0.20 * team01;

  // mustHaveDeck constraint
  const mustDeck = input.investor.constraints?.mustHaveDeck;
  const hasDeck = !!input.startup.materials?.pitchDeck;
  if (mustDeck && !hasDeck) {
    D *= 0.35; // strong dampening but not zero
  }

  return clamp01(D);
}
