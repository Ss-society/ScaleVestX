import type { MatchScoreInput } from "../../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Readiness = materials + basic completeness
 * - materials: deck/dataroom/kpis
 * - completeness: core identity fields + traction presence
 */
export function scoreR(input: MatchScoreInput): { R: number; signalsFilled: number; signalsTotal: number } {
  const s = input.startup;

  // ---- Signals definition (v1 = 13 understandability) ----
  // Basic Info (4)
  const sig_company = !!s.name;
  const sig_stage = !!s.stage;
  const sig_country = !!s.country;
  const sig_sector = Array.isArray(s.sectors) && s.sectors.length > 0;

  // Funding (1)
  const sig_raise = s.raisingUsd != null;

  // Traction (4)
  const t = s.traction;
  const sig_mrr = t?.mrrUsd != null;
  const sig_growth = t?.momGrowthPct != null;
  const sig_users = t?.activeUsers != null;
  const sig_ret = t?.retentionPct != null;

  // Materials (3)
  const m = s.materials;
  const sig_deck = !!m?.pitchDeck;
  const sig_dataroom = !!m?.dataRoom;
  const sig_kpis = !!m?.kpis;

  // Risk basic (1)
  const sig_kyc = s.trust?.kycVerified != null;

  const signals = [
    sig_company, sig_stage, sig_country, sig_sector,
    sig_raise,
    sig_mrr, sig_growth, sig_users, sig_ret,
    sig_deck, sig_dataroom, sig_kpis,
    sig_kyc,
  ];

  const signalsTotal = signals.length; // 13
  const signalsFilled = signals.filter(Boolean).length;

  const completeness01 = clamp01(signalsFilled / signalsTotal);

  // Materials component score (dominant in readiness)
  // deck:0.45 dataroom:0.35 kpis:0.20
  const materials01 =
    (sig_deck ? 0.45 : 0) +
    (sig_dataroom ? 0.35 : 0) +
    (sig_kpis ? 0.20 : 0);

  // R = baseline + blend(materials, completeness)
  const R = clamp01(0.10 + 0.55 * materials01 + 0.35 * completeness01);

  return { R, signalsFilled, signalsTotal };
}
