import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Shield,
  Crown,
  Sparkles,
  Lock,
  ArrowRight,
  Rocket,
  BarChart3,
  Users,
  BadgeCheck,
  Zap,
  Star,
  Briefcase,
  TrendingUp,
} from "lucide-react";
import { supabase } from "../lib/supabase";

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

type AdvisorPlanCode = "free" | "pro" | "premium";

function normalizePlan(raw: string | null): AdvisorPlanCode {
  if (raw === "premium") return "premium";
  if (raw === "pro") return "pro";
  return "pro";
}

function getPlanMeta(plan: AdvisorPlanCode) {
  if (plan === "premium") {
    return {
      badge: "Vitrin Plan",
      title: "Premium / Vitrin",
      subtitle: "Maksimum görünürlük ve öne çıkarılmış profil deneyimi",
      price: "₺4,900",
      priceNote: "/aylık (yakında)",
      cta: "Premium Erişimi Talep Et",
      discount: "İlk Dönem Öncelikli Başvuru",
      heroTitle: "Daha görünür ol. Daha güçlü güven üret.",
      heroAccent: "Vitrin etkisi",
      heroText:
        "Premium plan; danışman profilini öne çıkarır, görünürlüğünü artırır ve platform içinde daha güçlü bir uzmanlık sinyali üretir.",
      compareName: "Premium",
      compareMode: "Vitrin görünürlüğü",
    };
  }

  return {
    badge: "Uzman Plan",
    title: "Pro / Uzman",
    subtitle: "Danışmanlık operasyonunu ve uzman profil gücünü yükselt",
    price: "₺2,500",
    priceNote: "/aylık (yakında)",
    cta: "Uzman Plan Talep Et",
    discount: "İlk Dönem Erken Erişim",
    heroTitle: "Uzmanlığını daha güçlü göster.",
    heroAccent: "Daha fazla görünürlük",
    heroText:
      "Uzman plan; danışman profilini, müşteri yönetimini ve görünürlük katmanını güçlendirir. Böylece daha profesyonel bir danışman yüzeyi sunarsın.",
    compareName: "Uzman",
    compareMode: "Gelişmiş danışman deneyimi",
  };
}

export default function AdvisorBillingPage() {
  const navigate = useNavigate();
  const { search } = useLocation();

  const plan = useMemo<AdvisorPlanCode>(() => {
    const raw = new URLSearchParams(search).get("plan");
    return normalizePlan(raw);
  }, [search]);

  const meta = useMemo(() => getPlanMeta(plan), [plan]);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const requestPlan = async () => {
    setErr(null);
    setLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const userId = session?.user?.id;

      if (!userId) {
        navigate(
          `/login?type=advisor&next=${encodeURIComponent(
            `/advisor/billing?plan=${plan}`
          )}`
        );
        return;
      }

      const { data: existing, error: existingError } = await supabase
        .from("advisor_plan_requests")
        .select("id,status,requested_plan_code,created_at")
        .eq("user_id", userId)
        .eq("requested_plan_code", plan)
        .eq("status", "pending")
        .limit(1);

      if (existingError) throw existingError;

      if (existing && existing.length > 0) {
        navigate("/dashboard/advisor", { replace: true });
        return;
      }

      const { error: insertError } = await supabase
        .from("advisor_plan_requests")
        .insert({
          user_id: userId,
          requested_plan_code: plan,
          status: "pending",
          note: `advisor billing early-access request: ${plan}`,
        });

      if (insertError) throw insertError;

      navigate("/dashboard/advisor", { replace: true });
    } catch (e: any) {
      setErr(e?.message || "Talep gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const features =
    plan === "premium"
      ? [
          {
            icon: TrendingUp,
            title: "Öne Çıkan Listeleme",
            desc: "Premium danışman profili olarak daha güçlü görünürlük kazan.",
          },
          {
            icon: Star,
            title: "Vitrin Rozeti",
            desc: "Profilinde daha güçlü güven ve kalite sinyali oluştur.",
          },
          {
            icon: Users,
            title: "Daha Güçlü Profil Sunumu",
            desc: "Uzmanlık alanlarını ve danışmanlık yüzeyini daha premium göster.",
          },
          {
            icon: Briefcase,
            title: "Premium Danışman Konumu",
            desc: "Platform içinde daha seçkin ve görünür bir konumlandırma elde et.",
          },
          {
            icon: BarChart3,
            title: "Gelişmiş Analitik Katmanı",
            desc: "Etki, görünürlük ve danışmanlık performansını daha detaylı izle.",
          },
          {
            icon: BadgeCheck,
            title: "Daha Güçlü Güven Sinyali",
            desc: "Müşteri tarafında ilk izlenimi ve profesyonel algıyı yükselt.",
          },
        ]
      : [
          {
            icon: BarChart3,
            title: "Gelişmiş Dashboard",
            desc: "Danışmanlık performansını ve proje etkisini daha net izle.",
          },
          {
            icon: Users,
            title: "Daha Güçlü Müşteri Yönetimi",
            desc: "Aktif müşteri ve proje akışını daha profesyonel yönet.",
          },
          {
            icon: Rocket,
            title: "Daha Fazla Görünürlük",
            desc: "Temel plana göre profilin daha güçlü bir konum alır.",
          },
          {
            icon: Zap,
            title: "Uzman Plan Katmanı",
            desc: "Danışman hesabını daha yetkin ve premiuma hazır hale getirir.",
          },
          {
            icon: Briefcase,
            title: "Profesyonel Profil Gücü",
            desc: "Uzmanlık alanlarını ve danışman yüzünü daha güçlü sun.",
          },
          {
            icon: BadgeCheck,
            title: "Güven & Rozet Etkisi",
            desc: "Daha güçlü bir danışman algısı ve profesyonel sinyal üret.",
          },
        ];

  const proofBullets =
    plan === "premium"
      ? [
          "Öne çıkan danışman listelemesi",
          "Premium vitrin görünürlüğü",
          "Daha güçlü profil güven sinyali",
          "Platform içinde seçkin konumlandırma",
        ]
      : [
          "Gelişmiş danışman dashboard’u",
          "Daha güçlü profil görünürlüğü",
          "Uzman plan erişim katmanı",
          "Premium’a hazır danışman altyapısı",
        ];

  return (
    <div className="min-h-screen bg-[#0b1220] text-white relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[900px] bg-indigo-500/10 blur-3xl rounded-full" />
        <div className="absolute -bottom-60 right-1/3 w-[900px] h-[900px] bg-purple-500/10 blur-3xl rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
              <Crown className="h-4 w-4 text-purple-400" />
              <span className="text-sm text-white/90">ScaleVestX Advisor</span>
            </div>
            <div className="hidden sm:block text-xs text-white/50">
              Advisor plans • Early access • Visibility layer
            </div>
          </div>

          <Link
            to="/dashboard/advisor"
            className="text-sm text-white/70 hover:text-white transition"
          >
            Dashboard’a dön
          </Link>
        </div>

        <div className="mt-10 grid lg:grid-cols-2 gap-8 items-start">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-sm">
              <Sparkles className="h-4 w-4" />
              Early Access • Advisor Billing
            </div>

            <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight">
              {meta.heroTitle}{" "}
              <span className="text-purple-300">{meta.heroAccent}</span>
            </h1>

            <p className="mt-4 text-white/70 leading-relaxed">
              {meta.heroText}
            </p>

            <div className="mt-6 grid sm:grid-cols-2 gap-3">
              {proofBullets.map((t) => (
                <div
                  key={t}
                  className="flex items-center gap-2 text-sm text-white/80"
                >
                  <CheckCircle2 className="h-4 w-4 text-purple-400" />
                  <span>{t}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-center gap-3 text-sm text-white/60">
              <Shield className="h-4 w-4" />
              <span>
                Ödeme sistemi henüz canlı değil. Şimdilik kontrollü erken erişim
                talep akışı çalışır.
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 shadow-2xl shadow-black/30">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-white/60">Plan</div>
                <div className="text-xl font-semibold">{meta.title}</div>
                <div className="text-sm text-white/50 mt-1">{meta.subtitle}</div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/15 border border-purple-500/20 text-purple-200 text-xs">
                <Lock className="h-3.5 w-3.5" />
                Ödeme yakında
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-white/10 p-5">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-semibold">{meta.price}</div>
                  <div className="text-white/60 text-sm">{meta.priceNote}</div>
                </div>
                <div className="px-3 py-1.5 rounded-full bg-purple-500 text-white text-xs font-semibold">
                  {meta.discount}
                </div>
              </div>

              <div className="mt-4 text-sm text-white/70">
                Şimdilik bu plan doğrudan satın alınmıyor. Talep gönderilir,
                erişim uygunluk durumuna göre açılır.
              </div>
            </div>

            {err && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {err}
              </div>
            )}

            <button
              type="button"
              onClick={requestPlan}
              disabled={loading}
              className={cx(
                "mt-5 w-full rounded-xl py-4 font-extrabold text-white transition flex items-center justify-center gap-2",
                "bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95",
                loading && "opacity-60 cursor-not-allowed"
              )}
            >
              {loading ? "Talep gönderiliyor..." : meta.cta}
              <ArrowRight className="h-5 w-5" />
            </button>

            <div className="mt-4 text-xs text-white/50 text-center">
              Talep gönderdiğinde erken erişim kuyruğuna girersin. Onaylandığında
              planın aktive edilir.
            </div>
          </div>
        </div>

        <div className="mt-12">
          <div className="flex items-end justify-between gap-6">
            <div>
              <h2 className="text-2xl font-semibold">
                {meta.compareName} plan ile açılanlar
              </h2>
              <p className="text-white/60 mt-1">
                Görünürlük, güven ve danışman profil gücünü artıran çekirdek
                katman.
              </p>
            </div>
          </div>

          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => {
              const Ico = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5"
                >
                  <div className="h-11 w-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                    <Ico className="h-5 w-5 text-purple-300" />
                  </div>
                  <div className="font-semibold">{f.title}</div>
                  <div className="text-sm text-white/60 mt-1 leading-relaxed">
                    {f.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
          <div className="p-6 border-b border-white/10">
            <h3 className="text-xl font-semibold">Free vs {meta.compareName}</h3>
            <p className="text-white/60 mt-1">
              Fark sadece kozmetik değil; danışman profil algısını ve görünürlüğü
              etkileyen çekirdek unsurlar.
            </p>
          </div>

          <div className="grid md:grid-cols-2">
            <div className="p-6 border-b md:border-b-0 md:border-r border-white/10">
              <div className="text-sm text-white/60">Free</div>
              <div className="text-lg font-semibold mt-1">Temel danışman erişimi</div>
              <ul className="mt-4 space-y-3 text-sm text-white/70">
                {[
                  "Temel profil görünürlüğü",
                  "Standart danışman yüzeyi",
                  "Sınırlı etki/analitik görünümü",
                  "Öne çıkarılmış vitrin yok",
                  "Temel plan seviyesi",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-white/30" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6">
              <div className="text-sm text-purple-200">{meta.compareName}</div>
              <div className="text-lg font-semibold mt-1">{meta.compareMode}</div>
              <ul className="mt-4 space-y-3 text-sm text-white/80">
                {plan === "premium"
                  ? [
                      "Öne çıkan profil görünürlüğü",
                      "Premium vitrin etkisi",
                      "Daha güçlü rozet ve güven sinyali",
                      "Gelişmiş analitik ve görünürlük katmanı",
                      "Platform içinde daha seçkin konum",
                    ].map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-purple-400 mt-0.5" />
                        <span>{t}</span>
                      </li>
                    ))
                  : [
                      "Daha güçlü danışman görünürlüğü",
                      "Uzman plan katmanı",
                      "Gelişmiş dashboard erişimi",
                      "Daha profesyonel profil algısı",
                      "Premium’a hazır uzman hesabı",
                    ].map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-purple-400 mt-0.5" />
                        <span>{t}</span>
                      </li>
                    ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1 rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="text-lg font-semibold">Sık sorulanlar</div>
            <p className="text-white/60 text-sm mt-2">
              Bu aşamada amaç, ödeme sistemi açılmadan önce advisor plan geçişini
              kontrollü şekilde yönetmek.
            </p>
          </div>

          <div className="lg:col-span-2 grid gap-4">
            {[
              {
                q: "Şu an doğrudan ödeme alınıyor mu?",
                a: "Hayır. Bu ekran bir early-access / plan talep akışı. Ödeme sistemi aktifleşene kadar erişim başvuru üzerinden yönetilir.",
              },
              {
                q: "Talep gönderince ne olur?",
                a: "İlgili plan için pending kayıt açılır. Uygunluk/onay sonrasında plan erişimi aktif hale getirilir.",
              },
              {
                q: "Planımı sonra değiştirebilir miyim?",
                a: "Evet. Bu yapı geçiş süreci için tasarlandı; ileride tam billing akışına bağlanabilir.",
              },
              {
                q: "Bu sayfa neden ayrı?",
                a: "Çünkü advisor tarafındaki plan yükseltme akışı, genel pricing ekranına dönmek yerine doğrudan kendi billing sayfasından ilerlemeli.",
              },
            ].map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <div className="font-semibold">{item.q}</div>
                <div className="text-sm text-white/60 mt-2 leading-relaxed">
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-white/10 bg-gradient-to-r from-indigo-600/15 to-purple-600/15 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="text-xl font-semibold">
              {meta.compareName} plan = daha güçlü danışman sinyali
            </div>
            <div className="text-white/60 text-sm mt-1">
              Talep gönder, erken erişim akışına gir ve advisor hesabını bir üst
              seviyeye taşı.
            </div>
          </div>

          <button
            type="button"
            onClick={requestPlan}
            disabled={loading}
            className={cx(
              "rounded-xl px-6 py-3 font-extrabold text-white transition flex items-center gap-2",
              "bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95",
              loading && "opacity-60 cursor-not-allowed"
            )}
          >
            {loading ? "Talep gönderiliyor..." : meta.cta}
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}