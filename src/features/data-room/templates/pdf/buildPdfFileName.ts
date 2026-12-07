import type { DataRoomTemplateDefinition } from "../types";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ\s_-]/gi, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function buildTemplatePdfFileName(template: DataRoomTemplateDefinition) {
  const base = slugify(template.name || template.code || "template-document");
  return `${base}.pdf`;
}