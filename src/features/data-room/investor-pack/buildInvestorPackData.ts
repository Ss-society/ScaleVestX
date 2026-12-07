export function buildInvestorPackData({
  pitch,
  financials,
  unit,
  legal,
}: any) {
  return {
    startupName: pitch?.startup_name,
    oneLiner: pitch?.one_liner,
    website: pitch?.website,
    location: pitch?.location,
    sector: pitch?.sector,
    stage: pitch?.stage,

    problem: pitch?.problem,
    solution: pitch?.solution,
    product: pitch?.product,
    market: pitch?.market,

    businessModel: pitch?.business_model,
    gtm: pitch?.gtm,

    team: pitch?.team,

    traction: unit?.traction,
    financials: financials?.summary,
    legal: legal?.summary,
  };
}