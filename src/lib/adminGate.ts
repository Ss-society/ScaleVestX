// src/lib/adminGate.ts
import { supabase } from "./supabase";

export async function adminReviewStartup(params: {
  startupId: string;
  action: "approve" | "reject" | "request_changes" | "override_approve";
  notes?: string | null;
}) {
  const { startupId, action, notes } = params;

  const { error } = await supabase.rpc("admin_review_startup", {
    p_startup_id: startupId,
    p_action: action,
    p_notes: notes ?? null,
  });

  if (error) throw error;
}
