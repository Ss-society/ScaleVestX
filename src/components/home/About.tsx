import React from "react";
import { Target, Users, TrendingUp, Award, Zap, Shield } from "lucide-react";
import { useTranslation } from "react-i18next";

type StatItem = {
  labelKey: string;
  value: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

type ValueItem = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  titleKey: string;
  descKey: string;
};

const stats: StatItem[] = [
  { labelKey: "home.about.stats.founders", value: "Private Beta", icon: Users },
  { labelKey: "home.about.stats.investors", value: "Invite-only", icon: TrendingUp },
  { labelKey: "home.about.stats.funding", value: "Pipeline", icon: Award },
  { labelKey: "home.about.stats.success", value: "XAI v1", icon: Target },
];

const values: ValueItem[] = [
  {
    icon: Target,
    titleKey: "home.about.values.match.title",
    descKey: "home.about.values.match.desc",
  },
  {
    icon: Shield,
    titleKey: "home.about.values.trust.title",
    descKey: "home.about.values.trust.desc",
  },
  {
    icon: Zap,
    titleKey: "home.about.values.speed.title",
    descKey: "home.about.values.speed.desc",
  },
  {
    icon: Users,
    titleKey: "home.about.values.community.title",
    descKey: "home.about.values.community.desc",
  },
];

// ---------- tiny UI primitives ----------
function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        "transition-all hover:shadow-lg hover:-translate-y-0.5",
        className
      )}
    >
      {children}
    </div>
  );
}

function CardContent({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6", className)}>{children}</div>;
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
// --------------------------------------

export function About() {
  const { t } = useTranslation();

  return (
    <section id="about" className="py-20 sm:py-32 bg-slate-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-4 font-semibold tracking-tight text-slate-900">
            {t("home.about.headerTitle")}
          </h2>
          <p className="text-lg text-slate-600 leading-relaxed">
            {t("home.about.headerSubtitle")}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="text-center">
                <CardContent className="pt-8">
                  <Icon className="h-8 w-8 mx-auto mb-4 text-violet-700" />
                  <p className="text-3xl sm:text-4xl mb-2 font-semibold text-slate-900">
                    {stat.value}
                  </p>
                  <p className="text-sm text-slate-600">{t(stat.labelKey)}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Story Section */}
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
          <div className="space-y-6">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              {t("home.about.storyTitle")}
            </h3>

            <p className="text-slate-600 leading-relaxed">
              {t("home.about.storyP1")}
            </p>

            <p className="text-slate-600 leading-relaxed">
              {t("home.about.storyP2")}
            </p>

            <p className="text-slate-600 leading-relaxed">
              {t("home.about.storyP3")}
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-violet-500/10 via-fuchsia-500/10 to-pink-500/10 blur-2xl" />
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=80"
              alt={t("home.about.imageAlt")}
              className="relative rounded-3xl shadow-xl w-full h-auto border border-white"
            />
          </div>
        </div>

        {/* Mission & Vision */}
        <div className="grid md:grid-cols-2 gap-8 mb-20">
          <Card className="border-2 border-slate-200">
            <CardContent className="pt-8 space-y-4">
              <div className="h-12 w-12 rounded-xl bg-violet-100 flex items-center justify-center">
                <Target className="h-6 w-6 text-violet-700" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900">
                {t("home.about.missionTitle")}
              </h3>
              <p className="text-slate-600 leading-relaxed">
                {t("home.about.missionBody")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-slate-200">
            <CardContent className="pt-8 space-y-4">
              <div className="h-12 w-12 rounded-xl bg-violet-100 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-violet-700" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900">
                {t("home.about.visionTitle")}
              </h3>
              <p className="text-slate-600 leading-relaxed">
                {t("home.about.visionBody")}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Values */}
        <div>
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h3 className="text-2xl sm:text-3xl mb-4 font-semibold tracking-tight text-slate-900">
              {t("home.about.valuesTitle")}
            </h3>
            <p className="text-slate-600 leading-relaxed">
              {t("home.about.valuesSubtitle")}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => {
              const Icon = value.icon;
              return (
                <Card key={index}>
                  <CardContent className="pt-8 text-center">
                    <div className="h-12 w-12 rounded-xl bg-violet-100 flex items-center justify-center mx-auto mb-4">
                      <Icon className="h-6 w-6 text-violet-700" />
                    </div>
                    <h4 className="mb-2 font-semibold text-slate-900">
                      {t(value.titleKey)}
                    </h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {t(value.descKey)}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
