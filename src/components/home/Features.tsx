import React from "react";
import { Brain, Target, Shield, Zap, Users, TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";

type FeatureItem = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  titleKey: string;
  descKey: string;
  gradient: string;
};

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
        "transition-all hover:shadow-2xl hover:-translate-y-2",
        className
      )}
    >
      {children}
    </div>
  );
}

function CardHeader({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6", className)}>{children}</div>;
}

function CardTitle({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h3 className={cn("text-lg font-semibold text-slate-900", className)}>
      {children}
    </h3>
  );
}

function CardDescription({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={cn("mt-2 text-sm text-slate-600 leading-relaxed", className)}>
      {children}
    </p>
  );
}
// --------------------------------------

export function Features() {
  const { t } = useTranslation();

  const features: FeatureItem[] = [
    {
      icon: Brain,
      titleKey: "home.features.items.ai.title",
      descKey: "home.features.items.ai.desc",
      gradient: "from-violet-500 to-fuchsia-500",
    },
    {
      icon: Target,
      titleKey: "home.features.items.targeted.title",
      descKey: "home.features.items.targeted.desc",
      gradient: "from-fuchsia-500 to-pink-500",
    },
    {
      icon: Shield,
      titleKey: "home.features.items.secure.title",
      descKey: "home.features.items.secure.desc",
      gradient: "from-emerald-500 to-cyan-500",
    },
    {
      icon: Zap,
      titleKey: "home.features.items.fast.title",
      descKey: "home.features.items.fast.desc",
      gradient: "from-amber-500 to-orange-500",
    },
    {
      icon: Users,
      titleKey: "home.features.items.network.title",
      descKey: "home.features.items.network.desc",
      gradient: "from-indigo-500 to-violet-500",
    },
    {
      icon: TrendingUp,
      titleKey: "home.features.items.insights.title",
      descKey: "home.features.items.insights.desc",
      gradient: "from-pink-500 to-rose-500",
    },
  ];

  return (
    <section id="ozellikler" className="py-20 sm:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl mb-4 font-semibold tracking-tight text-slate-900">
            {t("home.features.title")}
          </h2>
          <p className="text-lg text-slate-600">{t("home.features.subtitle")}</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <Card key={index} className="group">
                <CardHeader>
                  <div
                    className={cn(
                      "h-16 w-16 rounded-2xl bg-gradient-to-br flex items-center justify-center mb-4 shadow-lg",
                      feature.gradient,
                      "group-hover:scale-110 transition-transform"
                    )}
                  >
                    <Icon className="h-8 w-8 text-white" />
                  </div>

                  <CardTitle>{t(feature.titleKey)}</CardTitle>
                  <CardDescription>{t(feature.descKey)}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
