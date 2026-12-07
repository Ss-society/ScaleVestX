import type { MatchScoreInput, MatchScoreOutput } from "../domain/types";
import { normalizeInput } from "../domain/normalize";
import { validateInput } from "../domain/validate";
import { WEIGHTS, VERSION } from "./weights.js";

import { scoreR } from "./components/R.js";
import { scoreT } from "./components/T.js";
import { scoreS } from "./components/S.js";
import { scoreF } from "./components/F.js";
import { scoreA } from "./components/A.js";
import { scoreD } from "./components/D.js";

import { computeRisk } from "./risk.js";
import { computeConsistency } from "./consistency.js";
import { computeConfidence } from "./confidence.js";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function computeMatchScore(raw: MatchScoreInput): MatchScoreOutput {
	const input = normalizeInput(raw);
	const errs = validateInput(input);

	if (errs.length) {
		return {
			score: 0,
			breakdown: { R: 0, T: 0, S: 0, F: 0, A: 0, D: 0 },
			confidence: 0,
			consistency: 0,
			riskLevel: "MEDIUM",
			riskGate: true,
			signalsFilled: 0,
			signalsTotal: 13,
			version: VERSION,
		};
	}

	const consistency = computeConsistency(input);
	const risk = computeRisk(input);

	const { R, signalsFilled, signalsTotal } = scoreR(input);
	const T = scoreT(input);
	const S = scoreS(input);
	const F = scoreF(input);
	const A = scoreA(input);
	const D = scoreD(input, { consistency, riskScore01: 1 - risk.risk01 });

	const total01 =
		R * WEIGHTS.R +
		T * WEIGHTS.T +
		S * WEIGHTS.S +
		F * WEIGHTS.F +
		A * WEIGHTS.A +
		D * WEIGHTS.D;

	const score = Math.round(clamp01(total01) * 100);

	const confidence = computeConfidence(input, {
		consistency,
		signalsFilled,
		signalsTotal,
		riskGate: risk.gate,
	});

	return {
		score,
		breakdown: { R, T, S, F, A, D },
		confidence,
		consistency,
		riskLevel: risk.level,
		riskGate: risk.gate,
		signalsFilled,
		signalsTotal,
		version: VERSION,
	};
}
