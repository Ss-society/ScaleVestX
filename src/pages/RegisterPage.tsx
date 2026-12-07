import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  MapPin,
  Globe,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Shield,
  Rocket,
  Users,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { getSiteUrl } from "../lib/siteUrl";

type UserType = "entrepreneur" | "advisor";
type Step = "type-selection" | "basic-info" | "profile-details" | "security" | "success";

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ✅ Güvenli type: ?type=investor gibi değerler burada geçersiz sayılır
  const rawType = searchParams.get("type");
  const defaultUserType: UserType = rawType === "advisor" ? "advisor" : "entrepreneur";

  const [step, setStep] = useState<Step>("type-selection");
  const [userType, setUserType] = useState<UserType>(defaultUserType);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [basicInfo, setBasicInfo] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });

  // ✅ industry kaldırıldı (çift sektör olmasın)
  // ✅ entrepreneur için startup alanları eklendi (one_liner + sector(match) + stage + fundraising_target_usd)
  const [profileDetails, setProfileDetails] = useState({
    company: "",
    position: "",
    location: "",
    website: "",

    oneLiner: "",
    sector: "",
    stage: "",
    fundraisingTargetUsd: "",
  });

  const [security, setSecurity] = useState({
    password: "",
    confirmPassword: "",
  });

  // ✅ submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleTypeSelection = () => setStep("basic-info");
  const handleBasicInfo = () => setStep("profile-details");
  const handleProfileDetails = () => setStep("security");

  const config = useMemo(() => {
    if (userType === "entrepreneur") {
      return {
        icon: Rocket,
        title: "Girişimci Kaydı",
        description: "Yatırımcılarla buluş, fikrini büyüt",
        gradient: "from-emerald-500 to-cyan-500",
        bgGradient: "from-emerald-50 to-cyan-50",
      };
    }
    return {
      icon: Users,
      title: "Danışman Kaydı",
      description: "Ekosisteme değer kat, gelir elde et",
      gradient: "from-amber-500 to-orange-500",
      bgGradient: "from-amber-50 to-orange-50",
    };
  }, [userType]);

  const Icon = config.icon;

  const progressInfo = useMemo(() => {
    const stepNum = step === "basic-info" ? 1 : step === "profile-details" ? 2 : step === "security" ? 3 : 0;
    const label =
      step === "basic-info" ? "Temel Bilgiler" : step === "profile-details" ? "Profil Detayları" : "Güvenlik";
    const width = step === "basic-info" ? "33.33%" : step === "profile-details" ? "66.66%" : "100%";
    return { stepNum, label, width };
  }, [step]);

  // Basit doğrulamalar (akışı değiştirmiyor, sadece buton disable için)
  const canBasicNext = useMemo(() => {
    return basicInfo.firstName.trim() && basicInfo.lastName.trim() && basicInfo.email.trim();
  }, [basicInfo.firstName, basicInfo.lastName, basicInfo.email]);

  const canSecuritySubmit = useMemo(() => {
    const p = security.password;
    const okLen = p.length >= 8;
    const okU = /[A-Z]/.test(p);
    const okL = /[a-z]/.test(p);
    const okN = /[0-9]/.test(p);
    const match = security.password === security.confirmPassword && security.confirmPassword.length > 0;
    return okLen && okU && okL && okN && match && acceptTerms && !submitting;
  }, [security.password, security.confirmPassword, acceptTerms, submitting]);

  /**
   * ✅ Register:
   * - Supabase Auth signUp ONLY
   * - DB yazımı burada YOK (auth/callback veya server-side job/trigger tarafında yapılmalı)
   */
  const handleSecurity = async () => {
    if (!canSecuritySubmit) return;

    setSubmitError(null);
    setSubmitting(true);

    try {
      const email = basicInfo.email.trim();
      const password = security.password;
      const fullName = `${basicInfo.firstName} ${basicInfo.lastName}`.trim();

      // ✅ PROD-SAFE: asla window.location.origin kullanma (temp-mail/iframe vb. yerlerde yanlış origin gömülür)
      const redirectTo = `${getSiteUrl()}/auth/callback?type=${userType}`;

      const fundraisingUsd =
        userType === "entrepreneur" && profileDetails.fundraisingTargetUsd
          ? Number.isFinite(Number(profileDetails.fundraisingTargetUsd))
            ? Number(profileDetails.fundraisingTargetUsd)
            : null
          : null;

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            role: userType,
            full_name: fullName || null,
            phone: basicInfo.phone.trim() || null,

            company: profileDetails.company.trim() || null,
            position: profileDetails.position.trim() || null,
            location: profileDetails.location.trim() || null,
            website: profileDetails.website.trim() || null,

            // entrepreneur-only (startup metadata)
            one_liner: userType === "entrepreneur" ? profileDetails.oneLiner.trim() || null : null,
            sector: userType === "entrepreneur" ? profileDetails.sector || null : null,
            stage: userType === "entrepreneur" ? profileDetails.stage || null : null,
            fundraising_target_usd: fundraisingUsd,
          },
        },
      });

      if (error) throw error;

      setStep("success");
      setTimeout(() => {
        navigate(`/email-verification?email=${encodeURIComponent(email)}&type=${userType}`);
      }, 900);
    } catch (e: any) {
      setSubmitError(e?.message || "Kayıt sırasında bir hata oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center bg-gradient-to-br ${config.bgGradient} py-12 px-4 relative overflow-hidden`}
    >
      {/* Animated Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-400/20 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-400/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
        <div
          className="absolute top-1/2 right-1/3 w-96 h-96 bg-pink-400/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "2s" }}
        />
      </div>

      <div className="w-full max-w-2xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center gap-2 mb-6"></Link>

          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r ${config.gradient} text-white mb-4 shadow-lg`}
          >
            <Icon className="h-5 w-5" />
            <span className="text-sm font-medium">{config.title}</span>
          </div>

          <h1 className="text-3xl font-semibold text-slate-900 mb-2">{config.description}</h1>
          <p className="text-slate-600">Geleceğin girişim ekosisteminde yerinizi alın</p>
        </div>

        {/* Progress Bar */}
        {step !== "type-selection" && step !== "success" && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-700">Adım {progressInfo.stepNum} / 3</span>
              <span className="text-sm text-slate-500">{progressInfo.label}</span>
            </div>
            <div className="h-2 bg-white/50 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${config.gradient} transition-all duration-500`}
                style={{ width: progressInfo.width }}
              />
            </div>
          </div>
        )}

        {/* TYPE SELECTION */}
        {step === "type-selection" && (
          <div className="rounded-2xl border-2 border-black/10 bg-white/80 backdrop-blur shadow-2xl">
            <div className="p-6 border-b border-black/5 text-center">
              <div className="text-2xl font-semibold text-slate-900">Hesap Türünüzü Seçin</div>
              <div className="text-sm text-slate-600 mt-1">Size en uygun hesap tipini belirleyin</div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid gap-4">
                {/* Entrepreneur */}
                <button
                  type="button"
                  onClick={() => setUserType("entrepreneur")}
                  className={
                    userType === "entrepreneur"
                      ? "flex items-start gap-4 rounded-xl border-2 border-emerald-500 bg-emerald-50 p-6 text-left transition"
                      : "flex items-start gap-4 rounded-xl border-2 border-black/10 bg-white p-6 text-left hover:bg-slate-50 transition"
                  }
                >
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/30">
                    <Rocket className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-semibold text-slate-900 mb-1">Girişimci</div>
                    <div className="text-sm text-slate-600">Yatırımcılarla eşleş, fikrini büyüt, finansman al</div>
                  </div>
                  <CheckCircle2
                    className={`h-6 w-6 ${userType === "entrepreneur" ? "text-emerald-500" : "text-transparent"}`}
                  />
                </button>

                {/* Advisor */}
                <button
                  type="button"
                  onClick={() => setUserType("advisor")}
                  className={
                    userType === "advisor"
                      ? "flex items-start gap-4 rounded-xl border-2 border-amber-500 bg-amber-50 p-6 text-left transition"
                      : "flex items-start gap-4 rounded-xl border-2 border-black/10 bg-white p-6 text-left hover:bg-slate-50 transition"
                  }
                >
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/30">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-semibold text-slate-900 mb-1">Danışman</div>
                    <div className="text-sm text-slate-600">Ekosisteme değer kat, danışmanlık hizmeti sun</div>
                  </div>
                  <CheckCircle2
                    className={`h-6 w-6 ${userType === "advisor" ? "text-amber-500" : "text-transparent"}`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleTypeSelection}
                className={`w-full rounded-xl px-6 py-4 font-extrabold text-white bg-gradient-to-r ${config.gradient} hover:opacity-95 transition shadow-lg`}
              >
                Devam Et <ArrowRight className="inline h-5 w-5 ml-2" />
              </button>

              <div className="text-center text-sm text-slate-600">
                Zaten hesabınız var mı?{" "}
                <Link to={`/login?type=${userType}`} className="text-violet-700 font-semibold hover:underline">
                  Giriş Yapın
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* BASIC INFO */}
        {step === "basic-info" && (
          <div className="rounded-2xl border-2 border-black/10 bg-white/80 backdrop-blur shadow-2xl">
            <div className="p-6 border-b border-black/5">
              <div className="text-xl font-semibold text-slate-900">Temel Bilgiler</div>
              <div className="text-sm text-slate-600 mt-1">Hesabınız için temel bilgileri girin</div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700" htmlFor="firstName">
                    Ad
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="firstName"
                      placeholder="Ahmet"
                      value={basicInfo.firstName}
                      onChange={(e) => setBasicInfo({ ...basicInfo, firstName: e.currentTarget.value })}
                      className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700" htmlFor="lastName">
                    Soyad
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="lastName"
                      placeholder="Yılmaz"
                      value={basicInfo.lastName}
                      onChange={(e) => setBasicInfo({ ...basicInfo, lastName: e.currentTarget.value })}
                      className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="email">
                  E-posta
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    placeholder="ornek@email.com"
                    value={basicInfo.email}
                    onChange={(e) => setBasicInfo({ ...basicInfo, email: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="phone">
                  Telefon
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="phone"
                    type="tel"
                    placeholder="+90 555 123 45 67"
                    value={basicInfo.phone}
                    onChange={(e) => setBasicInfo({ ...basicInfo, phone: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  className="flex-1 rounded-xl border border-black/10 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50 transition"
                  onClick={() => setStep("type-selection")}
                >
                  Geri
                </button>

                <button
                  type="button"
                  className={`flex-1 rounded-xl px-5 py-3 font-extrabold text-white bg-gradient-to-r ${config.gradient} hover:opacity-95 transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed`}
                  onClick={handleBasicInfo}
                  disabled={!canBasicNext}
                >
                  Devam Et <ArrowRight className="inline h-4 w-4 ml-2" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE DETAILS */}
        {step === "profile-details" && (
          <div className="rounded-2xl border-2 border-black/10 bg-white/80 backdrop-blur shadow-2xl">
            <div className="p-6 border-b border-black/5">
              <div className="text-xl font-semibold text-slate-900">Profil Detayları</div>
              <div className="text-sm text-slate-600 mt-1">
                {userType === "entrepreneur" ? "Girişiminiz" : "Uzmanlık alanınız"} hakkında bilgi verin
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="company">
                  {userType === "entrepreneur" ? "Şirket Adı" : "Çalıştığınız Kurum"}
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="company"
                    placeholder="Şirket adını girin"
                    value={profileDetails.company}
                    onChange={(e) => setProfileDetails({ ...profileDetails, company: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="position">
                  Pozisyon
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="position"
                    placeholder="CEO, CTO, vb."
                    value={profileDetails.position}
                    onChange={(e) => setProfileDetails({ ...profileDetails, position: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="location">
                  Konum
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="location"
                    placeholder="İstanbul, Türkiye"
                    value={profileDetails.location}
                    onChange={(e) => setProfileDetails({ ...profileDetails, location: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="website">
                  Website (Opsiyonel)
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="website"
                    type="url"
                    placeholder="https://sirketiniz.com"
                    value={profileDetails.website}
                    onChange={(e) => setProfileDetails({ ...profileDetails, website: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pl-10 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                </div>
              </div>

              {/* ✅ Startup Bilgileri (entrepreneur) */}
              {userType === "entrepreneur" && (
                <div className="rounded-xl border border-black/10 bg-slate-50/70 p-4">
                  <div className="text-sm font-semibold text-slate-900 mb-3">Startup Bilgileri</div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2 space-y-2">
                      <label className="text-sm font-semibold text-slate-700" htmlFor="oneLiner">
                        Tanıtım (One-liner)
                      </label>
                      <input
                        id="oneLiner"
                        placeholder="Kısa tek cümle: ne yapıyorsunuz?"
                        value={profileDetails.oneLiner}
                        onChange={(e) => setProfileDetails({ ...profileDetails, oneLiner: e.currentTarget.value })}
                        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                      />
                      <p className="text-xs text-slate-500">Kısa, tek cümle; yatırımcı kartlarında görünecek.</p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700" htmlFor="sectorMatch">
                        Sektör (Match)
                      </label>
                      <select
                        id="sectorMatch"
                        value={profileDetails.sector}
                        onChange={(e) => setProfileDetails({ ...profileDetails, sector: e.currentTarget.value })}
                        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                      >
                        <option value="">Seçiniz</option>
                        <option value="ai">AI</option>
                        <option value="saas">SaaS</option>
                        <option value="fintech">Fintech</option>
                        <option value="ecommerce">E-commerce</option>
                        <option value="healthtech">Healthtech</option>
                        <option value="edtech">Edtech</option>
                        <option value="marketplace">Marketplace</option>
                        <option value="cybersecurity">Cybersecurity</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700" htmlFor="stage">
                        Aşama (Stage)
                      </label>
                      <select
                        id="stage"
                        value={profileDetails.stage}
                        onChange={(e) => setProfileDetails({ ...profileDetails, stage: e.currentTarget.value })}
                        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                      >
                        <option value="">Seçiniz</option>
                        <option value="idea">Idea</option>
                        <option value="mvp">MVP</option>
                        <option value="preseed">Pre-Seed</option>
                        <option value="seed">Seed</option>
                        <option value="series_a">Series A</option>
                        <option value="series_b_plus">Series B+</option>
                      </select>
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <label className="text-sm font-semibold text-slate-700" htmlFor="ticketUsd">
                        Hedef Fon (Ticket) - USD
                      </label>
                      <input
                        id="ticketUsd"
                        inputMode="numeric"
                        placeholder="500000"
                        value={profileDetails.fundraisingTargetUsd}
                        onChange={(e) =>
                          setProfileDetails({
                            ...profileDetails,
                            fundraisingTargetUsd: e.currentTarget.value.replace(/[^\d]/g, ""),
                          })
                        }
                        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                      />
                      <p className="text-xs text-slate-500">Örn: 250000 veya 1000000</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  type="button"
                  className="flex-1 rounded-xl border border-black/10 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50 transition"
                  onClick={() => setStep("basic-info")}
                >
                  Geri
                </button>

                <button
                  type="button"
                  className={`flex-1 rounded-xl px-5 py-3 font-extrabold text-white bg-gradient-to-r ${config.gradient} hover:opacity-95 transition shadow-lg`}
                  onClick={handleProfileDetails}
                >
                  Devam Et <ArrowRight className="inline h-4 w-4 ml-2" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY */}
        {step === "security" && (
          <div className="rounded-2xl border-2 border-black/10 bg-white/80 backdrop-blur shadow-2xl">
            <div className="p-6 border-b border-black/5 text-center">
              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div className="text-xl font-semibold text-slate-900">Güvenlik</div>
              <div className="text-sm text-slate-600 mt-1">Hesabınız için güçlü bir şifre belirleyin</div>
            </div>

            <div className="p-6 space-y-6">
              {submitError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {submitError}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="password">
                  Şifre
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={security.password}
                    onChange={(e) => setSecurity({ ...security, password: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pr-12 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500">En az 8 karakter, 1 büyük harf, 1 küçük harf, 1 rakam</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor="confirmPassword">
                  Şifre Tekrar
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={security.confirmPassword}
                    onChange={(e) => setSecurity({ ...security, confirmPassword: e.currentTarget.value })}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 pr-12 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Requirements box */}
              <div className="space-y-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
                <h4 className="text-sm font-semibold flex items-center gap-2 text-slate-900">
                  <Shield className="h-4 w-4 text-blue-600" />
                  Şifre Gereksinimleri
                </h4>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={cx("h-3 w-3", security.password.length >= 8 ? "text-green-600" : "text-slate-300")}
                    />
                    En az 8 karakter
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={cx("h-3 w-3", /[A-Z]/.test(security.password) ? "text-green-600" : "text-slate-300")}
                    />
                    En az 1 büyük harf
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={cx("h-3 w-3", /[a-z]/.test(security.password) ? "text-green-600" : "text-slate-300")}
                    />
                    En az 1 küçük harf
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={cx("h-3 w-3", /[0-9]/.test(security.password) ? "text-green-600" : "text-slate-300")}
                    />
                    En az 1 rakam
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={cx(
                        "h-3 w-3",
                        security.confirmPassword.length > 0 && security.password === security.confirmPassword
                          ? "text-green-600"
                          : "text-slate-300"
                      )}
                    />
                    Şifreler eşleşmeli
                  </li>
                </ul>
              </div>

              {/* Terms */}
              <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.currentTarget.checked)}
                  className="mt-1 h-4 w-4 rounded border-black/20 accent-violet-600"
                />
                <span className="leading-relaxed">
                  <a href="#" className="text-violet-700 font-semibold hover:underline">
                    Kullanım Koşullarını
                  </a>{" "}
                  ve{" "}
                  <a href="#" className="text-violet-700 font-semibold hover:underline">
                    Gizlilik Politikasını
                  </a>{" "}
                  okudum, kabul ediyorum
                </span>
              </label>

              <div className="flex gap-4">
                <button
                  type="button"
                  className="flex-1 rounded-xl border border-black/10 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50 transition"
                  onClick={() => setStep("profile-details")}
                  disabled={submitting}
                >
                  Geri
                </button>

                <button
                  type="button"
                  className={`flex-1 rounded-xl px-5 py-3 font-extrabold text-white bg-gradient-to-r ${config.gradient} hover:opacity-95 transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed`}
                  onClick={handleSecurity}
                  disabled={!canSecuritySubmit}
                >
                  {submitting ? "Oluşturuluyor..." : "Hesap Oluştur"} <Sparkles className="inline h-4 w-4 ml-2" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SUCCESS */}
        {step === "success" && (
          <div className="rounded-2xl border-2 border-black/10 bg-white/90 backdrop-blur shadow-2xl">
            <div className="p-12 text-center">
              <div className="h-20 w-20 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mx-auto mb-6 animate-bounce">
                <CheckCircle2 className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-3xl font-semibold text-slate-900 mb-4">Hoş Geldiniz! 🎉</h2>
              <p className="text-slate-600 mb-8 max-w-md mx-auto">
                Hesabınız başarıyla oluşturuldu. E-posta adresinize bir doğrulama linki gönderdik.
              </p>
              <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span>E-posta doğrulama sayfasına yönlendiriliyorsunuz...</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        {step !== "success" && (
          <div className="mt-8 text-center">
            <div className="inline-flex items-center gap-2 text-sm text-slate-500">
              <Shield className="h-4 w-4" />
              <span>Tüm verileriniz 256-bit SSL şifreleme ile korunmaktadır</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
