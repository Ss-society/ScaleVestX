import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type UserRow = {
  user_id: string;
  email: string | null;
  role: string | null;
  created_at: string | null;
  kyc_status: string | null;
  kyc_submitted_at: string | null;
  kyc_reviewed_at: string | null;
};

type KycRow = {
  user_id: string;
  email: string | null;
  role: string | null;
  status: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
};

function StatCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
      <div className="text-xs text-slate-400">{title}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-100">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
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
    <span className={`px-2 py-1 rounded-md text-xs border ${color}`}>
      {t}
    </span>
  );
}

function fmt(dt: string | null) {
  if (!dt) return "—";
  return dt.replace("T", " ").slice(0, 16);
}

export default function AdminHomePage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [kyc, setKyc] = useState<KycRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  async function load() {
    setLoading(true);
    setErr("");

    const [{ data: u, error: uErr }, { data: k, error: kErr }] =
      await Promise.all([
        supabase
          .from("admin_users_overview")
          .select(
            "user_id, email, role, created_at, kyc_status, kyc_submitted_at, kyc_reviewed_at"
          )
          .order("created_at", { ascending: false })
          .limit(50),

        supabase
          .from("admin_kyc_queue")
          .select(
            "user_id, email, role, status, submitted_at, reviewed_at, rejection_reason"
          )
          .order("submitted_at", { ascending: false })
          .limit(30),
      ]);

    if (uErr || kErr) {
      setErr(uErr?.message || kErr?.message || "Veri yuklenemedi");
      setLoading(false);
      return;
    }

    setUsers((u || []) as UserRow[]);
    setKyc((k || []) as KycRow[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const totalUsers = users.length;
    const admins = users.filter((x) => (x.role || "").toLowerCase() === "admin").length;

    const submitted = users.filter(
      (x) => (x.kyc_status || "").toLowerCase() === "submitted"
    ).length;
    const approved = users.filter(
      (x) => (x.kyc_status || "").toLowerCase() === "approved"
    ).length;
    const rejected = users.filter(
      (x) => (x.kyc_status || "").toLowerCase() === "rejected"
    ).length;

    return { totalUsers, admins, submitted, approved, rejected };
  }, [users]);

  const pendingKyc = useMemo(() => {
    return kyc.filter((x) => (x.status || "submitted").toLowerCase() === "submitted");
  }, [kyc]);

  const lastKyc = useMemo(() => kyc.slice(0, 8), [kyc]);
  const lastUsers = useMemo(() => users.slice(0, 8), [users]);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-300">
            Sistem ozetleri ve aksiyon gerektiren alanlar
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

      {loading ? (
        <div className="mt-6 text-sm text-slate-300">Yukleniyor...</div>
      ) : (
        <>
          {/* KPI */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard title="Toplam Kullanici" value={stats.totalUsers} />
            <StatCard title="Admin" value={stats.admins} />
            <StatCard
              title="KYC Submitted"
              value={stats.submitted}
              hint="Inceleme bekleyen"
            />
            <StatCard title="KYC Approved" value={stats.approved} />
            <StatCard title="KYC Rejected" value={stats.rejected} />
          </div>

          {/* Main grid */}
          <div className="mt-6 grid grid-cols-12 gap-4">
            {/* Action needed */}
            <div className="col-span-12 lg:col-span-5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/30">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <div className="text-sm font-semibold">Aksiyon: Bekleyen KYC</div>
                  <div className="text-xs text-slate-400">{pendingKyc.length} kayit</div>
                </div>

                <div className="max-h-[360px] overflow-auto">
                  {pendingKyc.slice(0, 10).map((x) => (
                    <div
                      key={x.user_id}
                      className="px-4 py-3 border-b border-slate-800 hover:bg-slate-900/30"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm text-slate-100 font-semibold truncate">
                            {x.email || x.user_id}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            submitted: {fmt(x.submitted_at)}
                          </div>
                        </div>
                        <Pill text={x.status || "submitted"} />
                      </div>
                    </div>
                  ))}

                  {!pendingKyc.length ? (
                    <div className="px-4 py-6 text-sm text-slate-400">
                      Bekleyen KYC yok. 🎉
                    </div>
                  ) : null}
                </div>

                <div className="px-4 py-3 text-xs text-slate-500">
                  Not: KYC detay ve onay/red islemleri KYC Review sayfasindan yapilir.
                </div>
              </div>
            </div>

            {/* Recent KYC */}
            <div className="col-span-12 lg:col-span-7">
              <div className="rounded-xl border border-slate-800 bg-slate-950/30">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <div className="text-sm font-semibold">Son KYC Aktiviteleri</div>
                  <div className="text-xs text-slate-400">{kyc.length} kayit</div>
                </div>

                <div className="max-h-[360px] overflow-auto">
                  {lastKyc.map((x) => (
                    <div
                      key={x.user_id + (x.submitted_at || "")}
                      className="px-4 py-3 border-b border-slate-800 hover:bg-slate-900/30"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm text-slate-100 font-semibold truncate">
                            {x.email || x.user_id}
                          </div>
                          <div className="text-xs text-slate-400">
                            submitted: {fmt(x.submitted_at)}{" "}
                            {x.reviewed_at ? `· reviewed: ${fmt(x.reviewed_at)}` : ""}
                          </div>
                          {x.status?.toLowerCase() === "rejected" && x.rejection_reason ? (
                            <div className="mt-1 text-xs text-rose-200/80 truncate">
                              reason: {x.rejection_reason}
                            </div>
                          ) : null}
                        </div>
                        <Pill text={x.status || "submitted"} />
                      </div>
                    </div>
                  ))}

                  {!lastKyc.length ? (
                    <div className="px-4 py-6 text-sm text-slate-400">Kayit yok.</div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Recent users */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/30">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="text-sm font-semibold">Son Kullanıcılar</div>
              <div className="text-xs text-slate-400">{users.length} kayit</div>
            </div>

            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs text-slate-400 border-b border-slate-800">
              <div className="col-span-6">Email</div>
              <div className="col-span-2">Role</div>
              <div className="col-span-2">KYC</div>
              <div className="col-span-2">Created</div>
            </div>

            {lastUsers.map((u) => (
              <div
                key={u.user_id}
                className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-slate-800 hover:bg-slate-900/30"
              >
                <div className="col-span-12 md:col-span-6 min-w-0">
                  <div className="text-sm text-slate-100 truncate">{u.email || "—"}</div>
                  <div className="text-xs text-slate-500 truncate">{u.user_id}</div>
                </div>

                <div className="col-span-4 md:col-span-2 text-sm text-slate-200">
                  {(u.role || "user").toLowerCase()}
                </div>

                <div className="col-span-4 md:col-span-2 flex items-center">
                  <Pill text={(u.kyc_status || "none").toLowerCase()} />
                </div>

                <div className="col-span-4 md:col-span-2 text-sm text-slate-200">
                  {fmt(u.created_at)}
                </div>
              </div>
            ))}

            {!lastUsers.length ? (
              <div className="px-4 py-6 text-sm text-slate-400">Kayit yok.</div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
