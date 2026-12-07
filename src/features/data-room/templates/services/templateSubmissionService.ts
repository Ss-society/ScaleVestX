import { supabase } from "../../../../lib/supabase";
import type {
  DataRoomTemplateDefinition,
  TemplateAnswerPayload,
  TemplateDocumentBridgePayload,
  TemplateFormValues,
  TemplateSnapshotPayload,
  TemplateSubmissionPayload,
} from "../types";
import {
  getTemplateFieldMap,
  normalizeFieldValue,
  validateFieldValue,
} from "../utils";

type SaveTemplateSubmissionArgs = {
  template: DataRoomTemplateDefinition;
  startupId: string;
  ownerId: string;
  values: TemplateFormValues;
  submission: TemplateSubmissionPayload;
  renderedHtml: string;
  existingSubmissionId?: string | null;
  existingDocumentId?: string | null;
  persistDocumentBridge?: boolean;
};

type SaveTemplateSubmissionResult = {
  submissionId: string;
  snapshotId: string | null;
  documentId: string | null;
};

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ\s_-]/gi, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function buildFileName(template: DataRoomTemplateDefinition) {
  const safeName = slugify(template.name || template.code || "template-document");
  return `${safeName}.html`;
}

function buildTemplateDocumentBridgePayload(args: {
  template: DataRoomTemplateDefinition;
  startupId: string;
  ownerId: string;
  renderedHtml: string;
}): TemplateDocumentBridgePayload {
  const { template, startupId, ownerId, renderedHtml } = args;

  return {
    startup_id: startupId,
    owner_id: ownerId,
    doc_type: template.docType,
    file_name: buildFileName(template),
    file_path: null,
    mime_type: "text/html",
    size_bytes: new Blob([renderedHtml]).size,
    source: "template",
    is_active: true,
  };
}

function buildSnapshotPayload(renderedHtml: string): TemplateSnapshotPayload {
  return {
    format: "html",
    rendered_html: renderedHtml,
    content_json: {
      generated_at: new Date().toISOString(),
    },
  };
}

function buildAnswerPayloads(
  template: DataRoomTemplateDefinition,
  values: TemplateFormValues
): TemplateAnswerPayload[] {
  const fieldMap = getTemplateFieldMap(template);

  return Object.entries(fieldMap).map(([fieldKey, field]) => {
    const rawValue = values[fieldKey];
    const normalizedValue = normalizeFieldValue(field.type, rawValue);
    const validationErrors = validateFieldValue(field, rawValue);

    const isMissing =
      normalizedValue === null ||
      normalizedValue === undefined ||
      (typeof normalizedValue === "string" && normalizedValue.trim() === "") ||
      (Array.isArray(normalizedValue) && normalizedValue.length === 0);

    return {
      field_key: fieldKey,
      field_type: field.type,
      value_json: rawValue ?? null,
      normalized_value: normalizedValue,
      is_missing: isMissing,
      is_valid: validationErrors.length === 0,
      validation_errors: validationErrors,
      source: "template_form",
    };
  });
}

async function upsertSubmission(args: {
  submission: TemplateSubmissionPayload;
  templateId: string;
  existingSubmissionId?: string | null;
}) {
  const { submission, templateId, existingSubmissionId } = args;

  const payload = {
    id: existingSubmissionId ?? undefined,
    startup_id: submission.startup_id,
    template_id: templateId,
    doc_type: submission.doc_type,
    status: submission.status,
    completion_pct: submission.completion_pct,
    quality_score: submission.quality_score ?? null,
    confidence_score: submission.confidence_score ?? null,
    last_saved_at: new Date().toISOString(),
    submitted_at: submission.status === "submitted" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  if (existingSubmissionId) {
    const { data, error } = await supabase
      .from("startup_template_submissions")
      .update(payload)
      .eq("id", existingSubmissionId)
      .select("id")
      .single();

    if (error) throw error;
    return data.id as string;
  }

  const { data, error } = await supabase
    .from("startup_template_submissions")
    .insert(payload)
    .select("id")
    .single();

  if (error) throw error;
  return data.id as string;
}

async function replaceAnswers(args: {
  submissionId: string;
  startupId: string;
  templateId: string;
  answers: TemplateAnswerPayload[];
}) {
  const { submissionId, startupId, templateId, answers } = args;

  const { error: deleteError } = await supabase
    .from("startup_template_answers")
    .delete()
    .eq("submission_id", submissionId);

  if (deleteError) throw deleteError;

  if (!answers.length) return;

  const rows = answers.map((answer) => ({
    submission_id: submissionId,
    startup_id: startupId,
    template_id: templateId,
    field_key: answer.field_key,
    field_type: answer.field_type,
    value_json: answer.value_json,
    normalized_value: answer.normalized_value,
    is_missing: answer.is_missing,
    is_valid: answer.is_valid,
    validation_errors: answer.validation_errors,
    source: answer.source,
  }));

  const { error: insertError } = await supabase
    .from("startup_template_answers")
    .insert(rows);

  if (insertError) throw insertError;
}

async function createSnapshot(args: {
  submissionId: string;
  startupId: string;
  templateId: string;
  snapshot: TemplateSnapshotPayload;
}) {
  const { submissionId, startupId, templateId, snapshot } = args;

  const { data, error } = await supabase
    .from("startup_template_snapshots")
    .insert({
      submission_id: submissionId,
      startup_id: startupId,
      template_id: templateId,
      format: snapshot.format,
      content_json: snapshot.content_json,
      rendered_html: snapshot.rendered_html,
      storage_path: null,
      checksum: null,
      version: 1,
    })
    .select("id")
    .single();

  if (error) throw error;
  return data?.id as string;
}

async function upsertStartupDocument(args: {
  bridge: TemplateDocumentBridgePayload;
  existingDocumentId?: string | null;
}) {
  const { bridge, existingDocumentId } = args;

  if (existingDocumentId) {
    const { data, error } = await supabase
      .from("startup_documents")
      .update({
        owner_id: bridge.owner_id,
        doc_type: bridge.doc_type,
        file_name: bridge.file_name,
        file_path: bridge.file_path,
        mime_type: bridge.mime_type,
        size_bytes: bridge.size_bytes,
        source: bridge.source,
        is_active: bridge.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingDocumentId)
      .select("id")
      .single();

    if (error) throw error;
    return data.id as string;
  }

  const { data, error } = await supabase
    .from("startup_documents")
    .insert({
      startup_id: bridge.startup_id,
      owner_id: bridge.owner_id,
      doc_type: bridge.doc_type,
      file_name: bridge.file_name,
      file_path: bridge.file_path,
      mime_type: bridge.mime_type,
      size_bytes: bridge.size_bytes,
      source: bridge.source,
      is_active: bridge.is_active,
    })
    .select("id")
    .single();

    if (error) throw error;
    return data.id as string;
}

export async function getTemplateRowByCode(templateCode: string) {
  const { data, error } = await supabase
    .from("data_room_templates")
    .select("id, code, doc_type, version, status")
    .eq("code", templateCode)
    .single();

  if (error) throw error;
  return data;
}

export async function getLatestSubmissionForTemplate(args: {
  startupId: string;
  templateCode: string;
}) {
  const templateRow = await getTemplateRowByCode(args.templateCode);

  const { data, error } = await supabase
    .from("startup_template_submissions")
    .select("id, startup_id, template_id, doc_type, status, completion_pct, created_at, updated_at")
    .eq("startup_id", args.startupId)
    .eq("template_id", templateRow.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getSubmissionAnswers(submissionId: string) {
  const { data, error } = await supabase
    .from("startup_template_answers")
    .select("field_key, value_json, normalized_value, is_missing, is_valid, validation_errors")
    .eq("submission_id", submissionId);

  if (error) throw error;
  return data ?? [];
}

export async function hydrateTemplateValuesFromSubmission(
  template: DataRoomTemplateDefinition,
  submissionId: string
): Promise<TemplateFormValues> {
  const rows = await getSubmissionAnswers(submissionId);
  const fieldMap = getTemplateFieldMap(template);

  const values: TemplateFormValues = {};

  for (const [fieldKey] of Object.entries(fieldMap)) {
    values[fieldKey] = "";
  }

  for (const row of rows) {
    values[row.field_key] = (row.value_json ?? row.normalized_value ?? "") as TemplateFormValues[string];
  }

  return values;
}

export async function saveTemplateSubmission(
  args: SaveTemplateSubmissionArgs
): Promise<SaveTemplateSubmissionResult> {
  const {
    template,
    startupId,
    ownerId,
    values,
    submission,
    renderedHtml,
    existingSubmissionId,
    existingDocumentId,
    persistDocumentBridge = false,
  } = args;

  const templateRow = await getTemplateRowByCode(template.code);

  const answerPayloads = buildAnswerPayloads(template, values);
  const snapshotPayload = buildSnapshotPayload(renderedHtml);

  const submissionId = await upsertSubmission({
    submission,
    templateId: templateRow.id,
    existingSubmissionId,
  });

  await replaceAnswers({
    submissionId,
    startupId,
    templateId: templateRow.id,
    answers: answerPayloads,
  });

  const snapshotId = await createSnapshot({
    submissionId,
    startupId,
    templateId: templateRow.id,
    snapshot: snapshotPayload,
  });

  let documentId: string | null = existingDocumentId ?? null;

  if (persistDocumentBridge) {
    const documentBridgePayload = buildTemplateDocumentBridgePayload({
      template,
      startupId,
      ownerId,
      renderedHtml,
    });

    documentId = await upsertStartupDocument({
      bridge: documentBridgePayload,
      existingDocumentId,
    });
  }

  return {
    submissionId,
    snapshotId,
    documentId,
  };
}