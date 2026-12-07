import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import { toast } from "sonner";
import { useAdminMetrics } from "../../components/admin/AdminMetricsContext";

type ProReqStatus = "pending" | "approved" | "rejected";

type ProRequestRow = {
  id: string;
  user_id: string;
  requested_plan_code: string | null;
  status: string | null;
  note: string | null;
  created_at: string;
  updated_at: string | null;
};

type ProfileMini = {
  id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  is_pro: boolean | null;
};

const PAGE_SIZE = 25;

function trDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("tr-TR", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeStatus(s: any): ProReqStatus {
  const v = String(s ?? "").toLowerCase().trim();
  if (v === "approved" || v === "rejected" || v === "pending") return v;
  return "pending";
}

export default function AdminProRequestsPage() {
  const { setMetric } = useAdminMetrics();
  const aliveRef = useRef(true);

  const [loading, setLoading] = useState(true);
  const [booted, setBooted] = useState(false);

  // filters
  const [statusFilter, setStatusFilter] = useState<"all" | ProReqStatus>("pending");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [q, setQ] = useState<string>("");

  // pagination
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState<number>(0);

  // data
  const [rows, setRows] = useState<ProRequestRow[]>([]);
  // ✅ map key: hem profiles.id hem profiles.user_id ile lookup yapacağız
  const [profiles, setProfiles] = useState<Record<string, ProfileMini>>({});

  // selection
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkNote, setBulkNote] = useState<string>("");

  // badge
  const [pendingCount, setPendingCount] = useState<number>(0);

  // ✅ pending modunda pagination pasif
  const pendingMode = !booted || statusFilter === "pending";

  const filteredRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;

    return rows.filter((r) => {
      const p = profiles[r.user_id];
      const email = (p?.email ?? "").toLowerCase();
      const name = (p?.full_name ?? "").toLowerCase();
      const uid = (r.user_id ?? "").toLowerCase();
      const note = (r.note ?? "").toLowerCase();
      return email.includes(term) || name.includes(term) || uid.includes(term) || note.includes(term);
    });
  }, [q, rows, profiles]);

  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  const allVisibleSelected = useMemo(() => {
    if (!filteredRows.length) return false;
    return filteredRows.every((r) => selected.has(r.id));
  }, [filteredRows, selected]);

  const toggleAllVisible = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) filteredRows.forEach((r) => next.delete(r.id));
      else filteredRows.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ✅ profiles fetch helper (RLS fail olsa bile liste görünmeli)
  async function fetchProfilesFor(list: ProRequestRow[]) {
    const uids = Array.from(new Set(list.map((r) => r.user_id).filter(Boolean)));
    if (!uids.length) return;

    // ✅ Dayanıklılık: pro_requests.user_id bazen profiles.id, bazen profiles.user_id olabiliyor.
    // Bu yüzden her ikisini de çekip map'i hem id hem user_id anahtarıyla dolduruyoruz.
    const { data: pList, error: pErr } = await supabase
      .from("profiles")
      .select("id,user_id,email,full_name,is_pro")
      .or(`id.in.(${uids.join(",")}),user_id.in.(${uids.join(",")})`);

    if (!pErr && aliveRef.current) {
      const map: Record<string, ProfileMini> = {};
      (pList ?? []).forEach((x: any) => {
        if (x?.id) map[String(x.id)] = x;
        if (x?.user_id) map[String(x.user_id)] = x;
      });
      setProfiles((prev) => ({ ...prev, ...map }));
    }
  }

  // ✅ İlk açılış: pending snapshot (pagination yok)
  async function loadInitialPendingSnapshot() {
    try {
      setLoading(true);

      const { data, error, count } = await supabase
        .from("advisor_plan_requests")
        .select("*", { count: "exact" })
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!aliveRef.current) return;

      const list = (data ?? []) as any as ProRequestRow[];
      setRows(list);
      setTotal(count ?? list.length);
      setPendingCount(count ?? list.length);
      setPage(0);
      setSelected(new Set());

      await fetchProfilesFor(list);

      setBooted(true);
    } catch (e: any) {
      toast.error(e?.message ?? "Pro request listesi yüklenemedi");
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }

  // ✅ Normal yükleme: liste+count aynı query
  async function loadPage(p = page) {
    try {
      setLoading(true);

      let query = supabase.from("advisor_plan_requests").select("*", { count: "exact" });

      if (statusFilter !== "all") query = query.eq("status", statusFilter);
      if (planFilter !== "all") query = query.eq("requested_plan_code", planFilter);

      query = query.order("created_at", { ascending: false });

      let data: any[] | null = null;
      let count: number | null = null;

      if (pendingMode) {
        const r = await query;
        if (r.error) throw r.error;
        data = r.data as any[];
        count = r.count ?? (r.data?.length ?? 0);
      } else {
        const from = p * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;
        const r = await query.range(from, to);
        if (r.error) throw r.error;
        data = r.data as any[];
        count = r.count ?? 0;
      }

      if (!aliveRef.current) return;

      const list = (data ?? []) as any as ProRequestRow[];
      setRows(list);
      setTotal(count ?? list.length);

      // pending rozet
      if (statusFilter === "pending") {
        setPendingCount(count ?? list.length);
      } else {
        const { count: pc, error: pcErr } = await supabase
          .from("advisor_plan_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending");
        if (!pcErr && aliveRef.current) setPendingCount(pc ?? 0);
      }

      await fetchProfilesFor(list);
    } catch (e: any) {
      toast.error(e?.message ?? "Pro request listesi yüklenemedi");
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }

  // ✅ RPC helper: function RETURNS integer (updated_count)
  const rpcBulkReview = async (
    ids: string[],
    newStatus: "approved" | "rejected" | "pending",
    note?: string | null
  ) => {
    const { data, error } = await supabase.rpc("admin_bulk_review_advisor_plan_requests", {
      p_ids: ids,
      p_new_status: newStatus,
      p_note: note ?? null,
    });

    if (error) throw error;

    const updatedCount = typeof data === "number" ? data : Number(data ?? 0);
    return updatedCount;
  };

  useEffect(() => {
    aliveRef.current = true;

    setStatusFilter("pending");
    setPlanFilter("all");
    setPage(0);
    setSelected(new Set());

    loadInitialPendingSnapshot();

    return () => {
      aliveRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!booted) return;
    setPage(0);
    setSelected(new Set());
    loadPage(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted, statusFilter, planFilter]);

  // realtime
  useEffect(() => {
    if (!booted) return;

    const ch = supabase
      .channel("admin_advisor_plan_requests_rt")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "advisor_plan_requests" },
        () => {
          loadPage(0);
          toast.message("Yeni danışman plan talebi geldi");
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "advisor_plan_requests" },
        () => {
          loadPage(0);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted, statusFilter, planFilter]);

  // metrics publish
  useEffect(() => {
    if (loading) return;
    setMetric("pro_pending", pendingCount);
  }, [pendingCount, loading, setMetric]);

  const plansInPage = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      const p = String(r.requested_plan_code ?? "").trim();
      if (p) set.add(p);
    });
    return Array.from(set).sort();
  }, [rows]);

  const doBulk = async (newStatus: "approved" | "rejected" | "pending") => {
    try {
      const ids = Array.from(selected);
      if (!ids.length) return toast.info("Seçim yok");

      const note = bulkNote.trim() ? bulkNote.trim() : null;
      const updatedCount = await rpcBulkReview(ids, newStatus, note);

      toast.success(`İşlem tamam ✅ Güncellenen: ${updatedCount}`);
      setSelected(new Set());
      setBulkNote("");
      loadPage(0);
    } catch (e: any) {
      toast.error(e?.message ?? "Bulk işlem başarısız");
    }
  };

  // ✅ Tekli işlem: artık pending şartı yok (geri almayı destekler)
  const doSingle = async (id: string, newStatus: "approved" | "rejected" | "pending") => {
    try {
      const updatedCount = await rpcBulkReview([id], newStatus, null);

      // Eğer 0 dönerse %99 yanlış id gitmiştir (user_id gibi). UI zaten r.id gönderiyor.
      if (updatedCount === 0) {
        toast.error("0 kayıt güncellendi. (RPC pro_requests.id bekliyor olabilir)");
      } else {
        toast.success(`Güncellendi ✅ (${updatedCount})`);
      }

      loadPage(0);
    } catch (e: any) {
      toast.error(e?.message ?? "İşlem başarısız");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Pro Requests</div>
          <div className="text-sm text-slate-300">
            Pending: <span className="text-white font-semibold">{pendingCount}</span>
          </div>
        </div>

        <button
          onClick={() => loadPage(page)}
          className="rounded-lg border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm hover:bg-slate-900/80"
          type="button"
        >
          Yenile
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-12 md:col-span-3">
          <label className="text-xs text-slate-300">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            disabled={!booted}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm disabled:opacity-60"
          >
            <option value="pending">pending</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
            <option value="all">all</option>
          </select>
          {!booted ? (
            <div className="mt-1 text-[11px] text-slate-400">İlk açılış snapshot alınıyor (pending)…</div>
          ) : null}
        </div>

        <div className="col-span-12 md:col-span-3">
          <label className="text-xs text-slate-300">Plan</label>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="all">all</option>
            {plansInPage.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-12 md:col-span-6">
          <label className="text-xs text-slate-300">Search (email / name / user_id / note)</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="örn: omer@... veya user_id veya note"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Bulk actions */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <div className="flex flex-col md:flex-row md:items-center gap-2 justify-between">
          <div className="text-sm text-slate-200">
            Seçili: <span className="font-semibold text-white">{selected.size}</span>
          </div>

          <div className="flex flex-col md:flex-row gap-2 md:items-center">
            <input
              value={bulkNote}
              onChange={(e) => setBulkNote(e.target.value)}
              placeholder="Bulk note (opsiyonel)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm w-full md:w-[360px]"
            />

            <button
              onClick={() => doBulk("approved")}
              disabled={!selected.size}
              className="rounded-lg border border-emerald-700 bg-emerald-600/15 px-3 py-2 text-sm text-emerald-200 hover:bg-emerald-600/25 disabled:opacity-50"
              type="button"
            >
              Toplu Onayla
            </button>

            <button
              onClick={() => doBulk("rejected")}
              disabled={!selected.size}
              className="rounded-lg border border-rose-700 bg-rose-600/15 px-3 py-2 text-sm text-rose-200 hover:bg-rose-600/25 disabled:opacity-50"
              type="button"
            >
              Toplu Reddet
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/30 overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} />
            <span>Tümünü seç (görünür)</span>
          </label>

          <div className="text-xs text-slate-300">
            Toplam: <span className="text-white font-semibold">{total}</span> • Sayfa:{" "}
            <span className="text-white font-semibold">{page + 1}</span>/{pageCount}
            {pendingMode ? <span className="ml-2 text-[11px] text-slate-400">(pending mod: pagination pasif)</span> : null}
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-slate-200">Yükleniyor...</div>
        ) : filteredRows.length === 0 ? (
          <div className="p-6 text-slate-200">Kayıt yok.</div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredRows.map((r) => {
              const st = normalizeStatus(r.status);
              const p = profiles[r.user_id];

              return (
                <div key={r.id} className="px-3 py-3 flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={selected.has(r.id)}
                      onChange={() => toggleOne(r.id)}
                      className="mt-1"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{p?.email ?? r.user_id}</span>

                        <span
                          className={[
                            "text-xs rounded-full border px-2 py-0.5",
                            st === "pending"
                              ? "border-yellow-600/40 bg-yellow-600/15 text-yellow-200"
                              : st === "approved"
                              ? "border-emerald-600/40 bg-emerald-600/15 text-emerald-200"
                              : "border-rose-600/40 bg-rose-600/15 text-rose-200",
                          ].join(" ")}
                        >
                          {st}
                        </span>

                        {p?.is_pro ? (
                          <span className="text-xs rounded-full border border-emerald-600/40 bg-emerald-600/10 px-2 py-0.5 text-emerald-200">
                            profile.is_pro ✅
                          </span>
                        ) : null}

                        {r.requested_plan_code ? (
                          <span className="text-xs rounded-full border border-slate-700 bg-slate-900/60 px-2 py-0.5 text-slate-200">
                            {r.requested_plan_code}
                          </span>
                        ) : null}
                      </div>

                      <div className="text-xs text-slate-300 mt-1">
                        <span className="text-slate-400">Name:</span> {p?.full_name ?? "—"} •{" "}
                        <span className="text-slate-400">Created:</span> {trDate(r.created_at)} •{" "}
                        <span className="text-slate-400">Updated:</span> {trDate(r.updated_at)}
                      </div>

                      {r.note ? (
                        <div className="text-xs text-slate-200 mt-1 break-words">
                          <span className="text-slate-400">Note:</span> {r.note}
                        </div>
                      ) : null}

                      {/* ✅ Görsel uyarı: approved/rejected geri alınabilir */}
                      {st !== "pending" ? (
                        <div className="mt-1 text-[11px] text-slate-400">
                          Bu kayıt <span className="text-slate-200 font-semibold">{st}</span>. İstersen geri çevirebilirsin
                          (Approve/Reject aktif).
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex gap-2 md:justify-end">
                    <button
                      onClick={() => doSingle(r.id, "approved")}
                      disabled={st === "approved"}
                      className="rounded-lg border border-emerald-700 bg-emerald-600/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-600/20 disabled:opacity-50"
                      type="button"
                    >
                      Approve
                    </button>

                    <button
                      onClick={() => doSingle(r.id, "rejected")}
                      disabled={st === "rejected"}
                      className="rounded-lg border border-rose-700 bg-rose-600/10 px-3 py-2 text-xs text-rose-200 hover:bg-rose-600/20 disabled:opacity-50"
                      type="button"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between px-3 py-3 border-t border-slate-800">
          <button
            onClick={() => {
              const next = Math.max(0, page - 1);
              setPage(next);
              setSelected(new Set());
              loadPage(next);
            }}
            disabled={pendingMode || page === 0}
            className="rounded-lg border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm hover:bg-slate-900/80 disabled:opacity-50"
            type="button"
          >
            Prev
          </button>

          <button
            onClick={() => {
              const next = Math.min(pageCount - 1, page + 1);
              setPage(next);
              setSelected(new Set());
              loadPage(next);
            }}
            disabled={pendingMode || page + 1 >= pageCount}
            className="rounded-lg border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm hover:bg-slate-900/80 disabled:opacity-50"
            type="button"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}