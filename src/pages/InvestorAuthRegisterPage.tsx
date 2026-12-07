import React, { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";

function isStrongPassword(pw: string) {
  const okLen = pw.length >= 8;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasDigit = /[0-9]/.test(pw);
  return okLen && hasLower && hasUpper && hasDigit;
}

export default function InvestorAuthRegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSuccessMsg("");

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setErr("E-posta zorunludur.");
      return;
    }
    if (!password) {
      setErr("Sifre zorunludur.");
      return;
    }
    if (!isStrongPassword(password)) {
      setErr("Sifre en az 8 karakter olmali ve 1 buyuk harf, 1 kucuk harf, 1 rakam icermeli.");
      return;
    }

    try {
      setLoading(true);

      const { error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim() || null,
            role: "investor", // 🔥 KRİTİK — PROFILE ROLE FIX
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpErr) throw signUpErr;

      setSuccessMsg(
        "Kayıt oluşturuldu. E-postana gelen doğrulama linkine tıkla, sonra Giriş Yap sayfasından giriş yap."
      );
    } catch (e: any) {
      console.log("AUTH REGISTER ERROR RAW:", e);

      const msg =
        e?.message ||
        e?.error_description ||
        (typeof e === "string" ? e : "") ||
        JSON.stringify(e);

      setErr(msg || "Kayıt sırasında hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h1 className="text-xl font-semibold">Yatırımcı Kayıt</h1>
        <p className="text-sm text-slate-300 mt-1">Hesabını oluştur, sonra KYC ile doğrula.</p>

        {err && (
          <div className="mt-4 rounded-xl border border-rose-700/40 bg-rose-900/20 px-4 py-3 text-sm text-rose-200">
            {err}
          </div>
        )}

        {successMsg && (
          <div className="mt-4 rounded-xl border border-emerald-700/40 bg-emerald-900/20 px-4 py-3 text-sm text-emerald-200">
            {successMsg}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-slate-200">Ad Soyad</label>
            <input
              className="mt-1 w-full rounded-lg bg-slate-950/40 border border-slate-800 px-3 py-2 outline-none"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Örn: Ömer Gültekin"
            />
          </div>

          <div>
            <label className="text-sm text-slate-200">E-posta</label>
            <input
              className="mt-1 w-full rounded-lg bg-slate-950/40 border border-slate-800 px-3 py-2 outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yatirimci@email.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="text-sm text-slate-200">Şifre</label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg bg-slate-950/40 border border-slate-800 px-3 py-2 outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Örn: ScaleVest1A"
              autoComplete="new-password"
            />
            <div className="mt-1 text-xs text-slate-400">
              En az 8 karakter, 1 büyük harf, 1 küçük harf, 1 rakam
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 py-2.5 font-semibold disabled:opacity-60"
          >
            {loading ? "Oluşturuluyor..." : "Hesap Oluştur"}
          </button>
        </form>

        <div className="mt-4 text-xs text-slate-300">
          Zaten hesabınız var mı?{" "}
          <Link className="text-emerald-300 font-semibold" to="/investor/login">
            Giriş yapın
          </Link>
        </div>
      </div>
    </div>
  );
}
