import React from "react";
import { Star, Award, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "../../lib/supabase";

type AdvisorPackage = "premium" | "professional" | "basic";

type AdvisorCardRow = {
  id: string;
  public_slug: string | null;
  display_name: string;
  title: string | null;
  years_experience_text: string | null;
  rating_avg: number;
  rating_count: number;
  hourly_rate: number | null;
  plan_code: "free" | "pro" | "premium";
  is_verified: boolean;
};

type ExpertiseRow = {
  advisor_profile_id: string;
  expertise_name: string;
  sort_order: number;
};

type AdvisorCard = {
  id: string;
  slug: string;
  name: string;
  title: string;
  experience: string;
  expertise: string;
  rating: number;
  reviews: number;
  hourlyRate: number;
  package: AdvisorPackage;
  avatar: string;
  verified: boolean;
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
        "transition-all hover:shadow-xl hover:-translate-y-0.5",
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
  return <div className={cn("p-6 pb-0", className)}>{children}</div>;
}

function CardTitle({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("font-semibold text-slate-900", className)}>{children}</div>;
}

function CardDescription({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("text-sm text-slate-600", className)}>{children}</div>;
}

function CardContent({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6 pt-4", className)}>{children}</div>;
}

function Badge({
  className = "",
  variant = "default",
  children,
}: {
  className?: string;
  variant?: "default" | "secondary";
  children: React.ReactNode;
}) {
  const base = "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold";
  const styles =
    variant === "secondary"
      ? "bg-slate-100 text-slate-700 border border-slate-200"
      : "bg-violet-700 text-white";
  return <span className={cn(base, styles, className)}>{children}</span>;
}

function Button({
  className = "",
  size = "md",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-violet-500/30 disabled:opacity-60 disabled:pointer-events-none";
  const sizes =
    size === "sm"
      ? "h-9 px-3 text-sm"
      : size === "lg"
      ? "h-12 px-6 text-base"
      : "h-10 px-4 text-sm";

  const styles = "bg-violet-700 text-white hover:bg-violet-800";
  return (
    <button className={cn(base, sizes, styles, className)} {...props}>
      {children}
    </button>
  );
}

function Avatar({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-800 border border-slate-200 overflow-hidden",
        className
      )}
    >
      {children}
    </div>
  );
}

function AvatarFallback({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("text-sm font-semibold", className)}>{children}</div>;
}
// --------------------------------------

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("");
}

function makeSlugFallback(name: string) {
  return name
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function Advisors() {
  const { t, i18n } = useTranslation();
  const [advisors, setAdvisors] = React.useState<AdvisorCard[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorText, setErrorText] = React.useState("");

  React.useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setErrorText("");

      const { data: profileRows, error: profileErr } = await supabase
        .from("advisor_profiles")
        .select(`
          id,
          public_slug,
          display_name,
          title,
          years_experience_text,
          rating_avg,
          rating_count,
          hourly_rate,
          plan_code,
          is_verified
        `)
        .eq("is_active", true)
        .eq("plan_code", "premium")
        .order("rating_avg", { ascending: false });

      if (profileErr) {
        if (alive) {
          setErrorText(profileErr.message || "Danışmanlar yüklenemedi.");
          setLoading(false);
        }
        return;
      }

      const rows = (profileRows || []) as AdvisorCardRow[];
      const profileIds = rows.map((r) => r.id);

      let expertiseMap = new Map<string, string[]>();

      if (profileIds.length > 0) {
        const { data: expertiseRows, error: expertiseErr } = await supabase
          .from("advisor_profile_expertise")
          .select("advisor_profile_id, expertise_name, sort_order")
          .in("advisor_profile_id", profileIds)
          .order("sort_order", { ascending: true });

        if (!expertiseErr && expertiseRows) {
          for (const row of expertiseRows as ExpertiseRow[]) {
            const list = expertiseMap.get(row.advisor_profile_id) || [];
            list.push(row.expertise_name);
            expertiseMap.set(row.advisor_profile_id, list);
          }
        }
      }

      const mapped: AdvisorCard[] = rows.map((advisor) => {
        const expertiseList = expertiseMap.get(advisor.id) || [];
        return {
          id: advisor.id,
          slug: advisor.public_slug || makeSlugFallback(advisor.display_name),
          name: advisor.display_name,
          title: advisor.title || "Danışman",
          experience: advisor.years_experience_text || "Deneyim bilgisi yok",
          expertise:
            expertiseList.slice(0, 2).join(", ") || "Uzmanlık bilgisi yakında",
          rating: Number(advisor.rating_avg || 0),
          reviews: advisor.rating_count || 0,
          hourlyRate: Number(advisor.hourly_rate || 0),
          package: advisor.plan_code === "premium" ? "premium" : "professional",
          avatar: initialsFromName(advisor.display_name),
          verified: advisor.is_verified,
        };
      });

      if (!alive) return;
      setAdvisors(mapped);
      setLoading(false);
    }

    load();

    return () => {
      alive = false;
    };
  }, []);

  const localized = React.useMemo(() => {
    if (i18n.language !== "en") return advisors;

    return advisors.map((a) => {
      const map: Record<string, Partial<AdvisorCard>> = {
        "mehmet-yilmaz": {
          title: "Finance Advisor",
          experience: "15+ yrs",
          expertise: "Financial Planning, Investment Strategy",
        },
      };

      return { ...a, ...(map[a.slug] || {}) };
    });
  }, [advisors, i18n.language]);

  return (
    <section id="danismanlar" className="py-24 bg-slate-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <Badge variant="secondary" className="mb-4">
            {t("home.advisors.badge")}
          </Badge>

          <h2 className="text-4xl mb-4 font-semibold tracking-tight text-slate-900">
            {t("home.advisors.title")}
          </h2>

          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {t("home.advisors.subtitle")}
          </p>
        </div>

        {loading ? (
          <div className="text-center text-slate-600 py-10">
            Danışmanlar yükleniyor...
          </div>
        ) : errorText ? (
          <div className="text-center text-rose-600 py-10">{errorText}</div>
        ) : localized.length === 0 ? (
          <div className="text-center text-slate-600 py-10">
            Henüz yayınlanmış danışman bulunmuyor.
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {localized.map((advisor) => {
                const isPremium = advisor.package === "premium";
                const isProfessional = advisor.package === "professional";

                return (
                  <Card
                    key={advisor.id}
                    className={cn(
                      "relative",
                      isPremium
                        ? "border-2 border-violet-700/20 shadow-lg"
                        : isProfessional
                        ? "border-violet-700/10"
                        : ""
                    )}
                  >
                    {isPremium && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="gap-1 bg-gradient-to-r from-violet-700 to-fuchsia-700">
                          <Award className="h-3 w-3" />
                          {t("home.advisors.premium")}
                        </Badge>
                      </div>
                    )}

                    <CardHeader>
                      <div className="flex items-start gap-4">
                        <Avatar
                          className={cn(
                            "h-16 w-16",
                            isPremium ? "ring-2 ring-violet-700/30" : ""
                          )}
                        >
                          <AvatarFallback
                            className={cn(
                              isPremium
                                ? "bg-violet-700 text-white h-full w-full flex items-center justify-center"
                                : ""
                            )}
                          >
                            {advisor.avatar}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <CardTitle className="text-lg mb-1">{advisor.name}</CardTitle>
                              <CardDescription>{advisor.title}</CardDescription>
                            </div>

                            {advisor.verified && (
                              <Badge variant="secondary" className="text-xs whitespace-nowrap">
                                {t("home.advisors.verified")}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-1 mt-2">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span className="text-sm text-slate-900 font-medium">
                              {advisor.rating.toFixed(1)}
                            </span>
                            <span className="text-sm text-slate-500">
                              ({advisor.reviews})
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-slate-500" />
                          <span className="text-slate-600">
                            {advisor.experience} {t("home.advisors.experienceSuffix")}
                          </span>
                        </div>

                        <div>
                          <p className="text-slate-500 mb-1">
                            {t("home.advisors.expertiseLabel")}
                          </p>
                          <p className="text-slate-800 leading-relaxed">
                            {advisor.expertise}
                          </p>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-200">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <div className="text-2xl font-semibold text-slate-900">
                              ₺{advisor.hourlyRate}
                            </div>
                            <div className="text-xs text-slate-500">
                              {t("home.advisors.perHour")}
                            </div>
                          </div>
                        </div>

                        <Link to={`/advisor/${advisor.slug}`} className="w-full block">
                          <Button className="w-full" size="sm">
                            {t("home.advisors.viewProfile")}
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="text-center">
              <Link to="/login?type=advisor">
                <button
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl px-6 h-12 font-semibold",
                    "text-white shadow-lg shadow-amber-500/30",
                    "bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-95"
                  )}
                >
                  <span>{t("home.advisors.becomeAdvisor")}</span>
                  <Award className="h-4 w-4 flex-shrink-0" />
                </button>
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}