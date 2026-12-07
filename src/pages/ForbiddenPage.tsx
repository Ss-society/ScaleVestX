import { Link } from "react-router-dom";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/40 p-6 text-center">
        <h1 className="text-xl font-semibold">403</h1>
        <p className="mt-2 text-sm text-slate-300">Bu sayfaya erisim izniniz yok.</p>
        <div className="mt-5">
          <Link to="/" className="text-emerald-300 font-semibold">
            Anasayfaya don
          </Link>
        </div>
      </div>
    </div>
  );
}
