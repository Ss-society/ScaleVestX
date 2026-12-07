import { financialsTemplate } from "./financialsTemplate";
import { pitchDeckTemplate } from "./pitchDeckTemplate";
import { tractionTemplate } from "./tractionTemplate";
import type { DataRoomTemplateDefinition } from "./types";

export const DATA_ROOM_TEMPLATES: DataRoomTemplateDefinition[] = [
  pitchDeckTemplate,
  financialsTemplate,
  tractionTemplate,
];

export const DATA_ROOM_TEMPLATE_MAP = DATA_ROOM_TEMPLATES.reduce<
  Record<string, DataRoomTemplateDefinition>
>((acc, template) => {
  acc[template.code] = template;
  return acc;
}, {});

export function getTemplateByCode(code: string) {
  return DATA_ROOM_TEMPLATE_MAP[code] ?? null;
}

export function getTemplateByDocType(docType: DataRoomTemplateDefinition["docType"]) {
  return DATA_ROOM_TEMPLATES.find((template) => template.docType === docType) ?? null;
}