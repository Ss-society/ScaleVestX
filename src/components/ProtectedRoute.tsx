import React, { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";

type Role = "investor" | "entrepreneur" | "advisor" | "admin";
type Props = { children: React.ReactNode; allow?: Role[] };
type Decision = "loading" | "allow" | "deny_auth" | "deny_role";

const USER_TIMEOUT_MS = 2500;
const ROLE_TIMEOUT_MS = 2500;

function withTimeout<T>(fn: () => Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout:${label}`)), ms);
    fn()
      .then((v) => {
        clearTimeout(t);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(t);
        reject(e);
      });
  });
}

export default function ProtectedRoute({ children, allow }: Props) {
  const location = useLocation();
  const [decision, setDecision] = useState<Decision>("loading");
  const alive = useRef(true);

  async function fetchUserId(): Promise<string | null> {
    // getUser() yerine session da olur, ama senin yapını koruyorum
    const res = await withTimeout(() => supabase.auth.getUser(), USER_TIMEOUT_MS, "getUser");
    return res.data.user?.id ?? null;
  }

  async function fetchRole(userId: string): Promise<Role | null> {
    // 1) profiles.id = auth.uid() ise (yaygın)
    const byId = await withTimeout(
      async () => {
        const r = await supabase.from("profiles").select("role").eq("id", userId).single();
        return r;
      },
      ROLE_TIMEOUT_MS,
      "roleQueryById"
    );

    if (!byId.error && byId.data?.role) {
      return String(byId.data.role).toLowerCase() as Role;
    }

    // 2) profiles.user_id = auth.uid() ise (senin mevcut kodun)
    const byUserId = await withTimeout(
      async () => {
        const r = await supabase.from("profiles").select("role").eq("user_id", userId).single();
        return r;
      },
      ROLE_TIMEOUT_MS,
      "roleQueryByUserId"
    );

    if (!byUserId.error && byUserId.data?.role) {
      return String(byUserId.data.role).toLowerCase() as Role;
    }

    return null;
  }

  async function roleAllowed(userId: string): Promise<boolean> {
    if (!allow || allow.length === 0) return true;
    const role = await fetchRole(userId);
    if (!role) return false;
    return allow.includes(role);
  }

  async function decideNow() {
    try {
      const userId = await fetchUserId();
      if (!alive.current) return;

      // ✅ logout / session yok → landing'e
      if (!userId) {
        setDecision("deny_auth");
        return;
      }

      const ok = await roleAllowed(userId);
      if (!alive.current) return;

      // ✅ user var ama rol yok/uyuşmuyor → 403
      setDecision(ok ? "allow" : "deny_role");
    } catch {
      if (alive.current) setDecision("deny_auth");
    }
  }

  useEffect(() => {
    alive.current = true;
    setDecision("loading");
    decideNow();

    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      if (!alive.current) return;
      setDecision("loading");
      decideNow();
    });

    return () => {
      alive.current = false;
      sub.subscription.unsubscribe();
    };
  }, [allow?.join("|")]);

  if (decision === "loading") {
    return (
      <div className="flex h-screen items-center justify-center text-slate-400">
        Loading session…
      </div>
    );
  }

  if (decision === "deny_auth") {
    // ✅ logout sonrası 404 değil → ana sayfa (domain'de de root'a gider)
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
    // istersen: return <Navigate to="/login" replace ... />
  }

  if (decision === "deny_role") {
    return <Navigate to="/403" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

