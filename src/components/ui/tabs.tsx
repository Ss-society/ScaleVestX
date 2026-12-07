import React, { createContext, useContext, useState } from "react";

type Ctx = { value: string; setValue: (v: string) => void };
const TabsCtx = createContext<Ctx | null>(null);

export function Tabs({ defaultValue, children, className="" }: { defaultValue: string; children: React.ReactNode; className?: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <TabsCtx.Provider value={{ value, setValue }}>
      <div className={className}>{children}</div>
    </TabsCtx.Provider>
  );
}

export function TabsList({ children, className="" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex gap-2 ${className}`}>{children}</div>;
}

export function TabsTrigger({ value, children, className="" }: { value: string; children: React.ReactNode; className?: string }) {
  const ctx = useContext(TabsCtx);
  if (!ctx) return null;
  const active = ctx.value === value;
  return (
    <button
      type="button"
      onClick={() => ctx.setValue(value)}
      className={`px-3 py-2 rounded-md border border-white/15 ${active ? "bg-white/10" : "bg-transparent"} ${className}`}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, children, className="" }: { value: string; children: React.ReactNode; className?: string }) {
  const ctx = useContext(TabsCtx);
  if (!ctx || ctx.value !== value) return null;
  return <div className={className}>{children}</div>;
}
