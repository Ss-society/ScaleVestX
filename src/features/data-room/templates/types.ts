export type DataRoomDocType =
  | "pitch_deck"
  | "financials"
  | "traction_report"
  | "cap_table"
  | "legal"
  | "team_overview"
  | "demo_video"
  | "data_room_other";

export type TemplateStatus = "draft" | "submitted" | "published" | "archived";

export type TemplateFieldType =
  | "text"
  | "textarea"
  | "number"
  | "currency"
  | "percentage"
  | "url"
  | "email"
  | "date"
  | "select"
  | "multiselect"
  | "boolean"
  | "tags";

export type TemplateFieldOption = {
  label: string;
  value: string;
};

export type TemplateFieldValidation = {
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  integer?: boolean;
  allowNegative?: boolean;
};

export type TemplateFieldScoring = {
  weight?: number;
  readinessImpact?: number;
  dataRoomImpact?: number;
  investorVisibility?: boolean;
};

export type TemplateFieldDefinition = {
  key: string;
  label: string;
  type: TemplateFieldType;
  placeholder?: string;
  helpText?: string;
  defaultValue?: unknown;
  options?: TemplateFieldOption[];
  validation?: TemplateFieldValidation;
  scoring?: TemplateFieldScoring;
};

export type TemplateSectionDefinition = {
  key: string;
  title: string;
  description?: string;
  fields: TemplateFieldDefinition[];
};

export type DataRoomTemplateDefinition = {
  code: string;
  name: string;
  description?: string;
  version: number;
  locale: "tr";
  docType: DataRoomDocType;
  status: "active" | "inactive";
  templateOnly: boolean;
  sections: TemplateSectionDefinition[];
};

export type TemplateFormValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | Record<string, unknown>;

export type TemplateFormValues = Record<string, TemplateFormValue>;

export type TemplateAnswerPayload = {
  field_key: string;
  field_type: TemplateFieldType;
  value_json: unknown;
  normalized_value: unknown;
  is_missing: boolean;
  is_valid: boolean;
  validation_errors: string[];
  source: "template_form";
};

export type TemplateSubmissionPayload = {
  startup_id: string;
  template_code: string;
  doc_type: DataRoomDocType;
  status: TemplateStatus;
  completion_pct: number;
  quality_score?: number | null;
  confidence_score?: number | null;
};

export type TemplateSnapshotPayload = {
  content_json: Record<string, unknown>;
  rendered_html: string;
  format: "html";
};

export type TemplateDocumentBridgePayload = {
  startup_id: string;
  owner_id: string;
  doc_type: DataRoomDocType;
  file_name: string;
  file_path: string | null;
  mime_type: string;
  size_bytes: number | null;
  source: "template";
  is_active: boolean;
};