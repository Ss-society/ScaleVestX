import React from "react";

type Props = {
  data: {
    startupName?: string;
    oneLiner?: string;
    website?: string;
    location?: string;
    sector?: string;
    stage?: string;

    problem?: string;
    solution?: string;
    product?: string;
    market?: string;

    businessModel?: string;
    gtm?: string;

    team?: string;

    traction?: string;
    financials?: string;
    legal?: string;
  };
};

function safe(value?: string) {
  return (value ?? "").toString().trim();
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: 14,
        padding: 16,
        background: "#ffffff",
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#64748b",
          marginBottom: 10,
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 13,
          lineHeight: 1.6,
          color: "#0f172a",
          whiteSpace: "pre-wrap",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function MetaPill({ label, value }: { label: string; value?: string }) {
  if (!safe(value)) return null;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "8px 12px",
        borderRadius: 999,
        border: "1px solid #cbd5e1",
        background: "#ffffff",
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      <span
        style={{
          fontSize: 11,
          color: "#64748b",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: "#0f172a",
        }}
      >
        {value}
      </span>
    </div>
  );
}

export function RenderInvestorPackDocument({ data }: Props) {
  const startupName = safe(data.startupName) || "Startup";
  const oneLiner = safe(data.oneLiner);
  const website = safe(data.website);
  const location = safe(data.location);
  const sector = safe(data.sector);
  const stage = safe(data.stage);

  const problem = safe(data.problem);
  const solution = safe(data.solution);
  const product = safe(data.product);
  const market = safe(data.market);
  const businessModel = safe(data.businessModel);
  const gtm = safe(data.gtm);
  const team = safe(data.team);
  const traction = safe(data.traction);
  const financials = safe(data.financials);
  const legal = safe(data.legal);

  return (
    <div
      id="svx-investor-pack-root"
      style={{
        width: 1100,
        margin: "0 auto",
        background: "#f8fafc",
        color: "#0f172a",
        fontFamily: "Arial, Helvetica, sans-serif",
        padding: 28,
      }}
    >
      {/* Header */}
      <div
        style={{
          borderRadius: 20,
          padding: 24,
          background:
            "linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #ea580c 100%)",
          color: "#ffffff",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 20,
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: 12,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#cbd5e1",
                marginBottom: 10,
              }}
            >
              ScaleVestX Investor Pack
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: 34,
                lineHeight: 1.15,
                fontWeight: 700,
              }}
            >
              {startupName}
            </h1>

            {oneLiner ? (
              <p
                style={{
                  marginTop: 12,
                  marginBottom: 0,
                  fontSize: 15,
                  lineHeight: 1.6,
                  color: "#e2e8f0",
                  maxWidth: 760,
                }}
              >
                {oneLiner}
              </p>
            ) : null}
          </div>

          <div
            style={{
              minWidth: 180,
              borderRadius: 16,
              padding: 16,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.15)",
            }}
          >
            <div
              style={{
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#cbd5e1",
                marginBottom: 8,
              }}
            >
              Company Snapshot
            </div>

            {website ? (
              <div style={{ fontSize: 12, color: "#ffffff", marginBottom: 6 }}>
                {website}
              </div>
            ) : null}

            {location ? (
              <div style={{ fontSize: 12, color: "#e2e8f0", marginBottom: 6 }}>
                {location}
              </div>
            ) : null}

            {sector ? (
              <div style={{ fontSize: 12, color: "#e2e8f0", marginBottom: 6 }}>
                Sector: {sector}
              </div>
            ) : null}

            {stage ? (
              <div style={{ fontSize: 12, color: "#e2e8f0" }}>
                Stage: {stage}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Meta pills */}
      <div style={{ marginBottom: 18 }}>
        <MetaPill label="Sector" value={sector} />
        <MetaPill label="Stage" value={stage} />
        <MetaPill label="Location" value={location} />
        <MetaPill label="Website" value={website} />
      </div>

      {/* Main grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.1fr 0.9fr",
          gap: 18,
        }}
      >
        <div style={{ display: "grid", gap: 18 }}>
          <Block title="Problem">
            {problem || "Henüz veri yok."}
          </Block>

          <Block title="Solution">
            {solution || "Henüz veri yok."}
          </Block>

          <Block title="Product / Platform">
            {product || "Henüz veri yok."}
          </Block>

          <Block title="Target Market">
            {market || "Henüz veri yok."}
          </Block>

          <Block title="Go-To-Market">
            {gtm || "Henüz veri yok."}
          </Block>
        </div>

        <div style={{ display: "grid", gap: 18 }}>
          <Block title="Business Model">
            {businessModel || "Henüz veri yok."}
          </Block>

          <Block title="Traction Highlights">
            {traction || "Henüz veri yok."}
          </Block>

          <Block title="Financial Highlights">
            {financials || "Henüz veri yok."}
          </Block>

          <Block title="Team">
            {team || "Henüz veri yok."}
          </Block>

          <Block title="Legal / Risk Snapshot">
            {legal || "Henüz veri yok."}
          </Block>
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          marginTop: 24,
          paddingTop: 14,
          borderTop: "1px solid #cbd5e1",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 11, color: "#64748b" }}>
          Generated by ScaleVestX
        </div>
        <div style={{ fontSize: 11, color: "#64748b" }}>
          Investor-facing summary generated from structured startup data
        </div>
      </div>
    </div>
  );
}