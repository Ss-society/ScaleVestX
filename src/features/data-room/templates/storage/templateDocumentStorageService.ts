import { supabase } from "../../../../lib/supabase";

type UploadTemplatePdfArgs = {
  startupId: string;
  ownerId: string;
  templateCode: string;
  fileName: string;
  blob: Blob;
};

function toAsciiSlug(input: string) {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "")
    .replace(/^\/+|\/+$/g, "");
}

export async function uploadTemplatePdfToStorage({
  startupId,
  ownerId,
  templateCode,
  fileName,
  blob,
}: UploadTemplatePdfArgs) {
  const safeOwnerId = toAsciiSlug(ownerId);
  const safeStartupId = toAsciiSlug(startupId);
  const safeTemplateCode = toAsciiSlug(templateCode);
  const safeFileNameBase = toAsciiSlug(fileName.replace(/\.pdf$/i, ""));
  const safeFileName = `${safeFileNameBase || "template-document"}.pdf`;

  const path = [
    safeOwnerId,
    safeStartupId,
    "template",
    safeTemplateCode || "template",
    `${Date.now()}_${safeFileName}`,
  ].join("/");

  const { error } = await supabase.storage
    .from("startup-docs")
    .upload(path, blob, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (error) throw error;

  return {
    path,
    mimeType: "application/pdf",
    sizeBytes: blob.size,
  };
}