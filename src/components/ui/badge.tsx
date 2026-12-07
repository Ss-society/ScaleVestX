import * as React from "react";

type Variant = "default" | "secondary" | "outline";

function cn(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: Variant }) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
        variant === "default" && "bg-slate-900 text-white",
        variant === "secondary" && "bg-slate-100 text-slate-900 border border-slate-200",
        variant === "outline" && "bg-white text-slate-700 border border-slate-200",
        className
      )}
      {...props}
    />
  );
}
