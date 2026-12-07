import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { writeAuditLog } from "../../utils/audit";

type KycQueueRow = {
  user_id: string;
  email: string | null;
  role: string | null;

  status: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;

  id_document_path: string | null;
  address_proof_path: string | null;
  mandate_doc_path: string | null;
  license_doc_path: string | null;
};

function fmt(dt: string | null) {
  if (!dt) return "—";
  return dt.replace("T", " ").slice(0, 16);
}

function Pill({ text }: { text: string }) {
  const t = (text || "submitted").toLowerCase();
  const color =
    t === "approved"
      ? "bg-emerald-600/15 border-emerald-600/30 text-emerald-200"
      : t === "rejected"
      ? "bg-rose-600/15 border-rose-600/30 text-rose-200"
      : "bg-amber-600/15 border-amber-600/30 text-amber-200";

  return (
    <span className={`px-2 py-1 rounded-md text-xs border ${color}`}>{t}</span>
  );
}

export default function AdminKycReviewPage() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [items, setItems] = useState<KycQueueRow[]>([]);
  const [selected, setSelected] = useState<KycQueueRow | null>(null);
  const [busy, setBusy] = useState(false);

  const [rejectReason, setRejectReason] = useState("");

  const pendingCount = useMemo(() => {
    return items.filter(
      (x) => (x.status || "submitted").toLowerCase() === "submitted"
    ).length;
  }, [items]);

  async function loadList(keepSelectedId?: string | null) {
    setLoading(true);
    setErr("");

    const { data, error } = await supabase
      .from("admin_kyc_queue")
      .select(
        "user_id, email, role, status, submitted_at, reviewed_at, rejection_reason, id_document_path, address_proof_path, mandate_doc_path, license_doc_path"
      )
      .order("submitted_at", { ascending: false });

    if (error) {
      setErr(error.message);
      setLoading(false);
      return;
    }

    const rows = (data || []) as KycQueueRow[];
    setItems(rows);

    const pickId = keepSelectedId ?? selected?.user_id ?? null;
    const again = pickId ? rows.find((x) => x.user_id === pickId) : null;
    const nextSelected = again || rows[0] || null;

    setSelected(nextSelected);
    setRejectReason(nextSelected?.rejection_reason ?? "");

    setLoading(false);
  }

  useEffect(() => {
    loadList(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) setRejectReason(selected.rejection_reason ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.user_id]);

  async function setStatus(next: "approved" | "rejected") {
    if (!selected) return;

    if (next === "rejected" && !rejectReason.trim()) {
      setErr("Reddetme sebebi giriniz.");
      return;
    }

    setBusy(true);
    setErr("");

    const reviewedAt = new Date().toISOString();

    const payload =
      next === "approved"
        ? {
            status: "approved",
            reviewed_at: reviewedAt,
            rejection_reason: null,
          }
        : {
            status: "rejected",
            reviewed_at: reviewedAt,
            rejection_reason: rejectReason.trim(),
          };

    const { error } = await supabase
      .from("investor_kyc")
      .update(payload)
      .eq("user_id", selected.user_id);

    if (error) {
      setErr(error.message);
      setBusy(false);
      return;
    }

    // ✅ AUDIT LOG (update basarili olduktan hemen sonra)
    await writeAuditLog({
      action: next === "approved" ? "kyc_approved" : "kyc_rejected",
      target_user_id: selected.user_id,
      target_table: "investor_kyc",
      before: {
        status: selected.status ?? "submitted",
        rejection_reason: selected.rejection_reason ?? null,
      },
      after:
        next === "approved"
          ? { status: "approved", rejection_reason: null }
          : { status: "rejected", rejection_reason: rejectReason.trim() },
      metadata: {
        submitted_at: selected.submitted_at ?? null,
        reviewed_at: reviewedAt,
      },
    });

    // ✅ listeyi yenile ve secili kaydi koru
    await loadList(selected.user_id);

    setBusy(false);
  }

  async function openDoc(path: string | null) {
    if (!path) return;

    const { data, error } = await supabase.storage
      .from("kyc")
      .createSignedUrl(path, 60);

    if (error || !data?.signedUrl) {
      setErr(error?.message || "Belge acilamadi.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  const selectedStatus = (selected?.status || "submitted").toLowerCase();

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">KYC Review</h1>
          <p className="mt-1 text-sm text-slate-300">
            Bekleyen KYC:{" "}
            <span className="text-amber-200 font-semibold">{pendingCount}</span>
          </p>
        </div>

        <button
          onClick={() => loadList(selected?.user_id ?? null)}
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

      {loading ? (
        <div className="mt-6 text-sm text-slate-300">Yukleniyor...</div>
      ) : (
        <div className="mt-6 grid grid-cols-12 gap-4">
          {/* List */}
          <div className="col-span-12 lg:col-span-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/30">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <div className="text-sm font-semibold">KYC Kayitlari</div>
                <div className="text-xs text-slate-400">{items.length} kayit</div>
              </div>

              <div className="max-h-[520px] overflow-auto">
                {items.map((it) => {
                  const active = selected?.user_id === it.user_id;
                  const status = (it.status || "submitted").toLowerCase();
                  return (
                    <button
                      key={it.user_id}
                      onClick={() => setSelected(it)}
                      className={[
                        "w-full text-left px-4 py-3 border-b border-slate-800 hover:bg-slate-900/40",
                        active ? "bg-slate-900/50" : "",
                      ].join(" ")}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {it.email || it.user_id}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {it.submitted_at
                              ? `submitted: ${fmt(it.submitted_at)}`
                              : "submitted: —"}
                          </div>
                        </div>
                        <Pill text={status} />
                      </div>
                    </button>
                  );
                })}

                {!items.length ? (
                  <div className="px-4 py-6 text-sm text-slate-400">
                    Kayit yok.
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Detail */}
          <div className="col-span-12 lg:col-span-7">
            {!selected ? (
              <div className="text-sm text-slate-300">Secim yok.</div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-lg font-semibold">
                      {selected.email || "—"}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      user_id:{" "}
                      <span className="text-slate-300">{selected.user_id}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Pill text={selectedStatus} />
                      {selected.role ? (
                        <span className="text-xs text-slate-400">
                          role: {selected.role}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={busy}
                      onClick={() => setStatus("rejected")}
                      className="px-3 py-2 rounded-lg border border-rose-700/40 bg-rose-900/20 hover:bg-rose-900/30 text-sm text-rose-200 disabled:opacity-60"
                    >
                      Reddet
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => setStatus("approved")}
                      className="px-3 py-2 rounded-lg border border-emerald-700/40 bg-emerald-900/20 hover:bg-emerald-900/30 text-sm text-emerald-200 disabled:opacity-60"
                    >
                      Onayla
                    </button>
                  </div>
                </div>

                {/* Reject reason */}
                <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold">Reddetme Sebebi</div>
                    <div className="text-xs text-slate-400">
                      {selected.reviewed_at
                        ? `reviewed: ${fmt(selected.reviewed_at)}`
                        : ""}
                    </div>
                  </div>

                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Orn: Kimlik belgesi okunmuyor / Adres kaniti eksik"
                    className="mt-3 w-full min-h-[88px] rounded-lg border border-slate-800 bg-black/20 px-3 py-2 text-sm text-slate-200 outline-none focus:border-slate-600"
                  />

                  <div className="mt-2 text-xs text-slate-400">
                    Not: Onayladiginda sebep temizlenir. Reddettiginde bu metin
                    kaydedilir.
                  </div>
                </div>

                {/* Documents */}
                <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold">Belgeler</div>
                    <div className="text-xs text-slate-400">
                      {selected.submitted_at
                        ? `submitted: ${fmt(selected.submitted_at)}`
                        : ""}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                    <button
                      onClick={() => openDoc(selected.id_document_path || null)}
                      className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm text-left"
                    >
                      Kimlik Belgesi
                    </button>
                    <button
                      onClick={() =>
                        openDoc(selected.address_proof_path || null)
                      }
                      className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm text-left"
                    >
                      Adres Kaniti
                    </button>
                    <button
                      onClick={() => openDoc(selected.mandate_doc_path || null)}
                      className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm text-left"
                    >
                      Mandate (Opsiyonel)
                    </button>
                    <button
                      onClick={() => openDoc(selected.license_doc_path || null)}
                      className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-950/70 text-sm text-left"
                    >
                      Lisans (Opsiyonel)
                    </button>
                  </div>

                  {!selected.id_document_path &&
                  !selected.address_proof_path &&
                  !selected.mandate_doc_path &&
                  !selected.license_doc_path ? (
                    <div className="mt-3 text-xs text-slate-400">
                      Bu kullanici icin belge yolu bulunamadi.
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
