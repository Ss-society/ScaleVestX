import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";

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
import { Checkbox } from "../components/ui/checkbox";
import { Badge } from "../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

import {
  ArrowLeft,
  GraduationCap,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  Calendar,
  School,
  BookOpen,
  Briefcase,
  Clock3,
  Star,
  Mail,
  Phone,
  User,
} from "lucide-react";

type InternshipType = "short_term" | "long_term";
type InternshipMode = "mandatory" | "voluntary";

const STORAGE_BUCKET = "career-applications";
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const INTERNSHIP_POSITIONS = [
  "Software Engineering Intern",
  "Product Management Intern",
  "Data Science Intern",
  "UI/UX Design Intern",
];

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

const YEAR_OPTIONS = ["1. Sınıf", "2. Sınıf", "3. Sınıf", "4. Sınıf", "Yüksek Lisans"];

const AVAILABILITY_OPTIONS = [
  { value: "2_days", label: "Haftada 2 gün" },
  { value: "3_days", label: "Haftada 3 gün" },
  { value: "4_days", label: "Haftada 4 gün" },
  { value: "5_days", label: "Haftada 5 gün" },
  { value: "full_time", label: "Tam zamanlı uygun" },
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

function sanitizeFileName(name: string) {
  const dotIndex = name.lastIndexOf(".");
  const base = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const ext = dotIndex > 0 ? name.slice(dotIndex).toLowerCase() : "";
  const safeBase = slugify(base) || "file";
  return `${safeBase}${ext}`;
}

function isPdfFile(file: File) {
  const fileNameLower = file.name.toLowerCase();
  return file.type === "application/pdf" || fileNameLower.endsWith(".pdf");
}

export function InternshipApplicationPage() {
  const [searchParams] = useSearchParams();
  const prefilledPosition = (searchParams.get("position") || "").trim();

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const cvInputRef = useRef<HTMLInputElement | null>(null);
  const transcriptInputRef = useRef<HTMLInputElement | null>(null);

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvFileName, setCvFileName] = useState("");
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);
  const [transcriptFileName, setTranscriptFileName] = useState("");

  const [formData, setFormData] = useState({
    position: prefilledPosition,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    university: "",
    department: "",
    academicYear: "",
    gpa: "",
    internshipType: "" as InternshipType | "",
    internshipMode: "" as InternshipMode | "",
    availability: "",
    startDate: "",
    endDate: "",
    motivationText: "",
    experienceText: "",
    linkedinUrl: "",
    portfolioUrl: "",
    consent: false,
  });

  useEffect(() => {
    if (prefilledPosition) {
      setFormData((prev) => ({ ...prev, position: prefilledPosition }));
    }
  }, [prefilledPosition]);

  const lightCardClass =
    "bg-white text-slate-900 border border-slate-200/80 shadow-sm";
  const titleIconClass = "h-5 w-5 text-emerald-600";
  const inputClass =
    "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-emerald-500/50";

  const heroFullBleed = "-mx-4 sm:-mx-6 lg:-mx-8";

  const isFormValid = useMemo(() => {
    return Boolean(
      formData.position &&
        formData.firstName.trim() &&
        formData.lastName.trim() &&
        formData.email.trim() &&
        formData.phone.trim() &&
        formData.university &&
        formData.department.trim() &&
        formData.academicYear &&
        formData.internshipType &&
        formData.internshipMode &&
        formData.availability &&
        formData.startDate &&
        formData.endDate &&
        formData.motivationText.trim() &&
        formData.consent &&
        cvFile &&
        transcriptFile
    );
  }, [formData, cvFile, transcriptFile]);

  function handleChange(field: string, value: string | boolean) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function openCvPicker() {
    cvInputRef.current?.click();
  }

  function openTranscriptPicker() {
    transcriptInputRef.current?.click();
  }

  function handlePdfPick(
    file: File | null | undefined,
    kind: "cv" | "transcript"
  ) {
    setSubmitError("");

    if (!file) {
      if (kind === "cv") {
        setCvFile(null);
        setCvFileName("");
      } else {
        setTranscriptFile(null);
        setTranscriptFileName("");
      }
      return;
    }

    if (!isPdfFile(file)) {
      setSubmitError(
        kind === "cv"
          ? "Lütfen CV dosyasını yalnızca PDF formatında yükleyin."
          : "Lütfen transkript dosyasını yalnızca PDF formatında yükleyin."
      );
      if (kind === "cv") {
        setCvFile(null);
        setCvFileName("");
      } else {
        setTranscriptFile(null);
        setTranscriptFileName("");
      }
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSubmitError(
        kind === "cv"
          ? "CV dosyası en fazla 5 MB olabilir."
          : "Transkript dosyası en fazla 5 MB olabilir."
      );
      if (kind === "cv") {
        setCvFile(null);
        setCvFileName("");
      } else {
        setTranscriptFile(null);
        setTranscriptFileName("");
      }
      return;
    }

    if (kind === "cv") {
      setCvFile(file);
      setCvFileName(file.name);
    } else {
      setTranscriptFile(file);
      setTranscriptFileName(file.name);
    }
  }

  function resetForm() {
    setFormData({
      position: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      university: "",
      department: "",
      academicYear: "",
      gpa: "",
      internshipType: "",
      internshipMode: "",
      availability: "",
      startDate: "",
      endDate: "",
      motivationText: "",
      experienceText: "",
      linkedinUrl: "",
      portfolioUrl: "",
      consent: false,
    });
    setCvFile(null);
    setCvFileName("");
    setTranscriptFile(null);
    setTranscriptFileName("");
    setSubmitError("");
    if (cvInputRef.current) cvInputRef.current.value = "";
    if (transcriptInputRef.current) transcriptInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setSubmitError("");

    if (!isFormValid || !cvFile || !transcriptFile) {
      setSubmitError(
        "Lütfen zorunlu alanları doldurun ve CV ile transkripti PDF formatında yükleyin."
      );
      return;
    }

    if (new Date(formData.endDate) < new Date(formData.startDate)) {
      setSubmitError("Bitiş tarihi başlangıç tarihinden önce olamaz.");
      return;
    }

    let uploadedCvPath: string | null = null;
    let uploadedTranscriptPath: string | null = null;

    try {
      setSubmitting(true);

      const applicationId = crypto.randomUUID();
      const timestamp = Date.now();

      const cvStoragePath = `internship/${applicationId}/cv_${timestamp}_${sanitizeFileName(
        cvFile.name
      )}`;
      const transcriptStoragePath = `internship/${applicationId}/transcript_${timestamp}_${sanitizeFileName(
        transcriptFile.name
      )}`;

      const cvUpload = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(cvStoragePath, cvFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: "application/pdf",
        });

      if (cvUpload.error) {
        throw new Error(`CV yüklenemedi: ${cvUpload.error.message}`);
      }
      uploadedCvPath = cvStoragePath;

      const transcriptUpload = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(transcriptStoragePath, transcriptFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: "application/pdf",
        });

      if (transcriptUpload.error) {
        throw new Error(`Transkript yüklenemedi: ${transcriptUpload.error.message}`);
      }
      uploadedTranscriptPath = transcriptStoragePath;

      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();

      const { error: insertError } = await supabase.from("career_applications").insert({
        id: applicationId,
        application_type: "internship",
        status: "new",

        position_code: slugify(formData.position),
        position_title: formData.position.trim(),

        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        full_name: fullName,

        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim() || null,

        university: formData.university || null,
        department: formData.department.trim() || null,
        academic_year: formData.academicYear || null,

        linkedin_url: formData.linkedinUrl.trim() || null,
        github_url: null,
        portfolio_url: formData.portfolioUrl.trim() || null,
        instagram_url: null,

        motivation_text: formData.motivationText.trim(),
        experience_text: formData.experienceText.trim() || null,
        cover_letter_text: null,

        available_start_time: formData.availability || null,
        salary_expectation: null,
        referral_source: null,

        consent_privacy: formData.consent,
        consent_contact: false,

        cv_file_path: cvStoragePath,
        cv_file_name: cvFile.name,
        cv_file_size: cvFile.size,
        cv_mime_type: "application/pdf",

        transcript_file_path: transcriptStoragePath,
        transcript_file_name: transcriptFile.name,
        transcript_file_size: transcriptFile.size,
        transcript_mime_type: "application/pdf",

        extra_data: {
        internship_type: formData.internshipType,
        internship_mode: formData.internshipMode,
        gpa: formData.gpa.trim() || null,
        start_date: formData.startDate,
        end_date: formData.endDate,
        weekly_availability: formData.availability,
        }
      });

      if (insertError) {
        if (uploadedCvPath || uploadedTranscriptPath) {
          const toRemove = [uploadedCvPath, uploadedTranscriptPath].filter(
            Boolean
          ) as string[];
          if (toRemove.length) {
            await supabase.storage.from(STORAGE_BUCKET).remove(toRemove);
          }
        }
        throw new Error(`Başvuru kaydedilemedi: ${insertError.message}`);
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
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-cyan-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="max-w-3xl w-full bg-white border border-emerald-100 shadow-xl">
          <CardContent className="p-10 text-center">
            <div className="h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="h-12 w-12 text-emerald-600" />
            </div>

            <h1 className="text-4xl font-semibold text-slate-900 mb-3">
              Staj Başvurunuz Alındı!
            </h1>

            <p className="text-base sm:text-lg text-slate-700 max-w-2xl mx-auto mb-8 leading-relaxed">
              Staj başvurunuz başarıyla alındı. Ekibimiz başvurunuzu ve belgelerinizi
              inceleyip en kısa sürede sizinle iletişime geçecektir.
            </p>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-left mb-8">
              <h3 className="text-slate-900 font-semibold text-lg mb-4">Başvuru Özeti</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Pozisyon:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.position || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Üniversite:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.university || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Dönem:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.internshipType === "short_term" ? "Kısa Dönem" : "Uzun Dönem"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Tür:</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formData.internshipMode === "mandatory" ? "Zorunlu Staj" : "Gönüllü Staj"}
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

              <Link to="/internship">
                <Button
                  variant="outline"
                  size="lg"
                  className="!bg-white !text-slate-900 !border-slate-300 hover:!bg-slate-50"
                >
                  <span className="!text-slate-900">Staj Sayfasına Dön</span>
                </Button>
              </Link>

              <Link to="/">
                <Button
                  size="lg"
                  className="!bg-emerald-600 hover:!bg-emerald-700 !text-white"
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
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* Hero */}
      <section
        className={[
          "relative overflow-hidden bg-gradient-to-br from-emerald-600 via-cyan-600 to-blue-600 text-white py-20 sm:py-24",
          heroFullBleed,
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
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
              <GraduationCap className="h-4 w-4" />
              <span className="text-sm">Internship Application</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight">
              Staj Başvuru Formu
            </h1>

            <p className="text-lg sm:text-xl text-white/90 max-w-3xl mx-auto">
              ScaleVestX staj programına başvurmak için öğrenci bilgilerinizi ve gerekli
              belgelerinizi yükleyin.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl py-10 sm:py-12">
        <div className="mb-8">
          <Link
            to="/internship"
            className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm font-medium">Staj Sayfasına Dön</span>
          </Link>
        </div>

        {submitError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-start gap-2 mb-6">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{submitError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Position */}
          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Briefcase className={titleIconClass} />
                Pozisyon Bilgisi
              </CardTitle>
              <CardDescription className="text-slate-600">
                Başvurmak istediğiniz staj pozisyonunu seçin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="position" className="text-slate-900">
                  Pozisyon *
                </Label>
                <Select
                  value={formData.position}
                  onValueChange={(value) => handleChange("position", value)}
                >
                  <SelectTrigger id="position" className={inputClass}>
                    <SelectValue placeholder="Pozisyon seçin..." />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERNSHIP_POSITIONS.map((position) => (
                      <SelectItem key={position} value={position}>
                        {position}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.position ? (
                <Badge className="bg-emerald-100 text-emerald-700 border-0">
                  Seçili Pozisyon: {formData.position}
                </Badge>
              ) : null}
            </CardContent>
          </Card>

          {/* Personal */}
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
                  <Label htmlFor="firstName" className="text-slate-900">
                    Ad *
                  </Label>
                  <Input
                    id="firstName"
                    className={inputClass}
                    value={formData.firstName}
                    onChange={(e) => handleChange("firstName", e.target.value)}
                    placeholder="Adınız"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-slate-900">
                    Soyad *
                  </Label>
                  <Input
                    id="lastName"
                    className={inputClass}
                    value={formData.lastName}
                    onChange={(e) => handleChange("lastName", e.target.value)}
                    placeholder="Soyadınız"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className="flex items-center gap-2 text-slate-900"
                  >
                    <Mail className="h-4 w-4 text-slate-700" />
                    E-posta *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    className={inputClass}
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="ornek@email.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="phone"
                    className="flex items-center gap-2 text-slate-900"
                  >
                    <Phone className="h-4 w-4 text-slate-700" />
                    Telefon *
                  </Label>
                  <Input
                    id="phone"
                    className={inputClass}
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="+90 555 123 45 67"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Academic */}
          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <School className={titleIconClass} />
                Akademik Bilgiler
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="university" className="text-slate-900">
                  Üniversite *
                </Label>
                <Select
                  value={formData.university}
                  onValueChange={(value) => handleChange("university", value)}
                >
                  <SelectTrigger id="university" className={inputClass}>
                    <SelectValue placeholder="Üniversitenizi seçin" />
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

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2 md:col-span-1">
                  <Label htmlFor="department" className="text-slate-900">
                    Bölüm *
                  </Label>
                  <Input
                    id="department"
                    className={inputClass}
                    value={formData.department}
                    onChange={(e) => handleChange("department", e.target.value)}
                    placeholder="Bilgisayar Mühendisliği"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="academicYear" className="text-slate-900">
                    Sınıf *
                  </Label>
                  <Select
                    value={formData.academicYear}
                    onValueChange={(value) => handleChange("academicYear", value)}
                  >
                    <SelectTrigger id="academicYear" className={inputClass}>
                      <SelectValue placeholder="Seçin" />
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

                <div className="space-y-2">
                  <Label htmlFor="gpa" className="text-slate-900">
                    Not Ortalaması
                  </Label>
                  <Input
                    id="gpa"
                    className={inputClass}
                    value={formData.gpa}
                    onChange={(e) => handleChange("gpa", e.target.value)}
                    placeholder="Örn: 3.24 / 4.00"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Internship Details */}
          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Calendar className={titleIconClass} />
                Staj Detayları
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="internshipType" className="text-slate-900">
                    Staj Dönemi *
                  </Label>
                  <Select
                    value={formData.internshipType}
                    onValueChange={(value) => handleChange("internshipType", value)}
                  >
                    <SelectTrigger id="internshipType" className={inputClass}>
                      <SelectValue placeholder="Seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short_term">Kısa Dönem</SelectItem>
                      <SelectItem value="long_term">Uzun Dönem</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="internshipMode" className="text-slate-900">
                    Staj Türü *
                  </Label>
                  <Select
                    value={formData.internshipMode}
                    onValueChange={(value) => handleChange("internshipMode", value)}
                  >
                    <SelectTrigger id="internshipMode" className={inputClass}>
                      <SelectValue placeholder="Seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mandatory">Zorunlu Staj</SelectItem>
                      <SelectItem value="voluntary">Gönüllü Staj</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="availability" className="text-slate-900">
                  Haftalık Uygunluk *
                </Label>
                <Select
                  value={formData.availability}
                  onValueChange={(value) => handleChange("availability", value)}
                >
                  <SelectTrigger id="availability" className={inputClass}>
                    <SelectValue placeholder="Seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {AVAILABILITY_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate" className="text-slate-900">
                    Başlangıç Tarihi *
                  </Label>
                  <Input
                    id="startDate"
                    type="date"
                    className={inputClass}
                    value={formData.startDate}
                    onChange={(e) => handleChange("startDate", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate" className="text-slate-900">
                    Bitiş Tarihi *
                  </Label>
                  <Input
                    id="endDate"
                    type="date"
                    className={inputClass}
                    value={formData.endDate}
                    onChange={(e) => handleChange("endDate", e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Documents */}
          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <FileText className={titleIconClass} />
                Belgeler
              </CardTitle>
              <CardDescription className="text-slate-600">
                CV ve transkript dosyalarınızı yalnızca PDF formatında yükleyin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <input
                ref={cvInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => handlePdfPick(e.target.files?.[0], "cv")}
              />

              <input
                ref={transcriptInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => handlePdfPick(e.target.files?.[0], "transcript")}
              />

              <div className="grid md:grid-cols-2 gap-4">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openCvPicker}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openCvPicker();
                  }}
                  className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center hover:border-emerald-500/40 transition cursor-pointer"
                >
                  <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                    <Upload className="h-6 w-6 text-slate-700" />
                  </div>
                  <p className="text-sm font-medium text-slate-800 mb-2">CV Yükle *</p>
                  <p className="text-xs text-slate-600">PDF · Maks 5MB</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4 border-slate-300 text-slate-900"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openCvPicker();
                    }}
                  >
                    CV Seç
                  </Button>
                  {cvFileName ? (
                    <div className="mt-4 text-sm text-slate-700 break-all">
                      <span className="font-semibold text-slate-900">{cvFileName}</span>
                    </div>
                  ) : null}
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={openTranscriptPicker}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openTranscriptPicker();
                  }}
                  className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center hover:border-cyan-500/40 transition cursor-pointer"
                >
                  <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-slate-700" />
                  </div>
                  <p className="text-sm font-medium text-slate-800 mb-2">Transkript Yükle *</p>
                  <p className="text-xs text-slate-600">PDF · Maks 5MB</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4 border-slate-300 text-slate-900"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openTranscriptPicker();
                    }}
                  >
                    Transkript Seç
                  </Button>
                  {transcriptFileName ? (
                    <div className="mt-4 text-sm text-slate-700 break-all">
                      <span className="font-semibold text-slate-900">
                        {transcriptFileName}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Text Areas */}
          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Star className={titleIconClass} />
                Seni Daha İyi Tanıyalım
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="motivationText" className="text-slate-900">
                  Neden bu staja başvuruyorsun? *
                </Label>
                <Textarea
                  id="motivationText"
                  className={`min-h-[140px] ${inputClass}`}
                  value={formData.motivationText}
                  onChange={(e) => handleChange("motivationText", e.target.value)}
                  placeholder="Bu staja neden başvurduğunu, hedeflerini ve ScaleVestX'e neden ilgi duyduğunu anlat..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="experienceText" className="text-slate-900">
                  Deneyim / Proje Özeti
                </Label>
                <Textarea
                  id="experienceText"
                  className={`min-h-[120px] ${inputClass}`}
                  value={formData.experienceText}
                  onChange={(e) => handleChange("experienceText", e.target.value)}
                  placeholder="Katıldığın projeler, teknik beceriler, topluluk çalışmaları veya kulüp deneyimlerini yaz..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Optional Links */}
          <Card className={lightCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Clock3 className={titleIconClass} />
                Ek Bağlantılar
              </CardTitle>
              <CardDescription className="text-slate-600">
                LinkedIn veya portfolyo bağlantılarını ekleyebilirsin.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="linkedinUrl" className="text-slate-900">
                  LinkedIn
                </Label>
                <Input
                  id="linkedinUrl"
                  className={inputClass}
                  value={formData.linkedinUrl}
                  onChange={(e) => handleChange("linkedinUrl", e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="portfolioUrl" className="text-slate-900">
                  Portfolio / Website
                </Label>
                <Input
                  id="portfolioUrl"
                  className={inputClass}
                  value={formData.portfolioUrl}
                  onChange={(e) => handleChange("portfolioUrl", e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Consent */}
          <Card className={lightCardClass}>
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="consent"
                  checked={formData.consent}
                  onCheckedChange={(checked) =>
                    handleChange("consent", checked as boolean)
                  }
                />
                <Label
                  htmlFor="consent"
                  className="text-sm leading-relaxed cursor-pointer text-slate-700"
                >
                  Kişisel verilerimin staj başvurusunun değerlendirilmesi amacıyla
                  işlenmesini kabul ediyorum. Başvuru sürecine ilişkin gerekli iletişimin
                  benimle kurulmasını onaylıyorum.
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Link to="/internship" className="sm:flex-1">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full border-slate-300 text-slate-900"
                disabled={submitting}
              >
                Geri Dön
              </Button>
            </Link>

            <Button
              type="submit"
              size="lg"
              className="sm:flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={!isFormValid || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Gönderiliyor...
                </>
              ) : (
                "Staj Başvurusunu Gönder"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}