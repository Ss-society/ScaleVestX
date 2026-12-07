import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

// ✅ shadcn yoksa: minimal Button fallback
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "ghost";
};
function Button({ variant = "default", className, ...props }: ButtonProps) {
  const base =
    "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors";
  const styles =
    variant === "ghost"
      ? "bg-transparent hover:bg-white/5 text-foreground"
      : "bg-primary text-primary-foreground hover:opacity-90";

  return (
    <button
      {...props}
      className={[base, styles, className].filter(Boolean).join(" ")}
    />
  );
}

type Lang = "tr" | "en";
const LANG_KEY = "svx_lang";

function LangToggle() {
  const { i18n } = useTranslation();
  const [lang, setLangState] = useState<Lang>("tr");

  useEffect(() => {
    const saved = localStorage.getItem(LANG_KEY);
    const initial: Lang =
      saved === "en" || saved === "tr"
        ? (saved as Lang)
        : (navigator.language || "tr").toLowerCase().startsWith("tr")
        ? "tr"
        : "en";

    setLangState(initial);

    // i18n init zaten initialLng ile kurulmuş olabilir; yine de garanti edelim
    if (i18n.language !== initial) {
      i18n.changeLanguage(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const btn = (active: boolean) =>
    [
      "px-3 py-2 text-sm font-semibold rounded-md border transition-colors",
      active
        ? "bg-slate-900 text-white border-slate-900"
        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50",
    ].join(" ");

  const change = (next: Lang) => {
    localStorage.setItem(LANG_KEY, next);
    setLangState(next);
    i18n.changeLanguage(next);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={btn(lang === "tr")}
        onClick={() => change("tr")}
        aria-label="Türkçe"
      >
        TR
      </button>
      <button
        type="button"
        className={btn(lang === "en")}
        onClick={() => change("en")}
        aria-label="English"
      >
        EN
      </button>
    </div>
  );
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isHomePage = location.pathname === "/";

  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img
              src="/logo2-Photoroom.png"
              alt="ScaleVestX"
              className="h-10 w-10"
            />
            <span className="text-xl">ScaleVestX</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {isHomePage ? (
              <>
                <a
                  href="#about"
                  className="text-sm transition-colors hover:text-primary"
                >
                  {t("nav.about")}
                </a>
                <a
                  href="#ozellikler"
                  className="text-sm transition-colors hover:text-primary"
                >
                  {t("nav.features")}
                </a>
                <a
                  href="#nasil-calisir"
                  className="text-sm transition-colors hover:text-primary"
                >
                  {t("nav.how")}
                </a>
                <a
                  href="#danismanlar"
                  className="text-sm transition-colors hover:text-primary"
                >
                  {t("nav.consultants")}
                </a>
              </>
            ) : (
              <>
                <Link
                  to="/about"
                  className="text-sm transition-colors hover:text-primary"
                >
                  {t("nav.about")}
                </Link>
                <Link
                  to="/pricing"
                  className="text-sm transition-colors hover:text-primary"
                >
                  {t("nav.pricing")}
                </Link>
              </>
            )}

            <Link
              to="/matchscore"
              className="text-sm transition-colors hover:text-primary"
            >
              {t("nav.matchscore")}
            </Link>

            {/*<Link
              to="/ts4health"
              className="relative px-3 py-1 rounded-md text-white font-semibold
                        bg-red-600 animate-pulse
                        hover:animate-none hover:bg-red-700
                        transition-all duration-300"
            >
              TS4Health
            </Link>*/}

            <Link
              to="/career"
              className="text-sm transition-colors hover:text-primary"
            >
              {t("nav.career")}
            </Link>

            <Link
              to="/blog"
              className="text-sm transition-colors hover:text-primary"
            >
              {t("nav.blog")}
            </Link>
          </nav>

          {/* ✅ Right side actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" className="hover:text-blue-600">
                <span>{t("auth.login")}</span>
              </Button>
            </Link>

            <Link to="/register">
              <Button className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white shadow-md">
                <span>{t("auth.register")}</span>
              </Button>
            </Link>

            {/* ✅ TR / EN */}
            <LangToggle />
          </div>

          <button
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t">
            <nav className="flex flex-col gap-4">
              {isHomePage ? (
                <>
                  <a
                    href="#about"
                    className="text-sm transition-colors hover:text-primary"
                  >
                    {t("nav.about")}
                  </a>
                  <a
                    href="#ozellikler"
                    className="text-sm transition-colors hover:text-primary"
                  >
                    {t("nav.features")}
                  </a>
                  <a
                    href="#nasil-calisir"
                    className="text-sm transition-colors hover:text-primary"
                  >
                    {t("nav.how")}
                  </a>
                  <a
                    href="#danismanlar"
                    className="text-sm transition-colors hover:text-primary"
                  >
                    {t("nav.consultants")}
                  </a>
                </>
              ) : (
                <>
                  <Link
                    to="/about"
                    className="text-sm transition-colors hover:text-primary"
                  >
                    {t("nav.about")}
                  </Link>
                  <Link
                    to="/pricing"
                    className="text-sm transition-colors hover:text-primary"
                  >
                    {t("nav.pricing")}
                  </Link>
                </>
              )}

              <Link
                to="/matchscore"
                className="text-sm transition-colors hover:text-primary"
              >
                {t("nav.matchscore")}
              </Link>

              <Link to="/ts4health" className="text-sm hover:text-primary">
                TS4Health
              </Link>

              <Link
                to="/career"
                className="text-sm transition-colors hover:text-primary"
              >
                {t("nav.career")}
              </Link>

              <Link
                to="/campus-ambassador"
                className="text-sm transition-colors hover:text-primary"
              >
                {t("nav.campus")}
              </Link>

              <Link
                to="/blog"
                className="text-sm transition-colors hover:text-primary"
              >
                {t("nav.blog")}
              </Link>

              {/* ✅ Mobile TR/EN */}
              <div className="pt-2">
                <LangToggle />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <Link to="/login">
                  <Button variant="ghost" className="w-full">
                    {t("auth.login")}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="w-full">{t("auth.register")}</Button>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
