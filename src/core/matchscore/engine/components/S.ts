import type { MatchScoreInput } from "../../domain/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function textInList(text?: string | null, list?: string[] | null) {
  if (!text || !list || list.length === 0) return null; // investor specify etmemişse
  const t = text.toLowerCase().trim();
  return list.some((x) => x.toLowerCase().trim() === t);
}

function anyOverlap(a?: string[] | null, b?: string[] | null) {
  if (!a || !b || a.length === 0 || b.length === 0) return null;
  const setB = new Set(b.map((x) => x.toLowerCase().trim()));
  return a.some((x) => setB.has(x.toLowerCase().trim()));
}

/**
 * S = sector/stage/geo fit with investor thesis
 * - investor boşsa cezalandırmaz (neutral)
 */
export function scoreS(input: MatchScoreInput): number {
  const s = input.startup;
  const th = input.investor.thesis;

  const sectorFit = anyOverlap(s.sectors, th?.sectors);           // boolean | null
  const stageFit = textInList(s.stage ?? null, th?.stages ?? null);
  const geoFit = textInList(s.country ?? null, th?.geos ?? null);

  const sectorScore = sectorFit === null ? 0.60 : sectorFit ? 1.0 : 0.10;
  const stageScore  = stageFit  === null ? 0.60 : stageFit  ? 1.0 : 0.10;
  const geoScore    = geoFit    === null ? 0.60 : geoFit    ? 1.0 : 0.20;

  // Weighted blend; baseline so early matching doesn't crash
  const S = 0.10 + 0.50 * sectorScore + 0.30 * stageScore + 0.20 * geoScore;
  return clamp01(S);
}
