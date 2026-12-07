import type {
  DataRoomTemplateDefinition,
  TemplateFieldDefinition,
  TemplateFieldType,
  TemplateFormValues,
} from "./types";

function isEmptyString(value: unknown) {
  return typeof value === "string" && value.trim() === "";
}

function isEmptyArray(value: unknown) {
  return Array.isArray(value) && value.length === 0;
}

export function getFieldDefaultValue(field: TemplateFieldDefinition): unknown {
  if (field.defaultValue !== undefined) return field.defaultValue;

  switch (field.type) {
    case "boolean":
      return false;
    case "multiselect":
    case "tags":
      return [];
    case "number":
    case "currency":
    case "percentage":
      return null;
    default:
      return "";
  }
}

export function buildInitialTemplateValues(
  template: DataRoomTemplateDefinition
): TemplateFormValues {
  const values: TemplateFormValues = {};

  for (const section of template.sections) {
    for (const field of section.fields) {
      values[field.key] = getFieldDefaultValue(field);
    }
  }

  return values;
}

export function normalizeFieldValue(type: TemplateFieldType, value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null) return null;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    if (type === "number" || type === "currency" || type === "percentage") {
      const parsed = Number(trimmed.replace(",", "."));
      return Number.isFinite(parsed) ? parsed : null;
    }

    return trimmed;
  }

  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => (typeof item === "string" ? item.trim() : item))
      .filter((item) => {
        if (typeof item === "string") return item.length > 0;
        return item !== null && item !== undefined;
      });

    return cleaned.length ? cleaned : null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "object") {
    return value;
  }

  return null;
}

export function validateFieldValue(
  field: TemplateFieldDefinition,
  rawValue: unknown
): string[] {
  const errors: string[] = [];
  const value = normalizeFieldValue(field.type, rawValue);
  const rules = field.validation;

  if (!rules) return errors;

  const isMissing =
    value === null ||
    value === undefined ||
    isEmptyString(value) ||
    isEmptyArray(value);

  if (rules.required && isMissing) {
    errors.push("Bu alan zorunludur.");
    return errors;
  }

  if (isMissing) return errors;

  if (typeof value === "string") {
    if (rules.minLength !== undefined && value.length < rules.minLength) {
      errors.push(`En az ${rules.minLength} karakter olmalıdır.`);
    }
    if (rules.maxLength !== undefined && value.length > rules.maxLength) {
      errors.push(`En fazla ${rules.maxLength} karakter olmalıdır.`);
    }
    if (rules.pattern) {
      const regex = new RegExp(rules.pattern);
      if (!regex.test(value)) {
        errors.push("Geçersiz format.");
      }
    }
  }

  if (typeof value === "number") {
    if (rules.integer && !Number.isInteger(value)) {
      errors.push("Tam sayı olmalıdır.");
    }
    if (rules.allowNegative === false && value < 0) {
      errors.push("Negatif değer girilemez.");
    }
    if (rules.min !== undefined && value < rules.min) {
      errors.push(`En az ${rules.min} olmalıdır.`);
    }
    if (rules.max !== undefined && value > rules.max) {
      errors.push(`En fazla ${rules.max} olmalıdır.`);
    }
  }

  if (Array.isArray(value)) {
    if (rules.min !== undefined && value.length < rules.min) {
      errors.push(`En az ${rules.min} seçim yapılmalıdır.`);
    }
    if (rules.max !== undefined && value.length > rules.max) {
      errors.push(`En fazla ${rules.max} seçim yapılmalıdır.`);
    }
  }

  return errors;
}

export function calculateCompletionPct(
  template: DataRoomTemplateDefinition,
  values: TemplateFormValues
): number {
  const allFields = template.sections.flatMap((section) => section.fields);
  const requiredFields = allFields.filter((field) => field.validation?.required);

  if (requiredFields.length === 0) return 100;

  let completed = 0;

  for (const field of requiredFields) {
    const normalized = normalizeFieldValue(field.type, values[field.key]);
    const hasValue =
      normalized !== null &&
      normalized !== undefined &&
      !(typeof normalized === "string" && normalized.trim() === "") &&
      !(Array.isArray(normalized) && normalized.length === 0);

    if (hasValue) completed += 1;
  }

  return Number(((completed / requiredFields.length) * 100).toFixed(2));
}

export function getTemplateFieldMap(template: DataRoomTemplateDefinition) {
  return template.sections
    .flatMap((section) => section.fields)
    .reduce<Record<string, TemplateFieldDefinition>>((acc, field) => {
      acc[field.key] = field;
      return acc;
    }, {});
}