import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { sanity, urlFor } from "../lib/sanity";
import { Calendar, Clock, User, ArrowLeft } from "lucide-react";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";

// PortableText (rich body render)
import { PortableText } from "@portabletext/react";

type SanityImage = any;

type PostDetail = {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  publishedAt: string;
  readingMinutes: number;
  coverImage?: SanityImage;
  body?: any[]; // array of blocks
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    ogImage?: SanityImage;
  };
};

const POST_BY_SLUG_QUERY = `
*[_type=="post" && slug.current==$slug && language==$lang][0]{
  _id,
  title,
  excerpt,
  "category": select($lang=="en" => category->title_en, category->title_tr),
  "author": author->name,
  publishedAt,
  readingMinutes,
  coverImage,
  body,
  seo{
    metaTitle,
    metaDescription,
    ogImage
  }
}
`;

function formatDate(iso: string, lang: "tr" | "en") {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return lang === "en"
    ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

function readTimeLabel(minutes: number, lang: "tr" | "en") {
  const m = minutes && minutes > 0 ? Math.round(minutes) : 0;
  if (!m) return "—";
  return lang === "en" ? `${m} min` : `${m} dk`;
}

// Minimal + clean PortableText components
const portableComponents = {
  types: {
    image: ({ value }: any) => {
      const src = value ? urlFor(value).width(1600).quality(85).url() : "";
      if (!src) return null;
      return (
        <div className="my-8 overflow-hidden rounded-2xl border border-slate-200">
          <img src={src} alt={value?.alt || ""} className="w-full h-auto object-cover" />
        </div>
      );
    },
  },
  marks: {
    link: ({ children, value }: any) => {
      const href = value?.href || "#";
      const isExternal = /^https?:\/\//.test(href);
      return (
        <a
          href={href}
          className="text-blue-700 hover:text-blue-900 underline underline-offset-4"
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noreferrer noopener" : undefined}
        >
          {children}
        </a>
      );
    },
  },
};

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();
  const lang: "tr" | "en" = (i18n.language || "tr").startsWith("en") ? "en" : "tr";

  const [data, setData] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!slug) return;
      setLoading(true);
      setErr(null);

      try {
        const p = await sanity.fetch(POST_BY_SLUG_QUERY, { slug, lang });

        if (!p?._id) {
          if (!cancelled) setData(null);
          return;
        }

        const mapped: PostDetail = {
          id: p._id,
          title: p.title || "",
          excerpt: p.excerpt || "",
          category: p.category || (lang === "en" ? "General" : "Genel"),
          author: p.author || "ScaleVestX",
          publishedAt: p.publishedAt || "",
          readingMinutes: p.readingMinutes || 6,
          coverImage: p.coverImage,
          body: Array.isArray(p.body) ? p.body : [],
          seo: p.seo || {},
        };

        if (!cancelled) setData(mapped);
      } catch (e: any) {
        if (!cancelled) setErr(e?.message || "Failed to load post.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [slug, lang]);

  const dateText = useMemo(() => {
    if (!data?.publishedAt) return "—";
    return formatDate(data.publishedAt, lang);
  }, [data?.publishedAt, lang]);

  const coverUrl = useMemo(() => {
    if (!data?.coverImage) return undefined;
    return urlFor(data.coverImage).width(1800).quality(85).url();
  }, [data?.coverImage]);

  const ogUrl = useMemo(() => {
    if (!data?.seo?.ogImage) return undefined;
    return urlFor(data.seo.ogImage).width(1800).quality(85).url();
  }, [data?.seo?.ogImage]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-slate-900 p-10">
        {lang === "en" ? "Loading..." : "Yükleniyor..."}
      </div>
    );
  }

  if (err) {
    return (
      <div className="min-h-screen bg-white text-slate-900 p-10">
        <Link to="/blog" className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> {lang === "en" ? "Back to blog" : "Blog’a dön"}
        </Link>
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {err}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-white text-slate-900 p-10">
        <Link to="/blog" className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> {lang === "en" ? "Back to blog" : "Blog’a dön"}
        </Link>
        <div className="mt-6 text-xl font-semibold">
          {lang === "en" ? "Post not found." : "Yazı bulunamadı."}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10">
        <Link to="/blog" className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> {lang === "en" ? "Back to blog" : "Blog’a dön"}
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold">
            {data.category}
          </span>

          {data.seo?.metaTitle || data.seo?.metaDescription || ogUrl ? (
            <span className="text-xs text-slate-500">
              SEO: {data.seo?.metaTitle ? "title" : ""}{data.seo?.metaDescription ? " desc" : ""}{ogUrl ? " og" : ""}
            </span>
          ) : null}
        </div>

        <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight">
          {data.title}
        </h1>

        <p className="mt-4 text-slate-600 text-base sm:text-lg leading-relaxed">
          {data.excerpt}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-2">
            <User className="h-4 w-4 text-slate-500" />
            {data.author}
          </span>
          <span className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            {dateText}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-500" />
            {readTimeLabel(data.readingMinutes, lang)}
          </span>
        </div>

        {coverUrl ? (
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200">
            <ImageWithFallback src={coverUrl} alt={data.title} className="w-full h-[360px] object-cover" />
          </div>
        ) : null}

        {/* BODY */}
        <div className="mt-10 prose prose-slate max-w-none">
          {Array.isArray(data.body) && data.body.length > 0 ? (
            <PortableText value={data.body} components={portableComponents as any} />
          ) : (
            <p>
              {lang === "en"
                ? "(No content yet. Add content in Sanity → Post → Body.)"
                : "(Henüz içerik yok. Sanity → Post → Body alanına içerik ekleyin.)"}
            </p>
          )}
        </div>

        {/* Optional OG preview image (if different) */}
        {ogUrl && ogUrl !== coverUrl ? (
          <div className="mt-10">
            <div className="text-xs font-semibold text-slate-500 mb-2">OG Image</div>
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <img src={ogUrl} alt="OG" className="w-full h-auto object-cover" />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
