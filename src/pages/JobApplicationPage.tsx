import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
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
import { Badge } from "../components/ui/badge";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  Briefcase,
  User,
  Mail,
  Phone,
  FileText,
  Linkedin,
  Github,
  Globe,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";

type ApplicationType = "job" | "internship";

const JOB_POSITIONS = [
  "Junior Frontend Developer",
  "Junior Backend Developer",
  "Junior Full-Stack Developer",
  "Junior UX/UI Designer",
  "Growth & Marketing Specialist",
  "Business Development Associate",
];

const INTERNSHIP_POSITIONS = [
  "Software Engineering Intern",
  "Product Management Intern",
  "Data Science Intern",
  "UI/UX Design Intern",
];

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const STORAGE_BUCKET = "career-applications";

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

function sanitizeFileName(name: string) {
  const dotIndex = name.lastIndexOf(".");
  const base = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const ext = dotIndex > 0 ? name.slice(dotIndex).toLowerCase() : "";
  const safeBase = slugify(base) || "cv";
  return `${safeBase}${ext}`;
}

export function JobApplicationPage() {
  const [searchParams] = useSearchParams();

  const rawType = searchParams.get("type");
  const applicationType: ApplicationType =
    rawType === "internship" ? "internship" : "job";

  const prefilledPosition = (searchParams.get("position") || "").trim();

  const positions =
    applicationType === "internship" ? INTERNSHIP_POSITIONS : JOB_POSITIONS;

  const pageTitle =
    applicationType === "internship" ? "Staj Başvurusu" : "İş Başvurusu";

  const pageDescription =
    applicationType === "internship"
      ? "ScaleVestX staj programına katılmak için başvuru formunu doldurun"
      : "ScaleVestX ekibine katılmak için başvuru formunu doldurun";

  const successText =
    applicationType === "internship"
      ? "Staj başvurunuz başarıyla alındı. Ekibimiz başvurunuzu inceleyip en kısa sürede sizinle iletişime geçecektir."
      : "Başvurunuz başarıyla alındı. İnsan kaynakları ekibimiz başvurunuzu inceleyip en kısa sürede sizinle iletişime geçecektir.";

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvFileName, setCvFileName] = useState("");

  const [formData, setFormData] = useState({
    position: prefilledPosition,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    linkedIn: "",
    github: "",
    portfolio: "",
    coverLetter: "",
    availability: "",
    expectedSalary: "",
    referral: "",
    consent: false,
  });

  useEffect(() => {
    if (prefilledPosition) {
      setFormData((prev) => ({
        ...prev,
        position: prefilledPosition,
      }));
    }
  }, [prefilledPosition]);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const lightCardClass =
    "bg-white text-slate-900 border border-slate-200/80 shadow-sm";

  const titleIconClass = "h-5 w-5 text-blue-600";
  const sectionDescClass = "text-slate-600";
  const labelClass = "text-slate-900";
  const inputClass =
    "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-500/50";

  const isFormValid = useMemo(() => {
    return Boolean(
      formData.position &&
        formData.firstName.trim() &&
        formData.lastName.trim() &&
        formData.email.trim() &&
        formData.phone.trim() &&
        formData.availability &&
        formData.consent &&
        cvFile
    );
  }, [formData, cvFile]);

  const openFilePicker = () => fileInputRef.current?.click();

  const onPickFile = (file?: File | null) => {
    setSubmitError("");

    if (!file) {
      setCvFile(null);
      setCvFileName("");
      return;
    }

    const fileNameLower = file.name.toLowerCase();
    const isPdfMime = file.type === "application/pdf";
    const isPdfExt = fileNameLower.endsWith(".pdf");

    if (!isPdfMime && !isPdfExt) {
      setCvFile(null);
      setCvFileName("");
      setSubmitError("Lütfen yalnızca PDF formatında CV yükleyin.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setCvFile(null);
      setCvFileName("");
      setSubmitError("CV dosyası en fazla 5 MB olabilir.");
      return;
    }

    setCvFile(file);
    setCvFileName(file.name);
  };

  const resetForm = () => {
    setFormData({
      position: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      linkedIn: "",
      github: "",
      portfolio: "",
      coverLetter: "",
      availability: "",
      expectedSalary: "",
      referral: "",
      consent: false,
    });
    setCvFile(null);
    setCvFileName("");
    setSubmitError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submitting) return;
    setSubmitError("");

    if (!isFormValid || !cvFile) {
      setSubmitError(
        "Lütfen zorunlu alanları doldurun ve PDF formatında CV yükleyin."
      );
      return;
    }

    try {
      setSubmitting(true);

      const applicationId = crypto.randomUUID();
      const safeFileName = sanitizeFileName(cvFile.name);
      const timestamp = Date.now();
      const storagePath = `${applicationType}/${applicationId}/${timestamp}_${safeFileName}`;

      const uploadResult = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, cvFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: "application/pdf",
        });

      if (uploadResult.error) {
        throw new Error(
          `CV yüklenemedi: ${uploadResult.error.message || "storage hatası"}`
        );
      }

      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();

      const { error: insertError } = await supabase
        .from("career_applications")
        .insert({
          id: applicationId,
          application_type: applicationType,
          status: "new",

          position_code: slugify(formData.position),
          position_title: formData.position.trim(),

          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          full_name: fullName,

          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim() || null,

          university: null,
          department: null,
          academic_year: null,

          linkedin_url: formData.linkedIn.trim() || null,
          github_url: formData.github.trim() || null,
          portfolio_url: formData.portfolio.trim() || null,
          instagram_url: null,

          motivation_text: null,
          experience_text: null,
          cover_letter_text: formData.coverLetter.trim() || null,

          available_start_time: formData.availability || null,
          salary_expectation: formData.expectedSalary.trim() || null,
          referral_source: formData.referral || null,

          consent_privacy: formData.consent,
          consent_contact: false,

          cv_file_path: storagePath,
          cv_file_name: cvFile.name,
          cv_file_size: cvFile.size,
          cv_mime_type: "application/pdf",

          extra_data: {},
        });

      if (insertError) {
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
        throw new Error(
          `Başvuru kaydedilemedi: ${insertError.message || "insert hatası"}`
        );
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.";
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 flex items-center justify-center p-4">
        <Card className={`max-w-2xl w-full ${lightCardClass}`}>
          <CardContent className="p-10 text-center">
            <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            </div>

            <h1 className="text-3xl font-semibold text-slate-900 mb-3">
              Başvurunuz Alındı!
            </h1>

            <p className="text-base text-slate-700 mb-8">
              {formData.firstName || "Başvurunuz"} için teşekkür ederiz.{" "}
              {successText}
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-8 text-left">
              <h3 className="text-slate-900 font-semibold mb-4">Başvuru Özeti</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Başvuru Tipi:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {applicationType === "internship" ? "Staj" : "İş"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Pozisyon:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.position || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">E-posta:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.email || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Telefon:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.phone || "-"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="!bg-white !text-slate-900 !border-slate-300 hover:!bg-slate-50"
                onClick={() => {
                  resetForm();
                  setSubmitted(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <span className="!text-slate-900">Yeni Başvuru</span>
              </Button>

              <Link to="/career">
                <Button
                  variant="outline"
                  size="lg"
                  className="!bg-white !text-slate-900 !border-slate-300 hover:!bg-slate-50"
                >
                  <span className="!text-slate-900">Kariyer Sayfasına Dön</span>
                </Button>
              </Link>

              <Link to="/">
                <Button
                  size="lg"
                  className="!bg-blue-600 hover:!bg-blue-700 !text-white"
                >
                  <span className="!text-white">Ana Sayfaya Git</span>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <div className="mb-8">
          <div className="mb-4">
            <Link
              to="/career"
              className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm font-medium">Kariyer Sayfasına Dön</span>
            </Link>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl font-semibold text-slate-900 mb-2">
                {pageTitle}
              </h1>
              <p className="text-base text-slate-600">{pageDescription}</p>
            </div>

            <Badge className="gap-2 bg-blue-600 text-white border-0">
              <Briefcase className="h-4 w-4" />
              {positions.length} Pozisyon
            </Badge>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {submitError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Briefcase className={titleIconClass} />
                Pozisyon Seçimi
              </CardTitle>
              <CardDescription className={sectionDescClass}>
                Başvurmak istediğiniz pozisyonu seçin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="position" className={labelClass}>
                  Pozisyon *
                </Label>
                <Select
                  value={formData.position}
                  onValueChange={(value) => handleChange("position", value)}
                  required
                >
                  <SelectTrigger id="position" className={inputClass}>
                    <SelectValue placeholder="Pozisyon seçin..." />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((position) => (
                      <SelectItem key={position} value={position}>
                        {position}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <User className={titleIconClass} />
                Kişisel Bilgiler
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className={labelClass}>
                    Ad *
                  </Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => handleChange("firstName", e.target.value)}
                    placeholder="Adınız"
                    required
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className={labelClass}>
                    Soyad *
                  </Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => handleChange("lastName", e.target.value)}
                    placeholder="Soyadınız"
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className={`flex items-center gap-2 ${labelClass}`}
                  >
                    <Mail className="h-4 w-4 text-slate-700" />
                    E-posta *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="ornek@email.com"
                    required
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="phone"
                    className={`flex items-center gap-2 ${labelClass}`}
                  >
                    <Phone className="h-4 w-4 text-slate-700" />
                    Telefon *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="+90 555 123 45 67"
                    required
                    className={inputClass}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Globe className={titleIconClass} />
                Profesyonel Bağlantılar
              </CardTitle>
              <CardDescription className={sectionDescClass}>
                LinkedIn, GitHub, Portfolio vb. (Opsiyonel)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label
                  htmlFor="linkedIn"
                  className={`flex items-center gap-2 ${labelClass}`}
                >
                  <Linkedin className="h-4 w-4 text-slate-700" />
                  LinkedIn Profili
                </Label>
                <Input
                  id="linkedIn"
                  type="url"
                  value={formData.linkedIn}
                  onChange={(e) => handleChange("linkedIn", e.target.value)}
                  placeholder="https://linkedin.com/in/kullanici-adi"
                  className={inputClass}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="github"
                  className={`flex items-center gap-2 ${labelClass}`}
                >
                  <Github className="h-4 w-4 text-slate-700" />
                  GitHub Profili
                </Label>
                <Input
                  id="github"
                  type="url"
                  value={formData.github}
                  onChange={(e) => handleChange("github", e.target.value)}
                  placeholder="https://github.com/kullanici-adi"
                  className={inputClass}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="portfolio"
                  className={`flex items-center gap-2 ${labelClass}`}
                >
                  <Globe className="h-4 w-4 text-slate-700" />
                  Portfolio / Website
                </Label>
                <Input
                  id="portfolio"
                  type="url"
                  value={formData.portfolio}
                  onChange={(e) => handleChange("portfolio", e.target.value)}
                  placeholder="https://portfolio-sitesi.com"
                  className={inputClass}
                />
              </div>
            </CardContent>
          </Card>

          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <FileText className={titleIconClass} />
                CV Yükleme
              </CardTitle>
              <CardDescription className={sectionDescClass}>
                CV'nizi yalnızca PDF formatında yükleyin (Max 5MB)
              </CardDescription>
            </CardHeader>

            <CardContent>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0])}
              />

              <div
                role="button"
                tabIndex={0}
                onClick={openFilePicker}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") openFilePicker();
                }}
                className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center hover:border-blue-500/40 hover:bg-slate-50/80 transition cursor-pointer"
              >
                <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                  <Upload className="h-6 w-6 text-slate-700" />
                </div>

                <p className="text-sm font-medium text-slate-800 mb-2">
                  PDF dosyasını sürükleyip bırakın veya seçmek için tıklayın
                </p>

                <p className="text-xs text-slate-600">PDF (Max 5MB)</p>

                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 border-slate-300 text-slate-900"
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openFilePicker();
                  }}
                >
                  Dosya Seç
                </Button>

                {cvFileName && (
                  <div className="mt-4 text-sm text-slate-700">
                    Seçilen dosya:{" "}
                    <span className="font-semibold text-slate-900">
                      {cvFileName}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="text-slate-900">Ön Yazı</CardTitle>
              <CardDescription className={sectionDescClass}>
                Neden bu pozisyon için uygun olduğunuzu kısaca açıklayın
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={formData.coverLetter}
                onChange={(e) => handleChange("coverLetter", e.target.value)}
                placeholder="Kendinizi ve motivasyonunuzu kısaca tanıtın..."
                className={`min-h-[150px] ${inputClass}`}
              />
            </CardContent>
          </Card>

          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="text-slate-900">Ek Bilgiler</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="availability" className={labelClass}>
                  Ne Zaman Başlayabilirsiniz? *
                </Label>
                <Select
                  value={formData.availability}
                  onValueChange={(value) => handleChange("availability", value)}
                  required
                >
                  <SelectTrigger id="availability" className={inputClass}>
                    <SelectValue placeholder="Seçiniz..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Hemen</SelectItem>
                    <SelectItem value="2weeks">2 hafta içinde</SelectItem>
                    <SelectItem value="1month">1 ay içinde</SelectItem>
                    <SelectItem value="2months">2 ay içinde</SelectItem>
                    <SelectItem value="flexible">Esnek</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expectedSalary" className={labelClass}>
                  Ücret Beklentiniz (Opsiyonel)
                </Label>
                <Input
                  id="expectedSalary"
                  value={formData.expectedSalary}
                  onChange={(e) => handleChange("expectedSalary", e.target.value)}
                  placeholder={
                    applicationType === "internship"
                      ? "Ör: 8.000 TL"
                      : "Ör: 25.000 - 35.000 TL"
                  }
                  className={inputClass}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="referral" className={labelClass}>
                  Bizi Nasıl Duydunuz?
                </Label>
                <Select
                  value={formData.referral}
                  onValueChange={(value) => handleChange("referral", value)}
                >
                  <SelectTrigger id="referral" className={inputClass}>
                    <SelectValue placeholder="Seçiniz..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="referral">Arkadaş Tavsiyesi</SelectItem>
                    <SelectItem value="university">Üniversite</SelectItem>
                    <SelectItem value="other">Diğer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className={lightCardClass}>
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="consent"
                  checked={formData.consent}
                  onCheckedChange={(checked) =>
                    handleChange("consent", checked as boolean)
                  }
                  required
                />
                <Label
                  htmlFor="consent"
                  className="text-sm leading-relaxed cursor-pointer text-slate-700"
                >
                  Kişisel verilerimin başvuru değerlendirmesi amacıyla
                  işlenmesini kabul ediyorum. Başvuru sürecinin tamamlanmasının
                  ardından verilerimin silinebileceğini biliyorum.
                  <Link
                    to="/privacy"
                    className="text-blue-600 hover:underline ml-1 font-medium"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Gizlilik Politikası
                  </Link>
                </Label>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4">
            <Link to="/career" className="flex-1">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full border-slate-300 text-slate-900"
                disabled={submitting}
              >
                İptal
              </Button>
            </Link>

            <Button
              type="submit"
              size="lg"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={!isFormValid || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Gönderiliyor...
                </>
              ) : (
                "Başvuruyu Gönder"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}