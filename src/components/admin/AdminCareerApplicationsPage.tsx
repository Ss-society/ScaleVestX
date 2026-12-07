import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type ApplicationType = "job" | "internship" | "campus_ambassador";
type ApplicationStatus =
  | "new"
  | "in_review"
  | "shortlisted"
  | "approved"
  | "rejected"
  | "archived";

type CareerApplicationRow = {
  id: string;
  created_at: string;
  updated_at: string;
  application_type: ApplicationType;
  status: ApplicationStatus;
  position_title: string | null;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  university: string | null;
  department: string | null;
  academic_year: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  portfolio_url: string | null;
  motivation_text: string | null;
  experience_text: string | null;
  cover_letter_text: string | null;
  review_notes: string | null;
  decision_reason: string | null;
  cv_file_path: string | null;
  cv_file_name: string | null;
  transcript_file_path: string | null;
  transcript_file_name: string | null;
  extra_data: Record<string, any> | null;
};

function fmt(dt?: string | null) {
  if (!dt) return "—";
  return dt.replace("T", " ").slice(0, 16);
}

function typeLabel(type: ApplicationType) {
  if (type === "job") return "İş";
  if (type === "internship") return "Staj";
  return "Kampüs Elçiliği";
}

function statusColor(status: ApplicationStatus) {
  switch (status) {
    case "approved":
      return "border-emerald-600/30 bg-emerald-600/10 text-emerald-200";
    case "rejected":
      return "border-rose-600/30 bg-rose-600/10 text-rose-200";
    case "shortlisted":
      return "border-cyan-600/30 bg-cyan-600/10 text-cyan-200";
    case "in_review":
      return "border-blue-600/30 bg-blue-600/10 text-blue-200";
    case "archived":
      return "border-slate-600/30 bg-slate-600/10 text-slate-300";
    default:
      return "border-amber-600/30 bg-amber-600/10 text-amber-200";
  }
}

function TypePill({ type }: { type: ApplicationType }) {
  const cls =
    type === "job"
      ? "border-indigo-600/30 bg-indigo-600/10 text-indigo-200"
      : type === "internship"
      ? "border-emerald-600/30 bg-emerald-600/10 text-emerald-200"
      : "border-orange-600/30 bg-orange-600/10 text-orange-200";

  return (
    <span className={`inline-flex rounded-full border px-2 py-1 text-xs ${cls}`}>
      {typeLabel(type)}
    </span>
  );
}

function StatusPill({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-1 text-xs ${statusColor(
        status
      )}`}
    >
      {status}
    </span>
  );
}

export default function AdminCareerApplicationsPage() {
  const [rows, setRows] = useState<CareerApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [typeFilter, setTypeFilter] = useState<"all" | ApplicationType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ApplicationStatus>("all");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState<CareerApplicationRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [detailStatus, setDetailStatus] = useState<ApplicationStatus>("new");
  const [detailNotes, setDetailNotes] = useState("");
  const [detailReason, setDetailReason] = useState("");

  async function load() {
    setLoading(true);
    setErr("");

    const { data, error } = await supabase
      .from("career_applications")
      .select(
        `
        id,
        created_at,
        updated_at,
        application_type,
        status,
        position_title,
        first_name,
        last_name,
        full_name,
        email,
        phone,
        university,
        department,
        academic_year,
        linkedin_url,
        instagram_url,
        portfolio_url,
        motivation_text,
        experience_text,
        cover_letter_text,
        review_notes,
        decision_reason,
        cv_file_path,
        cv_file_name,
        transcript_file_path,
        transcript_file_name,
        extra_data
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      setErr(error.message || "Başvurular yüklenemedi.");
      setLoading(false);
      return;
    }

    setRows((data || []) as CareerApplicationRow[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setDetailStatus(selected.status);
    setDetailNotes(selected.review_notes || "");
    setDetailReason(selected.decision_reason || "");
  }, [selected]);

  const filtered = useMemo(() => {
    let out = [...rows];

    if (typeFilter !== "all") {
      out = out.filter((r) => r.application_type === typeFilter);
    }

    if (statusFilter !== "all") {
      out = out.filter((r) => r.status === statusFilter);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      out = out.filter((r) => {
        const hay = [
          r.full_name,
          r.email,
          r.position_title,
          r.university,
          r.department,
          r.application_type,
          r.status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    return out;
  }, [rows, typeFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const jobs = rows.filter((r) => r.application_type === "job").length;
    const internships = rows.filter((r) => r.application_type === "internship").length;
    const ambassadors = rows.filter(
      (r) => r.application_type === "campus_ambassador"
    ).length;
    const pending = rows.filter(
      (r) => r.status === "new" || r.status === "in_review"
    ).length;

    return { total, jobs, internships, ambassadors, pending };
  }, [rows]);

  async function openSignedUrl(path: string | null) {
    if (!path) return;

    const { data, error } = await supabase.storage
      .from("career-applications")
      .createSignedUrl(path, 60);

    if (error || !data?.signedUrl) {
      alert(error?.message || "Dosya açılamadı.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function saveReview() {
    if (!selected) return;

    try {
        setSaving(true);

        const {
        data: { user },
        error: authErr,
        } = await supabase.auth.getUser();

        if (authErr) {
        throw new Error(authErr.message);
        }

        if (!user?.id) {
        throw new Error("Admin kullanıcı doğrulanamadı.");
        }

        const payload = {
        status: detailStatus,
        review_notes: detailNotes.trim() || null,
        decision_reason: detailReason.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        archived_at: detailStatus === "archived" ? new Date().toISOString() : null,
        };

        const { error } = await supabase
        .from("career_applications")
        .update(payload)
        .eq("id", selected.id);

        if (error) {
        throw new Error(error.message);
        }

        await load();
        setSelected(null);
    } catch (e) {
        alert(e instanceof Error ? e.message : "Güncelleme başarısız.");
    } finally {
        setSaving(false);
    }
    }

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Career Applications</h1>
          <p className="mt-1 text-sm text-slate-300">
            İş, staj ve kampüs elçiliği başvurularını yönetin
          </p>
        </div>

        <button
          onClick={load}
          className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm"
        >
          Yenile
        </button>
      </div>

      {err ? (
        <div className="mt-4 rounded-xl border border-rose-700/40 bg-rose-900/20 px-4 py-3 text-sm text-rose-200">
          {err}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
          <div className="text-xs text-slate-400">Toplam</div>
          <div className="mt-2 text-2xl font-semibold text-slate-100">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
          <div className="text-xs text-slate-400">İş</div>
          <div className="mt-2 text-2xl font-semibold text-slate-100">{stats.jobs}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
          <div className="text-xs text-slate-400">Staj</div>
          <div className="mt-2 text-2xl font-semibold text-slate-100">
            {stats.internships}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
          <div className="text-xs text-slate-400">Kampüs Elçiliği</div>
          <div className="mt-2 text-2xl font-semibold text-slate-100">
            {stats.ambassadors}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
          <div className="text-xs text-slate-400">Bekleyen</div>
          <div className="mt-2 text-2xl font-semibold text-slate-100">
            {stats.pending}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/30 p-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            placeholder="Ad, e-posta, pozisyon, üniversite..."
            className="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none"
          />

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.currentTarget.value as "all" | ApplicationType)
            }
            className="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm text-slate-100 outline-none"
          >
            <option value="all">Tüm Tipler</option>
            <option value="job">İş</option>
            <option value="internship">Staj</option>
            <option value="campus_ambassador">Kampüs Elçiliği</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.currentTarget.value as "all" | ApplicationStatus)
            }
            className="rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm text-slate-100 outline-none"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="new">new</option>
            <option value="in_review">in_review</option>
            <option value="shortlisted">shortlisted</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
            <option value="archived">archived</option>
          </select>

          <div className="text-sm text-slate-400 flex items-center">
            {filtered.length} kayıt gösteriliyor
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/30 overflow-hidden">
        <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs text-slate-400 border-b border-slate-800">
          <div className="col-span-3">Başvuran</div>
          <div className="col-span-2">Tip</div>
          <div className="col-span-3">Pozisyon / Okul</div>
          <div className="col-span-2">Durum</div>
          <div className="col-span-2">Tarih</div>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-sm text-slate-400">Yükleniyor...</div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-8 text-sm text-slate-400">Kayıt bulunamadı.</div>
        ) : (
          filtered.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelected(row)}
              className="w-full grid grid-cols-12 gap-2 px-4 py-4 border-b border-slate-800 hover:bg-slate-900/30 text-left"
            >
              <div className="col-span-12 md:col-span-3 min-w-0">
                <div className="text-sm text-slate-100 font-semibold truncate">
                  {row.full_name || `${row.first_name || ""} ${row.last_name || ""}`.trim() || "—"}
                </div>
                <div className="text-xs text-slate-400 truncate">{row.email || "—"}</div>
              </div>

              <div className="col-span-6 md:col-span-2 flex items-center">
                <TypePill type={row.application_type} />
              </div>

              <div className="col-span-12 md:col-span-3 min-w-0">
                <div className="text-sm text-slate-200 truncate">
                  {row.position_title || "—"}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {row.university || "Üniversite yok"}
                </div>
              </div>

              <div className="col-span-6 md:col-span-2 flex items-center">
                <StatusPill status={row.status} />
              </div>

              <div className="col-span-12 md:col-span-2 text-sm text-slate-300">
                {fmt(row.created_at)}
              </div>
            </button>
          ))
        )}
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm p-4 overflow-auto">
          <div className="max-w-5xl mx-auto mt-6 rounded-2xl border border-slate-800 bg-slate-950 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
              <div>
                <div className="text-lg font-semibold text-white">
                  {selected.full_name || "Başvuru Detayı"}
                </div>
                <div className="text-sm text-slate-400">
                  {selected.email || "—"} · {typeLabel(selected.application_type)}
                </div>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-900 text-sm"
              >
                Kapat
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-0">
              <div className="xl:col-span-2 p-5 space-y-5 border-b xl:border-b-0 xl:border-r border-slate-800">
                <div className="flex flex-wrap gap-2">
                  <TypePill type={selected.application_type} />
                  <StatusPill status={selected.status} />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                    <div className="text-xs text-slate-400 mb-2">Temel Bilgiler</div>
                    <div className="space-y-2 text-sm text-slate-200">
                      <div><span className="text-slate-500">Ad Soyad:</span> {selected.full_name || "—"}</div>
                      <div><span className="text-slate-500">E-posta:</span> {selected.email || "—"}</div>
                      <div><span className="text-slate-500">Telefon:</span> {selected.phone || "—"}</div>
                      <div><span className="text-slate-500">Pozisyon:</span> {selected.position_title || "—"}</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                    <div className="text-xs text-slate-400 mb-2">Akademik</div>
                    <div className="space-y-2 text-sm text-slate-200">
                      <div><span className="text-slate-500">Üniversite:</span> {selected.university || "—"}</div>
                      <div><span className="text-slate-500">Bölüm:</span> {selected.department || "—"}</div>
                      <div><span className="text-slate-500">Sınıf:</span> {selected.academic_year || "—"}</div>
                      <div>
                        <span className="text-slate-500">GPA:</span>{" "}
                        {selected.extra_data?.gpa || "—"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                  <div className="text-xs text-slate-400 mb-2">Linkler</div>
                  <div className="space-y-2 text-sm">
                    <div className="text-slate-200 break-all">
                      <span className="text-slate-500">LinkedIn:</span>{" "}
                      {selected.linkedin_url || "—"}
                    </div>
                    <div className="text-slate-200 break-all">
                      <span className="text-slate-500">Instagram:</span>{" "}
                      {selected.instagram_url || "—"}
                    </div>
                    <div className="text-slate-200 break-all">
                      <span className="text-slate-500">Portfolio:</span>{" "}
                      {selected.portfolio_url || "—"}
                    </div>
                  </div>
                </div>

                {selected.motivation_text ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                    <div className="text-xs text-slate-400 mb-2">Motivasyon</div>
                    <div className="text-sm text-slate-200 whitespace-pre-wrap">
                      {selected.motivation_text}
                    </div>
                  </div>
                ) : null}

                {selected.experience_text ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                    <div className="text-xs text-slate-400 mb-2">Deneyim / Ek Bilgi</div>
                    <div className="text-sm text-slate-200 whitespace-pre-wrap">
                      {selected.experience_text}
                    </div>
                  </div>
                ) : null}

                {selected.cover_letter_text ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                    <div className="text-xs text-slate-400 mb-2">Ön Yazı</div>
                    <div className="text-sm text-slate-200 whitespace-pre-wrap">
                      {selected.cover_letter_text}
                    </div>
                  </div>
                ) : null}

                <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                  <div className="text-xs text-slate-400 mb-3">Belgeler</div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => openSignedUrl(selected.cv_file_path)}
                      disabled={!selected.cv_file_path}
                      className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 disabled:opacity-40 text-sm"
                    >
                      CV Aç
                    </button>

                    <button
                      type="button"
                      onClick={() => openSignedUrl(selected.transcript_file_path)}
                      disabled={!selected.transcript_file_path}
                      className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 disabled:opacity-40 text-sm"
                    >
                      Transkript Aç
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4">
                  <div className="text-xs text-slate-400 mb-3">Review</div>

                  <label className="block text-sm text-slate-300 mb-2">Durum</label>
                  <select
                    value={detailStatus}
                    onChange={(e) => setDetailStatus(e.currentTarget.value as ApplicationStatus)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm text-slate-100 outline-none"
                  >
                    <option value="new">new</option>
                    <option value="in_review">in_review</option>
                    <option value="shortlisted">shortlisted</option>
                    <option value="approved">approved</option>
                    <option value="rejected">rejected</option>
                    <option value="archived">archived</option>
                  </select>

                  <label className="block text-sm text-slate-300 mt-4 mb-2">Admin Notu</label>
                  <textarea
                    value={detailNotes}
                    onChange={(e) => setDetailNotes(e.currentTarget.value)}
                    rows={6}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm text-slate-100 outline-none"
                    placeholder="İnceleme notu..."
                  />

                  <label className="block text-sm text-slate-300 mt-4 mb-2">
                    Karar Gerekçesi
                  </label>
                  <textarea
                    value={detailReason}
                    onChange={(e) => setDetailReason(e.currentTarget.value)}
                    rows={4}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5 text-sm text-slate-100 outline-none"
                    placeholder="Red / onay / shortlist gerekçesi..."
                  />

                  <button
                    type="button"
                    onClick={saveReview}
                    disabled={saving}
                    className="mt-4 w-full px-3 py-2.5 rounded-xl border border-emerald-600/30 bg-emerald-600/15 hover:bg-emerald-600/20 text-sm text-emerald-200 disabled:opacity-50"
                  >
                    {saving ? "Kaydediliyor..." : "Review Kaydet"}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-4 text-sm text-slate-300">
                  <div className="text-xs text-slate-400 mb-2">Kayıt Meta</div>
                  <div className="space-y-2">
                    <div><span className="text-slate-500">Created:</span> {fmt(selected.created_at)}</div>
                    <div><span className="text-slate-500">Updated:</span> {fmt(selected.updated_at)}</div>
                    <div><span className="text-slate-500">ID:</span> <span className="break-all">{selected.id}</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}