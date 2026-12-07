import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";

function safeAdminRedirect(state: unknown) {
  const raw = (state as any)?.from;
  if (typeof raw !== "string") return "/xv.admin-portal/dashboard";

  // ✅ Sadece admin dashboard altındaki path’lere izin ver
  if (raw === "/xv.admin-portal/dashboard" || raw.startsWith("/xv.admin-portal/dashboard/")) {
    return raw;
  }

  // ✅ Eski path’ler /admin/* artık 404 olduğu için ignore
  return "/xv.admin-portal/dashboard";
}

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setErr(null);
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErr(error.message);
        return;
      }

      // user
      const { data: auth, error: userErr } = await supabase.auth.getUser();
      if (userErr) {
        await supabase.auth.signOut();
        sessionStorage.removeItem("admin_mode");
        setErr("Kullanıcı bilgisi alınamadı.");
        return;
      }

      const userId = auth.user?.id;
      if (!userId) {
        await supabase.auth.signOut();
        sessionStorage.removeItem("admin_mode");
        setErr("Oturum bulunamadı.");
        return;
      }

      // role (net: profil yoksa da fail)
      const { data: prof, error: profErr } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", userId)
        .single();

      if (profErr || !prof?.role) {
        await supabase.auth.signOut();
        sessionStorage.removeItem("admin_mode");
        setErr("Profil okunamadı (policy?).");
        return;
      }

      const role = String(prof.role ?? "");
      if (role !== "admin") {
        await supabase.auth.signOut();
        sessionStorage.removeItem("admin_mode");
        setErr("Admin yetkiniz yok.");
        return;
      }

      // ✅ admin mode aktif
      sessionStorage.setItem("admin_mode", "1");

      // ✅ güvenli redirect (sadece admin dashboard altına)
      const to = safeAdminRedirect(location.state);

      navigate(to, { replace: true });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f1e] via-[#0f1629] to-[#0a0f1e] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
        <h1 className="text-2xl font-semibold">Admin Girişi</h1>
        <p className="mt-2 text-white/70 text-sm">
          Admin panele erişim için giriş yapın.
        </p>

        {err && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {err}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-white/70">E-posta</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-emerald-400/50"
              placeholder="admin@email.com"
              required
              autoComplete="email"
            />
          </div>

          <div>
            <label className="text-sm text-white/70">Şifre</label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-emerald-400/50"
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          <button
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-lime-500 px-4 py-3 font-semibold text-slate-900 disabled:opacity-60"
          >
            {loading ? "Giriş yapılıyor..." : "Admin Girişi"}
          </button>
        </form>
      </div>
    </div>
  );
}
