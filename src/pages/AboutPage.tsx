import { Card, CardContent } from "../components/ui/card";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { Target, Eye, Lightbulb, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const teamMembers = [
  {
    name: "Ömer Gültekin",
    roleKey: "about.team.members.omer.role",
    avatar: "ÖG",
    bio: "",
  },
  {
    name: "Anıl Kuş",
    roleKey: "about.team.members.anil.role",
    avatar: "AK",
    bio: "",
  },
  {
    name: "Yelda Uluğ",
    roleKey: "about.team.members.yelda.role",
    avatar: "YU",
    bio: "",
  },
];

export function AboutPage() {
  const { t } = useTranslation("common");

  // Card artık projede dark/glass default olduğu için,
  // bu sayfada light (beyaz) görünümü sayfa bazlı override ediyoruz.
  const lightCardClass = "bg-white text-slate-900 border border-slate-200/80 shadow-sm";

  const howWeWorkItems = [
    { title: t("about.how.items.1.title"), desc: t("about.how.items.1.desc") },
    { title: t("about.how.items.2.title"), desc: t("about.how.items.2.desc") },
    { title: t("about.how.items.3.title"), desc: t("about.how.items.3.desc") },
    { title: t("about.how.items.4.title"), desc: t("about.how.items.4.desc") },
  ];

  // ✅ Stats: key yoksa bile düzgün göster (demo/pitch için kritik)
  const stats = [
    {
      valueKey: "about.stats.items.1.value",
      labelKey: "about.stats.items.1.label",
      defaultValue: "2026",
      defaultLabel: "Kuruluş Yılı",
      gradient: "from-blue-600 to-indigo-600",
    },
    {
      valueKey: "about.stats.items.2.value",
      labelKey: "about.stats.items.2.label",
      defaultValue: "Private Beta",
      defaultLabel: "Platform Durumu",
      gradient: "from-indigo-600 to-violet-600",
    },
    {
      valueKey: "about.stats.items.3.value",
      labelKey: "about.stats.items.3.label",
      defaultValue: "Pilot Onboarding",
      defaultLabel: "Kullanıcı Alımı",
      gradient: "from-violet-600 to-fuchsia-600",
    },
    {
      valueKey: "about.stats.items.4.value",
      labelKey: "about.stats.items.4.label",
      defaultValue: "AI Matching v1",
      defaultLabel: "Ürün Aşaması",
      gradient: "from-fuchsia-600 to-pink-600",
    },
  ] as const;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Helmet>
        <title>About ScaleVestX | Decision Intelligence Platform</title>
        <meta
          name="description"
          content="Learn about ScaleVestX — the explainable AI platform transforming fragmented startup and investor data into transparent investment decisions."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://scalevestx.com/about" />

        <meta property="og:title" content="About ScaleVestX" />
        <meta property="og:description" content="The explainable investment decision intelligence platform." />
        <meta property="og:url" content="https://scalevestx.com/about" />
        <meta property="og:type" content="website" />
      </Helmet>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-white to-slate-50 py-20 sm:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-slate-900">
              {t("about.hero.title", { defaultValue: "ScaleVestX Hakkında" })}
            </h1>
            <p className="text-lg text-slate-600">
              {t("about.hero.subtitle", { defaultValue: "Girişim ekosistemini AI ile dönüştürüyoruz" })}
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-20">
            <Card className={`${lightCardClass} border-2`}>
              <CardContent className="pt-6 space-y-4">
                <div className="h-12 w-12 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                  <Target className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-2xl font-semibold text-slate-900">
                  {t("about.mvv.mission.title", { defaultValue: "Misyonumuz" })}
                </h3>
                <p className="text-slate-700 leading-relaxed">
                  {t("about.mvv.mission.body", {
                    defaultValue:
                      "Girişimcileri doğru yatırımcılarla buluşturarak inovasyon ekosistemini güçlendirmek ve başarılı girişimlerin doğmasını sağlamak.",
                  })}
                </p>
              </CardContent>
            </Card>

            <Card className={`${lightCardClass} border-2`}>
              <CardContent className="pt-6 space-y-4">
                <div className="h-12 w-12 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                  <Eye className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-2xl font-semibold text-slate-900">
                  {t("about.mvv.vision.title", { defaultValue: "Vizyonumuz" })}
                </h3>
                <p className="text-slate-700 leading-relaxed">
                  {t("about.mvv.vision.body", {
                    defaultValue:
                      "Küresel yatırım ekosisteminde karar kalitesini merkeze alan yeni bir standart oluşturmak ve yatırım süreçlerini ölçülebilir, tutarlı ve ölçeklenebilir hale getiren referans bir altyapı olmak.",
                  })}
                </p>
              </CardContent>
            </Card>

            <Card className={`${lightCardClass} border-2`}>
              <CardContent className="pt-6 space-y-4">
                <div className="h-12 w-12 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                  <Lightbulb className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-2xl font-semibold text-slate-900">
                  {t("about.mvv.values.title", { defaultValue: "Değerlerimiz" })}
                </h3>
                <p className="text-slate-700 leading-relaxed">
                  {t("about.mvv.values.body", {
                    defaultValue: "Şeffaflık, güvenilirlik, inovasyon ve sürekli gelişim. Her girişimin değerli olduğuna inanıyoruz.",
                  })}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* How We Work */}
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
            <div className="order-2 lg:order-1">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1599592187465-6dc742367282?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdGFydHVwJTIwcGl0Y2glMjBwcmVzZW50YXRpb258ZW58MXx8fHwxNzYwMjUzMzIxfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                alt={t("about.how.imageAlt", { defaultValue: "ScaleVestX - Startup Pitch Presentation" })}
                className="rounded-2xl shadow-xl w-full h-auto"
              />
            </div>

            <div className="space-y-6 order-1 lg:order-2">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
                {t("about.how.title", { defaultValue: "Nasıl Çalışıyoruz?" })}
              </h2>

              <div className="space-y-4">
                {howWeWorkItems.map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="h-10 w-10 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 font-semibold">
                      {i + 1}
                    </div>
                    <div>
                      <h4 className="mb-2 font-semibold text-slate-900">{item.title}</h4>
                      <p className="text-sm text-slate-700 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 mb-6">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">
                {t("about.team.badge", { defaultValue: "Ekibimiz" })}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900 mb-4">
              {t("about.team.title", { defaultValue: "ScaleVestX Ekibi" })}
            </h2>
            <p className="text-lg text-slate-600">
              {t("about.team.subtitle", {
                defaultValue: "Deneyimli ve tutkulu ekibimiz, girişim ekosistemini dönüştürmek için çalışıyor",
              })}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {teamMembers.map((member, index) => (
              <Card key={index} className={`${lightCardClass} text-center hover:shadow-lg transition-shadow`}>
                <CardContent className="pt-8 space-y-4">
                  <Avatar className="h-24 w-24 mx-auto">
                    <AvatarFallback className="text-2xl font-semibold bg-slate-100 text-slate-900">
                      {member.avatar}
                    </AvatarFallback>
                  </Avatar>

                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 mb-1">{member.name}</h3>
                    <p className="text-sm font-medium text-blue-700 mb-2">{t(member.roleKey)}</p>

                    {member.bio ? (
                      <p className="text-sm text-slate-700">{member.bio}</p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        {t("about.team.comingSoon", { defaultValue: "Yakında" })}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ✅ Stats (fix: no more "+", compact like Hero) */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {stats.map((s, i) => (
              <div
                key={i}
                className="text-center rounded-2xl bg-white border border-slate-200/80 px-3 py-4 shadow-sm"
              >
                <div
                  className={cn(
                    "font-semibold bg-gradient-to-r bg-clip-text text-transparent",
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
      </section>
    </div>
  );
}
