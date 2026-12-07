import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

type Props = {
  matchResult: any;
  formData: any;
  selectedSectors: string[];
};

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

function pct(x: number) {
  return `${Math.round(clamp(x * 100))}%`;
}

function ScoreRing({ score }: { score: number }) {
  const s = clamp(score);
  const deg = (s / 100) * 360;

  return (
    <div className="relative w-28 h-28 mx-auto">
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(from 180deg, rgba(34,197,94,1) 0deg, rgba(139,92,246,1) ${deg}deg, rgba(255,255,255,0.08) ${deg}deg 360deg)`,
        }}
      />
      <div className="absolute inset-[10px] rounded-full bg-[#0b1220] border border-white/10 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-semibold text-white">{s}</div>
          <div className="text-[10px] text-white/50 -mt-0.5">Best Match</div>
        </div>
      </div>
    </div>
  );
}

export function ResultsDashboard({ matchResult, formData, selectedSectors }: Props) {
  const [openInvestorId, setOpenInvestorId] = useState<string | null>(null);

  const top = useMemo(() => {
    const t = matchResult?.top_matches?.[0];
    return t || null;
  }, [matchResult]);

  const top5 = useMemo(() => matchResult?.top_matches || [], [matchResult]);

  const startupTitle = formData?.companyName || "Startup";
  const stageLabel = (formData?.stage || "").toUpperCase();
  const countryLabel = (formData?.country || "").toUpperCase();
  const tagsLine =
    selectedSectors?.length ? selectedSectors.slice(0, 3).join(" • ") : "";

  // components + weights backend/mock’tan geliyor
  const comp = top?.components || {};
  const w = top?.weights || {
    sector: 0.15,
    stage: 0.15,
    fund: 0.1,
    risk: 0.25,
    team: 0.25,
    doc: 0.1,
  };

  const cards = [
    { key: "sector", title: "Sektör Uyumu", icon: TrendingUp, score: comp.sector ?? 0, weight: w.sector },
    { key: "stage", title: "Aşama Uyumu", icon: Target, score: comp.stage ?? 0, weight: w.stage },
    { key: "fund", title: "Fon Uyumu", icon: Sparkles, score: comp.fund ?? 0, weight: w.fund },
    { key: "risk", title: "Risk Değerlendirmesi", icon: Shield, score: comp.risk ?? 0, weight: w.risk },
    { key: "team", title: "Takım Kalitesi", icon: Users, score: comp.team ?? 0, weight: w.team },
    { key: "doc", title: "Doküman Değerlendirmesi", icon: FileText, score: comp.doc ?? 0, weight: w.doc },
  ];

  // detailed breakdowns
  const riskB = top?.breakdowns?.risk;
  const teamB = top?.breakdowns?.team;
  const docB = top?.breakdowns?.doc;

  const recommendations = useMemo(() => {
    const overall = clamp(top?.matchscore ?? 0);
    const rec: string[] = [];

    if (overall >= 80) rec.push("Strong Profile: Temel metriklerde güçlü görünüyorsunuz. İlk 3 yatırımcıyla iletişime geçin.");
    else if (overall >= 65) rec.push("Good Potential: Bazı alanlarda iyileştirme ile daha üst eşleşmelere çıkarsınız.");
    else rec.push("Needs Work: Önce risk ve doküman kalitesini güçlendirip tekrar hesaplayın.");

    if ((comp.risk ?? 0) < 70) rec.push("Risk: Incorporation/IP/bağımlılık risklerini azaltmak skoru hızlı yükseltir.");
    if ((comp.doc ?? 0) < 70) rec.push("Doküman: Pitch deck’i tamamlayın (Problem, Solution, Market, Traction, Financials).");
    if ((comp.team ?? 0) < 75) rec.push("Ekip: Teknik/iş dengesi ve domain deneyimi vurgusunu güçlendirin.");

    return rec.slice(0, 3);
  }, [top, comp.risk, comp.doc, comp.team]);

  if (!top) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Result Hero Card */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#0b1b2f]/80 via-[#0f172a]/70 to-[#2b1247]/60 backdrop-blur-xl p-8">
        <div className="flex items-center justify-center mb-4">
          <div className="text-xs px-3 py-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-200">
            Analysis Complete
          </div>
        </div>

        <h3 className="text-4xl text-center text-white mb-1">{startupTitle}</h3>
        <div className="text-center text-sm text-white/60 mb-6">
          {tagsLine} {stageLabel ? `| ${stageLabel}` : ""} {countryLabel ? `| ${countryLabel}` : ""}
        </div>

        <ScoreRing score={top.matchscore} />

        <div className="mt-6 text-center">
          <div className="text-white/70 text-sm">Best Investor Match</div>
          <div className="text-xl text-white mt-1">{top.investor_name}</div>
          <div className="text-xs text-white/50 mt-1">{top.investor_focus}</div>
        </div>
      </div>

      {/* Explainable AI Score Breakdown */}
      <div>
        <div className="text-center mb-5">
          <h4 className="text-2xl text-cyan-300">Explainable AI Score Breakdown</h4>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.key} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-emerald-200" />
                    </div>
                    <div>
                      <div className="text-white">{c.title}</div>
                      <div className="text-xs text-white/50">
                        Weight: {Math.round((c.weight ?? 0) * 100)}% of total score
                      </div>
                    </div>
                  </div>
                  <div className="text-2xl text-white">
                    {clamp(c.score)}
                    <span className="text-xs text-white/40"> /100</span>
                  </div>
                </div>

                <div className="mt-4 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${clamp(c.score)}%`,
                      background: "linear-gradient(90deg, rgba(56,189,248,1), rgba(139,92,246,1))",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed Insights */}
      <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6">
        <div className="text-xl text-white mb-4">Detailed Insights</div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Risk */}
          <div className="space-y-3">
            <div className="text-sm text-cyan-200 flex items-center gap-2">
              <Shield className="h-4 w-4" /> Risk Analysis
            </div>

            {riskB && (
              <div className="space-y-2 text-sm">
                {[
                  ["Tech Risk", riskB.tech_risk],
                  ["Market Risk", riskB.market_risk],
                  ["Team Risk", riskB.team_risk],
                  ["Financial Risk", riskB.financial_risk],
                  ["Ops Legal Risk", riskB.ops_legal_risk],
                  ["Missing Info Penalty", riskB.missing_info_penalty],
                ].map(([label, val]: any) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <div className="text-white/60">{label}</div>
                    <div className="flex items-center gap-2 w-40">
                      <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: pct(val),
                            background: "linear-gradient(90deg, rgba(56,189,248,1), rgba(139,92,246,1))",
                          }}
                        />
                      </div>
                      <div className="text-xs text-white/50 w-10 text-right">{pct(val)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Team */}
          <div className="space-y-3">
            <div className="text-sm text-violet-200 flex items-center gap-2">
              <Users className="h-4 w-4" /> Team Analysis
            </div>

            {teamB && (
              <div className="space-y-2 text-sm">
                {[
                  ["Founders Count", teamB.founders_count],
                  ["Technical Founder", teamB.technical_founder],
                  ["Business Founder", teamB.business_founder],
                  ["Domain Experience", teamB.domain_experience],
                  ["Previous Startup Experience", teamB.previous_startup_experience],
                  ["Previous Exit", teamB.previous_exit],
                ].map(([label, val]: any) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <div className="text-white/60">{label}</div>
                    <div className="flex items-center gap-2 w-40">
                      <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: pct(val),
                            background: "linear-gradient(90deg, rgba(56,189,248,1), rgba(139,92,246,1))",
                          }}
                        />
                      </div>
                      <div className="text-xs text-white/50 w-10 text-right">{pct(val)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Doc */}
          <div className="space-y-3">
            <div className="text-sm text-amber-200 flex items-center gap-2">
              <FileText className="h-4 w-4" /> Documentation Quality
            </div>

            {docB && (
              <div className="space-y-2 text-sm">
                {[
                  ["Uploaded", docB.uploaded],
                  ["Completeness", docB.completeness],
                ].map(([label, val]: any) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <div className="text-white/60">{label}</div>
                    <div className="flex items-center gap-2 w-40">
                      <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: pct(val),
                            background: "linear-gradient(90deg, rgba(56,189,248,1), rgba(139,92,246,1))",
                          }}
                        />
                      </div>
                      <div className="text-xs text-white/50 w-10 text-right">{pct(val)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!docB && (
              <div className="text-white/40 text-sm">
                Doküman sinyali yok (pitch deck işaretlenmediyse bu alan zayıf görünür).
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top 5 Investor Matches */}
      <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6">
        <div className="text-xl text-white mb-4">Top 5 Investor Matches</div>

        <div className="space-y-3">
          {top5.map((m: any, idx: number) => {
            const open = openInvestorId === m.investor_id;
            return (
              <div key={m.investor_id} className="rounded-xl border border-white/10 bg-white/5">
                <button
                  type="button"
                  onClick={() => setOpenInvestorId(open ? null : m.investor_id)}
                  className="w-full px-4 py-4 flex items-center justify-between text-left"
                >
                  <div>
                    <div className="text-white flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 border border-white/10">
                        #{idx + 1}
                      </span>
                      {m.investor_name}
                    </div>
                    <div className="text-xs text-white/50 mt-1">{m.investor_focus}</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-cyan-200 text-lg font-semibold">{clamp(m.matchscore)}</div>
                    {open ? <ChevronUp className="h-5 w-5 text-white/60" /> : <ChevronDown className="h-5 w-5 text-white/60" />}
                  </div>
                </button>

                <div className="px-4 pb-4">
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${clamp(m.matchscore)}%`,
                        background: "linear-gradient(90deg, rgba(56,189,248,1), rgba(139,92,246,1))",
                      }}
                    />
                  </div>

                  {open && (
                    <div className="mt-4 grid md:grid-cols-3 gap-3 text-sm">
                      {[
                        ["Sector", m.components?.sector],
                        ["Stage", m.components?.stage],
                        ["Fund", m.components?.fund],
                        ["Risk", m.components?.risk],
                        ["Team", m.components?.team],
                        ["Doc", m.components?.doc],
                      ].map(([label, val]: any) => (
                        <div key={label} className="rounded-lg border border-white/10 bg-black/20 p-3">
                          <div className="text-white/60 text-xs">{label}</div>
                          <div className="text-white text-lg">{clamp(val ?? 0)}/100</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Recommendations */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#0b1b2f]/60 to-[#2b1247]/40 backdrop-blur p-6">
        <div className="text-xl text-amber-200 mb-4 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5" /> Key Recommendations
        </div>

        <div className="space-y-3">
          {recommendations.map((r, i) => (
            <div key={i} className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-white/80">
              {r}
            </div>
          ))}
        </div>
      </div>

      {/* XAI Explanation Blocks (static but looks like your reference) */}
      <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6">
        <div className="text-2xl text-violet-200 mb-3">XAI: Açıklanabilir Yapay Zeka</div>
        <div className="text-sm text-white/60 mb-5">
          MatchScore algoritması, startup’ınızı yatırımcılarla eşleştirirken çok kriterli veri noktalarını analiz eder. Her
          kategorinin skoru aşağıdaki sinyallerle şekillenir.
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-black/20 p-5">
            <div className="flex items-center justify-between">
              <div className="text-white">Sektör Uyumu Skoru</div>
              <span className="text-xs px-2 py-1 rounded-full bg-white/10 border border-white/10 text-white/70">
                Ağırlık: {Math.round(w.sector * 100)}%
              </span>
            </div>
            <ul className="mt-3 text-sm text-white/60 list-disc pl-5 space-y-1">
              <li>Sektör eşleşme oranı: seçtiğiniz etiketlerin yatırımcı odağıyla örtüşmesi</li>
              <li>Pazar büyüme trendi: hızlı büyüyen segmentler avantaj sağlar</li>
              <li>Niș vs genel: çok niș alanlar düşük match yaratabilir</li>
            </ul>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 p-5">
            <div className="flex items-center justify-between">
              <div className="text-white">Aşama Uyumu Skoru</div>
              <span className="text-xs px-2 py-1 rounded-full bg-white/10 border border-white/10 text-white/70">
                Ağırlık: {Math.round(w.stage * 100)}%
              </span>
            </div>
            <ul className="mt-3 text-sm text-white/60 list-disc pl-5 space-y-1">
              <li>Doğrudan eşleşme: yatırımcının baktığı aşama ile uyum</li>
              <li>Traction uyumluluğu: aşama için beklenen metrikler (MRR, büyüme vb.)</li>
              <li>Zamanlama: yatırımcının aktif olduğu dönemlere uyum</li>
            </ul>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 p-5">
            <div className="flex items-center justify-between">
              <div className="text-white">Risk, Takım, Doküman</div>
              <span className="text-xs px-2 py-1 rounded-full bg-white/10 border border-white/10 text-white/70">
                Ağırlık: {Math.round((w.risk + w.team + w.doc) * 100)}%
              </span>
            </div>
            <ul className="mt-3 text-sm text-white/60 list-disc pl-5 space-y-1">
              <li>Risk: yasal/operasyonel/finansal riskler ve eksik bilgi cezası</li>
              <li>Takım: teknik ve iş dengesi, domain deneyimi, geçmiş girişim tecrübesi</li>
              <li>Doküman: pitch deck varlığı, bütünlük ve netlik</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
