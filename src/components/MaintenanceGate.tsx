import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import MaintenancePage from "../pages/MaintenancePage";

export default function MaintenanceGate({ children }: { children?: React.ReactNode }) {
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const { data, error } = await supabase
          .from("platform_settings")
          .select("maintenance_mode")
          .eq("id", 1)
          .maybeSingle();

        if (!alive) return;

        // hata olursa bakim modunu kapali varsay (safety)
        if (error) setMaintenance(false);
        else setMaintenance(Boolean(data?.maintenance_mode));
      } catch {
        if (alive) setMaintenance(false);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const adminMode = sessionStorage.getItem("admin_mode") === "1";
  const isAdminPath = location.pathname.startsWith("/admin");

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0f1e] text-white flex items-center justify-center">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4">
          Sistem kontrol ediliyor...
        </div>
      </div>
    );
  }

  // Bakimda: admin path muaf, admin_mode muaf
  if (maintenance && !adminMode && !isAdminPath) {
    return <MaintenancePage />;
  }

  // children verilirse onu, yoksa nested route'lari render et
  return <>{children ?? <Outlet />}</>;
}
