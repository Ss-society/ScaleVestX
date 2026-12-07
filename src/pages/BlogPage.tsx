import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";

import {
  ArrowRight,
  Calendar,
  Clock,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";

import { sanity, urlFor } from "../lib/sanity";

type CategoryRef = { _id: string; title?: string };
type AuthorRef = { _id: string; name?: string };
type SanityImage = any;

type Post = {
  _id: string;
  title: string;
  slug?: { current?: string };
  excerpt?: string;
  category?: CategoryRef | null;
  author?: AuthorRef | null;
  publishedAt?: string;
  readingMinutes?: number | null;
  coverImage?: SanityImage;
  isFeatured?: boolean;
  isEditorPick?: boolean;
};

function norm(s: string) {
  return (s || "").trim().toLowerCase();
}

function fmtDateTRorEN(iso: string | undefined, lang: "tr" | "en") {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  try {
    return d.toLocaleDateString(lang === "en" ? "en-US" : "tr-TR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function readTimeLabel(minutes?: number | null, lang?: "tr" | "en") {
  const m = minutes && minutes > 0 ? Math.round(minutes) : null;
  if (!m) return "—";
  return lang === "en" ? `${m} min` : `${m} dk`;
}

function PostCard({
  post,
  lang,
  onOpen,
}: {
  post: Post;
  lang: "tr" | "en";
  onOpen: (slug?: string) => void;
}) {
  const cover = post.coverImage
    ? urlFor(post.coverImage).width(1400).quality(80).url()
    : "";

  const cat = post.category?.title || (lang === "en" ? "Uncategorized" : "Kategorisiz");
  const author = post.author?.name || (lang === "en" ? "Editorial Team" : "Editör Ekibi");
  const date = fmtDateTRorEN(post.publishedAt, lang);
  const rt = readTimeLabel(post.readingMinutes, lang);

  return (
    <div className="bg-white border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all overflow-hidden rounded-2xl">
      {/* Cover */}
      <div className="relative">
        <div className="h-44 w-full overflow-hidden bg-slate-50">
          {cover ? (
            <ImageWithFallback
              src={cover}
              alt={post.title}
              className="h-44 w-full object-cover"
            />
          ) : (
            <div className="h-44 w-full" />
          )}
        </div>

        {/* Category pill */}
        <div className="absolute left-4 top-4">
          <span className="inline-flex items-center rounded-full border border-white/50 bg-white/95 px-3 py-1 text-xs font-semibold text-slate-900 backdrop-blur">
            {cat}
          </span>
        </div>

        {/* Editor pick */}
        {post.isEditorPick ? (
          <div className="absolute right-4 top-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-slate-900 backdrop-blur border border-slate-200">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "en" ? "Editor Pick" : "Editör Seçkisi"}
            </span>
          </div>
        ) : null}
      </div>

      {/* Body */}
      <div className="p-6">
        <h3 className="text-slate-900 text-lg font-semibold leading-snug line-clamp-2">
          {post.title}
        </h3>

        <p className="mt-3 text-slate-600 text-sm leading-relaxed line-clamp-3">
          {post.excerpt || ""}
        </p>

        <div className="mt-5 h-px w-full bg-slate-100" />

        <div className="mt-4 flex items-center justify-between gap-4 text-sm">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-slate-800 font-medium">
              <User className="h-4 w-4 text-slate-500" />
              <span className="truncate">{author}</span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-slate-500">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span className="truncate">{date}</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="h-4 w-4 text-slate-400" />
              <span className="font-medium text-slate-800">{rt}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(post.slug?.current)}
          className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition"
        >
          {lang === "en" ? "Read More" : "Devamını Oku"}{" "}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function BlogPage() {
  const nav = useNavigate();
  const { i18n } = useTranslation();
  const lang: "tr" | "en" = (i18n.language || "tr").startsWith("en") ? "en" : "tr";

  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [featured, setFeatured] = useState<Post | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [catsExpanded, setCatsExpanded] = useState(false);

  // ✅ EN boşsa sayfayı "kötü" göstermemek için TR fallback
  const [effectiveLang, setEffectiveLang] = useState<"tr" | "en">(lang);

  useEffect(() => {
    let alive = true;

    (async () => {
      setLoading(true);
      setErr(null);

      try {
        const fetchPosts = async (l: "tr" | "en") => {
          const list = await sanity.fetch(
            `*[_type=="post" && language==$lang] | order(isFeatured desc, publishedAt desc){
              _id, title, slug, excerpt, publishedAt, readingMinutes, isFeatured, isEditorPick,
              coverImage,
              category->{_id, title},
              author->{_id, name}
            }`,
            { lang: l }
          );
          return Array.isArray(list) ? (list as Post[]) : [];
        };

        // 1) önce seçili dili dene
        const primary = await fetchPosts(lang);

        if (!alive) return;

        if (lang === "en" && primary.length === 0) {
          // 2) EN yoksa TR göster (fallback)
          const fallback = await fetchPosts("tr");
          if (!alive) return;

          setEffectiveLang(fallback.length ? "tr" : "en");
          setPosts(fallback);
          const feat = fallback.find((p) => p.isFeatured) || fallback[0] || null;
          setFeatured(feat);
        } else {
          setEffectiveLang(lang);
          setPosts(primary);
          const feat = primary.find((p) => p.isFeatured) || primary[0] || null;
          setFeatured(feat);
        }
      } catch (e: any) {
        if (!alive) return;
        setErr(
          e?.message ||
            (lang === "en"
              ? "Failed to load blog posts."
              : "Blog yazıları yüklenemedi.")
        );
        setPosts([]);
        setFeatured(null);
        setEffectiveLang(lang);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [lang]);

  const categories = useMemo(() => {
    // ✅ Kategorileri posts üzerinden türet: TR/EN karışması + duplicate kontrolü
    const map = new Map<string, string>();
    for (const p of posts) {
      const id = p.category?._id;
      const title = p.category?.title;
      if (id && title && !map.has(id)) map.set(id, title);
    }
    const arr = Array.from(map.entries())
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title, effectiveLang === "en" ? "en" : "tr"));

    return [{ id: "all", title: effectiveLang === "en" ? "All" : "Tümü" }, ...arr];
  }, [posts, effectiveLang]);

  useEffect(() => {
    if (!categories.find((c) => c.id === activeCategoryId)) setActiveCategoryId("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.length, effectiveLang]);

  const filtered = useMemo(() => {
    const q = norm(query);

    return posts
      .filter((p) => {
        if (activeCategoryId === "all") return true;
        return p.category?._id === activeCategoryId;
      })
      .filter((p) => {
        if (!q) return true;
        const hay = norm(
          `${p.title} ${p.excerpt || ""} ${p.author?.name || ""} ${p.category?.title || ""}`
        );
        return hay.includes(q);
      });
  }, [posts, activeCategoryId, query]);

  const onOpen = (slug?: string) => {
    if (!slug) return;
    nav(`/blog/${slug}`);
  };

  const featuredCover =
    featured?.coverImage ? urlFor(featured.coverImage).width(1600).quality(80).url() : "";

  const featuredCat = featured?.category?.title || "";
  const featuredAuthor =
    featured?.author?.name || (effectiveLang === "en" ? "Editorial Team" : "Editör Ekibi");
  const featuredDate = fmtDateTRorEN(featured?.publishedAt, effectiveLang);
  const featuredRt = readTimeLabel(featured?.readingMinutes, effectiveLang);

  const hasAnyPost = posts.length > 0;
  const hasFeatured = !!featured?._id;

  const visibleCategories = useMemo(() => {
    const base = categories;
    if (catsExpanded) return base;
    return base.slice(0, Math.min(base.length, 8));
  }, [categories, catsExpanded]);

  const isFiltering = activeCategoryId !== "all" || !!query.trim();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-200">
        <div className="absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-slate-100 blur-3xl opacity-70" />
          <div className="absolute -top-24 right-[-120px] h-[420px] w-[420px] rounded-full bg-blue-100 blur-3xl opacity-60" />
          <div className="absolute bottom-[-200px] left-[-160px] h-[520px] w-[520px] rounded-full bg-indigo-100 blur-3xl opacity-50" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-3 py-1 text-sm text-slate-700 backdrop-blur">
              <Sparkles className="h-4 w-4" />
              <span className="font-medium">ScaleVestX Blog</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500">
                {effectiveLang === "en" ? "Clear writing, high signal" : "Net anlatım, yüksek sinyal"}
              </span>

              {lang === "en" && effectiveLang === "tr" ? (
                <span className="ml-1 inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                  {effectiveLang === "tr" ? "TR içerik gösteriliyor" : ""}
                </span>
              ) : null}
            </div>

            <Button
              className="shadow-sm"
              onClick={() => {
                if (featured?.slug?.current) onOpen(featured.slug.current);
              }}
              disabled={!featured?.slug?.current}
            >
              {effectiveLang === "en" ? "Editor Picks" : "Editör Seçkisi"}{" "}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>

          <div className="mt-9 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight">
                {effectiveLang === "en"
                  ? "Readable. Memorable. Shareable."
                  : "Okunur. Hatırlanır. Paylaşılır."}
              </h1>
              <p className="mt-4 text-lg sm:text-xl text-slate-600 leading-relaxed">
                {effectiveLang === "en"
                  ? "Insights on entrepreneurship, investing, technology, and ScaleVestX’s MatchScore approach."
                  : "Girişimcilik, yatırım, teknoloji ve ScaleVestX’in MatchScore yaklaşımından seçilmiş içgörüler."}
              </p>

              {/* Search */}
              <form
                className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
                onSubmit={(e) => e.preventDefault()}
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      effectiveLang === "en"
                        ? "Search: investing, XAI, PMF, due diligence..."
                        : "Ara: yatırım, XAI, PMF, due diligence..."
                    }
                    className="pl-10 h-11 bg-white text-slate-900 placeholder:text-slate-500 border-slate-200 focus-visible:ring-slate-300"
                  />
                </div>

                {/* ✅ Temizle görünürlüğü fix: shrink-0 + border garantisi */}
                <div className="flex gap-2 flex-wrap">
                  <Button type="submit" className="h-11 shrink-0 px-6 shadow-sm">
                    {effectiveLang === "en" ? "Search" : "Ara"}
                  </Button>
                </div>
              </form>

              {err ? <div className="mt-4 text-sm text-red-600">{err}</div> : null}
            </div>

            {/* mini featured info */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium text-slate-900">
                    {effectiveLang === "en" ? "Featured" : "Öne Çıkan"}
                  </div>
                  {featuredCat ? (
                    <Badge className="bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-100">
                      {featuredCat}
                    </Badge>
                  ) : null}
                </div>

                <div className="mt-3 text-lg font-semibold text-slate-900 line-clamp-2">
                  {hasFeatured
                    ? featured?.title
                    : loading
                    ? effectiveLang === "en"
                      ? "Loading..."
                      : "Yükleniyor..."
                    : "—"}
                </div>

                <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  {featured?.excerpt || ""}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    <User className="h-4 w-4 text-slate-500" />
                    {featuredAuthor}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-500" />
                    {featuredDate}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" />
                    {featuredRt}
                  </span>
                </div>

                {featured?.slug?.current ? (
                  <div className="mt-4">
                    <Button className="shadow-sm" onClick={() => onOpen(featured.slug?.current)}>
                      {effectiveLang === "en" ? "Read" : "Oku"}{" "}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                ) : (
                  <div className="mt-4 text-sm text-slate-500">
                    {effectiveLang === "en"
                      ? "No content yet."
                      : "Henüz içerik yok."}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CARD */}
      {hasFeatured ? (
        <section className="py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Card className="overflow-hidden bg-white border border-slate-200 shadow-sm rounded-2xl">
              <div className="grid lg:grid-cols-2">
                <div className="relative bg-slate-50">
                  {featuredCover ? (
                    <ImageWithFallback
                      src={featuredCover}
                      alt={featured?.title || "Featured"}
                      className="w-full h-full object-cover min-h-[340px]"
                    />
                  ) : (
                    <div className="min-h-[340px]" />
                  )}

                  {featured?.isEditorPick ? (
                    <div className="absolute left-4 top-4">
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-slate-900 backdrop-blur border border-slate-200">
                        <Sparkles className="h-3.5 w-3.5" />
                        {effectiveLang === "en" ? "Editor Pick" : "Editör Seçkisi"}
                      </span>
                    </div>
                  ) : null}
                </div>

                <CardContent className="p-8 lg:p-12">
                  {featuredCat ? (
                    <Badge className="bg-slate-100 text-slate-900 border border-slate-200 hover:bg-slate-100">
                      {featuredCat}
                    </Badge>
                  ) : null}

                  <h2 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
                    {featured?.title || "—"}
                  </h2>

                  <p className="mt-4 text-slate-600 leading-relaxed text-base sm:text-lg">
                    {featured?.excerpt || ""}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-2">
                      <User className="h-4 w-4 text-slate-500" />
                      {featuredAuthor}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-500" />
                      {featuredDate}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-500" />
                      {featuredRt}
                    </span>
                  </div>

                  <div className="mt-8 flex flex-col sm:flex-row gap-3">
                    <Button className="shadow-sm" onClick={() => onOpen(featured?.slug?.current)}>
                      {effectiveLang === "en" ? "Read More" : "Devamını Oku"}{" "}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>

                    {isFiltering ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="bg-white border-slate-200 text-slate-900 hover:bg-slate-50"
                        onClick={() => {
                          setActiveCategoryId("all");
                          setQuery("");
                        }}
                      >
                        {effectiveLang === "en" ? "Clear filters" : "Filtreleri temizle"}
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </div>
            </Card>

            {loading ? (
              <div className="mt-6 text-sm text-slate-500">
                {effectiveLang === "en" ? "Loading posts..." : "Yazılar yükleniyor..."}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* CATEGORIES (compact) */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                <span className="font-semibold text-slate-900">{filtered.length}</span>{" "}
                {effectiveLang === "en" ? "posts" : "yazı"}
              </div>

              {categories.length > 8 ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 bg-white border-slate-200 text-slate-900 hover:bg-slate-50"
                  onClick={() => setCatsExpanded((s) => !s)}
                >
                  {catsExpanded
                    ? effectiveLang === "en"
                      ? "Less"
                      : "Daha az"
                    : effectiveLang === "en"
                    ? "More"
                    : "Daha fazla"}
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {visibleCategories.map((c) => {
                const active = c.id === activeCategoryId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCategoryId(c.id)}
                    className={[
                      "h-9 px-4 rounded-full text-sm font-medium whitespace-nowrap",
                      "border transition",
                      active
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50",
                      "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30",
                    ].join(" ")}
                  >
                    {c.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* GRID */}
      <section className="py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {err ? (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {err}
            </div>
          ) : null}

          {/* Empty states */}
          {!loading && !hasAnyPost ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <div className="text-xl font-semibold text-slate-900">
                {effectiveLang === "en" ? "No posts yet." : "Henüz yazı yok."}
              </div>
              <div className="mt-2 text-slate-600">
                {effectiveLang === "en"
                  ? "Publish your first post in Sanity to populate this page."
                  : "Sanity’den yeni bir yazı yayınladığında burası otomatik dolar."}
              </div>
            </div>
          ) : !loading && hasAnyPost && filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <div className="text-xl font-semibold text-slate-900">
                {effectiveLang === "en" ? "No results." : "Sonuç bulunamadı."}
              </div>
              <div className="mt-2 text-slate-600">
                {effectiveLang === "en"
                  ? "Try clearing the search or selecting a different category."
                  : "Aramayı temizleyip farklı bir kategori seçmeyi deneyin."}
              </div>

              {/* ✅ İSTEDİĞİN GİBİ: tek buton, “Sıfırla” yok */}
              <div className="mt-6 flex items-center justify-center">
                <Button
                  type="button"
                  className="shadow-sm"
                  onClick={() => setQuery("")}
                  disabled={!query.trim()}
                >
                  {effectiveLang === "en" ? "Clear search" : "Aramayı temizle"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((post) => (
                <PostCard key={post._id} post={post} lang={effectiveLang} onOpen={onOpen} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
