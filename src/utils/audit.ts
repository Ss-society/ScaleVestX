import { supabase } from "../lib/supabase";

type AuditLogInput = {
  action: string;
  target_user_id?: string | null;
  target_table?: string | null;
  before?: any;
  after?: any;
  metadata?: any;
};

export async function writeAuditLog(input: AuditLogInput) {
  try {
    const { data: auth } = await supabase.auth.getUser();
    const adminId = auth.user?.id;
    if (!adminId) return;

    await supabase.from("admin_audit_logs").insert({
      admin_user_id: adminId,
      action: input.action,
      target_user_id: input.target_user_id ?? null,
      target_table: input.target_table ?? null,
      before: input.before ?? null,
      after: input.after ?? null,
      metadata: input.metadata ?? null,
    });
  } catch {
    // audit log failure should never block main action
  }
}
