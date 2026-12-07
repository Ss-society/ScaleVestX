import React, { forwardRef } from "react";
import { RenderInvestorPackDocument } from "./renderInvestorPackDocument";

export const InvestorPackPdfHost = forwardRef<
  HTMLDivElement,
  { data: any }
>(function InvestorPackPdfHost({ data }, ref) {
  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        left: "-10000px",
        top: 0,
        width: "1100px",
        zIndex: -1,
        pointerEvents: "none",
    }}
    >
      <RenderInvestorPackDocument data={data} />
    </div>
  );
});