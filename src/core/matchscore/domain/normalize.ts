const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const num = (v: any) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function normalizeInput<T extends { startup: any; investor: any }>(input: T): T {
  const s = input.startup;
  const i = input.investor;

  // normalize arrays
  s.sectors = Array.isArray(s.sectors) ? s.sectors.filter(Boolean) : [];
  i.thesis = i.thesis ?? {};
  i.ticket = i.ticket ?? {};
  i.constraints = i.constraints ?? {};

  // normalize numeric ranges
  if (s.trust?.consistencyScore != null) s.trust.consistencyScore = clamp(s.trust.consistencyScore);
  if (s.traction?.retentionPct != null) s.traction.retentionPct = clamp(s.traction.retentionPct, 0, 100);
  if (s.traction?.momGrowthPct != null) s.traction.momGrowthPct = clamp(s.traction.momGrowthPct, -100, 500);

  // normalize numbers (null if invalid)
  s.raisingUsd = num(s.raisingUsd);
  s.runwayMonths = num(s.runwayMonths);

  return input;
}
