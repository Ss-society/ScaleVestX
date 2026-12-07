import type { DataRoomTemplateDefinition } from "./types";

export const financialsTemplate: DataRoomTemplateDefinition = {
  code: "financials_v1",
  name: "Finansallar Şablonu",
  description: "ScaleVestX yatırımcı standardına uygun yapılandırılmış finansal özet.",
  version: 1,
  locale: "tr",
  docType: "financials",
  status: "active",
  templateOnly: true,
  sections: [
    {
      key: "revenue_metrics",
      title: "Gelir ve Büyüme",
      fields: [
        {
          key: "current_mrr",
          label: "Güncel MRR",
          type: "currency",
          placeholder: "Örn. 25000",
          validation: { required: true, min: 0, allowNegative: false },
          scoring: { weight: 8, readinessImpact: 5, dataRoomImpact: 3, investorVisibility: true },
        },
        {
          key: "monthly_growth_rate",
          label: "Aylık Büyüme Oranı (%)",
          type: "percentage",
          placeholder: "Örn. 12",
          validation: { required: true, min: 0, max: 1000, allowNegative: false },
          scoring: { weight: 7, readinessImpact: 4, dataRoomImpact: 2, investorVisibility: true },
        },
        {
          key: "revenue_model",
          label: "Gelir Modeli",
          type: "textarea",
          placeholder: "Abonelik, komisyon, lisans vb.",
          validation: { required: true, minLength: 20, maxLength: 1000 },
          scoring: { weight: 5, readinessImpact: 3, dataRoomImpact: 2, investorVisibility: true },
        },
      ],
    },
    {
      key: "unit_economics",
      title: "Unit Economics",
      fields: [
        {
          key: "gross_margin",
          label: "Brüt Marj (%)",
          type: "percentage",
          placeholder: "Örn. 75",
          validation: { required: false, min: 0, max: 100, allowNegative: false },
          scoring: { weight: 5, readinessImpact: 3, dataRoomImpact: 2, investorVisibility: true },
        },
        {
          key: "cac",
          label: "CAC",
          type: "currency",
          placeholder: "Örn. 120",
          validation: { required: false, min: 0, allowNegative: false },
          scoring: { weight: 4, readinessImpact: 2, dataRoomImpact: 1, investorVisibility: true },
        },
        {
          key: "ltv",
          label: "LTV",
          type: "currency",
          placeholder: "Örn. 1800",
          validation: { required: false, min: 0, allowNegative: false },
          scoring: { weight: 4, readinessImpact: 2, dataRoomImpact: 1, investorVisibility: true },
        },
      ],
    },
    {
      key: "cash_runway",
      title: "Nakit ve Runway",
      fields: [
        {
          key: "burn_rate",
          label: "Aylık Burn Rate",
          type: "currency",
          placeholder: "Örn. 15000",
          validation: { required: true, min: 0, allowNegative: false },
          scoring: { weight: 8, readinessImpact: 5, dataRoomImpact: 3, investorVisibility: true },
        },
        {
          key: "runway_months",
          label: "Runway (Ay)",
          type: "number",
          placeholder: "Örn. 12",
          validation: { required: true, min: 0, max: 120, integer: true, allowNegative: false },
          scoring: { weight: 9, readinessImpact: 5, dataRoomImpact: 3, investorVisibility: true },
        },
      ],
    },
    {
      key: "projection_summary",
      title: "Projeksiyon Özeti",
      fields: [
        {
          key: "projections_summary",
          label: "12-24 Aylık Finansal Özet",
          type: "textarea",
          placeholder: "Gelir, maliyet ve büyüme projeksiyonlarınızı özetleyin",
          validation: { required: true, minLength: 40, maxLength: 1400 },
          scoring: { weight: 6, readinessImpact: 4, dataRoomImpact: 2, investorVisibility: true },
        },
      ],
    },
  ],
};