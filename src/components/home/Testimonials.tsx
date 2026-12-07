import React from "react";
import { Quote } from "lucide-react";
import { useTranslation } from "react-i18next";

type Testimonial = {
  name: string;
  role: string;
  content: string;
  avatar: string;
  investment: string;
};

const testimonialsTR: Testimonial[] = [
  {
    name: "Ayşe Yılmaz",
    role: "Kurucu, TechStart",
    content:
      "ScaleVestX sayesinde girişimim için mükemmel bir yatırımcı buldum. Platform gerçekten işe yarıyor!",
    avatar: "AY",
    //investment: "500K € Yatırım",
  },
  {
    name: "Mehmet Kaya",
    role: "Melek Yatırımcı",
    content:
      "Yıllardır aradığım kaliteli girişimleri bu platformda buldum. AI eşleştirme sistemi harika çalışıyor.",
    avatar: "MK",
    //investment: "8 Girişime Yatırım",
  },
  {
    name: "Zeynep Demir",
    role: "CEO, GreenTech Solutions",
    content:
      "Sadece 2 hafta içinde 3 yatırımcıyla görüşme fırsatı buldum. Süreç son derece verimli.",
    avatar: "ZD",
    //investment: "1M € Yatırım",
  },
];

const testimonialsEN: Testimonial[] = [
  {
    name: "Aylin Yılmaz",
    role: "Founder, TechStart",
    content:
      "Thanks to ScaleVestX, I found the right investor for my startup. The platform genuinely delivers.",
    avatar: "AY",
    //investment: "€500K Raised",
  },
  {
    name: "Mehmet Kaya",
    role: "Angel Investor",
    content:
      "I’ve discovered high-quality startups here that I couldn’t source elsewhere. The AI matching is solid.",
    avatar: "MK",
    //investment: "Invested in 8 startups",
  },
  {
    name: "Zeynep Demir",
    role: "CEO, GreenTech Solutions",
    content:
      "Within two weeks, I scheduled meetings with 3 investors. The process is extremely efficient.",
    avatar: "ZD",
    //investment: "€1M Raised",
  },
];

// ---------- tiny UI primitives ----------
function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        "transition-all hover:shadow-lg hover:-translate-y-0.5",
        className
      )}
    >
      {children}
    </div>
  );
}

function CardContent({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("p-6", className)}>{children}</div>;
}

function Avatar({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "h-10 w-10 rounded-full bg-slate-100 text-slate-800",
        "flex items-center justify-center border border-slate-200",
        className
      )}
    >
      {children}
    </div>
  );
}

function AvatarFallback({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("text-xs font-semibold", className)}>{children}</div>;
}

function ImageWithFallback({
  src,
  alt,
  className = "",
  fallbackSrc = "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=80",
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}) {
  const [imgSrc, setImgSrc] = React.useState(src);

  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setImgSrc(fallbackSrc)}
    />
  );
}
// --------------------------------------

export function Testimonials() {
  const { t, i18n } = useTranslation();
  const testimonials = i18n.language === "en" ? testimonialsEN : testimonialsTR;

  return (
    <section id="basari-hikayeleri" className="py-20 sm:py-32 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl mb-4 font-semibold tracking-tight text-slate-900">
            {t("home.testimonials.title")}
          </h2>
          <p className="text-lg text-slate-600">{t("home.testimonials.subtitle")}</p>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="relative">
              <CardContent className="pt-8 space-y-4">
                <Quote className="h-8 w-8 text-violet-700/20" />

                <p className="text-sm text-slate-700 leading-relaxed">
                  “{testimonial.content}”
                </p>

                <div className="flex items-center gap-4 pt-4">
                  <Avatar>
                    <AvatarFallback>{testimonial.avatar}</AvatarFallback>
                  </Avatar>

                  <div>
                    <div className="font-medium text-slate-900">{testimonial.name}</div>
                    <div className="text-sm text-slate-600">{testimonial.role}</div>
                    <div className="text-sm text-violet-700 mt-1 font-medium">
                      {testimonial.investment}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Side-by-side highlight */}
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div className="order-2 lg:order-1">
            <div className="relative">
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-violet-500/10 via-fuchsia-500/10 to-pink-500/10 blur-2xl" />
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=80"
                alt={t("home.testimonials.imageAlt")}
                className="relative rounded-3xl shadow-xl w-full h-auto border border-white"
              />
            </div>
          </div>

          <div className="order-1 lg:order-2 space-y-6">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              {t("home.testimonials.highlightTitle")}
            </h3>

            <p className="text-slate-600 leading-relaxed">
              {t("home.testimonials.highlightBody")}
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-2xl mb-1 font-semibold text-slate-900">98%</div>
                <div className="text-sm text-slate-600">
                  {t("home.testimonials.metric1")}
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-2xl mb-1 font-semibold text-slate-900">2.5x</div>
                <div className="text-sm text-slate-600">
                  {t("home.testimonials.metric2")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
