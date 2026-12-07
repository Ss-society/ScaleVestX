// src/utils/xai.ts

type ScoreType = "risk" | "team" | "marketFit";

export type XaiPoint = {
  type: "positive" | "caution";
  title: string;
  text: string;
  scoreImpact?: number; // 0..100 (gösterim için)
};

export type XaiResult = {
  headline: string;        // 1 satır özet
  confidence: number;      // 0..100
  matchScore: number;      // 0..100 (MVP)
  points: XaiPoint[];      // açıklamalar
  nextSteps: string[];     // öneriler
};

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

function toLabel(n: number) {
  if (n >= 85) return "çok güçlü";
  if (n >= 75) return "güçlü";
  if (n >= 65) return "orta";
  return "zayıf";
}

// MVP MatchScore: senin çekirdeğe uygun ağırlıklar (3 metriğe indirgenmiş hâli)
// (Risk 0.25, Team 0.25, MarketFit 0.15) kalanlar MVP’de yok, normalize ediyoruz.
const W = { risk: 0.25, team: 0.25, marketFit: 0.15 };
const W_SUM = W.risk + W.team + W.marketFit;

export function computeMatchScore(metrics: { risk: number; team: number; marketFit: number }) {
  const raw =
    metrics.risk * W.risk +
    metrics.team * W.team +
    metrics.marketFit * W.marketFit;

  // normalize to 0..100
  return clamp(Math.round(raw / W_SUM));
}

export function buildXai(
  startup: {
    companyName: string;
    stage: string;
    sector: string;
    metrics: { risk: number; team: number; marketFit: number };
    highlights?: string[];
  }
): XaiResult {
  const { risk, team, marketFit } = startup.metrics;

  const matchScore = computeMatchScore(startup.metrics);

  // confidence: skorlar arası tutarlılık ve seviye (MVP)
  const spread = Math.max(risk, team, marketFit) - Math.min(risk, team, marketFit);
  const level = (risk + team + marketFit) / 3;
  const confidence = clamp(Math.round(level - spread * 0.4));

  const points: XaiPoint[] = [];

  // positives
  if (team >= 75) {
    points.push({
      type: "positive",
      title: "Ekip gücü",
      text: `Ekip skoru ${team}/100 (${toLabel(team)}). Yürütme kapasitesi ve deneyim güçlü görünüyor.`,
      scoreImpact: team,
    });
  } else {
    points.push({
      type: "caution",
      title: "Ekip tamamlama",
      text: `Ekip skoru ${team}/100 (${toLabel(team)}). Kritik rollerde boşluk varsa yatırım koşulu olarak tamamlanmalı.`,
      scoreImpact: team,
    });
  }

  if (marketFit >= 75) {
    points.push({
      type: "positive",
      title: "Pazar uyumu",
      text: `Market-fit ${marketFit}/100 (${toLabel(marketFit)}). Talep sinyali ve ölçeklenebilirlik iyi.`,
      scoreImpact: marketFit,
    });
  } else {
    points.push({
      type: "caution",
      title: "PMF doğrulama",
      text: `Market-fit ${marketFit}/100 (${toLabel(marketFit)}). Pilot/retention metrikleriyle doğrulama güçlendirilmeli.`,
      scoreImpact: marketFit,
    });
  }

  // risk: burada “yüksek skor = düşük risk / iyi” mantığını koruyoruz (senin ekrandaki gibi)
  if (risk >= 75) {
    points.push({
      type: "positive",
      title: "Risk profili",
      text: `Risk skoru ${risk}/100 (${toLabel(risk)}). Kritik risk bayrakları sınırlı, kontrol edilebilir görünüyor.`,
      scoreImpact: risk,
    });
  } else {
    points.push({
      type: "caution",
      title: "Risk bayrakları",
      text: `Risk skoru ${risk}/100 (${toLabel(risk)}). Finansal/operasyonel riskler için net önlemler ve koşullar gerekir.`,
      scoreImpact: risk,
    });
  }

  // headline
  const headline =
    matchScore >= 85
      ? "Yüksek uyum: yatırım için güçlü aday"
      : matchScore >= 75
      ? "Orta-yüksek uyum: takip edilmeli"
      : "Orta uyum: koşullu değerlendirme";

  // next steps (MVP)
  const nextSteps: string[] = [
    "Pitch deck ve finansal modelin hızlı taraması",
    "2. görüşmede ekip rol dağılımı ve GTM planı",
    "Runway ve bir sonraki tur stratejisi netleştirme",
  ];

  return {
    headline,
    confidence,
    matchScore,
    points,
    nextSteps,
  };
}
