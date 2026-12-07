import type { MatchScoreInput } from "./types";

export type ValidationError = { path: string; message: string };

export function validateInput(input: MatchScoreInput): ValidationError[] {
  const e: ValidationError[] = [];

  if (!input.startup) e.push({ path: "startup", message: "startup required" });
  if (!input.investor) e.push({ path: "investor", message: "investor required" });

  if (!Array.isArray(input.startup.sectors) || input.startup.sectors.length === 0) {
    e.push({ path: "startup.sectors", message: "at least one sector required" });
  }

  const t = input.investor.ticket;
  if (t?.minUsd != null && t?.maxUsd != null && t.minUsd > t.maxUsd) {
    e.push({ path: "investor.ticket", message: "minUsd cannot exceed maxUsd" });
  }

  return e;
}
