import React, { useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ParticleBackground } from "../components/ParticleBackground";
import {
  Sparkles,
  ArrowRight,
  Shield,
  Users,
  TrendingUp,
  Rocket,
  Building2,
  Target,
  Brain,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
  Orbit,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";

import { computeMatchScore } from "../core/matchscore/engine/compute";
import type {
  MatchScoreInput,
  MatchScoreOutput,
  InvestorProfile,
} from "../core/matchscore/domain/types";

type StageValue = "" | "pre-seed" | "seed" | "series-a" | "series-b" | "series-c";

type FormData = {
  companyName: string;
  stage: StageValue;
  country: string;
  fund_need_usd: string;

  founders_count: string;
  has_technical_founder: boolean;
  has_business_founder: boolean;
  avg_domain_exp_years: string;
  prev_startup_exp: boolean;
  prev_exit: boolean;

  users: string;
  revenue_mrr_usd: string;
  growth_pct_mom: string;

  regulated_sector: boolean;
  incorporated: boolean;
  ip_clear: boolean;
  key_dependency_risk: boolean;
  pitch_deck_uploaded: boolean;
};

type TabKey = "basic" | "team" | "traction" | "legal";

type TeamBoolKey =
  | "has_technical_founder"
  | "has_business_founder"
  | "prev_startup_exp"
  | "prev_exit";

type LegalBoolKey =
  | "incorporated"
  | "ip_clear"
  | "regulated_sector"
  | "key_dependency_risk"
  | "pitch_deck_uploaded";

const sectorOptions = [
  "saas",
  "fintech",
  "healthcare",
  "healthtech",
  "ecommerce",
  "enterprise software",
  "ai",
  "machine learning",
  "b2b",
  "b2c",
  "cloud",
  "blockchain",
  "payments",
  "biotech",
  "edtech",
];

const exampleTemplates = {
  early_stage_saas: {
    title: "Early Stage SaaS",
    desc: "Seed, strong team, growing MRR",
    icon: "💼",
    sectors: ["saas", "b2b", "enterprise software"],
    data: {
      companyName: "CloudTask",
      stage: "seed" as StageValue,
      country: "US",
      fund_need_usd: "1500000",
      founders_count: "2",
      has_technical_founder: true,
      has_business_founder: true,
      avg_domain_exp_years: "6",
      prev_startup_exp: true,
      prev_exit: false,
      users: "5000",
      revenue_mrr_usd: "30000",
      growth_pct_mom: "18",
      regulated_sector: false,
      incorporated: true,
      ip_clear: true,
      key_dependency_risk: false,
      pitch_deck_uploaded: true,
    } satisfies FormData,
  },
  fintech_growth: {
    title: "FinTech Growth",
    desc: "Series A, strong traction, experienced team",
    icon: "💳",
    sectors: ["fintech", "payments", "b2b"],
    data: {
      companyName: "PayStream",
      stage: "series-a" as StageValue,
      country: "US",
      fund_need_usd: "5000000",
      founders_count: "3",
      has_technical_founder: true,
      has_business_founder: true,
      avg_domain_exp_years: "10",
      prev_startup_exp: true,
      prev_exit: true,
      users: "50000",
      revenue_mrr_usd: "150000",
      growth_pct_mom: "25",
      regulated_sector: true,
      incorporated: true,
      ip_clear: true,
      key_dependency_risk: false,
      pitch_deck_uploaded: true,
    } satisfies FormData,
  },
  ai_early: {
    title: "AI/ML Early Stage",
    desc: "Seed, technical founder, high growth",
    icon: "🤖",
    sectors: ["ai", "machine learning", "b2b"],
    data: {
      companyName: "DataMind AI",
      stage: "seed" as StageValue,
      country: "US",
      fund_need_usd: "2000000",
      founders_count: "2",
      has_technical_founder: true,
      has_business_founder: false,
      avg_domain_exp_years: "8",
      prev_startup_exp: false,
      prev_exit: false,
      users: "2000",
      revenue_mrr_usd: "15000",
      growth_pct_mom: "30",
      regulated_sector: false,
      incorporated: true,
      ip_clear: true,
      key_dependency_risk: true,
      pitch_deck_uploaded: true,
    } satisfies FormData,
  },
};

function clamp(n: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, n));
}

function num(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function normalizeStage(stage: StageValue): string | null {
  if (!stage) return null;
  return stage.replace("-", " ").toLowerCase();
}

function pillTone(score: number) {
  if (score >= 80) return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  if (score >= 60) return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
  return "bg-amber-500/15 text-amber-300 border-amber-500/30";
}

function riskBadge(level: string) {
  if (level === "LOW") return "bg-emerald-500/15 text-emerald-200 border-emerald-500/25";
  if (level === "MEDIUM") return "bg-cyan-500/15 text-cyan-200 border-cyan-500/25";
  if (level === "HIGH") return "bg-amber-500/15 text-amber-200 border-amber-500/25";
  return "bg-red-500/15 text-red-200 border-red-500/25";
}

function ProgressBar({ value }: { value: number }) {
  const v = clamp(value, 0, 100);
  return (
    <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
      <div className="h-full rounded-full bg-white" style={{ width: `${v}%` }} />
    </div>
  );
}

function toMatchScoreInput(
  formData: FormData,
  selectedSectors: string[],
  investor: InvestorProfile
): MatchScoreInput {
  const stage = normalizeStage(formData.stage);

  return {
    startup: {
      name: formData.companyName || null,
      country: formData.country ? formData.country : null,
      sectors: selectedSectors,
      stage,
      raisingUsd: num(formData.fund_need_usd) > 0 ? num(formData.fund_need_usd) : null,

      traction: {
        activeUsers: num(formData.users) > 0 ? num(formData.users) : null,
        mrrUsd: num(formData.revenue_mrr_usd) > 0 ? num(formData.revenue_mrr_usd) : null,
        momGrowthPct: num(formData.growth_pct_mom) >= 0 ? num(formData.growth_pct_mom) : null,
      },

      materials: {
        pitchDeck: formData.pitch_deck_uploaded,
        dataRoom: null,
        kpis: null,
      },

      trust: {
        kycVerified: null,
        fraudFlags: null,
        consistencyScore: null,
      },
    },

    investor,

    intel: {
      teamSignal01: null,
      advantageSignal01: null,
      redFlags: null,
    },
  };
}

function buildDefaultInvestorProfile(formData: FormData, selectedSectors: string[]): InvestorProfile {
  const stage = normalizeStage(formData.stage);

  return {
    id: "demo_investor_profile",
    thesis: {
      sectors: selectedSectors.length ? selectedSectors : null,
      stages: stage ? [stage] : null,
      geos: formData.country ? [formData.country] : null,
    },
    ticket: {
      minUsd: null,
      maxUsd: null,
    },
    constraints: {
      mustHaveDeck: null,
    },
  };
}

export default function MatchScorePage() {
  const { t, i18n } = useTranslation();
  const isTR = i18n.language?.toLowerCase().startsWith("tr");

  const calculatorRef = useRef<HTMLDivElement | null>(null);

  const scrollToCalculator = () => {
    calculatorRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  const [activeTab, setActiveTab] = useState<TabKey>("basic");
  const [showExamples, setShowExamples] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedSectors, setSelectedSectors] = useState<string[]>([]);
  const [matchResult, setMatchResult] = useState<MatchScoreOutput | null>(null);

  const [formData, setFormData] = useState<FormData>({
    companyName: "",
    stage: "",
    country: "",
    fund_need_usd: "",
    founders_count: "",
    has_technical_founder: false,
    has_business_founder: false,
    avg_domain_exp_years: "",
    prev_startup_exp: false,
    prev_exit: false,
    users: "",
    revenue_mrr_usd: "",
    growth_pct_mom: "0",
    regulated_sector: false,
    incorporated: false,
    ip_clear: false,
    key_dependency_risk: false,
    pitch_deck_uploaded: false,
  });

  const requiredOk = useMemo(() => {
    return formData.companyName.trim().length > 0 && formData.stage !== "" && selectedSectors.length > 0;
  }, [formData.companyName, formData.stage, selectedSectors]);

  const investorProfile = useMemo(
    () => buildDefaultInvestorProfile(formData, selectedSectors),
    [formData, selectedSectors]
  );

  const msInput = useMemo(
    () => toMatchScoreInput(formData, selectedSectors, investorProfile),
    [formData, selectedSectors, investorProfile]
  );

  const msPreview = useMemo(() => computeMatchScore(msInput), [msInput]);

  const toggleSector = (sector: string) => {
    setSelectedSectors((prev) =>
      prev.includes(sector) ? prev.filter((s) => s !== sector) : [...prev, sector]
    );
  };

  const loadExample = (key: keyof typeof exampleTemplates) => {
    const ex = exampleTemplates[key];
    setFormData(ex.data);
    setSelectedSectors(ex.sectors);
    setShowExamples(false);
    scrollToCalculator();
  };

  const calculateMatchScore = () => {
    setLoading(true);
    try {
      const out = computeMatchScore(msInput);
      setMatchResult(out);
      setTimeout(() => scrollToCalculator(), 50);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    {
      k: "basic" as const,
      label: t("matchscore.tabs.basic", { defaultValue: isTR ? "Temel Bilgiler" : "Basic Info" }),
      icon: Building2,
    },
    {
      k: "team" as const,
      label: t("matchscore.tabs.team", { defaultValue: isTR ? "Ekip" : "Team" }),
      icon: Users,
    },
    {
      k: "traction" as const,
      label: t("matchscore.tabs.traction", { defaultValue: isTR ? "Traction" : "Traction" }),
      icon: TrendingUp,
    },
    {
      k: "legal" as const,
      label: t("matchscore.tabs.legal", { defaultValue: isTR ? "Hukuk & Risk" : "Legal & Risk" }),
      icon: Shield,
    },
  ];

  const whyCards = [
    {
      title: t("matchscore.why.cards.0.title", {
        defaultValue: isTR ? "Tahmine Değil Veriye Dayalı" : "Not Guesswork",
      }),
      desc: t("matchscore.why.cards.0.desc", {
        defaultValue: isTR
          ? "MatchScore, öznel yorumları azaltır ve kararı deterministik sinyallerle destekler."
          : "MatchScore reduces subjectivity and supports decisions with deterministic signals.",
      }),
      icon: Target,
    },
    {
      title: t("matchscore.why.cards.1.title", {
        defaultValue: isTR ? "Yatırımcı Mantığıyla Kuruldu" : "Investor-Level Logic",
      }),
      desc: t("matchscore.why.cards.1.desc", {
        defaultValue: isTR
          ? "Skorlama, genel bir puanlama sistemi değil; gerçek yatırım karar mantığına göre tasarlandı."
          : "The system is not generic scoring. It is built around real investor decision logic.",
      }),
      icon: Building2,
    },
    {
      title: t("matchscore.why.cards.2.title", {
        defaultValue: isTR ? "Açıklanabilir Çıktı" : "Explainable Output",
      }),
      desc: t("matchscore.why.cards.2.desc", {
        defaultValue: isTR
          ? "Her skor denetlenebilir, şeffaf ve confidence ile kalibre edilir."
          : "Every score is auditable, transparent, and confidence-calibrated.",
      }),
      icon: Shield,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-hidden relative">
      <Helmet>
        <html lang={isTR ? "tr" : "en"} />
        <title>
          {t("matchscore.seo.title", {
            defaultValue: isTR
              ? "MatchScore™ | Açıklanabilir Yatırım Skorlama Motoru"
              : "MatchScore™ | Explainable Investment Scoring Engine",
          })}
        </title>
        <meta
          name="description"
          content={t("matchscore.seo.description", {
            defaultValue: isTR
              ? "ScaleVestX MatchScore, startup–yatırımcı uyumunu açıklanabilir ve denetlenebilir skor mantığıyla ölçer."
              : "ScaleVestX MatchScore quantifies startup–investor fit through explainable and auditable scoring logic.",
          })}
        />
        <link rel="canonical" href="https://scalevestx.com/matchscore" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="ScaleVestX" />
        <meta
          property="og:title"
          content={t("matchscore.seo.ogTitle", {
            defaultValue: isTR
              ? "MatchScore™ | Açıklanabilir Yatırım Skorlama Motoru"
              : "MatchScore™ | Explainable Investment Scoring Engine",
          })}
        />
        <meta
          property="og:description"
          content={t("matchscore.seo.ogDescription", {
            defaultValue: isTR
              ? "Risk, uyum ve potansiyeli şeffaf şekilde puanlayan deterministic karar motoru."
              : "A deterministic decision engine that transparently scores risk, fit, and potential.",
          })}
        />
        <meta property="og:url" content="https://scalevestx.com/matchscore" />
        <meta property="og:image" content="https://scalevestx.com/logo2-Photoroom.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content={t("matchscore.seo.twitterTitle", {
            defaultValue: isTR
              ? "MatchScore™ | Açıklanabilir Yatırım Skorlama Motoru"
              : "MatchScore™ | Explainable Investment Scoring Engine",
          })}
        />
        <meta
          name="twitter:description"
          content={t("matchscore.seo.twitterDescription", {
            defaultValue: isTR
              ? "Şeffaf, denetlenebilir ve confidence-kalibreli startup değerlendirme motoru."
              : "Transparent, auditable, and confidence-calibrated startup evaluation engine.",
          })}
        />
        <meta name="twitter:image" content="https://scalevestx.com/logo2-Photoroom.png" />
      </Helmet>

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-[520px] w-[520px] rounded-full bg-cyan-500/15 blur-[110px] animate-pulse" />
        <div className="absolute top-[35%] right-[10%] h-[420px] w-[420px] rounded-full bg-violet-500/10 blur-[110px] animate-pulse" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,191,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,191,255,0.06)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_55%_at_50%_35%,#000_70%,transparent_110%)]" />
      </div>

      <section className="relative isolate min-h-[93vh] flex items-center justify-center px-4 overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-[#04070b]" />
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "linear-gradient(rgba(120,180,255,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(120,180,255,0.10) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
            }}
          />
          <ParticleBackground density={180} maxSpeed={0.22} parallax={18} />
          <div className="absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.45)_65%,rgba(0,0,0,0.75)_100%)]" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-gradient-to-r from-cyan-500/15 to-violet-500/15 px-5 py-2 text-cyan-200 backdrop-blur">
            <Sparkles className="h-4 w-4" />
            <span className="text-sm">
              {t("matchscore.hero.badge", {
                defaultValue: isTR
                  ? "ScaleVestX Karar Motoru ile Güçlendirilmiştir"
                  : "Powered by ScaleVestX Decision Engine",
              })}
            </span>
          </div>

          <h1 className="text-7xl md:text-8xl lg:text-9xl tracking-tight">
            <span className="block bg-gradient-to-r from-white via-cyan-200 to-violet-200 bg-clip-text text-transparent">
              MatchScore™
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-cyan-300/80 max-w-3xl mx-auto">
            {t("matchscore.hero.byline", {
              defaultValue: isTR ? "ScaleVestX tarafından" : "By ScaleVestX",
            })}
          </p>

          <p className="mt-8 text-[15px] tracking-[0.12em] leading-tight text-[#E6EAF0] uppercase">
            {t("matchscore.hero.tagline", {
              defaultValue: isTR ? "Kararlar. Mühendislikle." : "Decisions. Engineered.",
            })}
          </p>

          <p className="mt-10 text-sm leading-relaxed text-[#9AA3AD]">
            {t("matchscore.hero.subtitle", {
              defaultValue: isTR
                ? "Veriden kesinlik bekleyenler için."
                : "For those who demand certainty from data.",
            })}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={scrollToCalculator}
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-7 py-3 font-semibold shadow-lg shadow-cyan-500/20 hover:opacity-95 transition"
              type="button"
            >
              {t("matchscore.hero.primaryCta", {
                defaultValue: isTR ? "Motoru Dene" : "Try the Engine",
              })}
              <ArrowRight className="inline ml-2 h-5 w-5" />
            </button>

            <Link
              to="/register"
              className="rounded-xl border border-white/20 bg-white/5 px-7 py-3 font-semibold hover:bg-white/10 transition"
            >
              {t("matchscore.hero.secondaryCta", {
                defaultValue: isTR ? "ScaleVestX'e Katıl" : "Join ScaleVestX",
              })}
            </Link>
          </div>

          <div className="flex items-center justify-center gap-3 text-white/40 pt-4">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-cyan-500/50" />
            <span className="text-sm uppercase tracking-widest">
              {t("matchscore.hero.scroll", {
                defaultValue: isTR ? "Keşfetmek için kaydır" : "Scroll to explore",
              })}
            </span>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-cyan-500/50" />
          </div>
        </div>
      </section>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#04070b]" />

      {/* HOW IT WORKS / ENGINE FLOW */}
      <section className="relative py-28 md:py-36 xl:py-40 px-6 md:px-10 xl:px-16 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[#050811]" />
          <div className="absolute left-[12%] top-[12%] h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-[150px]" />
          <div className="absolute right-[10%] top-[14%] h-[420px] w-[420px] rounded-full bg-violet-500/10 blur-[150px]" />
          <div className="absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.025] blur-[180px]" />
          <div className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(circle_at_center,rgba(255,255,255,0.85)_0.6px,transparent_0.7px)] [background-size:30px_30px]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(80,140,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(80,140,255,0.06)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_78%_62%_at_50%_45%,#000_62%,transparent_100%)]" />
          <div className="absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.24)_64%,rgba(0,0,0,0.72)_100%)]" />
        </div>

        <div className="relative max-w-[1440px] mx-auto">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-200/90 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {t("matchscore.how.eyebrow", {
                defaultValue: isTR ? "MatchScore™ Karar Standardı" : "MatchScore™ Decision Standard",
              })}
            </div>

            <h2 className="mt-8 text-5xl md:text-6xl xl:text-7xl font-black tracking-[-0.05em] leading-[0.95]">
              <span className="block text-white">
                {t("matchscore.how.headlineLine1", {
                  defaultValue: isTR ? "Daha Tutarlı." : "More Consistent.",
                })}
              </span>
              <span className="block bg-gradient-to-r from-cyan-300 via-white to-violet-300 bg-clip-text text-transparent">
                {t("matchscore.how.headlineLine2", {
                  defaultValue: isTR ? "Daha Güvenilir." : "More Reliable.",
                })}
              </span>
            </h2>

            <p className="mt-8 max-w-3xl mx-auto text-[15px] md:text-[17px] leading-8 text-white/66">
              {t("matchscore.how.subtitle", {
                defaultValue: isTR
                  ? "MatchScore, yatırım değerlendirmesini daha ölçülebilir, daha tutarlı ve daha güvenilir hale getiren deterministik bir karar sistemidir. Çıktıyı yalnızca skor olarak değil; risk duyarlılığı, confidence ve açıklanabilirlik çerçevesi içinde sunar."
                  : "MatchScore is a deterministic decision system designed to make investment evaluation more measurable, more consistent, and more reliable. It presents the output not only as a score, but within a framework of risk sensitivity, confidence, and explainability.",
              })}
            </p>
          </div>

          <div className="mt-14 grid md:grid-cols-2 xl:grid-cols-4 gap-5">
            {[
              {
                title: t("matchscore.how.cards.0.title", {
                  defaultValue: isTR ? "Deterministik Karar" : "Deterministic Decision",
                }),
                desc: t("matchscore.how.cards.0.desc", {
                  defaultValue: isTR
                    ? "Aynı veri seti, aynı karar standardı içinde değerlendirilir."
                    : "The same dataset is evaluated within the same decision standard.",
                }),
              },
              {
                title: t("matchscore.how.cards.1.title", {
                  defaultValue: isTR ? "Risk Duyarlılığı" : "Risk Sensitivity",
                }),
                desc: t("matchscore.how.cards.1.desc", {
                  defaultValue: isTR
                    ? "Çıktı yalnızca potansiyeli değil, risk yoğunluğunu da dikkate alır."
                    : "The output accounts not only for potential, but also for risk intensity.",
                }),
              },
              {
                title: t("matchscore.how.cards.2.title", {
                  defaultValue: isTR ? "Confidence Katmanı" : "Confidence Layer",
                }),
                desc: t("matchscore.how.cards.2.desc", {
                  defaultValue: isTR
                    ? "Sonuç, güven seviyesiyle birlikte okunabilir bir yapı sunar."
                    : "The result is presented with a readable confidence layer.",
                }),
              },
              {
                title: t("matchscore.how.cards.3.title", {
                  defaultValue: isTR ? "Açıklanabilir Çıktı" : "Explainable Output",
                }),
                desc: t("matchscore.how.cards.3.desc", {
                  defaultValue: isTR
                    ? "Kararı etkileyen ana unsurlar görünür ve anlaşılır kalır."
                    : "The main factors influencing the decision remain visible and understandable.",
                }),
              },
            ].map((item, i) => (
              <div
                key={i}
                className="group rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-md p-6 md:p-7 transition duration-300 hover:bg-white/[0.05] hover:border-white/14"
              >
                <div className="h-full rounded-[22px] border border-white/6 bg-[linear-gradient(180deg,rgba(255,255,255,0.025),rgba(255,255,255,0.01))] p-5">
                  <div className="text-[11px] uppercase tracking-[0.22em] text-cyan-200/70">
                    {String(i + 1).padStart(2, "0")}
                  </div>

                  <h3 className="mt-4 text-xl font-bold tracking-[-0.03em] text-white">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-white/56">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 max-w-5xl mx-auto">
            <div className="rounded-3xl border border-white/10 bg-black/25 backdrop-blur-sm px-6 md:px-8 py-5 md:py-6">
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-white/64">
                {[
                  t("matchscore.how.footer.0", {
                    defaultValue: isTR ? "Ölçülebilir karar standardı" : "Measurable decision standard",
                  }),
                  t("matchscore.how.footer.1", {
                    defaultValue: isTR ? "Yatırım mantığıyla uyumlu yapı" : "Investment-aligned structure",
                  }),
                  t("matchscore.how.footer.2", {
                    defaultValue: isTR ? "Confidence ile desteklenen çıktı" : "Output supported by confidence",
                  }),
                ].map((item, i) => (
                  <div key={i} className="inline-flex items-center gap-3">
                    <div className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-300 to-violet-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 flex justify-center">
            <button
              onClick={scrollToCalculator}
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-6 py-3.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/15"
            >
              {t("matchscore.how.cta", {
                defaultValue: isTR ? "Şimdi MatchScore'unu Hesapla" : "Calculate Your MatchScore Now",
              })}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section ref={calculatorRef} className="relative py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-4xl md:text-5xl font-bold">
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                {t("matchscore.calculator.title", {
                  defaultValue: isTR ? "MatchScore'unu Hesapla" : "Calculate Your MatchScore",
                })}
              </span>
            </h2>

            <p className="text-white/60 text-lg max-w-3xl mx-auto mt-4">
              {t("matchscore.calculator.subtitle", {
                defaultValue: isTR
                  ? "Verilerini gir, deterministic engine skorunu ve breakdown'ı gör."
                  : "Enter your data and see your deterministic engine score and breakdown.",
              })}
            </p>

            <div className="mt-6 flex flex-col items-center gap-4">
              <p className="text-white/50 text-sm">
                {t("matchscore.calculator.demoNote", {
                  defaultValue: isTR
                    ? "Bu sadeleştirilmiş bir simülasyondur. Tam analiz ScaleVestX içinde sunulur."
                    : "This is a simplified simulation. Full analysis is available inside ScaleVestX.",
                })}
              </p>

              <Link
                to="/register"
                className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-6 py-3 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 transition"
              >
                {t("matchscore.calculator.unlockCta", {
                  defaultValue: isTR ? "Tam MatchScore'u Aç" : "Unlock Full MatchScore",
                })}{" "}
                →
              </Link>
            </div>
          </div>

          <div className="mb-6 flex items-center justify-center gap-3 flex-wrap">
            <button
              className="rounded-xl border border-white/20 bg-white/5 px-5 py-3 font-semibold hover:bg-white/10 transition"
              onClick={() => setShowExamples((s) => !s)}
              type="button"
            >
              {showExamples
                ? t("matchscore.examples.hide", { defaultValue: isTR ? "Örnekleri Gizle" : "Hide Example Templates" })
                : t("matchscore.examples.show", { defaultValue: isTR ? "Örnekleri Göster" : "Show Example Templates" })}
            </button>
          </div>

          {showExamples && (
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              {Object.entries(exampleTemplates).map(([key, ex]) => (
                <button
                  key={key}
                  onClick={() => loadExample(key as keyof typeof exampleTemplates)}
                  className="text-left rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 hover:bg-white/10 transition"
                  type="button"
                >
                  <div className="text-4xl mb-3">{ex.icon}</div>
                  <div className="text-lg font-semibold">{ex.title}</div>
                  <div className="text-sm text-white/60 mt-1">{ex.desc}</div>
                  <div className="mt-4 inline-flex items-center gap-2 text-cyan-300 text-sm font-semibold">
                    {t("matchscore.examples.load", { defaultValue: isTR ? "Şablonu Yükle" : "Load template" })}
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-white/10 backdrop-blur overflow-hidden">
            <div className="flex flex-wrap border-b border-white/10 bg-white/5">
              {tabs.map(({ k, label, icon: Icon }) => (
                <button
                  key={k}
                  onClick={() => setActiveTab(k)}
                  className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 border-b-2 transition ${
                    activeTab === k
                      ? "border-cyan-400 text-cyan-200 bg-cyan-500/10"
                      : "border-transparent text-white/60 hover:text-white hover:bg-white/5"
                  }`}
                  type="button"
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="p-8">
              {activeTab === "basic" && (
                <div className="space-y-7">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.companyName", {
                          defaultValue: isTR ? "Şirket Adı *" : "Company Name *",
                        })}
                      </label>
                      <input
                        value={formData.companyName}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, companyName: e.currentTarget.value })
                        }
                        placeholder={t("matchscore.form.companyNamePlaceholder", {
                          defaultValue: isTR ? "Şirket adınızı girin" : "Enter your company name",
                        })}
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/60"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.stage", {
                          defaultValue: isTR ? "Yatırım Aşaması *" : "Funding Stage *",
                        })}
                      </label>
                      <select
                        value={formData.stage}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                          setFormData({ ...formData, stage: e.currentTarget.value as StageValue })
                        }
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/60"
                      >
                        <option value="" className="bg-gray-900">
                          {t("matchscore.form.selectStage", {
                            defaultValue: isTR ? "Aşama seçin" : "Select stage",
                          })}
                        </option>
                        <option value="pre-seed" className="bg-gray-900">
                          {t("matchscore.form.stages.preSeed", { defaultValue: "Pre-Seed" })}
                        </option>
                        <option value="seed" className="bg-gray-900">
                          {t("matchscore.form.stages.seed", { defaultValue: "Seed" })}
                        </option>
                        <option value="series-a" className="bg-gray-900">
                          {t("matchscore.form.stages.seriesA", { defaultValue: "Series A" })}
                        </option>
                        <option value="series-b" className="bg-gray-900">
                          {t("matchscore.form.stages.seriesB", { defaultValue: "Series B" })}
                        </option>
                        <option value="series-c" className="bg-gray-900">
                          {t("matchscore.form.stages.seriesC", { defaultValue: "Series C+" })}
                        </option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.country", { defaultValue: isTR ? "Ülke" : "Country" })}
                      </label>
                      <input
                        value={formData.country}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, country: e.currentTarget.value })
                        }
                        placeholder={t("matchscore.form.countryPlaceholder", {
                          defaultValue: isTR ? "örn. TR, US, UK" : "e.g., US, UK, TR",
                        })}
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/60"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.fundingNeeded", {
                          defaultValue: isTR ? "İhtiyaç Duyulan Yatırım (USD)" : "Funding Needed (USD)",
                        })}
                      </label>
                      <input
                        type="number"
                        value={formData.fund_need_usd}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, fund_need_usd: e.currentTarget.value })
                        }
                        placeholder="1000000"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/60"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.sectors", {
                          defaultValue: isTR ? "Sektörler *" : "Industry Sectors *",
                        })}
                      </label>

                      {selectedSectors.length ? (
                        <span className="text-xs text-cyan-200/90">
                          {t("matchscore.form.selected", {
                            defaultValue: isTR ? "Seçilen" : "Selected",
                          })}
                          : {selectedSectors.join(", ")}
                        </span>
                      ) : (
                        <span className="text-xs text-amber-200/80">
                          {t("matchscore.form.selectAtLeastOneSector", {
                            defaultValue: isTR ? "En az bir sektör seçin" : "Select at least one sector",
                          })}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {sectorOptions.map((sector) => {
                        const on = selectedSectors.includes(sector);
                        return (
                          <button
                            key={sector}
                            type="button"
                            onClick={() => toggleSector(sector)}
                            className={
                              on
                                ? "rounded-full px-4 py-2 text-sm font-semibold bg-gradient-to-r from-cyan-500 to-violet-500"
                                : "rounded-full px-4 py-2 text-sm font-semibold border border-white/15 bg-white/5 text-white/70 hover:bg-white/10"
                            }
                          >
                            {sector}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "team" && (
                <div className="space-y-7">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.foundersCount", {
                          defaultValue: isTR ? "Kurucu Sayısı" : "Number of Founders",
                        })}
                      </label>
                      <input
                        type="number"
                        value={formData.founders_count}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, founders_count: e.currentTarget.value })
                        }
                        placeholder="2"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.avgDomainExp", {
                          defaultValue: isTR ? "Ortalama Alan Deneyimi (Yıl)" : "Avg. Domain Experience (Years)",
                        })}
                      </label>
                      <input
                        type="number"
                        value={formData.avg_domain_exp_years}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, avg_domain_exp_years: e.currentTarget.value })
                        }
                        placeholder="5"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {(
                      [
                        {
                          k: "has_technical_founder",
                          label: t("matchscore.form.teamChecks.technicalFounder", {
                            defaultValue: isTR
                              ? "Teknik Kurucu Var (CTO/Mühendis geçmişi)"
                              : "Has Technical Founder (CTO/Engineer background)",
                          }),
                        },
                        {
                          k: "has_business_founder",
                          label: t("matchscore.form.teamChecks.businessFounder", {
                            defaultValue: isTR
                              ? "İş Geliştirme/Ticari Kurucu Var"
                              : "Has Business Founder (CEO/Sales/Marketing background)",
                          }),
                        },
                        {
                          k: "prev_startup_exp",
                          label: t("matchscore.form.teamChecks.prevStartupExp", {
                            defaultValue: isTR
                              ? "Ekipte Önceki Startup Deneyimi Var"
                              : "Team has Previous Startup Experience",
                          }),
                        },
                        {
                          k: "prev_exit",
                          label: t("matchscore.form.teamChecks.prevExit", {
                            defaultValue: isTR
                              ? "Ekipte Başarılı Exit Deneyimi Var"
                              : "Team has Previous Successful Exit",
                          }),
                        },
                      ] as const satisfies readonly { k: TeamBoolKey; label: string }[]
                    ).map((item) => (
                      <label
                        key={item.k}
                        className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={formData[item.k]}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setFormData({ ...formData, [item.k]: e.currentTarget.checked })
                          }
                          className="h-5 w-5 accent-violet-500"
                        />
                        <span className="text-white/80">{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "traction" && (
                <div className="space-y-7">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.totalUsers", {
                          defaultValue: isTR ? "Toplam Kullanıcı/Müşteri" : "Total Users/Customers",
                        })}
                      </label>
                      <input
                        type="number"
                        value={formData.users}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, users: e.currentTarget.value })
                        }
                        placeholder="10000"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.mrr", {
                          defaultValue: isTR ? "Aylık Tekrarlayan Gelir (USD)" : "Monthly Recurring Revenue (USD)",
                        })}
                      </label>
                      <input
                        type="number"
                        value={formData.revenue_mrr_usd}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, revenue_mrr_usd: e.currentTarget.value })
                        }
                        placeholder="50000"
                        className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <label className="text-white/80 text-sm font-semibold">
                        {t("matchscore.form.monthlyGrowth", {
                          defaultValue: isTR ? "Aylık Büyüme Oranı (%)" : "Monthly Growth Rate (%)",
                        })}{" "}
                        {formData.growth_pct_mom ? `- ${formData.growth_pct_mom}%` : ""}
                      </label>
                      <span className="text-xs text-white/45">0% to 100%</span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={clamp(num(formData.growth_pct_mom), 0, 100)}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, growth_pct_mom: e.currentTarget.value })
                      }
                      className="w-full accent-emerald-500"
                    />

                    <div className="flex justify-between text-xs text-white/40">
                      <span>0%</span>
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "legal" && (
                <div className="space-y-4">
                  {(
                    [
                      {
                        k: "incorporated",
                        label: t("matchscore.form.legalChecks.incorporated", {
                          defaultValue: isTR
                            ? "Şirket Yasal Olarak Kuruldu"
                            : "Company is Legally Incorporated",
                        }),
                      },
                      {
                        k: "ip_clear",
                        label: t("matchscore.form.legalChecks.ipClear", {
                          defaultValue: isTR
                            ? "Fikri Mülkiyet Durumu Net"
                            : "Intellectual Property is Clear (No legal disputes)",
                        }),
                      },
                      {
                        k: "regulated_sector",
                        label: t("matchscore.form.legalChecks.regulatedSector", {
                          defaultValue: isTR
                            ? "Regüle Sektörde Faaliyet Gösteriyor"
                            : "Operating in Regulated Sector (FinTech, HealthTech, etc.)",
                        }),
                      },
                      {
                        k: "key_dependency_risk",
                        label: t("matchscore.form.legalChecks.keyDependencyRisk", {
                          defaultValue: isTR
                            ? "Kritik Bağımlılık Riski Var"
                            : "Has Key Dependency Risk (Reliant on single supplier/platform)",
                        }),
                      },
                      {
                        k: "pitch_deck_uploaded",
                        label: t("matchscore.form.legalChecks.pitchDeck", {
                          defaultValue: isTR ? "Pitch Deck Hazır" : "Pitch Deck Available",
                        }),
                      },
                    ] as const satisfies readonly { k: LegalBoolKey; label: string }[]
                  ).map((item) => (
                    <label
                      key={item.k}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData[item.k]}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData({ ...formData, [item.k]: e.currentTarget.checked })
                        }
                        className="h-5 w-5 accent-amber-500"
                      />
                      <span className="text-white/80">{item.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="p-8 border-t border-white/10 bg-white/5 space-y-5">
              <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="text-sm text-white/70">
                    {t("matchscore.preview.confidence", {
                      defaultValue: isTR ? "Confidence" : "Confidence",
                    })}{" "}
                    <span className="ml-2 text-white/90 font-semibold">{Math.round(msPreview.confidence * 100)}%</span>
                  </div>

                  <div className="text-xs text-white/40">
                    {t("matchscore.preview.signals", {
                      defaultValue: isTR ? "Sinyaller" : "Signals",
                    })}
                    : {msPreview.signalsFilled}/{msPreview.signalsTotal}
                  </div>
                </div>

                <div className="mt-3">
                  <ProgressBar value={msPreview.confidence * 100} />
                </div>

                <div className="mt-2 text-xs text-white/45">
                  {t("matchscore.preview.note", {
                    defaultValue: isTR
                      ? "Confidence düşükse skor base'e yaklaşır; riskGate varsa confidence tavanlanır."
                      : "If confidence is low, score moves closer to base; if riskGate is active, confidence is capped.",
                  })}
                </div>
              </div>

              <button
                onClick={calculateMatchScore}
                disabled={!requiredOk || loading}
                className={`w-full rounded-xl px-8 py-5 text-lg font-extrabold shadow-2xl transition ${
                  !requiredOk || loading
                    ? "bg-white/10 text-white/40 cursor-not-allowed"
                    : "bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-95 shadow-cyan-500/25"
                }`}
                type="button"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <Brain className="h-5 w-5 animate-pulse" />
                    {t("matchscore.actions.analyzing", {
                      defaultValue: isTR ? "Analiz ediliyor..." : "Analyzing...",
                    })}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    {t("matchscore.actions.calculate", {
                      defaultValue: isTR ? "MatchScore Hesapla" : "Calculate MatchScore",
                    })}
                  </span>
                )}
              </button>

              {!requiredOk ? (
                <div className="text-xs text-amber-200/80 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {t("matchscore.validation.required", {
                    defaultValue: isTR
                      ? "Şirket adı + aşama + en az bir sektör zorunludur."
                      : "Company name + stage + at least one sector required.",
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {matchResult && (
            <div className="mt-10 space-y-10">
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-cyan-950/35 to-violet-950/25 p-8 backdrop-blur">
                <div className="flex items-center justify-between gap-6 flex-wrap">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
                      <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                      {t("matchscore.result.complete", {
                        defaultValue: isTR ? "Analiz Tamamlandı" : "Analysis Complete",
                      })}{" "}
                      • <span className="text-white/60">{matchResult.version}</span>
                    </div>

                    <h3 className="mt-4 text-4xl font-extrabold tracking-tight">
                      {formData.companyName || t("matchscore.result.untitled", { defaultValue: isTR ? "İsimsiz" : "Untitled" })}
                    </h3>

                    <div className="mt-2 text-sm text-white/55">
                      {(selectedSectors.join(" • ") || "—")} •{" "}
                      <span className="text-white/70">{formData.stage ? formData.stage.toUpperCase() : "—"}</span> •{" "}
                      {formData.country || "—"}
                    </div>

                    <div className="mt-4 flex items-center gap-3 flex-wrap">
                      <span className={`px-3 py-1 rounded-full border text-xs ${riskBadge(matchResult.riskLevel)}`}>
                        {t("matchscore.result.risk", { defaultValue: isTR ? "Risk" : "Risk" })}: {matchResult.riskLevel}
                      </span>

                      <span className={`px-3 py-1 rounded-full border text-xs ${pillTone(matchResult.score)}`}>
                        {t("matchscore.result.score", { defaultValue: isTR ? "Skor" : "Score" })}: {matchResult.score}/100
                      </span>

                      <span className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs text-white/70">
                        {t("matchscore.result.confidence", { defaultValue: isTR ? "Confidence" : "Confidence" })}:{" "}
                        <b className="text-white/85">{Math.round(matchResult.confidence * 100)}%</b>
                      </span>

                      <span className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs text-white/70">
                        {t("matchscore.result.consistency", { defaultValue: isTR ? "Consistency" : "Consistency" })}:{" "}
                        <b className="text-white/85">{Math.round(matchResult.consistency * 100)}%</b>
                      </span>

                      <span className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-xs text-white/70">
                        {t("matchscore.result.signals", { defaultValue: isTR ? "Sinyaller" : "Signals" })}:{" "}
                        <b className="text-white/85">
                          {matchResult.signalsFilled}/{matchResult.signalsTotal}
                        </b>
                      </span>

                      {matchResult.riskGate ? (
                        <span className="px-3 py-1 rounded-full border border-amber-500/25 bg-amber-500/10 text-xs text-amber-200">
                          RiskGate: ON
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-xs text-emerald-200">
                          RiskGate: OFF
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    <div className="text-center">
                      <div
                        className="h-28 w-28 rounded-full p-[3px]"
                        style={{
                          background: `conic-gradient(#22d3ee ${matchResult.score * 3.6}deg, rgba(255,255,255,0.10) 0deg)`,
                        }}
                      >
                        <div className="h-full w-full rounded-full bg-[#0a0a0f] flex flex-col items-center justify-center">
                          <div className="text-3xl font-extrabold text-white tabular-nums">{matchResult.score}</div>
                          <div className="text-xs text-white/50">MatchScore</div>
                        </div>
                      </div>

                      <div className="mt-3 text-xs text-white/55">
                        {t("matchscore.result.scoreRingNote", {
                          defaultValue: isTR
                            ? "Deterministik çıktı • confidence ayarlı • risk farkındalıklı"
                            : "Deterministic output • confidence-adjusted • risk-aware",
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-center mb-6">
                  <h4 className="text-xl font-bold text-cyan-200">
                    {t("matchscore.breakdown.title", {
                      defaultValue: isTR ? "Bileşen Kırılımı (0..1 → %)" : "Component Breakdown (0..1 → %)",
                    })}
                  </h4>
                  <p className="text-sm text-white/55 mt-1">
                    {t("matchscore.breakdown.subtitle", {
                      defaultValue: isTR
                        ? "R, T, S, F, A, D deterministik alt skorları"
                        : "R, T, S, F, A, D deterministic sub-scores",
                    })}
                  </p>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {(
                    [
                      { k: "R", label: "R (Risk/Readiness)", v: matchResult.breakdown.R },
                      { k: "T", label: "T (Traction)", v: matchResult.breakdown.T },
                      { k: "S", label: "S (Sector Fit)", v: matchResult.breakdown.S },
                      { k: "F", label: "F (Fund Fit)", v: matchResult.breakdown.F },
                      { k: "A", label: "A (Advantage)", v: matchResult.breakdown.A },
                      { k: "D", label: "D (Data/Docs)", v: matchResult.breakdown.D },
                    ] as const
                  ).map((c) => {
                    const pct = Math.round(clamp(c.v * 100, 0, 100));
                    return (
                      <div key={c.k} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-semibold text-white/80">{c.label}</div>
                          <div className="text-xs text-white/40">{c.v.toFixed(2)}</div>
                        </div>

                        <div className="mt-4 flex items-end gap-2">
                          <div className="text-3xl font-extrabold text-cyan-200 tabular-nums">{pct}</div>
                          <div className="text-sm text-white/40 mb-1">%</div>
                        </div>

                        <div className="mt-3">
                          <ProgressBar value={pct} />
                        </div>

                        <div className="mt-3 text-xs text-white/55">
                          {t("matchscore.breakdown.cardNote", {
                            defaultValue: isTR
                              ? "Sinyal bazlı • ceza farkındalıklı • confidence kalibreli"
                              : "Signal-driven • penalty-aware • confidence-calibrated",
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur p-6">
                <div className="flex items-end justify-between gap-4 flex-wrap mb-4">
                  <div>
                    <h4 className="text-2xl font-bold text-cyan-200">
                      {t("matchscore.explainability.title", {
                        defaultValue: isTR ? "Açıklanabilirlik Notları" : "Explainability Notes",
                      })}
                    </h4>
                    <p className="text-sm text-white/55 mt-1">
                      {t("matchscore.explainability.subtitle", {
                        defaultValue: isTR
                          ? "Bu sayfa deterministic core output'unu gösterir. Investor matching ayrıca ranking layer'da çalışır."
                          : "This page shows deterministic core output. Investor matching runs separately in the ranking layer.",
                      })}
                    </p>
                  </div>

                  <div className="text-xs text-white/45">
                    {t("matchscore.result.confidence", { defaultValue: "Confidence" })}:{" "}
                    <b className="text-white/80">{Math.round(matchResult.confidence * 100)}%</b> •{" "}
                    {t("matchscore.result.consistency", { defaultValue: "Consistency" })}:{" "}
                    <b className="text-white/80">{Math.round(matchResult.consistency * 100)}%</b>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-3 text-sm">
                  {[
                    ["RiskGate", matchResult.riskGate ? "ON" : "OFF"],
                    ["RiskLevel", matchResult.riskLevel],
                    [
                      t("matchscore.result.signals", { defaultValue: isTR ? "Sinyaller" : "Signals" }),
                      `${matchResult.signalsFilled}/${matchResult.signalsTotal}`,
                    ],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="rounded-xl border border-white/10 bg-black/20 p-4">
                      <div className="text-xs text-white/50">{label}</div>
                      <div className="mt-1 font-extrabold text-white/85">{val}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-xl border border-cyan-500/20 bg-gradient-to-r from-cyan-500/10 to-violet-500/10 p-4">
                  <div className="text-sm text-white/80 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                    {t("matchscore.explainability.integrityRule", {
                      defaultValue: isTR ? "Integrity kuralı" : "Integrity rule",
                    })}
                  </div>

                  <div className="text-xs text-white/60 mt-2">
                    {t("matchscore.explainability.integrityRuleDesc", {
                      defaultValue: isTR
                        ? "Eksik veri confidence'ı düşürür. RiskGate açıksa confidence tavanlanır. Böylece skor şişmez."
                        : "Missing data lowers confidence. If RiskGate is active, confidence is capped. This prevents score inflation.",
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-16 rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-violet-500/10 p-10 text-center">
                <h3 className="text-4xl font-extrabold">
                  <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent">
                    {t("matchscore.bottomCta.title", {
                      defaultValue: isTR ? "Bu Sadece Başlangıç." : "This is Just the Surface.",
                    })}
                  </span>
                </h3>

                <p className="text-white/60 mt-4 max-w-2xl mx-auto">
                  {t("matchscore.bottomCta.desc", {
                    defaultValue: isTR
                      ? "ScaleVestX içinde MatchScore; gerçek yatırımcı profilleri, dinamik ranking ve dealflow intelligence ile birleşir."
                      : "Inside ScaleVestX, MatchScore connects with real investor profiles, dynamic ranking, and dealflow intelligence.",
                  })}
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                  <Link
                    to="/register"
                    className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-8 py-4 font-semibold shadow-xl shadow-cyan-500/20 hover:opacity-95 transition"
                  >
                    {t("matchscore.bottomCta.primary", {
                      defaultValue: isTR ? "ScaleVestX'e Katıl" : "Join ScaleVestX",
                    })}
                  </Link>

                  <Link
                    to="/about"
                    className="rounded-xl border border-white/20 bg-white/5 px-8 py-4 font-semibold hover:bg-white/10 transition"
                  >
                    {t("matchscore.bottomCta.secondary", {
                      defaultValue: isTR ? "Daha Fazla Bilgi" : "Learn More",
                    })}
                  </Link>
                </div>
              </div>

              <div className="text-center pt-2">
                <button
                  className="rounded-xl border border-white/20 bg-white/5 px-8 py-4 font-semibold hover:bg-white/10 transition text-center"
                  onClick={scrollToCalculator}
                  type="button"
                >
                  {t("matchscore.bottomCta.recalculate", {
                    defaultValue: isTR ? "Tekrar Hesapla" : "Recalculate",
                  })}
                  <ArrowRight className="inline ml-2 h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}