import React from "react";
import type { DataRoomTemplateDefinition, TemplateFormValues } from "../types";
import { normalizeFieldValue } from "../utils";

type TemplateSectionNavProps = {
  template: DataRoomTemplateDefinition;
  values: TemplateFormValues;
  activeSectionKey: string;
  onSelect: (sectionKey: string) => void;
};

export function TemplateSectionNav({
  template,
  values,
  activeSectionKey,
  onSelect,
}: TemplateSectionNavProps) {
  return (
    <div className="space-y-2">
      {template.sections.map((section) => {
        const requiredFields = section.fields.filter((f) => f.validation?.required);

        const completedRequired = requiredFields.filter((field) => {
          const normalized = normalizeFieldValue(field.type, values[field.key]);

          if (normalized === null || normalized === undefined) return false;
          if (typeof normalized === "string" && normalized.trim() === "") return false;
          if (Array.isArray(normalized) && normalized.length === 0) return false;

          return true;
        }).length;

        const totalRequired = requiredFields.length;
        const ratio =
          totalRequired === 0
            ? 100
            : Math.round((completedRequired / totalRequired) * 100);

        const active = activeSectionKey === section.key;

        return (
          <button
            key={section.key}
            type="button"
            onClick={() => onSelect(section.key)}
            className={[
              "w-full rounded-2xl border px-4 py-3 text-left transition",
              active
                ? "border-cyan-500/40 bg-cyan-500/10"
                : "border-slate-800 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-900/70",
            ].join(" ")}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">{section.title}</p>
                {section.description ? (
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                    {section.description}
                  </p>
                ) : null}
              </div>

              <div className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
                %{ratio}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}