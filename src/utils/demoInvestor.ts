export type DemoInvestorType = "angel" | "vc" | "corporate" | "impact";

export type RiskTolerance = "low" | "medium" | "high";
export type TicketSize = "small" | "medium" | "large";
export type InvestmentStage = "MVP" | "Seed" | "Series A";

export const DEMO_INVESTORS: Record<
  DemoInvestorType,
  {
    label: string;
    riskTolerance: RiskTolerance;
    stages?: InvestmentStage[];
    ticket?: TicketSize;
    theme?: "impact";
  }
> = {
  angel: {
    label: "Angel Investor",
    riskTolerance: "high",
    stages: ["MVP", "Seed"],
    ticket: "small",
  },

  vc: {
    label: "VC Partner",
    riskTolerance: "medium",
    stages: ["Seed", "Series A"],
    ticket: "medium",
  },

  corporate: {
    label: "Corporate VC",
    riskTolerance: "low",
    stages: ["Series A"],
    ticket: "large",
  },

  impact: {
    label: "Impact Investor",
    riskTolerance: "medium",
    theme: "impact",
  },
} as const;
