import React, { useEffect, useMemo, useState } from "react";
import type {
  DataRoomTemplateDefinition,
  TemplateFormValues,
  TemplateSubmissionPayload,
} from "../types";
import {
  buildInitialTemplateValues,
  calculateCompletionPct,
  getTemplateFieldMap,
  normalizeFieldValue,
  validateFieldValue,
} from "../utils";
import { TemplateFieldRenderer } from "./TemplateFieldRenderer";
import { TemplateSectionNav } from "./TemplateSectionNav";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";

type FieldErrors = Record<string, string[]>;

type TemplateFormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  startupId: string;
  template: DataRoomTemplateDefinition;

  initialValues?: TemplateFormValues | null;
  submitting?: boolean;
  readOnly?: boolean;

  onSaveDraft: (args: {
    values: TemplateFormValues;
    submission: TemplateSubmissionPayload;
    renderedHtml: string;
  }) => Promise<void> | void;

  onSubmitTemplate?: (args: {
    values: TemplateFormValues;
    submission: TemplateSubmissionPayload;
    renderedHtml: string;
  }) => Promise<void> | void;

  onDownloadPdf?: (args: {
    values: TemplateFormValues;
    fileName: string;
  }) => Promise<void> | void;

  onValuesChange?: (values: TemplateFormValues) => void;
};

function SectionProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
      <div
        className="h-full rounded-full bg-cyan-500 transition-all"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderTemplateHtml(
  template: DataRoomTemplateDefinition,
  values: TemplateFormValues
) {
  const sectionHtml = template.sections
    .map((section) => {
      const rows = section.fields
        .map((field) => {
          const raw = values[field.key];
          const normalized = normalizeFieldValue(field.type, raw);

          let display = "-";

          if (typeof normalized === "string") display = normalized;
          else if (typeof normalized === "number") display = String(normalized);
          else if (typeof normalized === "boolean") display = normalized ? "Evet" : "Hayır";
          else if (Array.isArray(normalized)) display = normalized.join(", ");
          else if (normalized && typeof normalized === "object") {
            display = JSON.stringify(normalized);
          }

          return `
            <div style="margin-bottom:14px;">
              <div style="font-size:12px;color:#64748b;margin-bottom:4px;">
                ${escapeHtml(field.label)}
              </div>
              <div style="font-size:14px;color:#0f172a;white-space:pre-wrap;line-height:1.55;">
                ${escapeHtml(display || "-")}
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <section style="margin-bottom:28px;padding:20px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
          <h2 style="margin:0 0 8px 0;font-size:18px;color:#0f172a;">
            ${escapeHtml(section.title)}
          </h2>
          ${
            section.description
              ? `<p style="margin:0 0 16px 0;font-size:13px;color:#475569;">${escapeHtml(
                  section.description
                )}</p>`
              : ""
          }
          ${rows}
        </section>
      `;
    })
    .join("");

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(template.name)}</title>
      </head>
      <body style="margin:0;padding:32px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;">
        <div style="max-width:900px;margin:0 auto;">
          <div style="margin-bottom:24px;padding:24px;border-radius:18px;background:#0f172a;color:white;">
            <div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;margin-bottom:8px;">
              ScaleVestX Data Room Template
            </div>
            <h1 style="margin:0 0 8px 0;font-size:28px;">${escapeHtml(template.name)}</h1>
            <p style="margin:0;font-size:14px;color:#cbd5e1;">
              ${escapeHtml(template.description ?? "")}
            </p>
          </div>
          ${sectionHtml}
        </div>
      </body>
    </html>
  `;
}

export function TemplateFormModal({
  open,
  onOpenChange,
  startupId,
  template,
  initialValues,
  submitting,
  readOnly,
  onSaveDraft,
  onSubmitTemplate,
  onDownloadPdf,
  onValuesChange,
}: TemplateFormModalProps) {
  const [values, setValues] = useState<TemplateFormValues>(() =>
    initialValues && Object.keys(initialValues).length > 0
      ? initialValues
      : buildInitialTemplateValues(template)
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [activeSectionKey, setActiveSectionKey] = useState<string>(
    template.sections[0]?.key ?? ""
  );

    useEffect(() => {
    if (!open) return;

    const nextValues =
        initialValues && Object.keys(initialValues).length > 0
        ? initialValues
        : buildInitialTemplateValues(template);

    setValues(nextValues);
    setErrors({});
    setActiveSectionKey(template.sections[0]?.key ?? "");
    }, [open, initialValues, template]);

  const fieldMap = useMemo(() => getTemplateFieldMap(template), [template]);

  const completionPct = useMemo(
    () => calculateCompletionPct(template, values),
    [template, values]
  );

  const activeSection = useMemo(
    () =>
      template.sections.find((section) => section.key === activeSectionKey) ??
      template.sections[0],
    [template, activeSectionKey]
  );

  function handleChange(fieldKey: string, nextValue: unknown) {
    const nextValues = {
      ...values,
      [fieldKey]: nextValue as TemplateFormValues[string],
    };

    setValues(nextValues);
    onValuesChange?.(nextValues);

    setErrors((prev) => {
      if (!prev[fieldKey]) return prev;
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  }

  function validateAll(): boolean {
    const nextErrors: FieldErrors = {};

    for (const [fieldKey, field] of Object.entries(fieldMap)) {
      const fieldErrors = validateFieldValue(field, values[fieldKey]);
      if (fieldErrors.length) nextErrors[fieldKey] = fieldErrors;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function buildSubmission(status: "draft" | "submitted"): TemplateSubmissionPayload {
    return {
      startup_id: startupId,
      template_code: template.code,
      doc_type: template.docType,
      status,
      completion_pct: completionPct,
      quality_score: null,
      confidence_score: null,
    };
  }

  function buildPdfFileName() {
    const safe = (template.name || template.code || "template-document")
      .toLowerCase()
      .replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ\s_-]/gi, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

    return `${safe}.pdf`;
  }

  async function handleSaveDraft() {
    const renderedHtml = renderTemplateHtml(template, values);

    await onSaveDraft({
      values,
      submission: buildSubmission("draft"),
      renderedHtml,
    });
  }

  async function handleSubmit() {
    const isValid = validateAll();
    if (!isValid) return;
    if (!onSubmitTemplate) return;

    const renderedHtml = renderTemplateHtml(template, values);

    await onSubmitTemplate({
      values,
      submission: buildSubmission("submitted"),
      renderedHtml,
    });
  }

  async function handleDownloadPdf() {
    if (!onDownloadPdf) return;

    await onDownloadPdf({
      values,
      fileName: buildPdfFileName(),
    });
  }

  const totalFields = template.sections.flatMap((s) => s.fields).length;
  const errorCount = Object.keys(errors).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#07111f] border border-slate-800 p-0 w-[min(1530px,calc(100vw-24px))] sm:max-w-none max-h-[99vh] overflow-hidden rounded-2xl">
        <DialogHeader className="sr-only">
          <DialogTitle>{template.name}</DialogTitle>
          <DialogDescription>{template.description ?? ""}</DialogDescription>
        </DialogHeader>

        <div className="grid h-full grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="border-r border-slate-800 bg-slate-950/70 p-5 overflow-y-auto">
            <div className="mb-5">
              <div className="inline-flex rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium text-cyan-300">
                Template-Only Data Room
              </div>

              <h2 className="mt-3 text-xl font-semibold text-white">{template.name}</h2>

              {template.description ? (
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {template.description}
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-300">Tamamlanma</span>
                <span className="text-sm font-semibold text-white">%{completionPct}</span>
              </div>

              <div className="mt-3">
                <SectionProgressBar value={completionPct} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] uppercase tracking-wide text-slate-500">
                    Toplam Alan
                  </div>
                  <div className="mt-1 text-lg font-semibold text-white">{totalFields}</div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[11px] uppercase tracking-wide text-slate-500">
                    Hata
                  </div>
                  <div className="mt-1 text-lg font-semibold text-white">{errorCount}</div>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <TemplateSectionNav
                template={template}
                values={values}
                activeSectionKey={activeSection?.key ?? ""}
                onSelect={setActiveSectionKey}
              />
            </div>
          </aside>

          <section className="flex min-h-0 flex-col">
            <div className="border-b border-slate-800 px-6 py-5">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                    ScaleVestX Structured Template
                  </p>

                  <h3 className="mt-1 text-2xl font-semibold text-white">
                    {activeSection?.title}
                  </h3>

                  {activeSection?.description ? (
                    <p className="mt-2 text-sm text-slate-400">
                      {activeSection.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                  >
                    Kapat
                  </Button>

                  {onDownloadPdf ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownloadPdf}
                      disabled={!!submitting}
                      className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                    >
                      PDF İndir
                    </Button>
                  ) : null}

                  {!readOnly ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveDraft}
                      disabled={!!submitting}
                      className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                    >
                      {submitting ? "Kaydediliyor..." : "Taslak Kaydet"}
                    </Button>
                  ) : null}

                  {!readOnly && onSubmitTemplate ? (
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!!submitting}
                      className="bg-cyan-600 text-white hover:bg-cyan-500"
                    >
                      {submitting ? "İşleniyor..." : "Tamamla ve Gönder"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
              <div className="mx-auto max-w-4xl space-y-8">
                {activeSection?.fields.map((field) => (
                  <TemplateFieldRenderer
                    key={field.key}
                    field={field}
                    value={values[field.key]}
                    error={errors[field.key]?.[0]}
                    disabled={readOnly || !!submitting}
                    onChange={handleChange}
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800 px-6 py-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-400">
                  Kaynak belge yerine yapılandırılmış veri tutulur. PDF çıktı aynı veriden
                  üretilecektir.
                </p>

                <div className="flex items-center gap-3">
                  {onDownloadPdf ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownloadPdf}
                      disabled={!!submitting}
                      className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                    >
                      PDF İndir
                    </Button>
                  ) : null}

                  {!readOnly ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveDraft}
                      disabled={!!submitting}
                      className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                    >
                      Taslak Kaydet
                    </Button>
                  ) : null}

                  {!readOnly && onSubmitTemplate ? (
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!!submitting}
                      className="bg-cyan-600 text-white hover:bg-cyan-500"
                    >
                      Tamamla
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}