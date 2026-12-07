import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { supabase } from "../lib/supabase";

import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Checkbox } from "../components/ui/checkbox";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Users,
  ArrowRight,
  Globe,
  Lightbulb,
  Award,
  Network,
  MessageCircle,
  Calendar,
  CheckCircle2,
  BookOpen,
  Trophy,
  Heart,
  Star,
  Rocket,
  Loader2,
  AlertCircle,
} from "lucide-react";

const UNIVERSITIES = [
  "Boğaziçi Üniversitesi",
  "İstanbul Teknik Üniversitesi",
  "Orta Doğu Teknik Üniversitesi",
  "Koç Üniversitesi",
  "Sabancı Üniversitesi",
  "Bilkent Üniversitesi",
  "Hacettepe Üniversitesi",
  "İstanbul Üniversitesi",
  "Ankara Üniversitesi",
  "Yıldız Teknik Üniversitesi",
  "Galatasaray Üniversitesi",
  "Yozgat Bozok Üniversitesi",
  "Marmara Üniversitesi",
  "Diğer",
];

const YEAR_OPTIONS = [
  "Hazırlık",
  "1. Sınıf",
  "2. Sınıf",
  "3. Sınıf",
  "4. Sınıf",
  "Yüksek Lisans",
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CampusAmbassadorPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    university: "",
    department: "",
    year: "",
    instagram: "",
    linkedin: "",
    whyAmbassador: "",
    experience: "",
    consent: false,
  });

  const outlineLight =
    "!bg-white !text-slate-900 !border-slate-300 hover:!bg-slate-50";

  const isStep0Valid = useMemo(() => {
    return Boolean(
      formData.firstName.trim() &&
        formData.lastName.trim() &&
        formData.email.trim() &&
        formData.phone.trim() &&
        formData.university &&
        formData.department.trim() &&
        formData.year
    );
  }, [formData]);

  const isStep1Valid = useMemo(() => {
    return Boolean(formData.whyAmbassador.trim());
  }, [formData.whyAmbassador]);

  const isFinalValid = useMemo(() => {
    return Boolean(isStep0Valid && isStep1Valid && formData.consent);
  }, [isStep0Valid, isStep1Valid, formData.consent]);

  function handleChange(field: string, value: string | boolean) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function resetForm() {
    setCurrentStep(0);
    setSubmitting(false);
    setSubmitted(false);
    setSubmitError("");
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      university: "",
      department: "",
      year: "",
      instagram: "",
      linkedin: "",
      whyAmbassador: "",
      experience: "",
      consent: false,
    });
  }

  function handleNext() {
    setSubmitError("");

    if (currentStep === 0 && !isStep0Valid) {
      setSubmitError("Lütfen kişisel ve akademik bilgileri eksiksiz doldurun.");
      return;
    }

    if (currentStep === 1 && !isStep1Valid) {
      setSubmitError("Lütfen neden kampüs elçisi olmak istediğinizi yazın.");
      return;
    }

    setCurrentStep((prev) => Math.min(prev + 1, 2));
  }

  function handleBack() {
    setSubmitError("");
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }

  async function handleSubmit() {
    if (submitting) return;

    setSubmitError("");

    if (!isFinalValid) {
      setSubmitError("Lütfen zorunlu alanları doldurun ve onayı verin.");
      return;
    }

    try {
      setSubmitting(true);

      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();

      const { error } = await supabase.from("career_applications").insert({
        application_type: "campus_ambassador",
        status: "new",

        position_code: "campus-ambassador",
        position_title: "Campus Ambassador",

        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        full_name: fullName,

        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim() || null,

        university: formData.university || null,
        department: formData.department.trim() || null,
        academic_year: formData.year || null,

        linkedin_url: formData.linkedin.trim() || null,
        github_url: null,
        portfolio_url: null,
        instagram_url: formData.instagram.trim() || null,

        motivation_text: formData.whyAmbassador.trim(),
        experience_text: formData.experience.trim() || null,
        cover_letter_text: null,

        available_start_time: null,
        salary_expectation: null,
        referral_source: null,

        consent_privacy: formData.consent,
        consent_contact: true,

        cv_file_path: null,
        cv_file_name: null,
        cv_file_size: null,
        cv_mime_type: null,

        transcript_file_path: null,
        transcript_file_name: null,
        transcript_file_size: null,
        transcript_mime_type: null,

        extra_data: {
          ambassador_track: "campus_ambassador",
          instagram: formData.instagram.trim() || null,
          linkedin: formData.linkedin.trim() || null,
          year: formData.year || null,
          department: formData.department.trim() || null,
          university_slug:
            formData.university && formData.university !== "Diğer"
              ? slugify(formData.university)
              : null,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.";
      setSubmitError(`Başvuru kaydedilemedi: ${message}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-white via-blue-50/30 to-orange-50/30">
        <section className="min-h-screen px-4 py-14 sm:py-20 flex items-center justify-center">
          <div className="w-full max-w-5xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-10 sm:mb-12"
            >
              <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
                <span className="text-blue-900">Şimdi </span>
                <span className="text-orange-500">Katıl</span>
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600">
                Geleceği birlikte inşa edelim
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
            >
              <Card className="mx-auto border-2 border-emerald-200 bg-emerald-50/60 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.35)] rounded-3xl">
                <CardContent className="p-8 sm:p-14 text-center">
                  <div className="mx-auto mb-7 sm:mb-9 flex items-center justify-center">
                    <div className="h-24 w-24 rounded-full bg-emerald-500/15 flex items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                        <CheckCircle2 className="h-9 w-9 text-white" />
                      </div>
                    </div>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-semibold text-blue-900 mb-4">
                    Başvurun Alındı!
                  </h2>

                  <p className="text-base sm:text-lg text-slate-700 max-w-2xl mx-auto leading-relaxed mb-8">
                    Harika! Kampüs elçiliği başvurun incelemeye alındı. En kısa
                    sürede sana dönüş yapacağız. ScaleVestX ailesine hoş geldin! 🎉
                  </p>

                  <div className="bg-white/70 border border-slate-200 rounded-2xl p-6 mb-8 text-left">
                    <h3 className="text-slate-900 font-semibold text-lg mb-4">
                      Başvuru Özeti
                    </h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600">Ad Soyad:</span>
                        <span className="font-medium text-slate-900 text-right">
                          {formData.firstName} {formData.lastName}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600">Üniversite:</span>
                        <span className="font-medium text-slate-900 text-right">
                          {formData.university || "-"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600">Bölüm:</span>
                        <span className="font-medium text-slate-900 text-right">
                          {formData.department || "-"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600">Sınıf:</span>
                        <span className="font-medium text-slate-900 text-right">
                          {formData.year || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Button
                      size="lg"
                      type="button"
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg"
                      onClick={() => {
                        resetForm();
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      <span className="text-white">Yeni Başvuru</span>
                    </Button>

                    <Link to="/">
                      <Button
                        size="lg"
                        type="button"
                        variant="outline"
                        className="!bg-white !text-blue-700 !border-2 !border-blue-300 hover:!bg-blue-50"
                      >
                        <span className="!text-blue-700">Ana Sayfaya Dön</span>
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-white via-blue-50/30 to-orange-50/30">
      {/* Hero Section */}
      <section className="relative py-20 sm:py-32 px-4 overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-800">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-orange-400/20 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-20 right-10 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: "1s" }}
          />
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
              ScaleVestX Kampüs Elçiliği
            </Badge>

            <h1 className="text-5xl md:text-6xl lg:text-7xl leading-tight">
              <span className="block mb-4">Girişimcilik, Yapay Zeka ve</span>
              <span className="block text-orange-300">Yatırım Dünyasının</span>
              <span className="block mt-4">Kalbine Adım At</span>
            </h1>

            <p className="text-xl md:text-2xl text-blue-100 max-w-4xl mx-auto leading-relaxed">
              ScaleVestX Kampüs Elçiliği, sıradan bir temsilcilik değil; liderlik
              becerilerini geliştireceğin, global vizyon kazanacağın ve geleceği
              şekillendiren bir topluluğun parçası olacağın benzersiz bir
              yolculuktur.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center pt-4">
              <a href="#form-section">
                <Button
                  size="lg"
                  className="!bg-orange-500 hover:!bg-orange-600 !text-white border-0 px-10 py-7 text-lg shadow-2xl group"
                >
                  <span className="!text-white">Hemen Başvur</span>
                  <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform !text-white" />
                </Button>
              </a>

              <a href="#form-section" className="inline-block">
                <Button
                  size="lg"
                  variant="outline"
                  className="!border-2 !border-white !text-white hover:!bg-white/10 hover:!text-white backdrop-blur-sm px-10 py-7 text-lg transition-all"
                >
                  <span className="!text-white">Erken Erişim Talebi</span>
                </Button>
              </a>
            </div>

            <div className="mt-8 text-center">
              <p className="text-blue-100 text-sm">
                Zaten elçi misin? Hemen giriş yap ve görevlerine başla! 🚀
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* What You'll Do */}
      <section className="py-20 sm:py-32 px-4">
        <div className="container mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl text-blue-900 mb-6">
              Elçi Olarak <span className="text-orange-500">Neler Yapacaksın?</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Sadece bir program değil, liderlik yolculuğun başlıyor
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Calendar,
                title: "Etkinlik Organizasyonu",
                description:
                  "Kampüsünde workshop'lar, hackathon'lar ve networking etkinlikleri düzenle. Girişimcilik ekosistemini canlandır.",
                gradient: "from-blue-500 to-indigo-600",
              },
              {
                icon: Users,
                title: "İş Birlikleri",
                description:
                  "Girişimcilik kulüpleri ve öğrenci topluluklarıyla iş birlikleri kur. Güçlü bir network oluştur.",
                gradient: "from-orange-500 to-red-600",
              },
              {
                icon: MessageCircle,
                title: "Sosyal Medya",
                description:
                  "Kampüsünde ScaleVestX'i tanıt, fark yaratan içerikler üret ve topluluk büyüt.",
                gradient: "from-violet-500 to-purple-600",
              },
              {
                icon: Lightbulb,
                title: "Kişisel Gelişim",
                description:
                  "Liderlik, iletişim ve proje yönetimi becerilerini geliştir. Özel eğitimlerle donan.",
                gradient: "from-emerald-500 to-teal-600",
              },
              {
                icon: Network,
                title: "Mentor Network",
                description:
                  "ScaleVestX'in global mentor ağıyla tanış. Sektör liderlerinden öğren ve networkünü genişlet.",
                gradient: "from-pink-500 to-rose-600",
              },
              {
                icon: Globe,
                title: "Uluslararası Programlar",
                description:
                  "Global etkinliklere katıl, farklı ülkelerden elçilerle bir araya gel ve vizyonunu genişlet.",
                gradient: "from-cyan-500 to-blue-600",
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="group"
              >
                <Card className="border-2 border-gray-100 hover:border-blue-300 transition-all duration-300 hover:shadow-2xl h-full bg-white">
                  <CardContent className="p-8">
                    <div
                      className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform`}
                    >
                      <item.icon className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl text-blue-900 mb-4">{item.title}</h3>
                    <p className="text-gray-600 leading-relaxed">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section
        id="benefits"
        className="py-20 sm:py-32 px-4 bg-gradient-to-br from-blue-50 to-orange-50/30"
      >
        <div className="container mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl text-blue-900 mb-6">
              <span className="text-orange-500">Kazanacağın</span> Değerler
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Hem kişisel hem profesyonel gelişimini hızlandır
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {[
              {
                icon: Award,
                title: "Sertifika & Referans",
                description:
                  "Program sonunda resmi sertifika ve referans desteğiyle CV'ni güçlendir. LinkedIn profilini öne çıkar.",
              },
              {
                icon: Rocket,
                title: "Kariyer Fırsatları",
                description:
                  "Başarılı elçiler için ScaleVestX'te full-time pozisyon fırsatları. Yatırım ekosisteminde yer al.",
              },
              {
                icon: BookOpen,
                title: "Özel Eğitimler",
                description:
                  "Yapay zeka, girişimcilik ve yatırım üzerine özel workshop'lar. Bilgi ve yetkinlik kazan.",
              },
              {
                icon: Trophy,
                title: "Ödüller & Tanınma",
                description:
                  "En başarılı elçiler ödüllendirilir, başarı hikayelerin platformda paylaşılır.",
              },
              {
                icon: Heart,
                title: "Topluluk",
                description:
                  "Türkiye'nin dört bir yanından elçilerle tanış. Ömür boyu sürecek arkadaşlıklar kur.",
              },
              {
                icon: Star,
                title: "Liderlik Deneyimi",
                description:
                  "Gerçek projeler yönet, ekipler oluştur ve liderlik becerilerini pratikte geliştir.",
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
              >
                <Card className="border-2 border-gray-100 hover:border-orange-300 transition-all duration-300 hover:shadow-xl h-full bg-white">
                  <CardContent className="p-8 flex items-start gap-6">
                    <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-blue-500 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-lg">
                      <item.icon className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl text-blue-900 mb-3">{item.title}</h3>
                      <p className="text-gray-600">{item.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="py-20 sm:py-32 px-4">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl text-blue-900 mb-6">
              Sadece Bugünün <span className="text-orange-500">Öğrencisi Değil</span>
            </h2>
            <h3 className="text-3xl md:text-4xl text-blue-900">
              Yarının <span className="text-orange-500">İnovasyon Lideri</span> Ol
            </h3>
          </motion.div>

          <div className="bg-white rounded-3xl shadow-2xl p-10 sm:p-12 border-2 border-gray-100">
            <div className="max-w-4xl mx-auto text-center space-y-8">
              <p className="text-xl text-gray-700 leading-relaxed">
                Kampüs Elçiliği, seni sadece bugünün öğrencisi olmaktan çıkarır;
                yarının inovasyon liderlerinden biri haline getirir ve geleceği
                şekillendiren bir topluluğun parçası olmanı sağlar.
              </p>

              <div className="grid md:grid-cols-3 gap-8 pt-8">
                {[
                  { number: "01", text: "Etki Yarat" },
                  { number: "02", text: "Lider Ol" },
                  { number: "03", text: "Geleceği İnşa Et" },
                ].map((item, i) => (
                  <div key={i} className="text-center">
                    <div className="text-5xl text-orange-500 mb-4">{item.number}</div>
                    <div className="text-lg text-blue-900">{item.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Application Form */}
      <section
        id="form-section"
        className="py-20 sm:py-32 px-4 bg-gradient-to-br from-blue-50 to-white"
      >
        <div className="container mx-auto max-w-3xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl md:text-5xl text-blue-900 mb-4">
              Şimdi <span className="text-orange-500">Katıl</span>
            </h2>
            <p className="text-xl text-gray-600">Geleceği birlikte inşa edelim</p>
          </motion.div>

          {submitError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-start gap-2 mb-6">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <Card className="border-2 border-gray-200 shadow-2xl bg-white">
            <CardContent className="p-8 sm:p-10">
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl text-blue-900">
                    {currentStep === 0 && "Kişisel Bilgiler"}
                    {currentStep === 1 && "Hakkında"}
                    {currentStep === 2 && "Son Adım"}
                  </h3>
                  <Badge variant="outline" className="text-blue-700 border-blue-300">
                    Adım {currentStep + 1}/3
                  </Badge>
                </div>

                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-orange-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${((currentStep + 1) / 3) * 100}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              <div className="space-y-6">
                {currentStep === 0 && (
                  <>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName" className="text-slate-900 font-medium">
                          Ad *
                        </Label>
                        <Input
                          id="firstName"
                          value={formData.firstName}
                          onChange={(e) => handleChange("firstName", e.target.value)}
                          placeholder="Ahmet"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-slate-900 font-medium">
                          Soyad *
                        </Label>
                        <Input
                          id="lastName"
                          value={formData.lastName}
                          onChange={(e) => handleChange("lastName", e.target.value)}
                          placeholder="Yılmaz"
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-slate-900 font-medium">
                          E-Posta *
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => handleChange("email", e.target.value)}
                          placeholder="ahmet@universite.edu.tr"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="phone" className="text-slate-900 font-medium">
                          Telefon *
                        </Label>
                        <Input
                          id="phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => handleChange("phone", e.target.value)}
                          placeholder="+90 555 123 45 67"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="university" className="text-slate-900 font-medium">
                        Üniversite *
                      </Label>
                      <Select
                        value={formData.university}
                        onValueChange={(value) => handleChange("university", value)}
                      >
                        <SelectTrigger id="university">
                          <SelectValue placeholder="Üniversiteni seç" />
                        </SelectTrigger>
                        <SelectContent>
                          {UNIVERSITIES.map((uni) => (
                            <SelectItem key={uni} value={uni}>
                              {uni}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="department" className="text-slate-900 font-medium">
                          Bölüm *
                        </Label>
                        <Input
                          id="department"
                          value={formData.department}
                          onChange={(e) => handleChange("department", e.target.value)}
                          placeholder="Bilgisayar Mühendisliği"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="year" className="text-slate-900 font-medium">
                          Sınıf *
                        </Label>
                        <Select
                          value={formData.year}
                          onValueChange={(value) => handleChange("year", value)}
                        >
                          <SelectTrigger id="year">
                            <SelectValue placeholder="Sınıfını seç" />
                          </SelectTrigger>
                          <SelectContent>
                            {YEAR_OPTIONS.map((year) => (
                              <SelectItem key={year} value={year}>
                                {year}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button
                      className="w-full bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600 text-white shadow-lg"
                      size="lg"
                      onClick={handleNext}
                      type="button"
                    >
                      <span className="text-white">Devam Et</span>
                      <ArrowRight className="h-5 w-5 ml-2 text-white" />
                    </Button>
                  </>
                )}

                {currentStep === 1 && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="linkedin" className="text-slate-900 font-medium">
                        LinkedIn
                      </Label>
                      <Input
                        id="linkedin"
                        value={formData.linkedin}
                        onChange={(e) => handleChange("linkedin", e.target.value)}
                        placeholder="https://linkedin.com/in/..."
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="instagram" className="text-slate-900 font-medium">
                        Instagram
                      </Label>
                      <Input
                        id="instagram"
                        value={formData.instagram}
                        onChange={(e) => handleChange("instagram", e.target.value)}
                        placeholder="@kullaniciadi"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="whyAmbassador"
                        className="text-slate-900 font-medium"
                      >
                        Neden Kampüs Elçisi olmak istiyorsun? *
                      </Label>
                      <Textarea
                        id="whyAmbassador"
                        value={formData.whyAmbassador}
                        onChange={(e) => handleChange("whyAmbassador", e.target.value)}
                        placeholder="Girişimcilik tutkun, liderlik deneyimlerin ve hedeflerin hakkında bize bilgi ver..."
                        rows={5}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="experience" className="text-slate-900 font-medium">
                        Deneyim / Topluluk Özeti
                      </Label>
                      <Textarea
                        id="experience"
                        value={formData.experience}
                        onChange={(e) => handleChange("experience", e.target.value)}
                        placeholder="Kulüp deneyimlerin, etkinlik organizasyonların, sosyal medya veya liderlik tecrübelerin..."
                        rows={4}
                      />
                    </div>

                    <div className="flex gap-4">
                      <Button
                        type="button"
                        variant="outline"
                        className={`flex-1 ${outlineLight}`}
                        onClick={handleBack}
                      >
                        <span className="!text-slate-900">Geri</span>
                      </Button>

                      <Button
                        type="button"
                        className="flex-1 bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600 text-white shadow-lg"
                        onClick={handleNext}
                      >
                        <span className="text-white">Devam Et</span>
                        <ArrowRight className="h-5 w-5 ml-2 text-white" />
                      </Button>
                    </div>
                  </>
                )}

                {currentStep === 2 && (
                  <>
                    <Card className="bg-blue-50 border-blue-200">
                      <CardContent className="p-6">
                        <h4 className="text-lg text-blue-900 mb-4">Başvuru Özeti</h4>
                        <div className="space-y-2 text-sm text-gray-700">
                          <p>
                            <strong className="text-blue-900">Ad Soyad:</strong>{" "}
                            {formData.firstName} {formData.lastName}
                          </p>
                          <p>
                            <strong className="text-blue-900">E-posta:</strong>{" "}
                            {formData.email}
                          </p>
                          <p>
                            <strong className="text-blue-900">Üniversite:</strong>{" "}
                            {formData.university}
                          </p>
                          <p>
                            <strong className="text-blue-900">Bölüm:</strong>{" "}
                            {formData.department}
                          </p>
                          <p>
                            <strong className="text-blue-900">Sınıf:</strong>{" "}
                            {formData.year}
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50">
                      <Checkbox
                        id="consent"
                        checked={formData.consent}
                        onCheckedChange={(checked) =>
                          handleChange("consent", checked as boolean)
                        }
                      />
                      <Label
                        htmlFor="consent"
                        className="text-sm text-gray-700 leading-relaxed cursor-pointer"
                      >
                        Kampüs Elçisi sözleşmesini okudum ve kabul ediyorum.
                        ScaleVestX&apos;in benimle iletişime geçmesini onaylıyorum.
                      </Label>
                    </div>

                    <div className="flex gap-4">
                      <Button
                        type="button"
                        variant="outline"
                        className={`flex-1 ${outlineLight}`}
                        onClick={handleBack}
                        disabled={submitting}
                      >
                        <span className="!text-slate-900">Geri</span>
                      </Button>

                      <Button
                        type="button"
                        className="flex-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-lg"
                        onClick={handleSubmit}
                        disabled={!isFinalValid || submitting}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-5 w-5 mr-2 animate-spin text-white" />
                            <span className="text-white">Gönderiliyor...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-5 w-5 mr-2 text-white" />
                            <span className="text-white">Başvuruyu Gönder</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 sm:py-32 px-4 bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-800 text-white">
        <div className="container mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-5xl md:text-6xl mb-8 leading-tight">
              <span className="block mb-4">Şimdi Katıl,</span>
              <span className="block text-orange-300">Etki Yarat,</span>
              <span className="block mt-4">Geleceği Birlikte İnşa Et</span>
            </h2>

            <p className="text-2xl text-blue-100 mb-12">
              Kampüs Elçiliği yolculuğun bugün başlıyor
            </p>

            <a href="#form-section">
              <Button
                size="lg"
                className="!bg-orange-500 hover:!bg-orange-600 !text-white border-0 px-12 py-7 text-xl shadow-2xl"
              >
                <span className="text-white">Başvur</span>
                <ArrowRight className="h-6 w-6 ml-3 text-white" />
              </Button>
            </a>
          </motion.div>
        </div>
      </section>
    </div>
  );
}