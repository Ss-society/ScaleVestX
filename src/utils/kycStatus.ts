// src/utils/kycStatus.ts

import { supabase } from "../lib/supabase"; // ✅ sende supabase client neredeyse burayi ona gore duzelt

export type KycStatus = "none" | "submitted" | "approved" | "rejected";

// ✅ Named export: getInvestorKycStatus
export async function getInvestorKycStatus(): Promise<{
  status: KycStatus;
  userId: string;
}> {
  const { data: auth, error: authErr } = await supabase.auth.getUser();
  if (authErr) throw authErr;

  const userId = auth?.user?.id ?? "";
  if (!userId) return { status: "none", userId: "" };

  // ✅ Buradaki tablo/kolon isimleri senin DB'ne gore olmalı
  const { data, error } = await supabase
    .from("investor_kyc") // <-- eger sende farkliysa degistir
    .select("status")     // <-- eger sende kyc_status ise degistir
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;

  const raw = String(data?.status ?? "none");
  const status: KycStatus =
    raw === "submitted" || raw === "approved" || raw === "rejected"
      ? (raw as KycStatus)
      : "none";

  return { status, userId };
}
