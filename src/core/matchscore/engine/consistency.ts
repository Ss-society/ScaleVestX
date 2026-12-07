import type { MatchScoreInput } from "../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function computeConsistency(input: MatchScoreInput): number {
	const provided = input.startup.trust?.consistencyScore;
	if (typeof provided === "number" && Number.isFinite(provided)) {
		return clamp01(provided);
	}

	// Heuristic: materials + traction presence
	const m = input.startup.materials;
	const docs = (m?.pitchDeck ? 1 : 0) + (m?.dataRoom ? 1 : 0) + (m?.kpis ? 1 : 0);

	const t = input.startup.traction;
	const tr =
		(t?.mrrUsd != null ? 1 : 0) +
		(t?.momGrowthPct != null ? 1 : 0) +
		(t?.activeUsers != null ? 1 : 0) +
		(t?.retentionPct != null ? 1 : 0);

	return clamp01(0.35 + 0.08 * docs + 0.05 * tr);
}
