import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Link } from "react-router-dom";
import {
  Code,
  Brain,
  Globe,
  Rocket,
  Users,
  TrendingUp,
  Zap,
  Target,
  ArrowRight,
  Briefcase,
  GraduationCap,
  ChevronRight,
  Sparkles,
  Heart,
  Lightbulb,
  Award,
  Building2,
  Star,
  Coffee
} from "lucide-react";

export function CareerPage() {
  const positions = [
    {
      title: "Senior Full-Stack Engineer",
      department: "Engineering",
      location: "Remote / İstanbul",
      type: "Full-time",
      gradient: "from-blue-500 to-indigo-600"
    },
    {
      title: "ML Engineer",
      department: "AI/Data",
      location: "Remote / Global",
      type: "Full-time",
      gradient: "from-violet-500 to-purple-600"
    },
    {
      title: "Product Designer",
      department: "Design",
      location: "Hybrid",
      type: "Full-time",
      gradient: "from-orange-500 to-red-600"
    },
    {
      title: "Growth Marketing Lead",
      department: "Marketing",
      location: "Remote",
      type: "Full-time",
      gradient: "from-emerald-500 to-teal-600"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50/30 to-orange-50/30">
      <Helmet>
        <title>Careers at ScaleVestX</title>
        <meta
          name="description"
          content="Join ScaleVestX and help build the future of explainable investment decision intelligence."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://scalevestx.com/careers" />

        <meta property="og:title" content="Careers at ScaleVestX" />
        <meta property="og:description" content="Build the future of AI-driven, explainable investment intelligence with us." />
        <meta property="og:url" content="https://scalevestx.com/careers" />
        <meta property="og:type" content="website" />
      </Helmet>
      {/* Hero Section */}
      <section className="relative py-20 sm:py-32 px-4 overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-800">
        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 right-10 w-96 h-96 bg-orange-400/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 left-10 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        <div className="container mx-auto max-w-6xl relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center text-white space-y-8"
          >
            <Badge className="bg-orange-500 hover:bg-orange-600 text-white border-0 px-6 py-2 text-base shadow-lg">
              <Sparkles className="h-4 w-4 mr-2 inline" />
              Kariyer Fırsatları
            </Badge>

            <h1 className="text-5xl md:text-6xl lg:text-7xl leading-tight">
              <span className="block mb-4">ScaleVestX'te Çalışmak,</span>
              <span className="block text-orange-300">Bir Şirkette Görev Almak Değil</span>
              <span className="block mt-4">Küresel Bir Vizyonun</span>
              <span className="block text-orange-300">Parçası Olmak Demektir</span>
            </h1>

            <p className="text-xl md:text-2xl text-blue-100 max-w-4xl mx-auto leading-relaxed">
              Burada her gün, yapay zekâ, girişimcilik ve yatırımın kesişiminde yeni fikirler doğar, sınırları zorlayan projeler gerçeğe dönüşür.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center pt-4">
              <a href="#positions">
                <Button
                  size="lg"
                  className="bg-orange-500 hover:bg-orange-600 text-white border-0 px-10 py-7 text-lg shadow-2xl group"
                >
                  <span>Açık Pozisyonlar</span>
                  <ChevronRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </a>
              <a href="#culture">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-white text-white hover:bg-white/20 backdrop-blur-sm px-10 py-7 text-lg"
                >
                  Kültürümüz
                </Button>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Culture - Our DNA */}
      <section id="culture" className="py-20 sm:py-32 px-4">
        <div className="container mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl text-blue-900 mb-6">
              ScaleVestX'te <span className="text-orange-500">Unvanlardan Çok</span>
            </h2>
            <h3 className="text-3xl md:text-4xl text-blue-900">
              Yarattığın <span className="text-orange-500">Etkinin Gücü</span> Önemlidir
            </h3>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mt-6">
              Her bireyin fikrine değer verilir, yaratıcılık cesaretle birleşir ve ekip ruhu her şeyin merkezinde yer alır
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {[
              {
                icon: Code,
                title: "Teknolojiyle Dünyayı Dönüştür",
                description: "Yapay zeka ve veri bilimi ile yatırım ekosistemini yeniden şekillendiriyoruz. Her kod satırı, daha adil bir gelecek için atılmış bir adımdır.",
                gradient: "from-blue-500 to-indigo-600"
              },
              {
                icon: Brain,
                title: "Veriyi Anlamlı Çözümlere Dönüştür",
                description: "Milyonlarca veri noktasını akıllı kararlar haline getiriyoruz. Burada analitik düşünce, inovasyon ile buluşur.",
                gradient: "from-violet-500 to-purple-600"
              },
              {
                icon: Rocket,
                title: "Geleceğin Ekosisteminde İz Bırak",
                description: "Sadece bir şirkette değil, yatırım dünyasının geleceğinde yer alıyorsun. Yarattığın etki, binlerce girişimciye ulaşıyor.",
                gradient: "from-orange-500 to-red-600"
              }
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="group"
              >
                <Card className="border-2 border-gray-100 hover:border-blue-300 transition-all duration-300 hover:shadow-2xl h-full">
                  <CardContent className="p-8">
                    <div className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform`}>
                      <item.icon className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl text-blue-900 mb-4">{item.title}</h3>
                    <p className="text-gray-600 leading-relaxed">{item.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Culture Values */}
          <div className="bg-white rounded-3xl shadow-2xl p-12 border-2 border-gray-100">
            <div className="max-w-4xl mx-auto">
              <h3 className="text-3xl text-blue-900 mb-8 text-center">Kültürümüzün Temelleri</h3>
              <div className="grid md:grid-cols-3 gap-8">
                {[
                  {
                    icon: Lightbulb,
                    title: "Öğrenme",
                    description: "Sürekli gelişim ve öğrenmeyi teşvik ediyoruz"
                  },
                  {
                    icon: Users,
                    title: "Paylaşım",
                    description: "Bilgiyi özgürce paylaşır, birlikte büyürüz"
                  },
                  {
                    icon: TrendingUp,
                    title: "Gelişim",
                    description: "Her gün daha iyisini hedefleriz"
                  }
                ].map((item, i) => (
                  <div key={i} className="text-center">
                    <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <item.icon className="h-7 w-7 text-white" />
                    </div>
                    <h4 className="text-lg text-blue-900 mb-2">{item.title}</h4>
                    <p className="text-gray-600">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Statement */}
      <section className="py-20 sm:py-32 px-4 bg-gradient-to-br from-blue-50 to-orange-50/30">
        <div className="container mx-auto max-w-5xl">
          <Card className="border-2 border-blue-200 shadow-2xl bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-12 text-center">
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
              >
                <h2 className="text-4xl md:text-5xl text-blue-900 mb-8 leading-relaxed">
                  <span className="text-orange-500">Yalnızca Bir Pozisyona Değil,</span>
                  <br />
                  Bir Misyona Adım Atarsın
                </h2>
                <p className="text-xl text-gray-700 leading-relaxed mb-8">
                  Her sabah bir iş yerine değil, dünyayı değiştirmeye inanan bir topluluğa gelirsin. Burada yaptığın her şey, daha adil, akıllı ve sürdürülebilir bir gelecek için atılmış bir adımdır ve kariyerini benzersiz bir deneyime dönüştürür.
                </p>
                <div className="flex items-center justify-center gap-8 text-blue-900">
                  <div className="flex items-center gap-2">
                    <Heart className="h-6 w-6 text-orange-500" />
                    <span>Tutku</span>
                  </div>
                  <div className="h-8 w-px bg-gray-300" />
                  <div className="flex items-center gap-2">
                    <Zap className="h-6 w-6 text-orange-500" />
                    <span>İnovasyon</span>
                  </div>
                  <div className="h-8 w-px bg-gray-300" />
                  <div className="flex items-center gap-2">
                    <Star className="h-6 w-6 text-orange-500" />
                    <span>Etki</span>
                  </div>
                </div>
              </motion.div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Quick Navigation */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-4xl text-blue-900 mb-4">
              Kariyer <span className="text-orange-500">Fırsatlarını Keşfet</span>
            </h2>
            <p className="text-xl text-gray-600">Size en uygun yolu seçin</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Link to="/job-application">
              <motion.div
                whileHover={{ y: -5, scale: 1.02 }}
                className="cursor-pointer"
              >
                <Card className="border-2 border-gray-100 hover:border-blue-300 transition-all hover:shadow-2xl h-full">
                  <CardContent className="p-8 text-center">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mx-auto mb-6 shadow-lg">
                      <Briefcase className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl text-blue-900 mb-3">Full-Time Pozisyonlar</h3>
                    <p className="text-gray-600 mb-4">Ekibimize katıl, geleceği şekillendir</p>
                    <div className="flex items-center justify-center text-orange-500">
                      <span>Başvur</span>
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>

            <Link to="/internship">
              <motion.div
                whileHover={{ y: -5, scale: 1.02 }}
                className="cursor-pointer"
              >
                <Card className="border-2 border-gray-100 hover:border-violet-300 transition-all hover:shadow-2xl h-full">
                  <CardContent className="p-8 text-center">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mx-auto mb-6 shadow-lg">
                      <GraduationCap className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl text-blue-900 mb-3">Staj Programı</h3>
                    <p className="text-gray-600 mb-4">Gerçek projeler, gerçek deneyim</p>
                    <div className="flex items-center justify-center text-violet-500">
                      <span>Keşfet</span>
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>

            <Link to="/campus-ambassador">
              <motion.div
                whileHover={{ y: -5, scale: 1.02 }}
                className="cursor-pointer"
              >
                <Card className="border-2 border-gray-100 hover:border-orange-300 transition-all hover:shadow-2xl h-full">
                  <CardContent className="p-8 text-center">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center mx-auto mb-6 shadow-lg">
                      <Users className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl text-blue-900 mb-3">Kampüs Elçiliği</h3>
                    <p className="text-gray-600 mb-4">Kampüsünde inovasyonu temsil et</p>
                    <div className="flex items-center justify-center text-orange-500">
                      <span>Katıl</span>
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section id="positions" className="py-20 sm:py-32 px-4 bg-gradient-to-br from-blue-50 to-white">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl text-blue-900 mb-6">
              <span className="text-orange-500">Açık</span> Pozisyonlar
            </h2>
            <p className="text-xl text-gray-600">Geleceği birlikte inşa edelim</p>
          </motion.div>

          <div className="space-y-6">
            {positions.map((position, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                whileHover={{ x: 5 }}
              >
                <Card className="border-2 border-gray-100 hover:border-blue-300 transition-all hover:shadow-xl">
                  <CardContent className="p-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-3">
                          <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${position.gradient} flex items-center justify-center shadow-lg`}>
                            <Briefcase className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <h3 className="text-2xl text-blue-900">{position.title}</h3>
                            <div className="flex gap-2 mt-1">
                              <Badge variant="outline" className="text-gray-700 border-gray-300">{position.department}</Badge>
                              <Badge variant="outline" className="text-gray-700 border-gray-300">{position.type}</Badge>
                            </div>
                          </div>
                        </div>
                        <p className="text-gray-600 ml-16">{position.location}</p>
                      </div>
                      <Link to="/job-application">
                        <Button className={`bg-gradient-to-r ${position.gradient} hover:opacity-90 text-white border-0 shadow-lg`}>
                          <span>Başvur</span>
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 sm:py-32 px-4 bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-800 text-white">
        <div className="container mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-5xl md:text-6xl leading-tight mb-8">
              <span className="block mb-4">Eğer Dünyayı</span>
              <span className="block text-orange-300">Dönüştürmek</span>
              <span className="block mt-4">İstiyorsan</span>
              <span className="block text-orange-300">Doğru Yerdesin</span>
            </h2>

            <p className="text-2xl text-blue-100 max-w-3xl mx-auto mb-12">
              ScaleVestX'te sadece bir iş değil, daha adil, akıllı ve sürdürülebilir bir gelecek için bir misyon seni bekliyor
            </p>

            <Link to="/job-application">
              <Button
                size="lg"
                className="bg-orange-500 hover:bg-orange-600 text-white border-0 px-12 py-7 text-xl shadow-2xl"
              >
                <span>Kariyerine Başla</span>
                <ArrowRight className="h-6 w-6 ml-3" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
