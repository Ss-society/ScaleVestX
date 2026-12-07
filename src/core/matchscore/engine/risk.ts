import type { MatchScoreInput, RiskLevel } from "../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function computeRisk(input: MatchScoreInput): {
	level: RiskLevel;
	gate: boolean;
	risk01: number; // 0 good .. 1 bad
} {
	const kyc = input.startup.trust?.kycVerified;
	const fraudFlags = input.startup.trust?.fraudFlags ?? 0;
	const runway = input.startup.runwayMonths ?? null;
	const extraRedFlags = input.intel?.redFlags ?? 0;

	let risk = 0;

	// Fraud flags (strong)
	if (fraudFlags >= 3) risk += 0.7;
	else if (fraudFlags === 2) risk += 0.5;
	else if (fraudFlags === 1) risk += 0.25;

	// KYC missing/false
	if (kyc === false) risk += 0.35;
	if (kyc === null || kyc === undefined) risk += 0.15;

	// Runway low
	if (runway != null && runway > 0 && runway < 3) risk += 0.35;
	else if (runway != null && runway >= 3 && runway < 6) risk += 0.2;

	// extra red flags from doc signals
	if (extraRedFlags >= 3) risk += 0.25;
	else if (extraRedFlags === 2) risk += 0.18;
	else if (extraRedFlags === 1) risk += 0.1;

	risk = clamp01(risk);

	let level: RiskLevel = "LOW";
	if (risk >= 0.8) level = "CRITICAL";
	else if (risk >= 0.55) level = "HIGH";
	else if (risk >= 0.3) level = "MEDIUM";

	const gate = level === "HIGH" || level === "CRITICAL";

	return { level, gate, risk01: risk };
}
