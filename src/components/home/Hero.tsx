import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

// -------- tiny UI primitives (NO ./ui dependency) --------
function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function ButtonLink({
  to,
  className = "",
  size = "md",
  variant = "default",
  children,
}: {
  to: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "outline";
  children: React.ReactNode;
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  const sizes =
    size === "lg"
      ? "h-12 px-6 text-base"
      : size === "sm"
      ? "h-9 px-3 text-sm"
      : "h-10 px-4 text-sm";

  const styles =
    variant === "outline"
      ? "bg-white/50 backdrop-blur border border-slate-300 text-slate-800 hover:border-violet-700 hover:text-violet-700 hover:bg-white/70"
      : "bg-gradient-to-r from-violet-700 to-fuchsia-700 hover:from-violet-800 hover:to-fuchsia-800 text-white shadow-lg shadow-violet-500/30";

  return (
    <Link to={to} className={cn(base, sizes, styles, className)}>
      {children}
    </Link>
  );
}

function ImageWithFallback({
  src,
  alt,
  className = "",
  fallbackSrc = "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=80",
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}) {
  const [imgSrc, setImgSrc] = React.useState(src);

  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setImgSrc(fallbackSrc)}
    />
  );
}
// --------------------------------------------------------

export function Hero() {
  const { t } = useTranslation("common");

  const stats = [
    {
      valueKey: "home.hero.stats.1.value",
      labelKey: "home.hero.stats.1.label",
      defaultValue: "2025",
      defaultLabel: "Kuruluş Yılı",
      gradient: "from-violet-700 to-fuchsia-700",
    },
    {
      valueKey: "home.hero.stats.2.value",
      labelKey: "home.hero.stats.2.label",
      defaultValue: "Private Beta",
      defaultLabel: "Platform Durumu",
      gradient: "from-fuchsia-700 to-pink-700",
    },
    {
      valueKey: "home.hero.stats.3.value",
      labelKey: "home.hero.stats.3.label",
      defaultValue: "Pilot Onboarding",
      defaultLabel: "Kullanıcı Alımı",
      gradient: "from-emerald-700 to-cyan-700",
    },
    {
      valueKey: "home.hero.stats.4.value",
      labelKey: "home.hero.stats.4.label",
      defaultValue: "AI Matching v1",
      defaultLabel: "Ürün Aşaması",
      gradient: "from-indigo-700 to-violet-700",
    },
  ] as const;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-violet-50 via-fuchsia-50 to-pink-50 py-20 sm:py-32">
      {/* Animated Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-400/20 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-400/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
        <div
          className="absolute top-1/2 left-1/2 w-96 h-96 bg-pink-400/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "2s" }}
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur border border-violet-500/20">
              <Sparkles className="h-4 w-4 text-violet-700" />
              <span className="text-sm bg-gradient-to-r from-violet-700 to-fuchsia-700 bg-clip-text text-transparent font-semibold">
                {t("home.hero.badge", { defaultValue: "Yapay Zeka Destekli Eşleştirme" })}
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-slate-900">
                {t("home.hero.titlePrefix", { defaultValue: "Girişimciler ile Yatırımcıları" })}{" "}
                <span className="bg-gradient-to-r from-violet-700 via-fuchsia-700 to-pink-700 bg-clip-text text-transparent">
                  {t("home.hero.titleEmphasis", { defaultValue: "AI Destekli Buluşturan" })}
                </span>{" "}
                {t("home.hero.titleSuffix", { defaultValue: "Platform" })}
              </h1>

              <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
                {t("home.hero.subtitle", {
                  defaultValue:
                    "ScaleVestX, yapay zeka teknolojisi ile girişimcileri doğru yatırımcılarla, yatırımcıları ise potansiyeli yüksek girişimlerle eşleştiren yenilikçi bir platformdur. Büyüme yolculuğunuza bugün başlayın.",
                })}
              </p>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-col sm:flex-row gap-4">
              <ButtonLink to="/register" size="lg" className="gap-2">
                <span>{t("home.hero.ctaPrimary", { defaultValue: "Hemen Başlayın" })}</span>
                <ArrowRight className="h-4 w-4 flex-shrink-0" />
              </ButtonLink>

              <ButtonLink to="/about" size="lg" variant="outline" className="border-2">
                <span>{t("home.hero.ctaSecondary", { defaultValue: "Platformu Keşfedin" })}</span>
              </ButtonLink>
            </div>

            {/* Role shortcuts */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <ButtonLink
                to="/login?type=entrepreneur"
                size="sm"
                variant="outline"
                className="w-full gap-2 border-2 border-emerald-600/40 text-emerald-800 hover:border-emerald-600 hover:text-emerald-900"
              >
                <span className="whitespace-nowrap">
                  {t("home.hero.roleEntrepreneur", { defaultValue: "Girişimci Olarak Devam Et" })}
                </span>
                <ArrowRight className="h-3 w-3 flex-shrink-0" />
              </ButtonLink>

              <ButtonLink
                to="/investor-login"
                size="sm"
                variant="outline"
                className="w-full gap-2 border-2 border-emerald-600/40 text-emerald-800 hover:border-emerald-600 hover:text-emerald-900"
              >
                <span className="whitespace-nowrap">
                  {t("home.hero.roleInvestor", { defaultValue: "Yatırımcı Olarak Devam Et" })}
                </span>
                <ArrowRight className="h-3 w-3 flex-shrink-0" />
              </ButtonLink>
            </div>

            {/* ✅ Stats (compact, aligned, demo-friendly) */}
            <div className="pt-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                {stats.map((s, idx) => (
                  <div
                    key={idx}
                    className="text-center rounded-2xl bg-white/40 backdrop-blur border border-white/60 px-3 py-3 shadow-sm"
                  >
                    <div
                      className={cn(
                        "mx-auto font-semibold bg-gradient-to-r bg-clip-text text-transparent",
                        "text-lg sm:text-xl leading-tight whitespace-nowrap",
                        s.gradient
                      )}
                      title={t(s.valueKey, { defaultValue: s.defaultValue })}
                    >
                      {t(s.valueKey, { defaultValue: s.defaultValue })}
                    </div>

                    <div className="mt-1 text-[11px] sm:text-xs text-slate-600 whitespace-nowrap">
                      {t(s.labelKey, { defaultValue: s.defaultLabel })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right visual */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-violet-500/20 via-fuchsia-500/20 to-pink-500/20 rounded-3xl blur-3xl" />
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-full opacity-20 blur-2xl animate-pulse" />
            <div
              className="absolute -bottom-4 -left-4 w-32 h-32 bg-gradient-to-br from-fuchsia-500 to-pink-500 rounded-full opacity-20 blur-2xl animate-pulse"
              style={{ animationDelay: "1s" }}
            />

            <ImageWithFallback
              src="https://images.unsplash.com/photo-1758599543152-a73184816eba?auto=format&fit=crop&w=1400&q=80"
              alt={t("home.hero.imageAlt", { defaultValue: "ScaleVestX - Girişimci ve Yatırımcı İşbirliği" })}
              className="relative rounded-3xl shadow-2xl w-full h-auto border-2 border-white/60"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
