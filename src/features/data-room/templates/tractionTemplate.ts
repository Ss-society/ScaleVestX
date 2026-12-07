import type { DataRoomTemplateDefinition } from "./types";

export const tractionTemplate: DataRoomTemplateDefinition = {
  code: "traction_v1",
  name: "Traction Şablonu",
  description: "ScaleVestX yatırımcı standardına uygun traction özeti.",
  version: 1,
  locale: "tr",
  docType: "traction_report",
  status: "active",
  templateOnly: true,
  sections: [
    {
      key: "core_metrics",
      title: "Temel Metrikler",
      fields: [
        {
          key: "user_count",
          label: "Toplam Kullanıcı Sayısı",
          type: "number",
          placeholder: "Örn. 12000",
          validation: { required: true, min: 0, integer: true, allowNegative: false },
          scoring: { weight: 8, readinessImpact: 4, dataRoomImpact: 3, investorVisibility: true },
        },
        {
          key: "paying_customers",
          label: "Ödeyen Müşteri Sayısı",
          type: "number",
          placeholder: "Örn. 120",
          validation: { required: false, min: 0, integer: true, allowNegative: false },
          scoring: { weight: 8, readinessImpact: 5, dataRoomImpact: 3, investorVisibility: true },
        },
        {
          key: "monthly_growth_rate",
          label: "Aylık Büyüme Oranı (%)",
          type: "percentage",
          placeholder: "Örn. 15",
          validation: { required: true, min: 0, max: 1000, allowNegative: false },
          scoring: { weight: 8, readinessImpact: 5, dataRoomImpact: 3, investorVisibility: true },
        },
        {
          key: "churn_rate",
          label: "Churn Oranı (%)",
          type: "percentage",
          placeholder: "Örn. 4",
          validation: { required: false, min: 0, max: 100, allowNegative: false },
          scoring: { weight: 5, readinessImpact: 3, dataRoomImpact: 2, investorVisibility: true },
        },
      ],
    },
    {
      key: "retention_distribution",
      title: "Retansiyon ve Kullanım",
      fields: [
        {
          key: "retention_signal",
          label: "Retansiyon / Kullanım Kalitesi Özeti",
          type: "textarea",
          placeholder: "Kullanıcıların geri dönme ve ürünü kullanma davranışını özetleyin",
          validation: { required: true, minLength: 30, maxLength: 1200 },
          scoring: { weight: 7, readinessImpact: 4, dataRoomImpact: 2, investorVisibility: true },
        },
      ],
    },
    {
      key: "commercial_validation",
      title: "Ticari Doğrulama",
      fields: [
        {
          key: "pilot_customers",
          label: "Pilot / Referans Müşteriler",
          type: "textarea",
          placeholder: "Pilot çalışmalar, PoC'ler, referans müşteriler",
          validation: { required: false, minLength: 10, maxLength: 1200 },
          scoring: { weight: 5, readinessImpact: 3, dataRoomImpact: 2, investorVisibility: true },
        },
        {
          key: "partnerships",
          label: "İş Ortaklıkları",
          type: "textarea",
          placeholder: "Stratejik partnerler, dağıtım ortaklıkları vb.",
          validation: { required: false, minLength: 10, maxLength: 1200 },
          scoring: { weight: 4, readinessImpact: 2, dataRoomImpact: 1, investorVisibility: true },
        },
        {
          key: "traction_notes",
          label: "Ek Traction Notları",
          type: "textarea",
          placeholder: "Yatırımcı açısından önemli diğer traction sinyalleri",
          validation: { required: false, minLength: 10, maxLength: 1200 },
          scoring: { weight: 3, readinessImpact: 2, dataRoomImpact: 1, investorVisibility: true },
        },
      ],
    },
  ],
};