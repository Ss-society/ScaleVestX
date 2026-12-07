type TemplateAnswerRow = {
  field_key: string;
  value_json: any;
  normalized_value: any;
};

function pickValue(row?: TemplateAnswerRow | null) {
  if (!row) return "";
  return row.value_json ?? row.normalized_value ?? "";
}

function mapRows(rows: TemplateAnswerRow[] = []) {
  return rows.reduce<Record<string, TemplateAnswerRow>>((acc, row) => {
    acc[row.field_key] = row;
    return acc;
  }, {});
}

export function buildInvestorPackDataFromTemplateAnswers(args: {
  pitchAnswers?: TemplateAnswerRow[];
  financialAnswers?: TemplateAnswerRow[];
  unitAnswers?: TemplateAnswerRow[];
  legalAnswers?: TemplateAnswerRow[];
  fallback?: {
    startupName?: string;
    oneLiner?: string;
    website?: string;
    location?: string;
    sector?: string;
    stage?: string;
  };
}) {
  const pitch = mapRows(args.pitchAnswers ?? []);
  const financial = mapRows(args.financialAnswers ?? []);
  const unit = mapRows(args.unitAnswers ?? []);
  const legal = mapRows(args.legalAnswers ?? []);

  return {
    startupName: pickValue(pitch.startup_name) || args.fallback?.startupName || "",
    oneLiner: pickValue(pitch.tagline) || args.fallback?.oneLiner || "",
    website: pickValue(pitch.website) || args.fallback?.website || "",
    location: pickValue(pitch.hq_location) || args.fallback?.location || "",
    sector: pickValue(pitch.sector) || args.fallback?.sector || "",
    stage: pickValue(pitch.stage) || args.fallback?.stage || "",

    problem: pickValue(pitch.problem),
    solution: pickValue(pitch.solution),
    product: pickValue(pitch.product),
    market: pickValue(pitch.market_size),

    businessModel: pickValue(pitch.business_model),
    gtm: pickValue(pitch.go_to_market),

    team: pickValue(pitch.team_summary),

    traction:
      pickValue(pitch.traction_summary) ||
      pickValue(unit.traction_notes) ||
      pickValue(unit.retention_signal),

    financials:
      pickValue(financial.projections_summary) ||
      pickValue(financial.revenue_model),

    legal:
      pickValue(legal.legal_summary) ||
      pickValue(legal.risk_summary) ||
      pickValue(legal.summary),
  };
}