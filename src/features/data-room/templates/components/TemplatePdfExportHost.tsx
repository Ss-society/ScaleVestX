import React, { forwardRef } from "react";
import type {
  DataRoomTemplateDefinition,
  TemplateFormValues,
} from "../types";
import { RenderTemplateDocument } from "../render/renderTemplateDocument";

type TemplatePdfExportHostProps = {
  template: DataRoomTemplateDefinition;
  values: TemplateFormValues;
};

export const TemplatePdfExportHost = forwardRef<
  HTMLDivElement,
  TemplatePdfExportHostProps
>(function TemplatePdfExportHost({ template, values }, ref) {
  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        left: "-99999px",
        top: 0,
        width: "900px",
        zIndex: -1,
        pointerEvents: "none",
        opacity: 0,
      }}
    >
      <RenderTemplateDocument template={template} values={values} />
    </div>
  );
});