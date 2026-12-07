// pages/InvestorKycPage.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Upload, FileText, ShieldCheck, Globe, Linkedin } from "lucide-react";
import { supabase } from "../lib/supabase";

type DraftFromAuth = {
  fullName?: string;
  firm?: string;
  email?: string;
};

type Pick = { file?: File; error?: string };

type InvestorType =
  | "angel"
  | "vc"
  | "corporate_vc"
  | "family_office"
  | "micro_vc"
  | "accelerator"
  | "syndicate"
  | "other";

type FormState = {
  orgName: string; // required
  investorType: InvestorType | ""; // required
  website: string; // optional
  linkedin: string; // required
  description: string; // required

  idDoc: Pick; // required
  addressProof: Pick; // required
  mandateDoc: Pick; // required
  licenseDoc: Pick; // required

  consent: boolean; // required
};

const INVESTOR_TYPE_OPTIONS: Array<{ value: InvestorType; label: string }> = [
  { value: "angel", label: "Melek Yatırımcı" },
  { value: "vc", label: "VC (Girişim Sermayesi)" },
  { value: "micro_vc", label: "Micro VC" },
  { value: "corporate_vc", label: "Corporate VC" },
  { value: "family_office", label: "Family Office" },
  { value: "accelerator", label: "Accelerator / Program" },
  { value: "syndicate", label: "Syndicate" },
  { value: "other", label: "Diğer" },
];

const MAX_MB = 10;
const MAX_BYTES = MAX_MB * 1024 * 1024;

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function isUrlish(s: string) {
  const v = s.trim();
  if (!v) return false;
  return v.startsWith("http://") || v.startsWith("https://");
}

function validateFile(f: File | undefined, exts: string[]) {
  if (!f) return { ok: false, error: "Dosya seçilmedi." };
  const ext = (f.name.split(".").pop() || "").toLowerCase();
  if (!exts.includes(ext)) return { ok: false, error: `Geçersiz dosya türü: .${ext}` };
  if (f.size > MAX_BYTES) return { ok: false, error: `Maksimum ${MAX_MB}MB olmalı.` };
  return { ok: true, error: "" };
}

function formatSize(bytes: number) {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${kb.toFixed(0)} KB`;
}

function getExt(name: string) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  return ext || "bin";
}

type Role = "investor" | "entrepreneur" | "advisor" | "admin";

export default function InvestorKycPage() {
  const navigate = useNavigate();
  const loc = useLocation();
  const draft = (loc.state || {}) as DraftFromAuth;

  const [booting, setBooting] = useState(true);

  // auth.users id
  const [userId, setUserId] = useState<string | null>(null);
  // public.profiles.id (match engine tarafı)
  const [profileId, setProfileId] = useState<string | null>(null);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [showSubmittedOverlay, setShowSubmittedOverlay] = useState(false);

  const [form, setForm] = useState<FormState>({
    orgName: draft.firm || "",
    investorType: "",
    website: "",
    linkedin: "",
    description: "",

    idDoc: {},
    addressProof: {},
    mandateDoc: {},
    licenseDoc: {},

    consent: true,
  });

  const idInputRef = useRef<HTMLInputElement | null>(null);
  const addrInputRef = useRef<HTMLInputElement | null>(null);
  const mandateInputRef = useRef<HTMLInputElement | null>(null);
  const licenseInputRef = useRef<HTMLInputElement | null>(null);

  // BOOT: session + role + profile mapping + prefill
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setBooting(true);
        setServerError("");

        const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;

        const uid = sessionData.session?.user?.id;
        if (!uid) {
          navigate("/investor-login", { replace: true, state: { from: "/investor/kyc" } });
          return;
        }

        // ✅ profiles lookup: user_id öncelikli, legacy fallback id=uid
        const { data: profByUserId, error: profUserErr } = await supabase
          .from("profiles")
          .select("id, role")
          .eq("user_id", uid)
          .maybeSingle();

        let profRow = profByUserId ?? null;

        if (!profRow) {
          const { data: profById } = await supabase
            .from("profiles")
            .select("id, role")
            .eq("id", uid)
            .maybeSingle();
          profRow = profById ?? null;
        }

        const role = (profRow?.role ?? null) as Role | null;
        if (profUserErr || !role || role !== "investor") {
          navigate("/404", { replace: true });
          return;
        }

        if (!alive) return;

        setUserId(uid);
        setProfileId(profRow?.id ?? uid);

        // Prefill: investors satırından doldur
        const { data: inv } = await supabase
          .from("investors")
          .select("company_name, website, linkedin, description, investor_type")
          .eq("user_id", uid)
          .maybeSingle();

        setForm((p) => ({
          ...p,
          orgName: p.orgName || inv?.company_name || "",
          website: p.website || inv?.website || "",
          linkedin: p.linkedin || inv?.linkedin || "",
          description: p.description || inv?.description || "",
          investorType: (p.investorType ||
            (inv?.investor_type as InvestorType | null) ||
            "") as any,
        }));
      } catch (e) {
        console.error("KYC boot error:", e);
        navigate("/investor-login", { replace: true, state: { from: "/investor/kyc" } });
      } finally {
        if (alive) setBooting(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [navigate]);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};

    if (!form.orgName.trim()) e.orgName = "Şirket/Fon adı zorunludur.";
    if (!form.investorType) e.investorType = "Yatırımcı tipi zorunludur.";

    // Website opsiyonel: yalnızca doluysa kontrol et
    if (form.website.trim() && !isUrlish(form.website)) {
      e.website = "Web sitesi http:// veya https:// ile başlamalı.";
    }

    // LinkedIn required
    if (!form.linkedin.trim()) e.linkedin = "LinkedIn linki zorunludur.";
    else if (!isUrlish(form.linkedin)) e.linkedin = "LinkedIn linki https:// ile başlamalı.";

    if (!form.description.trim()) e.description = "Açıklama zorunludur.";
    else if (form.description.trim().length < 30) e.description = "En az 30 karakter yazın.";

    if (!form.idDoc.file) e.idDoc = "Kimlik belgesi zorunludur.";
    if (!form.addressProof.file) e.addressProof = "Adres kanıtı zorunludur.";
    if (!form.mandateDoc.file) e.mandateDoc = "Fon yetki/mandate belgesi zorunludur.";
    if (!form.licenseDoc.file) e.licenseDoc = "Lisans/Regülasyon belgesi zorunludur.";

    if (!form.consent) e.consent = "Onay kutusunu işaretlemelisiniz.";

    return e;
  }, [form]);

  const canSubmit = useMemo(() => Object.keys(errors).length === 0, [errors]);

  function setField<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  type PickableKeys = {
    idDoc: Pick;
    addressProof: Pick;
    mandateDoc: Pick;
    licenseDoc: Pick;
  };

  function applyFile(which: keyof PickableKeys, file?: File) {
    if (!file) {
      setForm((p) => ({ ...p, [which]: {} as Pick }));
      return;
    }

    const rules: Record<keyof PickableKeys, string[]> = {
      idDoc: ["pdf", "jpg", "jpeg", "png"],
      addressProof: ["pdf", "jpg", "jpeg", "png"],
      mandateDoc: ["pdf"],
      licenseDoc: ["pdf"],
    };

    const { ok, error } = validateFile(file, rules[which]);
    setForm((p) => ({
      ...p,
      [which]: ok ? { file } : { file, error },
    }));
  }

  async function uploadToKyc(path: string, file?: File) {
    if (!file) throw new Error("Dosya bulunamadı.");
    const { error } = await supabase.storage.from("kyc").upload(path, file, {
      upsert: true,
      contentType: file.type || undefined,
    });
    if (error) throw error;
    return path;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");

    setTouched((p) => ({
      ...p,
      orgName: true,
      investorType: true,
      website: true,
      linkedin: true,
      description: true,
      idDoc: true,
      addressProof: true,
      mandateDoc: true,
      licenseDoc: true,
      consent: true,
    }));

    if (!canSubmit) return;

    try {
      setSubmitting(true);

      // uid kesin olsun
      let uid = userId;
      if (!uid) {
        const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;
        uid = sessionData.session?.user?.id || null;
      }
      if (!uid) {
        navigate("/investor-login", { replace: true });
        return;
      }

      const invId = profileId || uid;

      // 1) dosyaları storage’a yükle
      const base = `investors/${uid}`;

      const idPath = await uploadToKyc(
        `${base}/id_document.${getExt(form.idDoc.file!.name)}`,
        form.idDoc.file
      );

      const addrPath = await uploadToKyc(
        `${base}/address_proof.${getExt(form.addressProof.file!.name)}`,
        form.addressProof.file
      );

      const mandatePath = await uploadToKyc(
        `${base}/mandate.${getExt(form.mandateDoc.file!.name)}`,
        form.mandateDoc.file
      );

      const licensePath = await uploadToKyc(
        `${base}/license.${getExt(form.licenseDoc.file!.name)}`,
        form.licenseDoc.file
      );

      // 2) investors upsert (KYC meta)
      // ❗ kyc_status'a dokunmuyoruz (DB'de admin-only kuralın varsa çatışmasın)
      const { error: invErr } = await supabase.from("investors").upsert(
        {
          user_id: uid,
          company_name: form.orgName.trim(),
          investor_type: form.investorType,
          website: form.website.trim() || null, // opsiyonel (DB artık kabul etmeli)
          linkedin: form.linkedin.trim(),
          description: form.description.trim(),
        },
        { onConflict: "user_id" }
      );
      if (invErr) throw invErr;

      // 3) investor_profiles upsert (Dashboard/Match tarafının beklediği satır)
      const { error: ipErr } = await supabase
        .from("investor_profiles")
        .upsert(
          {
            investor_id: invId,
            firm_name: form.orgName.trim(),
            thesis: form.description.trim(),
            // geo_focus -> website değildir. Şimdilik null bırak.
            geo_focus: null,
          } as any,
          { onConflict: "investor_id" }
        );
      if (ipErr) throw ipErr;

      // 4) investor_kyc upsert (dosya path’leri)
      const { error: kycErr } = await supabase.from("investor_kyc").upsert(
        {
          user_id: uid,
          id_document_path: idPath,
          address_proof_path: addrPath,
          mandate_doc_path: mandatePath,
          license_doc_path: licensePath,
          submitted_at: new Date().toISOString(),
          status: "submitted",
        },
        { onConflict: "user_id" }
      );
      if (kycErr) throw kycErr;

      // ✅ overlay + pending
      setShowSubmittedOverlay(true);
      window.setTimeout(() => {
        navigate("/dashboard/investor", { replace: true });
      }, 5000);
    } catch (err: any) {
      console.log("KYC SUBMIT ERROR:", err);
      setShowSubmittedOverlay(false);
      setServerError(
        err?.message ||
          err?.error_description ||
          (typeof err === "string" ? err : "") ||
          JSON.stringify(err) ||
          "Bir hata oluştu. Lütfen tekrar deneyin."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const ui = {
    page: "min-h-screen w-full bg-white text-slate-900",
    topbar: "w-full border-b border-slate-100 bg-white/80 backdrop-blur",
    topbarInner: "mx-auto max-w-5xl px-4 py-4 flex items-center justify-center gap-2",
    logoPill:
      "h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center text-xs font-bold",
    cardWrap: "mx-auto max-w-3xl px-4 py-8 sm:py-10",
    card: "rounded-2xl border border-slate-200 bg-white shadow-sm",
    cardInner: "p-6 sm:p-8",
    titleRow: "flex flex-col items-center text-center gap-3",
    badge: "h-11 w-11 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center",
    h1: "text-xl sm:text-2xl font-semibold",
    sub: "text-sm text-slate-500 max-w-xl",
    field: "space-y-2",
    label: "text-sm font-semibold text-slate-700",
    input:
      "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100",
    select:
      "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100",
    textarea:
      "w-full min-h-[110px] rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100",
    helper: "text-xs text-slate-500",
    err: "text-xs text-rose-600",
    uploadBox:
      "group rounded-xl border border-dashed border-slate-200 bg-slate-50 hover:bg-white transition p-5 flex items-center justify-center text-center cursor-pointer",
    uploadIcon: "h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center mx-auto",
    uploadTitle: "text-sm font-semibold text-slate-800",
    uploadDesc: "text-xs text-slate-500 mt-1",
    note: "mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600",
    actions: "mt-6 flex items-center justify-between gap-3",
    btn: "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition",
    btnGhost: "border border-slate-200 bg-white hover:bg-slate-50 text-slate-800",
    btnPrimary:
      "bg-blue-600 hover:bg-blue-700 text-white min-w-[220px] disabled:opacity-50 disabled:cursor-not-allowed",
  } as const;

  function FieldError({ name }: { name: string }) {
    if (!touched[name] || !errors[name]) return null;
    return <div className={ui.err}>{errors[name]}</div>;
  }

  function UploadField({
    title,
    subtitle,
    pick,
    required,
    onPick,
    onOpen,
  }: {
    title: string;
    subtitle: string;
    pick: Pick;
    required?: boolean;
    onPick: (f?: File) => void;
    onOpen: () => void;
  }) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className={ui.label}>
            {title} {required ? <span className="text-rose-600">*</span> : null}
          </div>
          {pick.file ? (
            <button
              type="button"
              className="text-xs text-slate-500 hover:text-slate-700"
              onClick={() => onPick(undefined)}
            >
              Kaldır
            </button>
          ) : null}
        </div>

        <div
          className={ui.uploadBox}
          onClick={onOpen}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            onPick(f);
          }}
          role="button"
          tabIndex={0}
        >
          <div className="w-full">
            <div className={ui.uploadIcon}>
              {pick.file ? (
                <FileText className="h-5 w-5 text-slate-700" />
              ) : (
                <Upload className="h-5 w-5 text-slate-500" />
              )}
            </div>

            <div className="mt-3">
              <div className={ui.uploadTitle}>{pick.file ? pick.file.name : `${title} yükleyin`}</div>
              <div className={ui.uploadDesc}>{pick.file ? formatSize(pick.file.size) : subtitle}</div>
              {pick.error ? <div className="mt-2 text-xs text-rose-600">{pick.error}</div> : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (booting) return null;

  return (
    <div className={ui.page}>
      {showSubmittedOverlay ? (
        <div className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl p-6 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
              <ShieldCheck className="h-6 w-6 text-blue-600" />
            </div>
            <div className="mt-4 text-lg font-semibold">Başvurun alındı</div>
            <div className="mt-1 text-sm text-slate-600">
              KYC incelemesi başlatıldı. İnvestor Dashboard ekranına yönlendiriliyorsun…
            </div>
            <div className="mt-5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full w-2/3 bg-blue-600 animate-pulse" />
            </div>
          </div>
        </div>
      ) : null}

      <div className={ui.topbar}>
        <div className={ui.topbarInner}>
          <div className={ui.logoPill}>SV</div>
          <div className="text-sm font-semibold">ScaleVestX</div>
        </div>
      </div>

      <div className={ui.cardWrap}>
        <div className={ui.card}>
          <div className={ui.cardInner}>
            <div className={ui.titleRow}>
              <div className={ui.badge}>
                <ShieldCheck className="h-5 w-5 text-blue-600" />
              </div>

              <div>
                <div className={ui.h1}>Hesap Doğrulama (KYC)</div>
                <div className={ui.sub}>
                  Platformu güvenli tutmak için bazı bilgilere ihtiyacımız var. Belgeleriniz sadece doğrulama amacıyla kullanılır.
                </div>
              </div>
            </div>

            {serverError ? (
              <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {serverError}
              </div>
            ) : null}

            <form className="mt-8 space-y-6" onSubmit={onSubmit}>
              <div className={ui.field}>
                <label className={ui.label}>
                  Şirket/Fon Adı <span className="text-rose-600">*</span>
                </label>
                <input
                  className={ui.input}
                  value={form.orgName}
                  onChange={(e) => setField("orgName", e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, orgName: true }))}
                  placeholder="Şirketinizin adı"
                />
                <FieldError name="orgName" />
              </div>

              <div className={ui.field}>
                <label className={ui.label}>
                  Yatırımcı Tipi <span className="text-rose-600">*</span>
                </label>
                <select
                  className={ui.select}
                  value={form.investorType}
                  onChange={(e) => setField("investorType", e.target.value as any)}
                  onBlur={() => setTouched((p) => ({ ...p, investorType: true }))}
                >
                  <option value="" disabled>
                    Seçiniz…
                  </option>
                  {INVESTOR_TYPE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <FieldError name="investorType" />
              </div>

              <div className={ui.field}>
                <label className={ui.label}>Şirket Web Sitesi</label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    className={cx(ui.input, "pl-9")}
                    value={form.website}
                    onChange={(e) => setField("website", e.target.value)}
                    onBlur={() => setTouched((p) => ({ ...p, website: true }))}
                    placeholder="https://sirketiniz.com"
                  />
                </div>
                <div className={ui.helper}>Opsiyonel.</div>
                <FieldError name="website" />
              </div>

              <div className={ui.field}>
                <label className={ui.label}>
                  LinkedIn Profili <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    className={cx(ui.input, "pl-9")}
                    value={form.linkedin}
                    onChange={(e) => setField("linkedin", e.target.value)}
                    onBlur={() => setTouched((p) => ({ ...p, linkedin: true }))}
                    placeholder="https://linkedin.com/in/profiliniz"
                  />
                </div>
                <FieldError name="linkedin" />
              </div>

              <div className={ui.field}>
                <label className={ui.label}>
                  Yatırımcı Açıklaması <span className="text-rose-600">*</span>
                </label>
                <textarea
                  className={ui.textarea}
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, description: true }))}
                  placeholder="Yatırım tezinizi, sektör/bölge ve aşama tercihlerinizi kısaca yazın..."
                />
                <div className={ui.helper}>Örnek: Seed aşamasında B2B SaaS ve FinTech, Türkiye + Avrupa.</div>
                <FieldError name="description" />
              </div>

              <div className="space-y-5">
                <UploadField
                  title="Kimlik Belgesi"
                  subtitle="PDF/JPG/PNG formatında, max 10MB"
                  required
                  pick={form.idDoc}
                  onOpen={() => idInputRef.current?.click()}
                  onPick={(f) => applyFile("idDoc", f)}
                />
                <input
                  ref={idInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => applyFile("idDoc", e.target.files?.[0])}
                />
                <FieldError name="idDoc" />

                <UploadField
                  title="Adres Kanıtı"
                  subtitle="PDF/JPG/PNG formatında, max 10MB (son 3 ay)"
                  required
                  pick={form.addressProof}
                  onOpen={() => addrInputRef.current?.click()}
                  onPick={(f) => applyFile("addressProof", f)}
                />
                <input
                  ref={addrInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => applyFile("addressProof", e.target.files?.[0])}
                />
                <FieldError name="addressProof" />

                <UploadField
                  title="Fon Yetki / Mandate Belgesi"
                  subtitle="PDF formatında, max 10MB"
                  required
                  pick={form.mandateDoc}
                  onOpen={() => mandateInputRef.current?.click()}
                  onPick={(f) => applyFile("mandateDoc", f)}
                />
                <input
                  ref={mandateInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf"
                  onChange={(e) => applyFile("mandateDoc", e.target.files?.[0])}
                />
                <FieldError name="mandateDoc" />

                <UploadField
                  title="Lisans / Regülasyon Belgesi"
                  subtitle="PDF formatında, max 10MB"
                  required
                  pick={form.licenseDoc}
                  onOpen={() => licenseInputRef.current?.click()}
                  onPick={(f) => applyFile("licenseDoc", f)}
                />
                <input
                  ref={licenseInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf"
                  onChange={(e) => applyFile("licenseDoc", e.target.files?.[0])}
                />
                <FieldError name="licenseDoc" />
              </div>

              <div className={ui.note}>
                <div className="font-semibold text-slate-700 mb-1">Not:</div>
                Yüklediğiniz tüm belgeler güvenli bir şekilde saklanır ve sadece doğrulama amacıyla kullanılır. Bilgilerinizi 3. taraflarla paylaşmayız.
              </div>

              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => setField("consent", e.target.checked)}
                  onBlur={() => setTouched((p) => ({ ...p, consent: true }))}
                  className="mt-1 h-4 w-4 rounded border-slate-300"
                />
                <div className="text-xs text-slate-600 leading-relaxed">
                  <span>Kullanım Koşulları</span> ve <span>Gizlilik Politikası</span>nı kabul ediyorum.
                  <FieldError name="consent" />
                </div>
              </div>

              <div className={ui.actions}>
                <button
                  type="button"
                  className={cx(ui.btn, ui.btnGhost)}
                  onClick={() => navigate(-1)}
                  disabled={submitting || showSubmittedOverlay}
                >
                  Geri
                </button>

                <button
                  type="submit"
                  disabled={!canSubmit || submitting || showSubmittedOverlay}
                  className={cx(ui.btn, ui.btnPrimary)}
                >
                  {submitting ? "Gönderiliyor..." : "Gönder ve Devam Et"}
                </button>
              </div>

              <div className="pt-3 text-center text-xs text-slate-500">
                Belge doğrulama süreci 1-2 iş günü sürebilir. Onaydan sonra platformu tam olarak kullanabilirsiniz.
              </div>

              <div className="pt-2 text-center text-xs text-slate-500">
                Girişimci misiniz?{" "}
                <Link to="/register" className="text-blue-600 hover:text-blue-700 font-semibold">
                  Buradan kayıt olun
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}