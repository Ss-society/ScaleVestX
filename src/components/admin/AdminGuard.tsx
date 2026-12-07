import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";

type Props = { children: React.ReactNode };

export default function AdminGuard({ children }: Props) {
  const location = useLocation();
  const [status, setStatus] = useState<"loading" | "ok" | "deny">("loading");

  useEffect(() => {
    let alive = true;

    async function run() {
      try {
        setStatus("loading");

        // ✅ ekstra bariyer
        const adminMode = sessionStorage.getItem("admin_mode") === "1";
        if (!adminMode) {
          if (alive) setStatus("deny");
          return;
        }

        const { data: auth, error: authErr } = await supabase.auth.getUser();
        if (authErr) throw authErr;

        const userId = auth.user?.id;
        if (!userId) {
          sessionStorage.removeItem("admin_mode");
          if (alive) setStatus("deny");
          return;
        }

        const { data: prof, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", userId)
          .single();

        if (error || prof?.role !== "admin") {
          sessionStorage.removeItem("admin_mode");
          await supabase.auth.signOut();
          if (alive) setStatus("deny");
          return;
        }

        if (alive) setStatus("ok");
      } catch {
        sessionStorage.removeItem("admin_mode");
        if (alive) setStatus("deny");
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [location.pathname]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-[#0a0f1e] text-white flex items-center justify-center">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4">
          Yetki kontrol ediliyor...
        </div>
      </div>
    );
  }

  if (status === "deny") {
    return <Navigate to="/404" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
