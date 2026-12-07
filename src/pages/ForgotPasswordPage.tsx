// pages/ForgotPasswordPage.tsx  (FINAL)
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Link } from "react-router-dom";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setLoading(true);

    // ✅ Supabase panelindeki Redirect URLs ile aynı olmalı:
    // http://localhost:5173/auth/reset-password
    // https://scalevestx.com/auth/reset-password
    const redirectTo = `${window.location.origin}/auth/reset-password`;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });

    if (error) setErr(error.message);
    else setMsg("Şifre sıfırlama bağlantısı e-posta adresine gönderildi.");

    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#060b18]">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950/30 p-6"
      >
        <h1 className="text-xl font-semibold text-slate-100">Şifremi Unuttum</h1>
        <p className="mt-1 text-sm text-slate-300">
          E-posta adresini gir, sıfırlama linki göndereyim.
        </p>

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

        <label className="mt-5 block text-xs text-slate-400">E-posta</label>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none focus:border-slate-600"
          placeholder="ornek@mail.com"
        />

        <button
          disabled={loading || !email.trim()}
          className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          {loading ? "Gönderiliyor..." : "Sıfırlama Linki Gönder"}
        </button>

        <div className="mt-4 text-sm text-slate-300">
          <Link to="/" className="text-emerald-300 hover:underline">
            Giriş sayfasına dön
          </Link>
        </div>
      </form>
    </div>
  );
}
