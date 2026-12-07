import React from "react";
import { UserPlus, Search, MessageSquare, Handshake } from "lucide-react";
import { useTranslation } from "react-i18next";

type StepItem = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  titleKey: string;
  descKey: string;
  step: string;
  gradient: string;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function HowItWorks() {
  const { t } = useTranslation();

  const steps: StepItem[] = [
    {
      icon: UserPlus,
      titleKey: "home.how.steps.1.title",
      descKey: "home.how.steps.1.desc",
      step: "01",
      gradient: "from-violet-500 to-fuchsia-500",
    },
    {
      icon: Search,
      titleKey: "home.how.steps.2.title",
      descKey: "home.how.steps.2.desc",
      step: "02",
      gradient: "from-fuchsia-500 to-pink-500",
    },
    {
      icon: MessageSquare,
      titleKey: "home.how.steps.3.title",
      descKey: "home.how.steps.3.desc",
      step: "03",
      gradient: "from-emerald-500 to-cyan-500",
    },
    {
      icon: Handshake,
      titleKey: "home.how.steps.4.title",
      descKey: "home.how.steps.4.desc",
      step: "04",
      gradient: "from-amber-500 to-orange-500",
    },
  ];

  return (
    <section id="nasil-calisir" className="py-20 sm:py-32 bg-slate-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl mb-4 font-semibold tracking-tight text-slate-900">
            {t("home.how.title")}
          </h2>
          <p className="text-lg text-slate-600">{t("home.how.subtitle")}</p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={index} className="relative">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative">
                    <div
                      className={cn(
                        "h-20 w-20 rounded-2xl bg-gradient-to-br flex items-center justify-center shadow-xl",
                        step.gradient,
                        "transition-transform hover:scale-110"
                      )}
                    >
                      <Icon className="h-10 w-10 text-white" />
                    </div>

                    <div
                      className={cn(
                        "absolute -top-2 -right-2 h-8 w-8 rounded-full flex items-center justify-center shadow-lg",
                        "bg-gradient-to-br",
                        step.gradient
                      )}
                    >
                      <span className="text-sm text-white font-semibold">
                        {step.step}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 max-w-xs">
                    <h3 className="text-xl font-semibold text-slate-900">
                      {t(step.titleKey)}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {t(step.descKey)}
                    </p>
                  </div>
                </div>

                {/* Connector Line */}
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "hidden lg:block absolute top-10 left-[60%] w-[80%] h-1 rounded-full opacity-30",
                      "bg-gradient-to-r",
                      step.gradient
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
