import React, { createContext, useContext, useMemo, useState } from "react";

export type AdminMetricKey =
  | "pro_pending"
  | "kyc_pending"
  | "startup_pending"
  | "total_users";

export type AdminMetrics = Record<AdminMetricKey, number | null>;

type Ctx = {
  metrics: AdminMetrics;
  setMetric: (key: AdminMetricKey, value: number | null) => void;
  batchSet: (patch: Partial<AdminMetrics>) => void;
  reset: () => void;
};

const AdminMetricsContext = createContext<Ctx | null>(null);

const DEFAULT_METRICS: AdminMetrics = {
  pro_pending: null,
  kyc_pending: null,
  startup_pending: null,
  total_users: null,
};

export function AdminMetricsProvider({ children }: { children: React.ReactNode }) {
  const [metrics, setMetrics] = useState<AdminMetrics>(DEFAULT_METRICS);

  const value = useMemo<Ctx>(() => {
    return {
      metrics,
      setMetric: (key, value) => {
        setMetrics((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
      },
      batchSet: (patch) => {
        setMetrics((prev) => {
          // shallow compare to avoid pointless rerenders
          let changed = false;
          const next: AdminMetrics = { ...prev };
          (Object.keys(patch) as AdminMetricKey[]).forEach((k) => {
            const v = patch[k];
            if (typeof v !== "undefined" && next[k] !== v) {
              next[k] = v;
              changed = true;
            }
          });
          return changed ? next : prev;
        });
      },
      reset: () => setMetrics(DEFAULT_METRICS),
    };
  }, [metrics]);

  return <AdminMetricsContext.Provider value={value}>{children}</AdminMetricsContext.Provider>;
}

export function useAdminMetrics() {
  const ctx = useContext(AdminMetricsContext);
  if (!ctx) throw new Error("useAdminMetrics must be used within AdminMetricsProvider");
  return ctx;
}
