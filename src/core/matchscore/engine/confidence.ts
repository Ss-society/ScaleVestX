import type { MatchScoreInput } from "../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function computeConfidence(
	_input: MatchScoreInput,
	ctx: { consistency: number; signalsFilled: number; signalsTotal: number; riskGate: boolean }
): number {
	const completeness01 = clamp01(ctx.signalsFilled / Math.max(1, ctx.signalsTotal));

	let conf = clamp01(0.7 * completeness01 + 0.3 * ctx.consistency);

	// riskGate varsa güveni tavanla
	if (ctx.riskGate) conf = Math.min(conf, 0.55);

	return conf;
}
