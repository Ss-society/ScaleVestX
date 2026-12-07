import React from "react";
import { Check, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";

function formatPriceByLocale(price: string, locale: string) {
  if (!price || price.toLowerCase() === "özel" || price.toLowerCase() === "custom") {
    return price;
  }

  const num = Number(price);
  if (Number.isNaN(num)) return price;

  return new Intl.NumberFormat(locale).format(num);
}

function cn(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

function Badge({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
        className
      )}
    >
      {children}
    </span>
  );
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-white/10 bg-white/6 backdrop-blur-xl",
        "shadow-[0_18px_60px_rgba(0,0,0,0.35)]",
        className
      )}
    >
      {children}
    </div>
  );
}

function CardHeader({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("p-8 pb-6", className)}>{children}</div>;
}

function CardTitle({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("text-lg font-semibold text-slate-50", className)}>{children}</div>;
}

function CardDescription({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("text-sm text-slate-300", className)}>{children}</div>;
}

function CardContent({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("px-8 pb-8 pt-0", className)}>{children}</div>;
}

function UIButton({
  children,
  className = "",
  variant = "default",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline";
}) {
  const base =
    "w-full h-11 rounded-xl font-semibold transition focus:outline-none focus:ring-2 focus:ring-cyan-400/30";
  const v =
    variant === "default"
      ? "bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-[0_12px_30px_rgba(0,0,0,0.25)] hover:opacity-95"
      : "border border-white/14 bg-white/5 text-slate-100 hover:bg-white/10 hover:border-white/20";

  return (
    <button className={cn(base, v, className)} {...props}>
      {children}
    </button>
  );
}

type Audience = "entrepreneur" | "investor" | "advisor";
type Billing = "monthly" | "yearly";

type Plan = {
  nameKey: string;
  price: string;
  periodKey: string;
  descriptionKey: string;
  featureKeys: string[];
  ctaKey: string;
  popular?: boolean;
  discountKey?: string | null;
  ctaTo?: string;
};

export function PricingPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("tr") ? "tr-TR" : "en-US";

  const fullBleed = "relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen";
  const shell = "min-h-screen w-screen text-slate-100 bg-[#070A14] overflow-x-hidden";

  const ambient =
    "pointer-events-none absolute inset-0 -z-10 " +
    "[background:radial-gradient(900px_600px_at_10%_10%,rgba(56,189,248,0.22),transparent_60%)," +
    "radial-gradient(800px_560px_at_90%_20%,rgba(99,102,241,0.22),transparent_62%)," +
    "radial-gradient(760px_520px_at_50%_95%,rgba(14,165,233,0.10),transparent_60%)," +
    "linear-gradient(to_bottom,rgba(2,6,23,0.90),rgba(2,6,23,0.98))]";

  const container = "container mx-auto px-4 sm:px-6 lg:px-8";

  const segShell =
    "relative inline-flex items-center h-12 rounded-full p-1 " +
    "bg-white/[0.06] border border-white/[0.10] backdrop-blur-xl " +
    "shadow-[0_14px_50px_rgba(0,0,0,0.45)]";

  const segBtn =
    "relative z-10 h-10 flex-1 rounded-full px-6 text-sm font-semibold " +
    "text-slate-200 hover:text-white transition select-none";

  const segSlider =
    "absolute top-1 bottom-1 rounded-full bg-white/[0.14] " +
    "shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-transform duration-300";

  const toggleTrack =
    "relative inline-flex h-5 w-9 items-center rounded-full transition " +
    "bg-white/10 border border-white/15 shadow-sm " +
    "focus:outline-none focus:ring-2 focus:ring-cyan-400/30";

  const toggleThumb =
    "inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200";

  const savePill =
    "ml-2 rounded-md bg-cyan-400/15 text-cyan-200 border border-cyan-300/25 px-2 py-1 text-[11px] font-bold";

  const [audience, setAudience] = React.useState<Audience>("entrepreneur");
  const [billing, setBilling] = React.useState<Billing>("monthly");

  const isYearly = billing === "yearly";

  const plansEntrepreneurMonthly: Plan[] = [
    {
      nameKey: "pricing.entrepreneur.plans.starter.name",
      price: "0",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.entrepreneur.plans.starter.desc",
      featureKeys: [
        "pricing.features.e.matches5",
        "pricing.features.e.basicProfile",
        "pricing.features.e.communityAccess",
        "pricing.features.e.emailSupport",
      ],
      ctaKey: "pricing.cta.startFree",
      popular: false,
      ctaTo: "/register",
    },
    {
      nameKey: "pricing.entrepreneur.plans.growth.name",
      price: "2500",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.entrepreneur.plans.growth.desc",
      featureKeys: [
        "pricing.features.e.unlimitedMatches",
        "pricing.features.e.advancedProfile",
        "pricing.features.e.priorityMatching",
        "pricing.features.e.pitchDeckUpload",
        "pricing.features.e.videoCalls",
        "pricing.features.e.analytics",
        "pricing.features.e.prioritySupport",
      ],
      ctaKey: "pricing.cta.startNow",
      popular: true,
      ctaTo: "/register",
    },
    {
      nameKey: "pricing.entrepreneur.plans.enterprise.name",
      price: t("pricing.custom"),
      periodKey: "",
      descriptionKey: "pricing.entrepreneur.plans.enterprise.desc",
      featureKeys: [
        "pricing.features.e.allGrowth",
        "pricing.features.e.multiUser",
        "pricing.features.e.customMatching",
        "pricing.features.e.accountManager",
        "pricing.features.e.customIntegrations",
        "pricing.features.e.trainingConsulting",
        "pricing.features.e.sla",
      ],
      ctaKey: "pricing.cta.contact",
      popular: false,
      ctaTo: "/register",
    },
  ];

  const plansEntrepreneurYearly: Plan[] = [
    {
      ...plansEntrepreneurMonthly[0],
      periodKey: "pricing.period.year",
      discountKey: null,
    },
    {
      ...plansEntrepreneurMonthly[1],
      price: "25000",
      periodKey: "pricing.period.year",
      discountKey: "pricing.discount.twoMonthsFree",
    },
    {
      ...plansEntrepreneurMonthly[2],
      periodKey: "",
      discountKey: null,
    },
  ];

  const plansInvestorMonthly: Plan[] = [
    {
      nameKey: "pricing.investor.plans.discovery.name",
      price: "0",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.investor.plans.discovery.desc",
      featureKeys: [
        "pricing.features.i.startups10",
        "pricing.features.i.basicFiltering",
        "pricing.features.i.communityAccess",
        "pricing.features.i.emailSupport",
      ],
      ctaKey: "pricing.cta.startFree",
      popular: false,
      ctaTo: "/investor-login",
    },
    {
      nameKey: "pricing.investor.plans.pro.name",
      price: "4500",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.investor.plans.pro.desc",
      featureKeys: [
        "pricing.features.i.unlimitedAccess",
        "pricing.features.i.advancedSearch",
        "pricing.features.i.aiRecommendations",
        "pricing.features.i.startupAnalytics",
        "pricing.features.i.pitchAndFinancials",
        "pricing.features.i.portfolioTools",
        "pricing.features.i.videoCalls",
        "pricing.features.i.prioritySupport",
      ],
      ctaKey: "pricing.cta.startNow",
      popular: true,
      ctaTo: "/investor-login",
    },
    {
      nameKey: "pricing.investor.plans.fund.name",
      price: t("pricing.custom"),
      periodKey: "",
      descriptionKey: "pricing.investor.plans.fund.desc",
      featureKeys: [
        "pricing.features.i.allPro",
        "pricing.features.i.multiInvestor",
        "pricing.features.i.dealflow",
        "pricing.features.i.reports",
        "pricing.features.i.apiAccess",
        "pricing.features.i.accountManager",
        "pricing.features.i.dueDiligence",
        "pricing.features.i.sla",
      ],
      ctaKey: "pricing.cta.contact",
      popular: false,
      ctaTo: "/investor-login",
    },
  ];

  const plansInvestorYearly: Plan[] = [
    {
      ...plansInvestorMonthly[0],
      periodKey: "pricing.period.year",
      discountKey: null,
    },
    {
      ...plansInvestorMonthly[1],
      price: "45000",
      periodKey: "pricing.period.year",
      discountKey: "pricing.discount.twoMonthsFree",
    },
    {
      ...plansInvestorMonthly[2],
      periodKey: "",
      discountKey: null,
    },
  ];

  const plansAdvisorMonthly: Plan[] = [
    {
      nameKey: "pricing.advisor.plans.starter.name",
      price: "0",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.advisor.plans.starter.desc",
      featureKeys: [
        "pricing.features.a.basicDashboard",
        "pricing.features.a.clientTracking",
        "pricing.features.a.projectTracking",
        "pricing.features.a.basicMessaging",
        "pricing.features.a.basicProfile",
      ],
      ctaKey: "pricing.cta.startFree",
      popular: false,
      ctaTo: "/register?type=advisor",
    },
    {
      nameKey: "pricing.advisor.plans.expert.name",
      price: "2500",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.advisor.plans.expert.desc",
      featureKeys: [
        "pricing.features.a.allStarter",
        "pricing.features.a.advancedDashboard",
        "pricing.features.a.analytics",
        "pricing.features.a.unlimitedClients",
        "pricing.features.a.unlimitedProjects",
        "pricing.features.a.prioritySupport",
      ],
      ctaKey: "pricing.cta.startNow",
      popular: true,
      ctaTo: "/register?type=advisor",
    },
    {
      nameKey: "pricing.advisor.plans.spotlight.name",
      price: "11000",
      periodKey: "pricing.period.month",
      descriptionKey: "pricing.advisor.plans.spotlight.desc",
      featureKeys: [
        "pricing.features.a.allExpert",
        "pricing.features.a.homeListing",
        "pricing.features.a.featuredBadge",
        "pricing.features.a.priorityPlacement",
        "pricing.features.a.profileBoost",
        "pricing.features.a.premiumSupport",
      ],
      ctaKey: "pricing.cta.startNow",
      popular: false,
      ctaTo: "/register?type=advisor",
    },
  ];

  const plansAdvisorYearly: Plan[] = [
    {
      ...plansAdvisorMonthly[0],
      periodKey: "pricing.period.year",
      discountKey: null,
    },
    {
      ...plansAdvisorMonthly[1],
      price: "25000",
      periodKey: "pricing.period.year",
      discountKey: "pricing.discount.twoMonthsFree",
    },
    {
      ...plansAdvisorMonthly[2],
      price: "110000",
      periodKey: "pricing.period.year",
      discountKey: "pricing.discount.twoMonthsFree",
    },
  ];

  const plans: Plan[] =
    audience === "entrepreneur"
      ? isYearly
        ? plansEntrepreneurYearly
        : plansEntrepreneurMonthly
      : audience === "investor"
      ? isYearly
        ? plansInvestorYearly
        : plansInvestorMonthly
      : isYearly
      ? plansAdvisorYearly
      : plansAdvisorMonthly;

  const sliderStyle = (active: Audience) => {
    const width = "calc(33.3333% - 6px)";
    const translate =
      active === "entrepreneur"
        ? "translateX(0%)"
        : active === "investor"
        ? "translateX(100%)"
        : "translateX(200%)";

    return { width, transform: translate };
  };

  const BillingToggle = () => (
    <div className="flex items-center gap-2">
      <span className={cn("text-sm font-semibold", !isYearly ? "text-white" : "text-slate-300")}>
        {t("pricing.billing.monthly")}
      </span>

      <button
        type="button"
        aria-label="Billing toggle"
        onClick={() => setBilling(isYearly ? "monthly" : "yearly")}
        className={toggleTrack}
      >
        <span className={cn(toggleThumb, isYearly ? "translate-x-4" : "translate-x-1")} />
      </button>

      <span className={cn("text-sm font-semibold", isYearly ? "text-white" : "text-slate-300")}>
        {t("pricing.billing.yearly")}
      </span>

      <span className={savePill}>{t("pricing.save20")}</span>
    </div>
  );

  const PlanCard = ({ plan, audience }: { plan: Plan; audience: Audience }) => {
    const isPopularPlan = !!plan.popular;

    const defaultCtaTo =
      audience === "investor"
        ? "/investor-login"
        : audience === "advisor"
        ? "/register?type=advisor"
        : "/register";

    const ctaTo = plan.ctaTo ?? defaultCtaTo;

    const priceLabel =
      plan.price === t("pricing.custom")
        ? t("pricing.customPrice")
        : `${formatPriceByLocale(plan.price, locale)} ₺`;

    return (
      <Card
        className={cn(
          "relative",
          isPopularPlan
            ? "border-2 border-cyan-400/35 shadow-[0_24px_90px_rgba(56,189,248,0.18)]"
            : "hover:shadow-[0_22px_70px_rgba(0,0,0,0.38)] transition-shadow"
        )}
      >
        {isPopularPlan && (
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20">
            <Badge className="bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-lg border border-white/0 px-4 py-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {t("pricing.popular")}
            </Badge>
          </div>
        )}

        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>{t(plan.nameKey)}</CardTitle>
              <CardDescription>{t(plan.descriptionKey)}</CardDescription>
            </div>

            {isYearly && plan.discountKey ? (
              <Badge className="bg-white/12 text-slate-100 border border-white/14 shadow-sm">
                {t(plan.discountKey)}
              </Badge>
            ) : null}
          </div>

          <div className="pt-5">
            {plan.price === t("pricing.custom") ? (
              <div className="text-3xl text-slate-50 font-semibold">
                {t("pricing.customPrice")}
              </div>
            ) : (
              <div className="flex items-end gap-2">
                <span className="text-4xl text-slate-50 font-semibold tracking-tight">
                  {priceLabel}
                </span>
                {plan.periodKey ? (
                  <span className="text-slate-300 pb-1">/{t(plan.periodKey)}</span>
                ) : null}
              </div>
            )}
          </div>

          <div className="pt-4 flex flex-wrap gap-2">
            <Badge className="bg-white/8 border border-white/14 text-slate-100 font-medium">
              {isPopularPlan ? t("pricing.badge.priority") : t("pricing.badge.standard")}
            </Badge>
            <Badge className="bg-white/8 border border-white/14 text-slate-100 font-medium">
              {t("pricing.badge.secure")}
            </Badge>
            <Badge className="bg-white/8 border border-white/14 text-slate-100 font-medium">
              {t("pricing.badge.cancel")}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <Link to={ctaTo}>
            <UIButton variant={isPopularPlan ? "default" : "outline"}>
              {t(plan.ctaKey)}
            </UIButton>
          </Link>

          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/12 to-transparent" />

          <ul className="space-y-3">
            {plan.featureKeys.map((k, idx) => (
              <li key={idx} className="flex gap-3 text-sm text-slate-200">
                <Check className="h-5 w-5 text-cyan-300 flex-shrink-0" />
                <span className="leading-relaxed">{t(k)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className={`${shell} ${fullBleed}`}>
      <Helmet>
        <title>ScaleVestX Pricing | Intelligent Investment Platform</title>
        <meta
          name="description"
          content="Explore ScaleVestX pricing and unlock AI-driven investment decision intelligence, match scoring, and investor-startup alignment tools."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://scalevestx.com/pricing" />

        <meta property="og:title" content="ScaleVestX Pricing" />
        <meta
          property="og:description"
          content="Access the full power of AI-driven investment decision intelligence."
        />
        <meta property="og:url" content="https://scalevestx.com/pricing" />
        <meta property="og:type" content="website" />
      </Helmet>

      <div className="relative w-full">
        <div className={ambient} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/35 to-transparent -z-10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent -z-10" />

        <section className="py-20 sm:py-28">
          <div className={container}>
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <div className="flex justify-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/6 px-4 py-2 text-sm text-slate-200">
                  <Sparkles className="h-4 w-4 text-cyan-300" />
                  {t("pricing.badgeHeader")}
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-slate-50">
                {t("pricing.title")}
              </h1>

              <p className="text-lg text-slate-300">{t("pricing.subtitle")}</p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Badge className="bg-white/8 border border-white/14 text-slate-100 font-medium">
                  {t("pricing.pills.transparent")}
                </Badge>
                <Badge className="bg-white/8 border border-white/14 text-slate-100 font-medium">
                  {t("pricing.pills.secure")}
                </Badge>
                <Badge className="bg-white/8 border border-white/14 text-slate-100 font-medium">
                  {t("pricing.pills.xai")}
                </Badge>
              </div>
            </div>
          </div>
        </section>

        <section className="pb-20">
          <div className={container}>
            <div className="flex justify-center mb-10">
              <div className={cn("w-full max-w-2xl", segShell)}>
                <div className={segSlider} style={sliderStyle(audience)} />
                <button
                  type="button"
                  className={segBtn}
                  onClick={() => setAudience("entrepreneur")}
                >
                  {t("pricing.audience.entrepreneurs")}
                </button>
                <button
                  type="button"
                  className={segBtn}
                  onClick={() => setAudience("investor")}
                >
                  {t("pricing.audience.investors")}
                </button>
                <button
                  type="button"
                  className={segBtn}
                  onClick={() => setAudience("advisor")}
                >
                  {t("pricing.audience.advisors")}
                </button>
              </div>
            </div>

            <div className="flex justify-end mb-8">
              <BillingToggle />
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {plans.map((plan, index) => (
                <PlanCard key={index} plan={plan} audience={audience} />
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-white/3 border-t border-white/8">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
            <h2 className="text-3xl text-center mb-12 text-slate-50">
              {t("pricing.faq.title")}
            </h2>

            <div className="space-y-6">
              <Card className="bg-white/6 border border-white/10">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t("pricing.faq.q1.title")}</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {t("pricing.faq.q1.body")}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/6 border border-white/10">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t("pricing.faq.q2.title")}</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {t("pricing.faq.q2.body")}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white/6 border border-white/10">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">{t("pricing.faq.q3.title")}</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {t("pricing.faq.q3.body")}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}