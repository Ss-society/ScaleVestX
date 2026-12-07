import { useMemo, useState } from "react";
import { toast } from "sonner";
import { TemplateFormModal } from "../components";
import { pitchDeckTemplate } from "../pitchDeckTemplate";
import { buildInitialTemplateValues } from "../utils";
import { TemplateFormValues } from "../types";
import { saveTemplateSubmission } from "../services";

type TemplateFormContainerExampleProps = {
  startupId: string;
  ownerId: string;
};

export function TemplateFormContainerExample({
  startupId,
  ownerId,
}: TemplateFormContainerExampleProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [existingSubmissionId, setExistingSubmissionId] = useState<string | null>(null);
  const [existingDocumentId, setExistingDocumentId] = useState<string | null>(null);

  const initialValues = useMemo<TemplateFormValues>(() => {
    return buildInitialTemplateValues(pitchDeckTemplate);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-white"
      >
        Pitch Deck Şablonunu Aç
      </button>

      <TemplateFormModal
        open={open}
        onOpenChange={setOpen}
        startupId={startupId}
        template={pitchDeckTemplate}
        initialValues={initialValues}
        submitting={submitting}
        onSaveDraft={async ({ values, submission, renderedHtml }) => {
          try {
            setSubmitting(true);

            const result = await saveTemplateSubmission({
              template: pitchDeckTemplate,
              startupId,
              ownerId,
              values,
              submission,
              renderedHtml,
              existingSubmissionId,
              existingDocumentId,
            });

            setExistingSubmissionId(result.submissionId);
            setExistingDocumentId(result.documentId);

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

            const result = await saveTemplateSubmission({
              template: pitchDeckTemplate,
              startupId,
              ownerId,
              values,
              submission,
              renderedHtml,
              existingSubmissionId,
              existingDocumentId,
            });

            setExistingSubmissionId(result.submissionId);
            setExistingDocumentId(result.documentId);

            toast.success("Şablon tamamlandı ve kaydedildi.");
            setOpen(false);
          } catch (error) {
            console.error(error);
            toast.error("Şablon gönderilirken hata oluştu.");
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </>
  );
}