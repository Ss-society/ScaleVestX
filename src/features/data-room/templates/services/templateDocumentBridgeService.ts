import { supabase } from "../../../../lib/supabase";

type UpsertTemplateDocumentBridgeWithPdfArgs = {
  documentId?: string | null;
  startupId: string;
  ownerId: string;
  docType: string;
  filePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export async function upsertTemplateDocumentBridgeWithPdf({
  documentId,
  startupId,
  ownerId,
  docType,
  filePath,
  fileName,
  mimeType,
  sizeBytes,
}: UpsertTemplateDocumentBridgeWithPdfArgs) {
  // 1) Eğer documentId varsa önce update dene
  if (documentId) {
    const { data, error } = await supabase
      .from("startup_documents")
      .update({
        file_path: filePath,
        file_name: fileName,
        mime_type: mimeType,
        size_bytes: sizeBytes,
        updated_at: new Date().toISOString(),
        source: "template",
        is_active: true,
      })
      .eq("id", documentId)
      .select("id, file_name, file_path, mime_type, size_bytes");

    if (error) throw error;

    // update gerçekten satır döndürdüyse onu kullan
    if (Array.isArray(data) && data.length > 0) {
      return data[0];
    }
  }

  // 2) Update satır döndürmediyse insert fallback
  const { data: inserted, error: insertError } = await supabase
    .from("startup_documents")
    .insert({
      startup_id: startupId,
      owner_id: ownerId,
      doc_type: docType,
      file_name: fileName,
      file_path: filePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      source: "template",
      is_active: true,
    })
    .select("id, file_name, file_path, mime_type, size_bytes");

  if (insertError) throw insertError;

  if (!Array.isArray(inserted) || inserted.length === 0) {
    throw new Error("startup_documents insert returned 0 rows");
  }

  return inserted[0];
}