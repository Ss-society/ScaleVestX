import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Link, useNavigate } from "react-router-dom";

export default function ResetPasswordPage() {
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 1) İlk kontrol: Supabase URL hash’inden recovery session’ı otomatik kurabiliyor.
    // Bazı projelerde bu biraz gecikebiliyor; o yüzden kısa retry yapıyoruz.
    let alive = true;

    async function boot() {
      setErr("");
      setReady(false);

      // küçük retry: 3 kez dene
      for (let i = 0; i < 3; i++) {
        const { data } = await supabase.auth.getSession();
        if (!alive) return;

        if (data.session) {
          setReady(true);
          return;
        }

        await new Promise((r) => setTimeout(r, 250));
      }

      setErr("Geçersiz veya süresi dolmuş sıfırlama bağlantısı.");
    }

    boot();
    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;

    setLoading(true);
    setErr("");
    setMsg("");

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErr(error.message);
      setLoading(false);
      return;
    }

    setMsg("Şifren güncellendi. Giriş ekranına yönlendiriliyorsun...");
    setTimeout(() => nav("/investor-login", { replace: true }), 900);
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#060b18]">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950/30 p-6"
      >
        <h1 className="text-xl font-semibold text-slate-100">Yeni Şifre</h1>
        <p className="mt-1 text-sm text-slate-300">Yeni şifreni belirle.</p>

        {err ? (
          <div className="mt-4 rounded-xl border border-rose-700/40 bg-rose-900/20 px-4 py-3 text-sm text-rose-200">
            {err}
          </div>
        ) : null}

        {msg ? (
          <div className="mt-4 rounded-xl border border-emerald-700/40 bg-emerald-900/20 px-4 py-3 text-sm text-emerald-200">
            {msg}
          </div>
        ) : null}

        <label className="mt-5 block text-xs text-slate-400">Yeni Şifre</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none focus:border-slate-600"
          placeholder="••••••••"
        />

        <button
          disabled={loading || !password || !ready}
          className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          {loading ? "Kaydediliyor..." : "Şifreyi Güncelle"}
        </button>

        <div className="mt-4 text-sm text-slate-300">
          <Link to="/investor-login" className="text-emerald-300 hover:underline">
            Giriş sayfasına dön
          </Link>
        </div>
      </form>
    </div>
  );
}
