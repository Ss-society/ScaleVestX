import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

// ---------- tiny UI primitives ----------
function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Button({
  className = "",
  size = "md",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-white/35 disabled:opacity-60 disabled:pointer-events-none";
  const sizes =
    size === "lg"
      ? "h-12 px-6 text-base"
      : size === "sm"
      ? "h-9 px-3 text-sm"
      : "h-10 px-4 text-sm";

  return (
    <button className={cn(base, sizes, className)} {...props}>
      {children}
    </button>
  );
}

function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-xl px-4 text-sm outline-none transition-all",
        "bg-white/10 backdrop-blur-sm text-white",
        "placeholder:text-white/60",
        "border border-white/20 focus:border-white/40 focus:ring-2 focus:ring-white/25",
        className
      )}
      {...props}
    />
  );
}
// --------------------------------------

export function CTA() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");

  return (
    <section className="relative py-20 sm:py-32 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 text-white overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight">
            {t("home.cta.title")}
          </h2>

          <p className="text-lg text-white/90 max-w-2xl mx-auto leading-relaxed">
            {t("home.cta.subtitle")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <Input
              type="email"
              placeholder={t("home.cta.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Link to="/register" className="flex-shrink-0">
              <Button
                size="lg"
                className="gap-2 whitespace-nowrap bg-white text-violet-700 hover:bg-white/90 shadow-lg shadow-black/10"
              >
                <span>{t("home.cta.button")}</span>
                <ArrowRight className="h-4 w-4 flex-shrink-0" />
              </Button>
            </Link>
          </div>

          <p className="text-sm text-white/70">{t("home.cta.footnote")}</p>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-b from-transparent to-black/10" />
    </section>
  );
}
