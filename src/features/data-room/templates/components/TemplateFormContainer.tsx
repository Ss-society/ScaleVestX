import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { TemplateFormModal } from "./TemplateFormModal";
import { TemplatePdfExportHost } from "./TemplatePdfExportHost";

import type { DataRoomTemplateDefinition, TemplateFormValues } from "../types";
import { buildInitialTemplateValues } from "../utils";

import {
  getLatestSubmissionForTemplate,
  hydrateTemplateValuesFromSubmission,
  saveTemplateSubmission,
} from "../services/templateSubmissionService";

import { generatePdfBlobFromElement, downloadPdfFromElement } from "../pdf/templatePdf";
import { buildTemplatePdfFileName } from "../pdf/buildPdfFileName";
import { uploadTemplatePdfToStorage } from "../storage/templateDocumentStorageService";
import { upsertTemplateDocumentBridgeWithPdf } from "../services/templateDocumentBridgeService";
import { enqueueTemplateDocumentJob } from "../services/templateDocumentJobService";
import { supabase } from "../../../../lib/supabase";

type TemplateFormContainerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  startupId: string;
  ownerId: string;
  template: DataRoomTemplateDefinition;

  readOnly?: boolean;

  onSaved?: (args: {
    submissionId: string;
    documentId: string | null;
  }) => void;

  onSubmitted?: (args: {
    submissionId: string;
    documentId: string | null;
  }) => void;
};

async function getLatestTemplateDocumentId(args: {
  startupId: string;
  docType: DataRoomTemplateDefinition["docType"];
}) {
  const { data, error } = await supabase
    .from("startup_documents")
    .select("id")
    .eq("startup_id", args.startupId)
    .eq("doc_type", args.docType)
    .eq("source", "template")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

export function TemplateFormContainer({
  open,
  onOpenChange,
  startupId,
  ownerId,
  template,
  readOnly,
  onSaved,
  onSubmitted,
}: TemplateFormContainerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(false);

  const [initialValues, setInitialValues] = useState<TemplateFormValues>(() =>
    buildInitialTemplateValues(template)
  );

  const [liveValues, setLiveValues] = useState<TemplateFormValues>(() =>
    buildInitialTemplateValues(template)
  );

  const [existingSubmissionId, setExistingSubmissionId] = useState<string | null>(null);
  const [existingDocumentId, setExistingDocumentId] = useState<string | null>(null);

  const pdfHostRef = useRef<HTMLDivElement | null>(null);

  const emptyValues = useMemo(() => buildInitialTemplateValues(template), [template]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadExisting() {
      try {
        setLoadingInitial(true);

        const latestSubmission = await getLatestSubmissionForTemplate({
          startupId,
          templateCode: template.code,
        });

        const latestDocumentId = await getLatestTemplateDocumentId({
          startupId,
          docType: template.docType,
        });

        if (cancelled) return;

        setExistingSubmissionId(latestSubmission?.id ?? null);
        setExistingDocumentId(latestDocumentId);

        if (latestSubmission?.id) {
          const hydrated = await hydrateTemplateValuesFromSubmission(
            template,
            latestSubmission.id
          );

          if (cancelled) return;

          setInitialValues(hydrated);
          setLiveValues(hydrated);
        } else {
          setInitialValues(emptyValues);
          setLiveValues(emptyValues);
        }
      } catch (error) {
        console.error(error);
        toast.error("Mevcut şablon verisi yüklenirken hata oluştu.");
        setInitialValues(emptyValues);
        setLiveValues(emptyValues);
      } finally {
        if (!cancelled) setLoadingInitial(false);
      }
    }

    loadExisting();

    return () => {
      cancelled = true;
    };
  }, [open, startupId, template, emptyValues]);

  async function generatePdfBlob() {
    if (!pdfHostRef.current) {
      throw new Error("PDF export host bulunamadı.");
    }

    return generatePdfBlobFromElement({
      element: pdfHostRef.current,
      fileName: buildTemplatePdfFileName(template),
    });
  }

  return (
    <>
      <TemplatePdfExportHost
        ref={pdfHostRef}
        template={template}
        values={liveValues}
      />

      <TemplateFormModal
        open={open}
        onOpenChange={onOpenChange}
        startupId={startupId}
        template={template}
        initialValues={initialValues}
        submitting={submitting || loadingInitial}
        readOnly={readOnly}
        onValuesChange={setLiveValues}
        onSaveDraft={async ({ values, submission, renderedHtml }) => {
          try {
            setSubmitting(true);
            setLiveValues(values);

            const result = await saveTemplateSubmission({
              template,
              startupId,
              ownerId,
              values,
              submission,
              renderedHtml,
              existingSubmissionId,
              existingDocumentId,
              persistDocumentBridge: false,
            });

            setExistingSubmissionId(result.submissionId);

            onSaved?.({
              submissionId: result.submissionId,
              documentId: result.documentId,
            });

            toast.success("Şablon taslak olarak kaydedildi.");
          } catch (error) {
            console.error(error);
            toast.error("Şablon kaydedilirken hata oluştu.");
          } finally {
            setSubmitting(false);
          }
        }}
        onSubmitTemplate={async ({ values, submission, renderedHtml }) => {
          try {
            setSubmitting(true);
            setLiveValues(values);

            const result = await saveTemplateSubmission({
              template,
              startupId,
              ownerId,
              values,
              submission,
              renderedHtml,
              existingSubmissionId,
              existingDocumentId,
              persistDocumentBridge: false,
            });

            let finalDocumentId = result.documentId;

            await new Promise((resolve) => setTimeout(resolve, 80));

            const pdfBlob = await generatePdfBlob();
            const pdfFileName = buildTemplatePdfFileName(template);

            const uploaded = await uploadTemplatePdfToStorage({
              startupId,
              ownerId,
              templateCode: template.code,
              fileName: pdfFileName,
              blob: pdfBlob,
            });

            const bridged = await upsertTemplateDocumentBridgeWithPdf({
            documentId: result.documentId,
            startupId,
            ownerId,
            docType: template.docType,
            filePath: uploaded.path,
            fileName: pdfFileName,
            mimeType: uploaded.mimeType,
            sizeBytes: uploaded.sizeBytes,
            });

            finalDocumentId = bridged?.id ?? null;

            if (finalDocumentId) {
            await enqueueTemplateDocumentJob({
                startupDocumentId: finalDocumentId,
                startupId,
                priority: 100,
            });
            }

            setExistingSubmissionId(result.submissionId);
            setExistingDocumentId(finalDocumentId);

            onSubmitted?.({
              submissionId: result.submissionId,
              documentId: finalDocumentId,
            });

            toast.success("Şablon tamamlandı, PDF üretildi ve belge listesine işlendi.");
            onOpenChange(false);
          } catch (error) {
            console.error(error);
            toast.error("Şablon gönderilirken hata oluştu.");
          } finally {
            setSubmitting(false);
          }
        }}
        onDownloadPdf={async ({ values, fileName }) => {
          try {
            setLiveValues(values);

            await new Promise((resolve) => setTimeout(resolve, 80));

            if (!pdfHostRef.current) {
              throw new Error("PDF root bulunamadı.");
            }

            await downloadPdfFromElement({
              element: pdfHostRef.current,
              fileName,
            });

            toast.success("PDF indirildi.");
          } catch (error) {
            console.error(error);
            toast.error("PDF oluşturulurken hata oluştu.");
          }
        }}
      />
    </>
  );
}