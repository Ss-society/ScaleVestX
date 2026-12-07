import React from "react";
import type { TemplateFieldDefinition, TemplateFormValue } from "../types";

type TemplateFieldRendererProps = {
  field: TemplateFieldDefinition;
  value: TemplateFormValue;
  error?: string;
  disabled?: boolean;
  onChange: (fieldKey: string, value: TemplateFormValue) => void;
};

function FieldShell({
  label,
  required,
  helpText,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  helpText?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-white">
        {label}
        {required ? <span className="ml-1 text-rose-400">*</span> : null}
      </label>

      {children}

      {helpText ? (
        <p className="text-xs text-slate-400">{helpText}</p>
      ) : null}

      {error ? (
        <p className="text-xs text-rose-400">{error}</p>
      ) : null}
    </div>
  );
}

function baseInputClass(hasError?: boolean) {
  return [
    "w-full rounded-xl border bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none transition appearance-none",
    "placeholder:text-slate-500",
    "focus:ring-2 focus:ring-cyan-500/30",
    hasError
      ? "border-rose-500/60 focus:border-rose-400"
      : "border-slate-800 focus:border-cyan-500/50",
  ].join(" ");
}

export function TemplateFieldRenderer({
  field,
  value,
  error,
  disabled,
  onChange,
}: TemplateFieldRendererProps) {
  const required = !!field.validation?.required;

  const commonProps = {
    disabled,
    className: baseInputClass(!!error),
    placeholder: field.placeholder ?? "",
  };

  switch (field.type) {
    case "text":
    case "url":
    case "email":
    case "date":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <input
            type={field.type === "date" ? "date" : "text"}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(field.key, e.target.value)}
            {...commonProps}
          />
        </FieldShell>
      );

    case "number":
    case "percentage":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <input
            type="number"
            value={
              typeof value === "number"
                ? String(value)
                : typeof value === "string"
                ? value
                : ""
            }
            onChange={(e) => {
              const raw = e.target.value;
              onChange(field.key, raw === "" ? "" : raw);
            }}
            {...commonProps}
          />
        </FieldShell>
      );

    case "currency":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <div className="relative">
            <input
              type="number"
              value={
                typeof value === "number"
                  ? String(value)
                  : typeof value === "string"
                  ? value
                  : ""
              }
              onChange={(e) => {
                const raw = e.target.value;
                onChange(field.key, raw === "" ? "" : raw);
              }}
              {...commonProps}
              className={baseInputClass(!!error) + " pr-14"}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
              USD
            </span>
          </div>
        </FieldShell>
      );

    case "textarea":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <textarea
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(field.key, e.target.value)}
            disabled={disabled}
            placeholder={field.placeholder ?? ""}
            className={[
              "w-full rounded-xl border bg-slate-950/60 px-3 py-3 text-sm text-white outline-none transition",
              "placeholder:text-slate-500",
              "focus:ring-2 focus:ring-cyan-500/30",
              "resize-none min-h-[140px] max-h-[140px]",
              error
                ? "border-rose-500/60 focus:border-rose-400"
                : "border-slate-800 focus:border-cyan-500/50",
            ].join(" ")}
          />
        </FieldShell>
      );

    case "boolean":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <label className="inline-flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(value)}
              disabled={disabled}
              onChange={(e) => onChange(field.key, e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900"
            />
            <span>Evet</span>
          </label>
        </FieldShell>
      );

    case "select":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <select
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(field.key, e.target.value)}
            disabled={disabled}
            className={baseInputClass(!!error)}
          >
            <option value="">Seçiniz</option>
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FieldShell>
      );

    case "multiselect":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={field.helpText}
          error={error}
        >
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(field.options ?? []).map((option) => {
                const selected = Array.isArray(value)
                  ? value.includes(option.value)
                  : false;

                return (
                  <label
                    key={option.value}
                    className="inline-flex items-center gap-2 text-sm text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={disabled}
                      onChange={(e) => {
                        const current = Array.isArray(value) ? [...value] : [];
                        if (e.target.checked) {
                          if (!current.includes(option.value)) current.push(option.value);
                        } else {
                          const idx = current.indexOf(option.value);
                          if (idx >= 0) current.splice(idx, 1);
                        }
                        onChange(field.key, current);
                      }}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-900"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </FieldShell>
      );

    case "tags":
      return (
        <FieldShell
          label={field.label}
          required={required}
          helpText={
            field.helpText ?? "Virgülle ayırarak birden fazla değer girebilirsiniz."
          }
          error={error}
        >
          <input
            type="text"
            value={Array.isArray(value) ? value.join(", ") : ""}
            onChange={(e) => {
              const tags = e.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean);
              onChange(field.key, tags);
            }}
            {...commonProps}
          />
        </FieldShell>
      );

    default:
      return null;
  }
}