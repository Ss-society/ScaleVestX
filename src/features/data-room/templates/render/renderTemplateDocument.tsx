import React from "react";
import type {
  DataRoomTemplateDefinition,
  TemplateFormValues,
} from "../types";
import { normalizeFieldValue } from "../utils";

type RenderTemplateDocumentProps = {
  template: DataRoomTemplateDefinition;
  values: TemplateFormValues;
};

function displayValue(value: unknown) {
  if (value === null || value === undefined) return "-";
  if (typeof value === "string") return value.trim() || "-";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "Evet" : "Hayır";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "-";
  if (typeof value === "object") return JSON.stringify(value);
  return "-";
}

export function RenderTemplateDocument({
  template,
  values,
}: RenderTemplateDocumentProps) {
  return (
    <div
      id="svx-template-pdf-root"
      className="mx-auto w-full max-w-[900px] bg-white text-slate-900"
      style={{
        fontFamily: "Arial, Helvetica, sans-serif",
        padding: 32,
      }}
    >
      <div
        style={{
          background: "#0f172a",
          color: "#ffffff",
          padding: 24,
          borderRadius: 18,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            fontSize: 12,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#94a3b8",
            marginBottom: 8,
          }}
        >
          ScaleVestX Data Room Template
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: 28,
            lineHeight: 1.2,
            fontWeight: 700,
          }}
        >
          {template.name}
        </h1>

        {template.description ? (
          <p
            style={{
              marginTop: 10,
              marginBottom: 0,
              fontSize: 14,
              lineHeight: 1.6,
              color: "#cbd5e1",
            }}
          >
            {template.description}
          </p>
        ) : null}
      </div>

      <div className="space-y-5">
        {template.sections.map((section) => (
          <section
            key={section.key}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
            }}
          >
            <h2
              style={{
                margin: 0,
                marginBottom: 8,
                fontSize: 18,
                color: "#0f172a",
              }}
            >
              {section.title}
            </h2>

            {section.description ? (
              <p
                style={{
                  marginTop: 0,
                  marginBottom: 16,
                  fontSize: 13,
                  color: "#475569",
                }}
              >
                {section.description}
              </p>
            ) : null}

            <div>
              {section.fields.map((field) => {
                const normalized = normalizeFieldValue(field.type, values[field.key]);

                return (
                  <div
                    key={field.key}
                    style={{
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        color: "#64748b",
                        marginBottom: 4,
                      }}
                    >
                      {field.label}
                    </div>

                    <div
                      style={{
                        fontSize: 14,
                        color: "#0f172a",
                        whiteSpace: "pre-wrap",
                        lineHeight: 1.55,
                      }}
                    >
                      {displayValue(normalized)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}