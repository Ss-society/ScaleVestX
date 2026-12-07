import { Twitter, Linkedin, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function Footer() {
  const { t } = useTranslation();

  const social = [
    { id: "twitter", href: "https://twitter.com", label: "Twitter", Icon: Twitter },
    { id: "linkedin", href: "https://linkedin.com", label: "LinkedIn", Icon: Linkedin },
    { id: "instagram", href: "https://instagram.com", label: "Instagram", Icon: Instagram },
  ] as const;

  const platformLinks = [
    { kind: "anchor", to: "/#ozellikler", labelKey: "footer.platform.features" },
    { kind: "anchor", to: "/#nasil-calisir", labelKey: "footer.platform.how" },
    { kind: "anchor", to: "/#danismanlar", labelKey: "footer.platform.advisors" },
    { kind: "route", to: "/pricing", labelKey: "footer.platform.pricing" },
    { kind: "route", to: "/register", labelKey: "footer.platform.becomeAdvisor" }
  ] as const;

  const companyLinks = [
    { to: "/about", labelKey: "footer.company.team" },
    { to: "/career", labelKey: "footer.company.career" },
    { to: "/campus-ambassador", labelKey: "footer.company.campus" },
    { to: "/blog", labelKey: "footer.company.blog" },
    {/*{ to: "/press", labelKey: "footer.company.press" }*/}
  ] as const;

  return (
    <footer id="iletisim" className="bg-muted/30 border-t">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo2-Photoroom.png" alt="ScaleVestX" className="h-12 w-12" />
              <span className="text-xl">ScaleVestX</span>
            </Link>

            <p className="text-sm text-muted-foreground">
              {t("footer.brand.tagline")}
            </p>

            <div className="flex gap-4">
              {social.map(({ id, href, label, Icon }) => (
                <a
                  key={id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="h-10 w-10 rounded-full bg-muted flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Platform */}
          <div>
            <h3 className="mb-4">{t("footer.platform.title")}</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {platformLinks.map((l) => (
                <li key={l.to}>
                  {l.kind === "anchor" ? (
                    <a href={l.to} className="hover:text-primary transition-colors">
                      {t(l.labelKey)}
                    </a>
                  ) : (
                    <Link to={l.to} className="hover:text-primary transition-colors">
                      {t(l.labelKey)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="mb-4">{t("footer.company.title")}</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {companyLinks.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="hover:text-primary transition-colors">
                    {t(l.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4">{t("footer.contact.title")}</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Mail className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <span>{t("footer.contact.email")}</span>
              </li>

              <li className="flex items-start gap-2">
                <Phone className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <span>{t("footer.contact.phone")}</span>
              </li>

              <li className="flex items-start gap-2">
                <MapPin className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <span>{t("footer.contact.location")}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 border-t">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
            <p>{t("footer.bottom.copyright", { year: new Date().getFullYear() })}</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-primary transition-colors">
                {t("footer.bottom.privacy")}
              </a>
              <a href="#" className="hover:text-primary transition-colors">
                {t("footer.bottom.terms")}
              </a>
              <a href="#" className="hover:text-primary transition-colors">
                {t("footer.bottom.cookies")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
