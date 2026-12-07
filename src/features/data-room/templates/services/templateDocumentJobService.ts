import { supabase } from "../../../../lib/supabase";

type EnqueueTemplateDocumentJobArgs = {
  startupDocumentId: string;
  startupId: string;
  priority?: number;
};

export async function enqueueTemplateDocumentJob({
  startupDocumentId,
  startupId,
  priority = 100,
}: EnqueueTemplateDocumentJobArgs) {
  // 1) Aynı belge için aktif job var mı kontrol et
  const { data: existingActive, error: existingError } = await supabase
    .from("startup_document_jobs")
    .select("id, startup_document_id, startup_id, status, priority, created_at")
    .eq("startup_document_id", startupDocumentId)
    .in("status", ["pending", "processing"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingError) throw existingError;

  // 2) Varsa yenisini açma, mevcut job'u döndür
  if (existingActive) {
    return existingActive;
  }

  // 3) Yoksa yeni job aç
  const { data, error } = await supabase
    .from("startup_document_jobs")
    .insert({
      startup_document_id: startupDocumentId,
      startup_id: startupId,
      status: "pending",
      priority,
      input: {},
      output: {},
    })
    .select("id, startup_document_id, startup_id, status, priority, created_at")
    .single();

  if (error) throw error;
  return data;
}