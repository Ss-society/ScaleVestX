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
  FileCheck,
  Users,
  BadgeCheck,
  Zap,
} from "lucide-react";
import { supabase } from "../lib/supabase";

// Basit class join
function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export default function BillingCheckoutPage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const plan = useMemo(
    () => new URLSearchParams(search).get("plan") || "pro_beta",
    [search]
  );

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // 👇 pro_requests tablosuna kayıt at (pending)
  // ✅ Senin tablo kolonlarına %100 uyumlu: user_id, plan, status, note
  const requestPro = async () => {
    setErr(null);
    setLoading(true);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const userId = sess?.session?.user?.id;

      if (!userId) {
        // login yoksa login’e yönlendir (isteğe göre register da olur)
        navigate(
          `/login?next=${encodeURIComponent("/billing/checkout?plan=" + plan)}`
        );
        return;
      }

      // ✅ (Önerilir) Aynı plan için zaten pending talep var mı kontrol et
      const { data: existing, error: exErr } = await supabase
        .from("pro_requests")
        .select("id,status,plan,created_at")
        .eq("user_id", userId)
        .eq("plan", plan)
        .eq("status", "pending")
        .limit(1);

      if (exErr) throw exErr;

      if (existing && existing.length > 0) {
        // Zaten talep var
        navigate("/dashboard/entrepreneur", { replace: true });
        return;
      }

      // ✅ pro_requests (pending) — tablo adı sende: pro_requests
      const { error } = await supabase.from("pro_requests").insert({
        user_id: userId,
        plan: plan, // ✅ plan_code değil
        status: "pending",
        note: "checkout: early-access pro request", // ✅ source yerine note
      });

      if (error) throw error;

      // Talep gönderildi ekranına / dashboard’a yönlendir
      navigate("/dashboard/entrepreneur", { replace: true });
    } catch (e: any) {
      setErr(e?.message || "Talep gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: BarChart3,
      title: "MatchScore™ Analizi",
      desc: "Yatırımcı uyumu, riskler, eksikler ve aksiyon listesi.",
    },
    {
      icon: FileCheck,
      title: "Data Room Sağlık Skoru",
      desc: "Pitch deck + finansal + legal + traction eksiklerini net gör.",
    },
    {
      icon: Users,
      title: "Sınırsız Yatırımcı Eşleşmesi",
      desc: "Kriterlere göre daha fazla yatırımcı ve daha hızlı görünürlük.",
    },
    {
      icon: Rocket,
      title: "Öncelikli Görünürlük",
      desc: "Listelerde öne çıkma + daha yüksek inceleme oranı.",
    },
    {
      icon: Zap,
      title: "AI Destekli Öneriler",
      desc: "Profil/pitch optimizasyonu ve haftalık iyileştirme önerileri.",
    },
    {
      icon: BadgeCheck,
      title: "Pro Rozeti & Güven",
      desc: "Yatırımcı tarafında daha güçlü güven sinyali.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0b1220] text-white relative overflow-hidden">
      {/* background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[900px] bg-blue-500/10 blur-3xl rounded-full" />
        <div className="absolute -bottom-60 right-1/3 w-[900px] h-[900px] bg-orange-500/10 blur-3xl rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
              <Crown className="h-4 w-4 text-orange-400" />
              <span className="text-sm text-white/90">ScaleVestX Pro</span>
            </div>
            <div className="hidden sm:block text-xs text-white/50">
              Investor-ready • Secure access • AI matching
            </div>
          </div>

          <Link
            to="/dashboard/entrepreneur"
            className="text-sm text-white/70 hover:text-white transition"
          >
            Dashboard’a dön
          </Link>
        </div>

        {/* Hero */}
        <div className="mt-10 grid lg:grid-cols-2 gap-8 items-start">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-200 text-sm">
              <Sparkles className="h-4 w-4" />
              Pro Beta • Early Access
            </div>

            <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight">
              Yatırımcıya hazır görün.{" "}
              <span className="text-orange-300">Hızlı güven</span> üret.
            </h1>

            <p className="mt-4 text-white/70 leading-relaxed">
              Pro; profilini, pitch’ini ve data room’unu yatırımcı beklentisine göre hizalar.
              Bu sayede <span className="text-white">inceleme oranı</span>,{" "}
              <span className="text-white">görünürlük</span> ve
              <span className="text-white"> güven sinyali</span> artar.
            </p>

            {/* Proof bullets */}
            <div className="mt-6 grid sm:grid-cols-2 gap-3">
              {[
                "Data Room eksikleri otomatik görünür",
                "MatchScore™ ile yatırımcı uyumu netleşir",
                "Pro rozet + öncelikli görünürlük",
                "Sınırsız eşleşme / filtre",
              ].map((t) => (
                <div
                  key={t}
                  className="flex items-center gap-2 text-sm text-white/80"
                >
                  <CheckCircle2 className="h-4 w-4 text-orange-400" />
                  <span>{t}</span>
                </div>
              ))}
            </div>

            {/* Trust strip */}
            <div className="mt-8 flex items-center gap-3 text-sm text-white/60">
              <Shield className="h-4 w-4" />
              <span>
                Güvenli altyapı: ödeme sistemi PayTR/iyzico entegrasyonuna hazır
              </span>
            </div>
          </div>

          {/* Pricing card */}
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 shadow-2xl shadow-black/30">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-white/60">Plan</div>
                <div className="text-xl font-semibold">Pro Beta (Early Access)</div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/20 text-orange-200 text-xs">
                <Lock className="h-3.5 w-3.5" />
                Ödeme yakında
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-gradient-to-br from-blue-600/20 to-orange-600/20 border border-white/10 p-5">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-semibold">₺2,500</div>
                  <div className="text-white/60 text-sm">/aylık (yakında)</div>
                </div>
                <div className="px-3 py-1.5 rounded-full bg-orange-500 text-white text-xs font-semibold">
                  İlk Ay %50 İndirim
                </div>
              </div>

              <div className="mt-4 text-sm text-white/70">
                Şimdilik Pro erişimi “Early Access” olarak açılır. Talep gönder → kısa onay → Pro aktif.
              </div>
            </div>

            {err && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {err}
              </div>
            )}

            <button
              type="button"
              onClick={requestPro}
              disabled={loading}
              className={cx(
                "mt-5 w-full rounded-xl py-4 font-extrabold text-white transition flex items-center justify-center gap-2",
                "bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-95",
                loading && "opacity-60 cursor-not-allowed"
              )}
            >
              {loading ? "Talep gönderiliyor..." : "Pro Erişimi Talep Et"}
              <ArrowRight className="h-5 w-5" />
            </button>

            <div className="mt-4 text-xs text-white/50 text-center">
              Talep göndererek <span className="text-white/70">erken erişim</span> kuyruğuna girersin. İstersen daha sonra iptal edebilirsin.
            </div>
          </div>
        </div>

        {/* Feature grid */}
        <div className="mt-12">
          <div className="flex items-end justify-between gap-6">
            <div>
              <h2 className="text-2xl font-semibold">Pro ile açılanlar</h2>
              <p className="text-white/60 mt-1">
                Yatırımcı gözüyle bakıp eksikleri kapatan, net fayda üreten paket.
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
                    <Ico className="h-5 w-5 text-orange-300" />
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

        {/* Comparison */}
        <div className="mt-12 rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
          <div className="p-6 border-b border-white/10">
            <h3 className="text-xl font-semibold">Free vs Pro</h3>
            <p className="text-white/60 mt-1">
              Fark “kozmetik” değil; yatırımcı dönüşümünü etkileyen çekirdek özellikler.
            </p>
          </div>

          <div className="grid md:grid-cols-2">
            <div className="p-6 border-b md:border-b-0 md:border-r border-white/10">
              <div className="text-sm text-white/60">Free</div>
              <div className="text-lg font-semibold mt-1">Temel erişim</div>
              <ul className="mt-4 space-y-3 text-sm text-white/70">
                {[
                  "Sınırlı eşleşme ve filtre",
                  "Data Room: temel görünüm",
                  "MatchScore: kilitli",
                  "Raporlar: sınırlı",
                  "Öncelikli görünürlük yok",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-white/30" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6">
              <div className="text-sm text-orange-200">Pro</div>
              <div className="text-lg font-semibold mt-1">Investor-ready mod</div>
              <ul className="mt-4 space-y-3 text-sm text-white/80">
                {[
                  "MatchScore™: analiz + aksiyon listesi",
                  "Data Room Sağlık Skoru + eksik raporu",
                  "Sınırsız eşleşme / filtre",
                  "Detaylı metrik & performans raporları",
                  "Öncelikli görünürlük + Pro rozet",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-orange-400 mt-0.5" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-12 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1 rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="text-lg font-semibold">Sık sorulanlar</div>
            <p className="text-white/60 text-sm mt-2">
              Beta’da amaç: ödeme sistemi açılmadan önce Pro deneyimini kontrollü şekilde sunmak.
            </p>
          </div>

          <div className="lg:col-span-2 grid gap-4">
            {[
              {
                q: "Şu an ödeme alınmıyor mu?",
                a: "Bu ekran “Early Access” talep akışı. Ödeme altyapısı aktif olana kadar Pro erişimi onayla açılır.",
              },
              {
                q: "Pro talebim ne kadar sürede onaylanır?",
                a: "Genelde kısa sürede. Amaç kontenjanı kontrollü tutmak ve yatırımcı tarafı kalitesini korumak.",
              },
              {
                q: "Pro’dan vazgeçersem?",
                a: "Talebini iptal edebilirsin. Ödeme yokken zaten bir ücretlendirme gerçekleşmez.",
              },
              {
                q: "Güvenlik / gizlilik?",
                a: "Erişim kontrolleri ve temel güvenlik katmanları aktif. Data Room ve profil verileri rol bazlı korunur.",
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

        {/* Bottom CTA */}
        <div className="mt-12 rounded-2xl border border-white/10 bg-gradient-to-r from-blue-600/15 to-orange-600/15 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="text-xl font-semibold">
              Pro’ya geçiş = yatırımcıya “hazırım” sinyali
            </div>
            <div className="text-white/60 text-sm mt-1">
              Pro Beta kontenjanı sınırlı. Talep gönder, erken erişime gir.
            </div>
          </div>

          <button
            type="button"
            onClick={requestPro}
            disabled={loading}
            className={cx(
              "rounded-xl px-6 py-3 font-extrabold text-white transition flex items-center gap-2",
              "bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-95",
              loading && "opacity-60 cursor-not-allowed"
            )}
          >
            {loading ? "Talep gönderiliyor..." : "Pro Erişimi Talep Et"}
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
