/* =========================
   MatchScore Domain Types
   ScaleVestX – Deterministic Core
   Version: ms.v1
   ========================= */

export type ScoreComponentKey = "R" | "T" | "S" | "F" | "A" | "D";

/* Risk 4 seviye (CRITICAL internal only) */
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

/* ========= Primitive ========= */
export type MoneyUSD = number;

/* ========= Startup ========= */
export type StartupProfile = {
  id?: string;

  name?: string | null;
  country?: string | null;

  sectors: string[];              // en az 1 gerekli (validate yakalar)
  stage?: string | null;          // pre-seed / seed / series-a ...

  raisingUsd?: MoneyUSD | null;   // funding needed
  runwayMonths?: number | null;

  /* ===== Traction (T) ===== */
  traction?: {
    mrrUsd?: MoneyUSD | null;
    momGrowthPct?: number | null;
    activeUsers?: number | null;
    retentionPct?: number | null;
  };

  /* ===== Materials (R) ===== */
  materials?: {
    pitchDeck?: boolean | null;
    dataRoom?: boolean | null;
    kpis?: boolean | null;
  };

  /* ===== Trust / Risk (D) ===== */
  trust?: {
    kycVerified?: boolean | null;
    fraudFlags?: number | null;        // 0..n
    consistencyScore?: number | null;  // optional (0..1)
  };
};

/* ========= Investor ========= */
export type InvestorProfile = {
  id?: string;

  thesis?: {
    sectors?: string[] | null;
    stages?: string[] | null;
    geos?: string[] | null;
  };

  ticket?: {
    minUsd?: MoneyUSD | null;
    maxUsd?: MoneyUSD | null;
  };

  constraints?: {
    mustHaveDeck?: boolean | null;
  };
};

/* ========= Intelligence Signals =========
   NOT scoring — only signals extracted from documents
   Deterministic engine consumes these as numeric inputs
*/
export type IntelligenceSignals = {
  teamSignal01?: number | null;       // founder quality (0..1)
  advantageSignal01?: number | null;  // moat / defensibility (0..1)
  redFlags?: number | null;           // additional risk markers
};

/* ========= Engine Input ========= */
export type MatchScoreInput = {
  startup: StartupProfile;
  investor: InvestorProfile;
  intel?: IntelligenceSignals;
};

/* ========= Breakdown ========= */
export type Breakdown = Record<ScoreComponentKey, number>; // 0..1

/* ========= Engine Output ========= */
export type MatchScoreOutput = {
  score: number;        // 0..100
  breakdown: Breakdown; // component scores

  confidence: number;   // 0..1 (investor visible)
  consistency: number;  // 0..1

  riskLevel: RiskLevel; // internal
  riskGate: boolean;  // ranking layer uses this

  signalsFilled: number;
  signalsTotal: number;

  version: "ms.v1";
};
