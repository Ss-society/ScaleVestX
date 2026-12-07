import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Progress } from "../components/ui/progress";
import { Separator } from "../components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";

import {
  ArrowLeft,
  Star,
  Award,
  Briefcase,
  GraduationCap,
  MapPin,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Clock,
  Users,
  Target,
  Linkedin,
  Globe,
  Mail,
  DollarSign,
  TrendingUp,
  Zap,
} from "lucide-react";

type AdvisorProfileRow = {
  id: string;
  user_id: string;
  public_slug: string | null;
  display_name: string;
  title: string | null;
  avatar_url: string | null;
  is_verified: boolean;
  is_premium: boolean;
  is_active: boolean;
  short_bio: string | null;
  about_text: string | null;
  location_text: string | null;
  hourly_rate: number | null;
  years_experience_text: string | null;
  response_time_text: string | null;
  total_sessions: number;
  success_rate: number | null;
  rating_avg: number;
  rating_count: number;
  total_funding_helped_text: string | null;
  featured_badge_text: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  contact_email: string | null;
};

type ExpertiseRow = {
  id: string;
  expertise_name: string;
  sort_order: number;
};

type LanguageRow = {
  id: string;
  language_name: string;
  sort_order: number;
};

type EducationRow = {
  id: string;
  degree: string;
  school: string;
  year_text: string | null;
  sort_order: number;
};

type WorkExperienceRow = {
  id: string;
  role_title: string;
  company_name: string;
  period_text: string | null;
  description_text: string | null;
  sort_order: number;
};

type ServiceRow = {
  id: string;
  service_name: string;
  service_slug: string | null;
  description_text: string | null;
  duration_text: string | null;
  price_amount: number | null;
  currency_code: string;
  icon_name: string | null;
  is_active: boolean;
  sort_order: number;
};

type CertificationRow = {
  id: string;
  certification_name: string;
  sort_order: number;
};

type ReviewRow = {
  id: string;
  reviewer_name: string;
  reviewer_avatar_text: string | null;
  reviewer_company: string | null;
  rating: number;
  review_text: string;
  review_date_text: string | null;
  is_published: boolean;
  sort_order: number;
};

function renderStars(rating: number) {
  return [...Array(5)].map((_, i) => (
    <Star
      key={i}
      className={`h-5 w-5 ${
        i < Math.floor(rating)
          ? "fill-yellow-400 text-yellow-400"
          : "text-slate-300"
      }`}
    />
  ));
}

function serviceIconByName(iconName?: string | null) {
  switch (iconName) {
    case "MessageSquare":
      return MessageSquare;
    case "Target":
      return Target;
    case "TrendingUp":
      return TrendingUp;
    case "Zap":
      return Zap;
    default:
      return Briefcase;
  }
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("");
}

export function AdvisorProfilePage() {
  const { slug } = useParams<{ slug: string }>();

  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [showBookingDialog, setShowBookingDialog] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState("");
  const [profile, setProfile] = useState<AdvisorProfileRow | null>(null);

  const [expertise, setExpertise] = useState<ExpertiseRow[]>([]);
  const [languages, setLanguages] = useState<LanguageRow[]>([]);
  const [education, setEducation] = useState<EducationRow[]>([]);
  const [workExperience, setWorkExperience] = useState<WorkExperienceRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [certifications, setCertifications] = useState<CertificationRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  useEffect(() => {
    let alive = true;

    async function load() {
      if (!slug) {
        setErrorText("Danışman bulunamadı.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorText("");

      const { data: p, error: pErr } = await supabase
        .from("advisor_profiles")
        .select("*")
        .eq("public_slug", slug)
        .eq("is_active", true)
        .single();

      if (pErr || !p) {
        if (alive) {
          setErrorText("Danışman profili bulunamadı.");
          setLoading(false);
        }
        return;
      }

      const profileRow = p as AdvisorProfileRow;

      const [
        expRes,
        langRes,
        eduRes,
        workRes,
        svcRes,
        certRes,
        revRes,
      ] = await Promise.all([
        supabase
          .from("advisor_profile_expertise")
          .select("id, expertise_name, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .order("sort_order", { ascending: true }),

        supabase
          .from("advisor_profile_languages")
          .select("id, language_name, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .order("sort_order", { ascending: true }),

        supabase
          .from("advisor_profile_education")
          .select("id, degree, school, year_text, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .order("sort_order", { ascending: true }),

        supabase
          .from("advisor_profile_work_experience")
          .select("id, role_title, company_name, period_text, description_text, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .order("sort_order", { ascending: true }),

        supabase
          .from("advisor_profile_services")
          .select("id, service_name, service_slug, description_text, duration_text, price_amount, currency_code, icon_name, is_active, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),

        supabase
          .from("advisor_profile_certifications")
          .select("id, certification_name, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .order("sort_order", { ascending: true }),

        supabase
          .from("advisor_profile_reviews")
          .select("id, reviewer_name, reviewer_avatar_text, reviewer_company, rating, review_text, review_date_text, is_published, sort_order")
          .eq("advisor_profile_id", profileRow.id)
          .eq("is_published", true)
          .order("sort_order", { ascending: true }),
      ]);

      if (!alive) return;

      setProfile(profileRow);
      setExpertise((expRes.data || []) as ExpertiseRow[]);
      setLanguages((langRes.data || []) as LanguageRow[]);
      setEducation((eduRes.data || []) as EducationRow[]);
      setWorkExperience((workRes.data || []) as WorkExperienceRow[]);
      setServices((svcRes.data || []) as ServiceRow[]);
      setCertifications((certRes.data || []) as CertificationRow[]);
      setReviews((revRes.data || []) as ReviewRow[]);
      setLoading(false);
    }

    load();

    return () => {
      alive = false;
    };
  }, [slug]);

  const stats = useMemo(() => {
    if (!profile) return [];

    return [
      {
        label: "Toplam Danışmanlık",
        value: `${profile.total_sessions}+`,
        icon: Users,
      },
      {
        label: "Toplam Fon",
        value: profile.total_funding_helped_text || "—",
        icon: DollarSign,
      },
      {
        label: "Başarı Oranı",
        value: profile.success_rate ? `%${profile.success_rate}` : "—",
        icon: Target,
      },
      {
        label: "Ortalama Derecelendirme",
        value: `${profile.rating_avg}/5`,
        icon: Star,
      },
    ];
  }, [profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-white text-slate-900 [color-scheme:light]">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center text-slate-700">Danışman profili yükleniyor...</div>
        </div>
      </div>
    );
  }

  if (errorText || !profile) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-white text-slate-900 [color-scheme:light]">
        <div className="bg-white/90 border-b border-slate-200 sticky top-0 z-10 backdrop-blur-sm text-slate-900">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <Link to="/#danismanlar">
              <Button
                variant="ghost"
                className="gap-2 hover:gap-3 transition-all hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4 text-slate-800" />
                <span className="text-slate-900 font-medium">Tüm Danışmanlar</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <Card className="bg-white border border-slate-300 shadow-sm max-w-2xl mx-auto">
            <CardContent className="p-10 text-center">
              <h1 className="text-2xl text-slate-900 font-semibold mb-3">Profil Bulunamadı</h1>
              <p className="text-slate-600 mb-6">
                {errorText || "İstediğiniz danışman profili bulunamadı."}
              </p>
              <Link to="/#danismanlar">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Danışmanlara Dön
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const avatarText = initialsFromName(profile.display_name);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-white text-slate-900 [color-scheme:light]">
      {/* Header */}
      <div className="bg-white/90 border-b border-slate-200 sticky top-0 z-10 backdrop-blur-sm text-slate-900">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link to="/#danismanlar">
            <Button
              variant="ghost"
              className="gap-2 hover:gap-3 transition-all hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4 text-slate-800" />
              <span className="text-slate-900 font-medium">Tüm Danışmanlar</span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main */}
          <div className="lg:col-span-2 space-y-6">
            <Card
              className={`${
                profile.is_premium
                  ? "border-2 border-blue-600 shadow-xl shadow-blue-600/10"
                  : "border border-slate-200 shadow-sm"
              } overflow-hidden bg-white`}
            >
              {profile.is_premium && (
                <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-fuchsia-600 text-white px-6 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-white" />
                    <span className="font-medium text-white">Premium Danışman</span>
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-white text-blue-700 border border-white/70"
                  >
                    {profile.featured_badge_text || "Öne Çıkan"}
                  </Badge>
                </div>
              )}

              <CardContent className="p-8">
                <div className="flex flex-col md:flex-row gap-6">
                  <Avatar
                    className={`h-32 w-32 mt-12 ${
                      profile.is_premium
                        ? "ring-4 ring-blue-600/40 shadow-2xl"
                        : "ring-2 ring-slate-200"
                    } bg-white`}
                  >
                    <AvatarFallback
                      className={`text-4xl ${
                        profile.is_premium
                          ? "bg-gradient-to-br from-blue-600 to-purple-600 text-white"
                          : "bg-slate-100 text-slate-900"
                      }`}
                    >
                      {avatarText}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <h1 className="text-3xl text-slate-900 font-semibold">
                            {profile.display_name}
                          </h1>
                          {profile.is_verified && (
                            <Badge className="gap-1 bg-green-100 text-green-700 border-green-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Doğrulanmış
                            </Badge>
                          )}
                        </div>

                        <p className="text-xl text-slate-700 mb-3">
                          {profile.title || "Danışman"}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4 text-blue-600" />
                            {profile.location_text || "Konum belirtilmedi"}
                          </div>
                          <div className="flex items-center gap-1">
                            <Briefcase className="h-4 w-4 text-blue-600" />
                            {profile.years_experience_text || "Deneyim bilgisi yok"}
                          </div>
                          {certifications[0] && (
                            <div className="flex items-center gap-1">
                              <Target className="h-4 w-4 text-emerald-600" />
                              {certifications[0].certification_name}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          {renderStars(profile.rating_avg)}
                        </div>
                        <span className="text-xl text-slate-900 font-semibold">
                          {profile.rating_avg}
                        </span>
                        <span className="text-sm text-slate-600">
                          ({profile.rating_count} değerlendirme)
                        </span>
                      </div>

                      <Separator orientation="vertical" className="h-6 bg-slate-200" />

                      <div className="text-sm text-slate-600">
                        {profile.total_sessions} oturum tamamlandı
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {expertise.slice(0, 6).map((skill) => (
                        <Badge
                          key={skill.id}
                          variant="outline"
                          className="border-slate-200 bg-white text-slate-800 hover:bg-blue-600 hover:text-white hover:border-blue-600/30 transition-colors"
                        >
                          {skill.expertise_name}
                        </Badge>
                      ))}
                      {expertise.length > 6 && (
                        <Badge
                          variant="outline"
                          className="border-slate-200 bg-white text-slate-800"
                        >
                          +{expertise.length - 6} daha
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-200">
                  {stats.map((stat, index) => (
                    <div
                      key={index}
                      className="text-center p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-200/60"
                    >
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <stat.icon className="h-4 w-4 text-blue-600" />
                        <span className="text-xs text-slate-700">{stat.label}</span>
                      </div>
                      <p className="text-lg text-slate-900 font-semibold">{stat.value}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Tabs defaultValue="about" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4 bg-slate-100 p-1 border border-slate-200 rounded-2xl">
                <TabsTrigger
                  value="about"
                  className="text-slate-800 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
                >
                  Hakkında
                </TabsTrigger>
                <TabsTrigger
                  value="experience"
                  className="text-slate-800 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
                >
                  Deneyim
                </TabsTrigger>
                <TabsTrigger
                  value="services"
                  className="text-slate-800 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
                >
                  Hizmetler
                </TabsTrigger>
                <TabsTrigger
                  value="reviews"
                  className="text-slate-800 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
                >
                  Değerlendirmeler
                </TabsTrigger>
              </TabsList>

              <TabsContent value="about" className="space-y-6">
                <Card className="bg-white border border-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-2xl">
                  <CardHeader>
                    <CardTitle className="text-slate-900">Hakkımda</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                      {profile.about_text || profile.short_bio || "Açıklama girilmemiş."}
                    </p>
                  </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="bg-white border border-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-2xl">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-slate-900">
                        <GraduationCap className="h-5 w-5 text-blue-600" />
                        Eğitim
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {education.length === 0 ? (
                        <p className="text-sm text-slate-600">Eğitim kaydı yok.</p>
                      ) : (
                        education.map((edu) => (
                          <div
                            key={edu.id}
                            className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200/60"
                          >
                            <div className="h-10 w-10 rounded-full bg-blue-600/10 flex items-center justify-center flex-shrink-0 border border-blue-600/10">
                              <GraduationCap className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{edu.degree}</p>
                              <p className="text-sm text-slate-700">{edu.school}</p>
                              <p className="text-xs text-slate-600">{edu.year_text || "—"}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card className="bg-white border border-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-2xl">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-slate-900">
                        <Award className="h-5 w-5 text-blue-600" />
                        Sertifikalar
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {certifications.length === 0 ? (
                        <p className="text-sm text-slate-600">Sertifika kaydı yok.</p>
                      ) : (
                        certifications.map((cert) => (
                          <div
                            key={cert.id}
                            className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200/60"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            <span className="text-sm text-slate-800">
                              {cert.certification_name}
                            </span>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="experience" className="space-y-6">
                <Card className="bg-white border border-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-2xl">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-slate-900">
                      <Briefcase className="h-5 w-5 text-blue-600" />
                      İş Deneyimi
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {workExperience.length === 0 ? (
                      <p className="text-sm text-slate-600">İş deneyimi kaydı yok.</p>
                    ) : (
                      workExperience.map((work) => (
                        <div
                          key={work.id}
                          className="relative pl-8 pb-6 border-l-2 border-slate-200 last:border-0 last:pb-0"
                        >
                          <div className="absolute left-0 top-0 -translate-x-1/2 h-4 w-4 rounded-full bg-blue-600 ring-4 ring-white" />
                          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/60">
                            <p className="font-medium text-lg mb-1 text-slate-900">
                              {work.role_title}
                            </p>
                            <p className="text-sm text-blue-600 mb-1">{work.company_name}</p>
                            <p className="text-xs text-slate-600 mb-2 flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-slate-600" />
                              {work.period_text || "—"}
                            </p>
                            <p className="text-sm text-slate-700">
                              {work.description_text || "Açıklama yok."}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="services" className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {services.length === 0 ? (
                    <Card className="bg-white border border-slate-300 shadow-sm md:col-span-2">
                      <CardContent className="p-8 text-center text-slate-600">
                        Hizmet kaydı bulunmuyor.
                      </CardContent>
                    </Card>
                  ) : (
                    services.map((service, index) => {
                      const ServiceIcon = serviceIconByName(service.icon_name);
                      return (
                        <Card
                          key={service.id}
                          className={`cursor-pointer transition-all hover:shadow-xl hover:scale-105 bg-white border border-slate-200 ${
                            selectedService === index ? "ring-2 ring-blue-600/60" : ""
                          }`}
                          onClick={() => setSelectedService(index)}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-start gap-4 mb-4">
                              <div className="h-12 w-12 rounded-lg bg-blue-600/10 flex items-center justify-center border border-blue-600/10">
                                <ServiceIcon className="h-6 w-6 text-blue-600" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-medium mb-1 text-slate-900">
                                  {service.service_name}
                                </h3>
                                <p className="text-sm text-slate-600">
                                  {service.duration_text || "Süre belirtilmedi"}
                                </p>
                              </div>
                            </div>

                            <p className="text-sm text-slate-700 mb-4">
                              {service.description_text || "Açıklama yok."}
                            </p>

                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-2xl text-slate-900 font-semibold">
                                  ₺{service.price_amount ?? 0}
                                </span>
                                <span className="text-sm text-slate-600 ml-1">
                                  / {service.duration_text || "paket"}
                                </span>
                              </div>
                              <Button
                                size="sm"
                                onClick={() => setShowBookingDialog(true)}
                                className="bg-blue-600 text-white hover:bg-blue-700 border border-blue-600"
                              >
                                Rezervasyon Yap
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </TabsContent>

              <TabsContent value="reviews" className="space-y-6">
                <Card className="bg-white border border-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-2xl">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-slate-900">
                        Müşteri Değerlendirmeleri
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                        <span className="text-xl text-slate-900 font-semibold">
                          {profile.rating_avg}
                        </span>
                        <span className="text-sm text-slate-600">
                          ({profile.rating_count} değerlendirme)
                        </span>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      {[5, 4, 3, 2, 1].map((stars) => (
                        <div key={stars} className="flex items-center gap-3">
                          <span className="text-sm w-16 text-slate-700">{stars} yıldız</span>
                          <Progress
                            value={
                              stars === 5 ? 85 : stars === 4 ? 12 : stars === 3 ? 3 : 0
                            }
                            className="flex-1"
                          />
                          <span className="text-sm text-slate-600 w-12 text-right">
                            {stars === 5 ? "85%" : stars === 4 ? "12%" : stars === 3 ? "3%" : "0%"}
                          </span>
                        </div>
                      ))}
                    </div>

                    <Separator className="bg-slate-200" />

                    {reviews.length === 0 ? (
                      <p className="text-sm text-slate-600">Henüz değerlendirme yok.</p>
                    ) : (
                      reviews.map((review) => (
                        <div
                          key={review.id}
                          className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 space-y-3"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-12 w-12 bg-white">
                                <AvatarFallback className="bg-blue-600/10 text-blue-700 border border-blue-600/10">
                                  {review.reviewer_avatar_text || initialsFromName(review.reviewer_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-slate-900">
                                  {review.reviewer_name}
                                </p>
                                <p className="text-sm text-slate-600">
                                  {review.reviewer_company || "—"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              {[...Array(review.rating)].map((_, i) => (
                                <Star
                                  key={i}
                                  className="h-4 w-4 fill-yellow-400 text-yellow-400"
                                />
                              ))}
                            </div>
                          </div>

                          <p className="text-sm text-slate-700 leading-relaxed">
                            "{review.review_text}"
                          </p>

                          <p className="text-xs text-slate-600 flex items-center gap-1">
                            <Clock className="h-3 w-3 text-slate-600" />
                            {review.review_date_text || "—"}
                          </p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-white border border-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-slate-900">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                  Hızlı İletişim
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-4 w-4 text-emerald-700" />
                    <span className="text-sm font-medium text-emerald-900">Aktif Durum</span>
                  </div>
                  <p className="text-sm text-emerald-800">
                    Yanıt Süresi: {profile.response_time_text || "Belirtilmedi"}
                  </p>
                </div>

                <Separator className="bg-slate-200" />

                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-slate-700">Başlangıç Fiyatı</h4>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl text-slate-900 font-semibold">
                      ₺{profile.hourly_rate ?? 0}
                    </span>
                    <span className="text-sm text-slate-600">/saat</span>
                  </div>
                </div>

                <Separator className="bg-slate-200" />

                <Dialog open={showBookingDialog} onOpenChange={setShowBookingDialog}>
                  <DialogTrigger asChild>
                    <Button
                      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-90 text-white border border-blue-600/20"
                      size="lg"
                    >
                      <Calendar className="h-4 w-4 mr-2 text-white" />
                      Rezervasyon Yap
                    </Button>
                  </DialogTrigger>

                  <DialogContent className="sm:max-w-lg text-slate-900 bg-white border border-slate-200">
                    <DialogHeader>
                      <DialogTitle className="text-slate-900">Danışmanlık Rezervasyonu</DialogTitle>
                      <DialogDescription className="text-slate-700">
                        {profile.display_name} ile görüşme talebinizi iletin
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block text-slate-900">
                          Hizmet Seçin
                        </label>
                        <select className="w-full p-2 border border-slate-300 rounded-lg text-slate-900 bg-white">
                          {services.map((service) => (
                            <option key={service.id} value={service.id}>
                              {service.service_name} - ₺{service.price_amount ?? 0}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-2 block text-slate-900">
                          Tercih Edilen Tarih
                        </label>
                        <Input type="date" className="text-slate-900 bg-white" />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-2 block text-slate-900">
                          Mesajınız
                        </label>
                        <Textarea
                          placeholder="Danışmanlık konusunu kısaca açıklayın..."
                          rows={4}
                          className="text-slate-900 bg-white"
                        />
                      </div>

                      <Button
                        className="w-full bg-blue-600 text-white hover:bg-blue-700 border border-blue-600"
                        size="lg"
                      >
                        Talep Gönder
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <Button
                  variant="outline"
                  className="w-full text-slate-900 border-slate-400 hover:bg-slate-100"
                  size="lg"
                >
                  <MessageSquare className="h-4 w-4 mr-2 text-slate-700" />
                  <span className="text-slate-900 font-medium">Mesaj Gönder</span>
                </Button>

                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <p className="text-sm font-medium mb-2 text-slate-900">Diğer İletişim</p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="flex-1 bg-white text-slate-900 border-slate-300 hover:bg-slate-50"
                      asChild
                    >
                      <a href={profile.contact_email ? `mailto:${profile.contact_email}` : "#"}>
                        <Mail className="h-4 w-4 text-slate-800" />
                      </a>
                    </Button>

                    <Button
                      variant="outline"
                      size="icon"
                      className="flex-1 bg-white text-slate-900 border-slate-300 hover:bg-slate-50"
                      asChild
                    >
                      <a
                        href={profile.linkedin_url || "#"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Linkedin className="h-4 w-4 text-slate-800" />
                      </a>
                    </Button>

                    <Button
                      variant="outline"
                      size="icon"
                      className="flex-1 bg-white text-slate-900 border-slate-300 hover:bg-slate-50"
                      asChild
                    >
                      <a
                        href={profile.website_url || "#"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Globe className="h-4 w-4 text-slate-800" />
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base text-slate-900">Konuşulan Diller</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {languages.length === 0 ? (
                    <span className="text-sm text-slate-600">Dil bilgisi yok.</span>
                  ) : (
                    languages.map((lang) => (
                      <Badge
                        key={lang.id}
                        variant="outline"
                        className="bg-white text-slate-900 border-slate-300"
                      >
                        {lang.language_name}
                      </Badge>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}