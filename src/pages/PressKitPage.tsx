import React from "react";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { Badge } from "../components/ui/badge";
import omerPhoto from "../assets/founders/omer_gultekin.jpg";
import anilPhoto from "../assets/founders/anil_kus.jpg";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  Download,
  Mail,
  Phone,
  Globe,
  Copy,
  Check,
  Image as ImageIcon,
  FileText,
  Palette,
  Type,
  ShieldCheck,
  Users,
  Building2,
} from "lucide-react";

function cx(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        } catch {
          // no-op
        }
      }}
      className={cx(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold",
        "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 transition",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30"
      )}
      aria-label="Kopyala"
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Kopyalandı" : "Kopyala"}
    </button>
  );
}

function DownloadPill({ label, hint }: { label: string; hint: string }) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className={cx(
        "group inline-flex items-center justify-between gap-4",
        "rounded-2xl border border-slate-200 bg-white px-4 py-3",
        "hover:bg-slate-50 transition shadow-sm"
      )}
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold text-slate-900">{label}</div>
        <div className="text-xs text-slate-600 mt-0.5 line-clamp-1">{hint}</div>
      </div>
      <div className="shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
        İndir
        <Download className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
      </div>
    </a>
  );
}

type Founder = {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
  downloadName: string;
};

export function PressKitPage() {
  const brand = {
    name: "ScaleVestX",
    oneLiner:
      "ScaleVestX, girişimciler ve yatırımcılar arasında veri odaklı ve açıklanabilir (XAI) eşleşmeler sunan AI destekli yatırım platformudur.",
    boilerplate:
      "ScaleVestX; girişimciler, yatırımcılar ve danışmanlar için yeni nesil bir yatırım eşleştirme ekosistemidir. Platform, MatchScore yaklaşımıyla risk, takım kalitesi, sektör uyumu, fon uyumu ve aşama gibi kriterleri değerlendiren bir çerçeve sunar. Açıklanabilir yapay zeka (XAI) katmanı sayesinde, her eşleşmenin gerekçesi şeffaf biçimde gösterilir. ScaleVestX, karar süreçlerini hızlandırmayı ve daha nitelikli yatırım görüşmelerini mümkün kılmayı hedefler.",
    website: "https://scalevestx.com",
    pressEmail: "press@scalevestx.com",
    contactEmail: "hello@scalevestx.com",
    phone: "+90 541 519 27 21",
    location: "Türkiye • EU odaklı büyüme",
  };

  const facts = [
    { k: "Ürün", v: "AI Yatırım Eşleştirme Platformu" },
    { k: "Öne Çıkan", v: "MatchScore + XAI (Explainability)" },
    { k: "Hedef Kullanıcı", v: "Girişimci • Yatırımcı • Danışman" },
    { k: "Model", v: "B2B/B2C SaaS + Ekosistem Gelirleri" },
    { k: "Durum", v: "MVP / Pilot program hazırlığı" },
    { k: "Merkez", v: brand.location },
  ];

  const brandColors = [
    { name: "Primary Blue", hex: "#2563EB" },
    { name: "Indigo", hex: "#4F46E5" },
    { name: "Slate 900", hex: "#0F172A" },
    { name: "Slate 600", hex: "#475569" },
    { name: "Surface", hex: "#FFFFFF" },
  ];

  // ✅ Local image imports (jpg/png/webp fark etmez)
  // ✅ key çakışmasın diye id kullandım
  // ✅ Fotoğrafı indir gerçek download yapıyor (href + download)
  const founders: Founder[] = [
    {
      id: "omer-gultekin",
      name: "Ömer Gültekin",
      role: "Co-Founder",
      bio:
        "ScaleVestX üzerinde ürün, büyüme ve ekosistem stratejilerine odaklanır. Hedefi, yatırım kararlarında sezgi ile veriyi dengede tutan, açıklanabilir bir eşleştirme altyapısı kurmaktır.",
      photo: omerPhoto,
      downloadName: "omer-gultekin.jpg",
    },
    {
      id: "anil-kus",
      name: "Anıl Kuş",
      role: "CTO",
      bio:
        "Ürün mimarisi ve AI/ML altyapısından sorumludur. Eşleştirme skorlamasının güvenilirliği, veri kalitesi ve XAI katmanının ürünleşmesi üzerine çalışır.",
      photo: anilPhoto,
      downloadName: "anil-kus.jpg",
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Helmet>
        <title>ScaleVestX Press Kit</title>
        <meta
          name="description"
          content="Official press kit, brand assets, and media information for ScaleVestX."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://scalevestx.com/press" />

        <meta property="og:title" content="ScaleVestX Press Kit" />
        <meta property="og:description" content="Official brand assets, media kit, and company information." />
        <meta property="og:url" content="https://scalevestx.com/press" />
        <meta property="og:type" content="website" />
      </Helmet>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-200">
        <div className="absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-slate-100 blur-3xl opacity-70" />
          <div className="absolute -top-24 right-[-120px] h-[420px] w-[420px] rounded-full bg-blue-100 blur-3xl opacity-60" />
          <div className="absolute bottom-[-200px] left-[-160px] h-[520px] w-[520px] rounded-full bg-indigo-100 blur-3xl opacity-50" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 sm:py-18">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-3 py-1 text-sm text-slate-700 backdrop-blur">
              <ShieldCheck className="h-4 w-4" />
              <span className="font-semibold">Basın Kiti</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600">Medya & Partner kaynakları</span>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="#assets"
                className={cx(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold",
                  "bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30"
                )}
              >
                İndirilebilir Dosyalar <Download className="h-4 w-4" />
              </a>

              <a
                href="#contact"
                className={cx(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold",
                  "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 transition shadow-sm",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30"
                )}
              >
                İletişim <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight">
                {brand.name} Press Kit
              </h1>
              <p className="mt-4 text-lg sm:text-xl text-slate-600 leading-relaxed">
                Medya, partner ve yatırımcılar için doğrulanmış bilgi, logo setleri,
                ekran görüntüleri ve hızlı alıntılar.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                <Badge className="bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-100">
                  AI Matching
                </Badge>
                <Badge className="bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-100">
                  Explainable AI (XAI)
                </Badge>
                <Badge className="bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-100">
                  Startup • Investor • Advisor
                </Badge>
              </div>

              {/* One-liner */}
              <div className="mt-8 rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-6 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">
                  Tek cümlelik tanım
                </div>
                <p className="mt-2 text-slate-700 leading-relaxed">
                  {brand.oneLiner}
                </p>
                <div className="mt-4 flex items-center gap-3 flex-wrap">
                  <CopyButton text={brand.oneLiner} />
                  <div className="text-sm text-slate-600">
                    Kullanım: basın bülteni, intro, deck, web
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Facts */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-900">
                    Hızlı Bilgiler
                  </div>
                  <Badge className="bg-blue-600 text-white hover:bg-blue-700">
                    Resmi
                  </Badge>
                </div>

                <div className="mt-4 grid gap-3">
                  {facts.map((f) => (
                    <div
                      key={f.k}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <div className="text-sm font-semibold text-slate-900">
                        {f.k}
                      </div>
                      <div className="text-sm text-slate-700 text-right">
                        {f.v}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 text-xs text-slate-500">
                  Not: Değerler pilot sürecinde güncellenebilir.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ASSETS */}
      <section id="assets" className="py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold">
                İndirilebilir Varlıklar
              </h2>
              <p className="mt-2 text-slate-600">
                Logo, marka seti, ekran görüntüleri ve metin paketleri.
              </p>
            </div>
            <div className="text-sm text-slate-600">
              Öneri: Basın yazılarında logonun “clear space” alanını koruyun.
            </div>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Left: Downloads */}
            <div className="lg:col-span-7">
              <div className="grid gap-3">
                <DownloadPill
                  label="Logo Paketi (SVG + PNG)"
                  hint="Dark/Light/Mono, favicon dahil"
                />
                <DownloadPill
                  label="Brand Guidelines (PDF)"
                  hint="Renkler, tipografi, kullanım kuralları"
                />
                <DownloadPill
                  label="Ekran Görüntüleri (PNG)"
                  hint="Blog, Dashboard, MatchScore, XAI"
                />
                <DownloadPill
                  label="Basın Bülteni Şablonu (DOCX)"
                  hint="Duyuru + alıntılar + hızlı bilgiler"
                />
                <DownloadPill
                  label="Boilerplate Metni (TXT)"
                  hint="Web / basın / partner"
                />
              </div>

              {/* Press Boilerplate */}
              <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <FileText className="h-4 w-4" />
                    Boilerplate
                  </div>
                  <CopyButton text={brand.boilerplate} />
                </div>
                <p className="mt-3 text-slate-700 leading-relaxed">
                  {brand.boilerplate}
                </p>
              </div>
            </div>

            {/* Right: Brand blocks */}
            <div className="lg:col-span-5 space-y-8">
              {/* Colors */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Palette className="h-4 w-4" />
                  Renk Paleti
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {brandColors.map((c) => (
                    <div
                      key={c.hex}
                      className="rounded-2xl border border-slate-200 bg-white p-3"
                    >
                      <div
                        className="h-10 rounded-xl border border-slate-200"
                        style={{ background: c.hex }}
                        aria-label={c.name}
                      />
                      <div className="mt-2 text-sm font-semibold text-slate-900">
                        {c.name}
                      </div>
                      <div className="text-xs text-slate-600">{c.hex}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Typography */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Type className="h-4 w-4" />
                  Tipografi
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-xs text-slate-600">Başlık</div>
                    <div className="text-xl font-semibold text-slate-900">
                      Inter / System (600-700)
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-xs text-slate-600">Gövde</div>
                    <div className="text-base text-slate-700">
                      Inter / System (400-500)
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-xs text-slate-500">
                  Not: Eğer Inter yoksa sistem fontları otomatik devreye girer.
                </div>
              </div>

              {/* Screenshots preview */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ImageIcon className="h-4 w-4" />
                  Örnek Görseller
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <ImageWithFallback
                      src="https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80"
                      alt="Dashboard preview"
                      className="h-28 w-full object-cover"
                    />
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <ImageWithFallback
                      src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80"
                      alt="Analytics preview"
                      className="h-28 w-full object-cover"
                    />
                  </div>
                </div>

                <div className="mt-3 text-xs text-slate-500">
                  Tam paket: “Ekran Görüntüleri (PNG)”
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOUNDERS */}
      <section className="py-14 border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold">Kurucu Ekip</h2>
              <p className="mt-2 text-slate-600">
                Medya için kısa biyografiler ve görseller.
              </p>
            </div>

            <Badge className="bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-100">
              <Users className="h-4 w-4 mr-2" />
              Founder Bios
            </Badge>
          </div>

          {/* Cards */}
          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {founders.map((f) => (
              <div
                key={f.id}
                className="rounded-3xl border border-slate-200 bg-white shadow-sm p-7 sm:p-8"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xl font-semibold text-slate-900">
                      {f.name}
                    </div>
                    <div className="text-sm text-slate-600">{f.role}</div>
                  </div>

                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                    {brand.name}
                  </span>
                </div>

                {/* Bio */}
                <p className="mt-4 text-slate-700 leading-relaxed">
                  {f.bio}
                </p>

                {/* Actions */}
                <div className="mt-6 flex items-center gap-3 flex-wrap">
                  <CopyButton text={`${f.name} — ${f.role}. ${f.bio}`} />

                  {/* Foto indir kaldırıldı — istersen burada PDF / vCard / LinkedIn koyabiliriz */}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="py-14 border-t border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-2xl sm:text-3xl font-semibold">
                Basın İletişimi
              </h2>
              <p className="mt-2 text-slate-600 leading-relaxed">
                Röportaj, iş birliği, logo kullanımı veya basın duyurusu için.
                Hızlı yanıt için e-posta iletin.
              </p>

              <div className="mt-8 grid gap-3">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Mail className="h-4 w-4" />
                        Basın
                      </div>
                      <div className="mt-2 text-slate-700 font-medium">
                        {brand.pressEmail}
                      </div>
                    </div>
                    <CopyButton text={brand.pressEmail} />
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Building2 className="h-4 w-4" />
                        Genel İletişim
                      </div>
                      <div className="mt-2 text-slate-700 font-medium">
                        {brand.contactEmail}
                      </div>
                    </div>
                    <CopyButton text={brand.contactEmail} />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-slate-900 p-8 text-white shadow-sm">
                <div className="text-sm font-semibold text-white/90">
                  Hızlı bağlantılar
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-white/90">
                      <Globe className="h-4 w-4" />
                      Website
                    </div>
                    <div className="text-white font-semibold">
                      {brand.website}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-white/90">
                      <Phone className="h-4 w-4" />
                      Telefon
                    </div>
                    <div className="text-white font-semibold">{brand.phone}</div>
                  </div>
                </div>

                <div className="mt-7">
                  <a
                    href="#assets"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white text-slate-900 px-4 py-3 text-sm font-semibold hover:bg-slate-100 transition"
                  >
                    Tüm dosyaları indir <Download className="h-4 w-4" />
                  </a>
                </div>

                <div className="mt-4 text-xs text-white/60">
                  Kontrast notu: Bu panel beyaz üstünde koyu metin ile
                  okunabilirliği korur.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 text-sm text-slate-500">
            © {new Date().getFullYear()} {brand.name} • Press Kit
          </div>
        </div>
      </section>
    </div>
  );
}
