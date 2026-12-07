import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BadgeCheck,
  Brain,
  Briefcase,
  CheckCircle2,
  Crown,
  FileSearch,
  Lock,
  Rocket,
  Shield,
  Sparkles,
  Target,
  Users,
  XCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export default function InvestorBillingCheckoutPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const plan = "investor_pro_beta";

  const proFeatures = useMemo(
    () => [
      {
        icon: Sparkles,
        title: "MatchScore™ Breakdown",
        desc: "Readiness, traction, sector fit, founder team ve deal structure bileşenlerini ayrı ayrı gör.",
      },
      {
        icon: Shield,
        title: "Detaylı Risk Analizi",
        desc: "Legal/IP, execution ve readiness risklerini daha derin değerlendir.",
      },
      {
        icon: Brain,
        title: "Karar Destek Katmanı",
        desc: "Why matched, karar özeti, koşullu ilerleme ve deal-breaker sinyallerini aç.",
      },
      {
        icon: Target,
        title: "Premium Match Görünürlüğü",
        desc: "Free katmanda görünmeyen daha derin eşleşme verisi ve açıklama katmanını aç.",
      },
      {
        icon: FileSearch,
        title: "Investor DD Lens",
        desc: "Startup’ları sadece listelemek değil, yatırım inceleme bakışıyla ayıklamak için.",
      },
      {
        icon: Rocket,
        title: "Early Access Investor Tools",
        desc: "Yeni investor araçlarına, premium modüllere ve erken erişim sürümlerine öncelikli giriş.",
      },
    ],
    []
  );

  const comparisonFree = [
    "Temel Top Matches görünürlüğü",
    "Sınırlı MatchScore™ erişimi",
    "Breakdown alanları kilitli",
    "Risk ve karar destek katmanı sınırlı",
    "Premium investor araçları kapalı",
  ];

  const comparisonPro = [
    "MatchScore™ breakdown tam görünür",
    "Detaylı risk analizi açılır",
    "Karar destek notları ve why-matched katmanı görünür",
    "Premium investor araçları aktif olur",
    "Yeni araçlara early access önceliği gelir",
  ];

  const faqs = [
    {
      q: "Şu an ödeme alınıyor mu?",
      a: "Bu sayfa Early Access başvuru akışıdır. Ödeme entegrasyonu tam açılana kadar erişim talep → admin onay modeliyle ilerler.",
    },
    {
      q: "Başvurum ne kadar sürede değerlendirilir?",
      a: "Genelde kısa sürede. Amaç investor tarafında kaliteyi ve kontrollü erişimi korumaktır.",
    },
    {
      q: "Başvuru sonrası ne oluyor?",
      a: "Talebin pro_requests tablosuna pending olarak düşer. İnceleme sonrası hesabına Pro erişim açılır.",
    },
    {
      q: "Bu paket neden ayrı?",
      a: "Investor tarafındaki premium değer; ödeme sayfası değil, karar kalitesi, risk görünürlüğü ve premium analiz katmanıdır.",
    },
  ];

  const requestInvestorPro = async () => {
    setErr(null);
    setLoading(true);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const userId = sess?.session?.user?.id;

      if (!userId) {
        navigate(
          `/investor/login?next=${encodeURIComponent("/investor/billing/checkout")}`
        );
        return;
      }

      const { data: existing, error: exErr } = await supabase
        .from("pro_requests")
        .select("id,status,plan,created_at")
        .eq("user_id", userId)
        .eq("plan", plan)
        .eq("status", "pending")
        .limit(1);

      if (exErr) throw exErr;

      if (existing && existing.length > 0) {
        navigate("/dashboard/investor", { replace: true });
        return;
      }

      const { error } = await supabase.from("pro_requests").insert({
        user_id: userId,
        plan,
        status: "pending",
        note: "checkout: investor early-access pro request",
      });

      if (error) throw error;

      navigate("/dashboard/investor", { replace: true });
    } catch (e: any) {
      setErr(e?.message || "Talep gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08101f] text-white relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute top-[35%] -left-40 w-[520px] h-[520px] rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute -bottom-40 right-0 w-[760px] h-[760px] rounded-full bg-yellow-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8 md:py-10">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5">
              <Crown className="h-4 w-4 text-yellow-400" />
              <span className="text-sm text-white/90">ScaleVestX Investor Pro</span>
            </div>
            <div className="hidden md:block text-xs text-white/50">
              Premium investor intelligence • Early access • Admin approval
            </div>
          </div>

          <Link
            to="/dashboard/investor"
            className="text-sm text-white/70 hover:text-white transition"
          >
            Dashboard’a dön
          </Link>
        </div>

        <div className="mt-10 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/20 text-cyan-200 text-sm">
              <Sparkles className="h-4 w-4" />
              Investor Pro • Early Access
            </div>

            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-tight">
              Daha güçlü yatırım kararları için{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-yellow-300 bg-clip-text text-transparent">
                premium investor katmanı
              </span>
            </h1>

            <p className="mt-5 text-white/70 text-base md:text-lg leading-8 max-w-3xl">
              Investor Pro; sadece daha fazla veri değil, daha doğru karar için
              tasarlanmış derin bir analiz katmanı açar. MatchScore™ breakdown,
              detaylı risk görünürlüğü ve karar destek notları ile girişimleri
              daha hızlı, daha net ve daha profesyonel değerlendirmeni sağlar.
            </p>

            <div className="mt-8 grid sm:grid-cols-2 gap-3 max-w-3xl">
              {[
                "MatchScore™ breakdown tam görünür",
                "Risk ve deal-breaker analizi açılır",
                "Why matched + karar destek katmanı gelir",
                "Premium investor araçlarına early access verilir",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 text-sm text-white/85"
                >
                  <CheckCircle2 className="h-4 w-4 text-yellow-400 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 grid sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/50 mb-2">Core Value</div>
                <div className="text-lg font-semibold">Decision Clarity</div>
                <div className="text-sm text-white/60 mt-1">
                  Daha az gürültü, daha net karar.
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/50 mb-2">Access Model</div>
                <div className="text-lg font-semibold">Early Access</div>
                <div className="text-sm text-white/60 mt-1">
                  Başvuru + inceleme + erişim açılışı.
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/50 mb-2">Admin Flow</div>
                <div className="text-lg font-semibold">Pending Review</div>
                <div className="text-sm text-white/60 mt-1">
                  Talep admin incelemesine düşer.
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-3 text-sm text-white/60">
              <Shield className="h-4 w-4" />
              <span>
                Güvenli erişim akışı: Investor Pro talepleri kontrollü açılır ve
                admin onayına düşer.
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[28px] border border-white/10 bg-gradient-to-br from-white/6 to-white/4 backdrop-blur-xl p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-white/55">Plan</div>
                  <div className="text-2xl font-semibold mt-1">
                    Investor Pro Early Access
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-yellow-500/15 border border-yellow-500/20 text-yellow-200 text-xs">
                  <Lock className="h-3.5 w-3.5" />
                  Ödeme yakında
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-yellow-500/20 bg-gradient-to-br from-cyan-600/15 via-blue-600/10 to-yellow-600/15 p-5">
                <div className="flex items-end justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-4xl font-semibold">₺5,000</div>
                    <div className="text-white/60 text-sm mt-1">/aylık</div>
                  </div>

                  <div className="px-3 py-1.5 rounded-full bg-yellow-500 text-[#101828] text-xs font-bold">
                    İlk Ay %50 İndirim
                  </div>
                </div>

                <div className="mt-4 text-sm text-white/70 leading-7">
                  Şimdilik erişim doğrudan ödeme ile değil,{" "}
                  <span className="text-white font-medium">erken erişim başvurusu</span>{" "}
                  üzerinden açılır. Talep gönder → admin inceler → uygun ise Pro aktif olur.
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {[
                  "Pending request admin paneline düşer",
                  "Mevcut investor dashboard akışını bozmaz",
                  "Onay sonrası gerçek Pro erişimi açılır",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-sm text-white/80"
                  >
                    <CheckCircle2 className="h-4 w-4 text-cyan-300 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {err && (
                <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {err}
                </div>
              )}

              <button
                type="button"
                onClick={requestInvestorPro}
                disabled={loading}
                className={cx(
                  "mt-6 w-full rounded-2xl py-4 px-5 font-extrabold text-white transition flex items-center justify-center gap-2",
                  "bg-gradient-to-r from-cyan-600 via-blue-600 to-yellow-500 hover:opacity-95",
                  "shadow-[0_12px_30px_rgba(14,165,233,0.18)]",
                  loading && "opacity-60 cursor-not-allowed"
                )}
              >
                {loading ? "Talep gönderiliyor..." : "Investor Pro Erişimi Talep Et"}
                <ArrowRight className="h-5 w-5" />
              </button>

              <div className="mt-4 text-xs text-white/50 text-center leading-6">
                Talep göndererek investor early access kuyruğuna girersin.
                İnceleme sonrası hesabına premium erişim açılır.
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold">Investor Pro ile açılanlar</h2>
              <p className="text-white/60 mt-2">
                Yatırım kararını hızlandıran, açıklayan ve derinleştiren premium katman.
              </p>
            </div>
          </div>

          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {proFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 hover:bg-white/[0.07] transition"
                >
                  <div className="h-11 w-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5 text-yellow-300" />
                  </div>
                  <div className="font-semibold text-white">{feature.title}</div>
                  <div className="text-sm text-white/60 mt-2 leading-7">
                    {feature.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-14 rounded-[28px] border border-white/10 bg-white/5 overflow-hidden">
          <div className="p-6 border-b border-white/10">
            <h3 className="text-2xl font-semibold">Free vs Investor Pro</h3>
            <p className="text-white/60 mt-2">
              Fark kozmetik değil; doğrudan karar kalitesini etkileyen katmanlarda.
            </p>
          </div>

          <div className="grid md:grid-cols-2">
            <div className="p-6 border-b md:border-b-0 md:border-r border-white/10">
              <div className="inline-flex items-center gap-2 text-sm text-white/60">
                <XCircle className="h-4 w-4 text-white/40" />
                Free
              </div>
              <div className="text-xl font-semibold mt-2">Temel investor erişimi</div>

              <ul className="mt-5 space-y-3 text-sm text-white/70">
                {comparisonFree.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-white/30 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6">
              <div className="inline-flex items-center gap-2 text-sm text-yellow-200">
                <BadgeCheck className="h-4 w-4 text-yellow-300" />
                Investor Pro
              </div>
              <div className="text-xl font-semibold mt-2">Premium karar katmanı</div>

              <ul className="mt-5 space-y-3 text-sm text-white/85">
                {comparisonPro.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-yellow-300 mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1 rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="text-xl font-semibold">Sık sorulanlar</div>
            <p className="text-white/60 text-sm mt-3 leading-7">
              Investor Pro şu aşamada kontrollü şekilde açılır. Amaç, premium
              investor özelliklerini stabil ve kaliteli bir akışla sunmak.
            </p>
          </div>

          <div className="lg:col-span-2 grid gap-4">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <div className="font-semibold">{item.q}</div>
                <div className="text-sm text-white/60 mt-2 leading-7">
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 rounded-[28px] border border-white/10 bg-gradient-to-r from-cyan-600/15 via-blue-600/15 to-yellow-600/15 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div>
            <div className="text-2xl font-semibold">
              Investor Pro = daha hızlı ve daha sağlam yatırım filtresi
            </div>
            <div className="text-white/60 text-sm mt-2 leading-7">
              Premium investor katmanını açmak için başvurunu gönder. Uygun
              bulunduğunda hesabına erişim açılır.
            </div>
          </div>

          <button
            type="button"
            onClick={requestInvestorPro}
            disabled={loading}
            className={cx(
              "rounded-2xl px-6 py-3.5 font-extrabold text-white transition flex items-center gap-2",
              "bg-gradient-to-r from-cyan-600 via-blue-600 to-yellow-500 hover:opacity-95",
              loading && "opacity-60 cursor-not-allowed"
            )}
          >
            {loading ? "Talep gönderiliyor..." : "Investor Pro Erişimi Talep Et"}
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-8 text-center text-xs text-white/45">
          Early Access • Investor route • Pending admin review
        </div>
      </div>
    </div>
  );
}