import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Rocket,
  Brain,
  Users,
  Award,
  TrendingUp,
  Clock,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Code,
  BarChart3,
  Briefcase,
  Coffee,
  Target,
} from "lucide-react";

export function InternshipPage() {
  const lightCard = "bg-white text-slate-900 border border-slate-200/80 shadow-sm";
  const lightCardHover =
    "group hover:shadow-2xl transition-all duration-300 border-2 hover:border-emerald-500/20";

  const fullBleed = "-mx-4 sm:-mx-6 lg:-mx-8";

  const internshipPositions = [
    {
      title: "Software Engineering Intern",
      department: "Engineering",
      location: "İstanbul / Hybrid",
      duration: "12 Hafta",
      spots: "3 Pozisyon",
      gradient: "from-emerald-500 to-cyan-500",
      requirements: [
        "Bilgisayar Mühendisliği veya ilgili bölüm öğrencisi",
        "React, Node.js veya Python bilgisi",
        "Git ve version control deneyimi",
        "Problem çözme ve analitik düşünme yeteneği",
      ],
    },
    {
      title: "Product Management Intern",
      department: "Product",
      location: "İstanbul / Hybrid",
      duration: "12 Hafta",
      spots: "2 Pozisyon",
      gradient: "from-violet-500 to-fuchsia-500",
      requirements: [
        "İşletme, Endüstri Müh. veya ilgili bölüm öğrencisi",
        "Ürün yönetimi ve UX/UI ilgisi",
        "Veri analizi ve raporlama becerisi",
        "İletişim ve sunum yeteneği",
      ],
    },
    {
      title: "Data Science Intern",
      department: "AI/ML",
      location: "Remote",
      duration: "12 Hafta",
      spots: "2 Pozisyon",
      gradient: "from-indigo-500 to-purple-500",
      requirements: [
        "Bilgisayar Müh., İstatistik veya Matematik öğrencisi",
        "Python, pandas, scikit-learn bilgisi",
        "Makine öğrenimi temel bilgisi",
        "SQL ve veri analizi deneyimi",
      ],
    },
    {
      title: "UI/UX Design Intern",
      department: "Design",
      location: "İstanbul / Hybrid",
      duration: "12 Hafta",
      spots: "2 Pozisyon",
      gradient: "from-pink-500 to-rose-500",
      requirements: [
        "Grafik Tasarım, Endüstri Ürünleri Tasarımı öğrencisi",
        "Figma, Adobe XD deneyimi",
        "Portfolyo (online veya PDF)",
        "Kullanıcı odaklı tasarım anlayışı",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* Hero Section */}
      <section
        className={[
          "relative overflow-hidden bg-gradient-to-br from-emerald-600 via-cyan-600 to-blue-600 text-white py-24 sm:py-32",
          fullBleed,
        ].join(" ")}
      >
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
          <div className="absolute top-0 left-0 w-full h-full opacity-20">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse" />
            <div
              className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"
              style={{ animationDelay: "1s" }}
            />
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
              <GraduationCap className="h-4 w-4" />
              <span className="text-sm">Geleceğe Yatırım Yapın</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight">
              Staj Programı
            </h1>

            <p className="text-xl sm:text-2xl text-white/90 max-w-3xl mx-auto">
              ScaleVestX&apos;te staj yaparak fintech ve yapay zeka dünyasında profesyonel
              kariyerinize başlayın. Gerçek projeler, deneyimli mentorlar ve sınırsız
              öğrenme fırsatları sizi bekliyor.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <a href="#positions">
                <Button
                  size="lg"
                  className="!bg-white !text-emerald-700 hover:!bg-white/90 shadow-2xl gap-2"
                >
                  <span className="!text-emerald-700">Staj Pozisyonları</span>
                  <ArrowRight className="h-5 w-5 !text-emerald-700" />
                </Button>
              </a>

              <Link to="/internship-application">
                <Button
                  size="lg"
                  variant="outline"
                  className="!border-2 !border-white !text-white hover:!bg-white/10 hover:!text-white"
                >
                  <span className="!text-white">Hemen Başvur</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl sm:text-4xl bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent mb-2 font-semibold">
                12 Hafta
              </div>
              <div className="text-slate-600">Program Süresi</div>
            </div>
            <div className="text-center">
              <div className="text-4xl sm:text-4xl bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent mb-2 font-semibold">
                Hybrid 
              </div>
              <div className="text-slate-600">Çalışma Modeli</div>
            </div>
            <div className="text-center">
              <div className="text-2xl sm:text-4xl bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent mb-2 font-semibold">
                Full-Time Fırsatı
              </div>
              <div className="text-slate-600">Kariyer Yolu</div>
            </div>
            <div className="text-center">
              <div className="text-4xl sm:text-4xl bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent mb-2 font-semibold">
                5+
              </div>
              <div className="text-slate-600">Mezun Stajyer</div>
            </div>
          </div>
        </div>
      </section>

      {/* Program Benefits */}
      <section className="py-20 sm:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20 mb-6">
              <Award className="h-4 w-4 text-emerald-600" />
              <span className="text-sm bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">
                Program Avantajları
              </span>
            </div>
            <h2 className="text-4xl sm:text-5xl mb-6 font-semibold tracking-tight text-slate-900">
              Stajyer Olarak Kazanacaklarınız
            </h2>
            <p className="text-lg text-slate-600">
              ScaleVestX staj programı, teorik bilginizi pratiğe dönüştürmeniz için ideal ortamı sağlar
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Rocket,
                title: "Gerçek Projeler",
                description:
                  "Üretim ortamında gerçek projelerde çalışın ve etkiyi hissedin",
                gradient: "from-emerald-500 to-cyan-500",
              },
              {
                icon: Brain,
                title: "Mentörlük",
                description: "Alanında uzman ekip liderlerinden birebir mentörlük alın",
                gradient: "from-violet-500 to-fuchsia-500",
              },
              {
                icon: Award,
                title: "Sertifika",
                description: "Program sonunda LinkedIn'e ekleyebileceğiniz resmi sertifika",
                gradient: "from-amber-500 to-orange-500",
              },
              {
                icon: Users,
                title: "Network",
                description: "Startup ekosisteminde değerli bağlantılar kurun",
                gradient: "from-pink-500 to-rose-500",
              },
              {
                icon: TrendingUp,
                title: "Kariyer Gelişimi",
                description: "Full-time pozisyonlara öncelikli geçiş fırsatı",
                gradient: "from-indigo-500 to-purple-500",
              },
              {
                icon: Coffee,
                title: "Esnek Çalışma",
                description: "Hybrid model ve esnek çalışma saatleri",
                gradient: "from-cyan-500 to-blue-500",
              },
            ].map((benefit, index) => (
              <Card key={index} className={`${lightCard} ${lightCardHover}`}>
                <CardContent className="p-6">
                  <div
                    className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${benefit.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}
                  >
                    <benefit.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-slate-600">{benefit.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Program Structure */}
      <section
        className={[
          "py-20 sm:py-32 bg-gradient-to-br from-emerald-50 via-cyan-50 to-blue-50",
          fullBleed,
        ].join(" ")}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="text-4xl sm:text-5xl mb-6 font-semibold tracking-tight text-slate-900">
              Program Yapısı
            </h2>
            <p className="text-lg text-slate-600">
              12 haftalık yolculuğunuzda neler yapacaksınız?
            </p>
          </div>

          <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-8">
            {[
              {
                week: "1-2 Hafta",
                title: "Oryantasyon",
                description:
                  "Ekip tanışması, teknoloji yığını öğrenimi, proje briefing",
                icon: Target,
              },
              {
                week: "3-8 Hafta",
                title: "Geliştirme",
                description:
                  "Aktif proje geliştirme, kod review, sprint toplantıları",
                icon: Code,
              },
              {
                week: "9-12 Hafta",
                title: "Sunum & Değerlendirme",
                description:
                  "Proje tamamlama, ekip sunumu, performans değerlendirmesi",
                icon: BarChart3,
              },
            ].map((phase, index) => (
              <Card
                key={index}
                className={`${lightCard} relative overflow-hidden border-2`}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 rounded-full blur-3xl" />
                <CardHeader>
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center mb-4">
                    <phase.icon className="h-6 w-6 text-white" />
                  </div>
                  <Badge variant="outline" className="w-fit mb-2">
                    {phase.week}
                  </Badge>
                  <CardTitle className="text-slate-900">{phase.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {phase.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section id="positions" className="py-20 sm:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="text-4xl sm:text-5xl mb-6 font-semibold tracking-tight text-slate-900">
              Açık Staj Pozisyonları
            </h2>
            <p className="text-lg text-slate-600">
              Size en uygun alanda staj yapma fırsatını yakalayın
            </p>
          </div>

          <div className="max-w-4xl mx-auto space-y-6">
            {internshipPositions.map((position, index) => (
              <Card key={index} className={`${lightCard} ${lightCardHover}`}>
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="flex-1">
                      <div className="flex items-start gap-4 mb-4">
                        <div
                          className={`h-12 w-12 rounded-xl bg-gradient-to-br ${position.gradient} flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform`}
                        >
                          <Briefcase className="h-6 w-6 text-white" />
                        </div>

                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-slate-900 mb-2">
                            {position.title}
                          </h3>

                          <div className="flex flex-wrap gap-2 mb-4">
                            <Badge variant="outline" className="gap-1">
                              <Briefcase className="h-3 w-3" />
                              {position.department}
                            </Badge>
                            <Badge variant="outline" className="gap-1">
                              <MapPin className="h-3 w-3" />
                              {position.location}
                            </Badge>
                            <Badge variant="outline" className="gap-1">
                              <Clock className="h-3 w-3" />
                              {position.duration}
                            </Badge>
                            <Badge variant="secondary" className="gap-1">
                              <Users className="h-3 w-3" />
                              {position.spots}
                            </Badge>
                          </div>

                          <div className="space-y-2">
                            <p className="text-sm font-medium text-slate-900">
                              Aranan Özellikler:
                            </p>
                            <ul className="space-y-1">
                              {position.requirements.map((req, idx) => (
                                <li key={idx} className="flex gap-2 text-sm text-slate-700">
                                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                                  <span>{req}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/internship-application?position=${encodeURIComponent(position.title)}`}
                    >
                      <Button
                        className={`gap-2 bg-gradient-to-r ${position.gradient} hover:opacity-90 text-white shadow-lg whitespace-nowrap`}
                      >
                        <span className="text-white">Başvur</span>
                        <ArrowRight className="h-4 w-4 text-white" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Requirements */}
      <section className="py-20 sm:py-32 bg-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl sm:text-5xl mb-6 font-semibold tracking-tight text-slate-900">
                Genel Başvuru Kriterleri
              </h2>
              <p className="text-lg text-slate-600">
                Staj programımıza kimler başvurabilir?
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {[
                "Üniversite 3. veya 4. sınıf öğrencisi olmak",
                "En az 12 hafta tam zamanlı çalışabilecek olmak",
                "İngilizce okuma ve yazma bilgisi",
                "Ekip çalışmasına yatkın olmak",
                "Hızlı öğrenme ve adaptasyon yeteneği",
                "Teknoloji ve inovasyon tutkusu",
                "Sorumluluk alma ve inisiyatif kullanma becerisi",
                "Güçlü iletişim becerileri",
              ].map((req, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-4 rounded-lg bg-white border border-slate-200 text-slate-900"
                >
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                  <span className="text-slate-800">{req}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Application Process */}
      <section id="apply" className="py-20 sm:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="text-4xl sm:text-5xl mb-6 font-semibold tracking-tight text-slate-900">
              Başvuru Süreci
            </h2>
            <p className="text-lg text-slate-600">
              Başvurunuzdan ilk iş gününüze kadar olan süreç
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-6">
            {[
              {
                step: "1",
                title: "Online Başvuru",
                description: "CV, motivasyon mektubu ve portfolyo (varsa) gönderimi",
                duration: "5 dakika",
              },
              {
                step: "2",
                title: "İlk Değerlendirme",
                description: "CV ve başvuru belgelerinizin incelenmesi",
                duration: "1 hafta",
              },
              {
                step: "3",
                title: "Telefon Görüşmesi",
                description: "HR ekibi ile kısa tanışma ve beklenti görüşmesi",
                duration: "30 dakika",
              },
              {
                step: "4",
                title: "Teknik Mülakat",
                description: "İlgili departman yöneticileriyle teknik görüşme",
                duration: "1 saat",
              },
              {
                step: "5",
                title: "Case Study",
                description: "Gerçek senaryoya dayalı problem çözme egzersizi",
                duration: "2-3 gün",
              },
              {
                step: "6",
                title: "Teklif & Onboarding",
                description: "Staj teklifi ve başlangıç hazırlıkları",
                duration: "1 hafta",
              },
            ].map((step, index) => (
              <Card key={index} className={`${lightCard} relative overflow-hidden`}>
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-500 to-cyan-500" />
                <CardContent className="p-6 pl-8">
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-white flex-shrink-0 font-semibold">
                      {step.step}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <h3 className="text-lg font-semibold text-slate-900">
                          {step.title}
                        </h3>
                        <Badge variant="outline">{step.duration}</Badge>
                      </div>
                      <p className="text-slate-700">{step.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section
        className={[
          "py-20 sm:py-32 bg-gradient-to-br from-emerald-600 via-cyan-600 to-blue-600 text-white relative overflow-hidden",
          fullBleed,
        ].join(" ")}
      >
        <div className="absolute inset-0 overflow-hidden opacity-20">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: "1s" }}
          />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight">
              Kariyerinize Bir Adım Önde Başlayın
            </h2>
            <p className="text-xl text-white/90">
              ScaleVestX staj programı ile profesyonel hayatınıza güçlü bir başlangıç yapın.
              Başvuru için son tarih: 30 Kasım 2025
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/internship-application">
                <Button
                  size="lg"
                  className="!bg-white !text-emerald-700 hover:!bg-white/90 shadow-2xl gap-2"
                >
                  <span className="!text-emerald-700">Hemen Başvur</span>
                  <ArrowRight className="h-5 w-5 !text-emerald-700" />
                </Button>
              </Link>

              <a href="mailto:internship@scalevestx.com">
                <Button
                  size="lg"
                  variant="outline"
                  className="!border-2 !border-white !text-white hover:!bg-white/10 hover:!text-white"
                >
                  <span className="!text-white">Soru Sorun</span>
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}