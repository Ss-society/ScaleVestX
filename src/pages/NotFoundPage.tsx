import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
        <div className="text-6xl font-bold tracking-tight">404</div>
        <div className="mt-2 text-lg font-semibold">Sayfa bulunamadı</div>
        <p className="mt-2 text-white/70 text-sm">
          Aradığınız sayfa mevcut değil veya erişim izniniz yok.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 px-4 py-2 text-sm"
          >
            Ana sayfa
          </Link>
          <Link
            to="/login"
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-lime-500 px-4 py-2 text-sm font-semibold text-slate-900"
          >
            Giriş
          </Link>
        </div>
      </div>
    </div>
  );
}
