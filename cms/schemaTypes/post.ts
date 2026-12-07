// cms/schemaTypes/post.ts
import { defineType, defineField } from "sanity";

const LANG = [
  { title: "TR", value: "tr" },
  { title: "EN", value: "en" },
] as const;

export default defineType({
  name: "post",
  title: "Post",
  type: "document",
  fields: [
    defineField({
      name: "language",
      title: "Language",
      type: "string",
      options: { list: LANG as any, layout: "radio" },
      initialValue: "tr",
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "excerpt",
      title: "Excerpt",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.max(260).warning("Özet 260 karakteri geçmesin."),
    }),

    defineField({
      name: "category",
      title: "Category",
      type: "reference",
      to: [{ type: "category" }],
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "tags",
      title: "Tags",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
    }),

    defineField({
      name: "author",
      title: "Author",
      type: "reference",
      to: [{ type: "author" }],
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "coverImage",
      title: "Cover Image",
      type: "image",
      options: { hotspot: true },
    }),

    defineField({
      name: "readingMinutes",
      title: "Reading Time (minutes)",
      type: "number",
      validation: (Rule) =>
        Rule.min(1).max(60).warning("Genelde 3-15 dk arası ideal."),
    }),

    // Blog sayfasındaki “Öne Çıkan”
    defineField({
      name: "isFeatured",
      title: "Featured (Öne Çıkan)",
      type: "boolean",
      initialValue: false,
    }),

    // “Editör Seçkisi” etiketi
    defineField({
      name: "isEditorPick",
      title: "Editor Pick (Editör Seçkisi)",
      type: "boolean",
      initialValue: false,
    }),

    defineField({
      name: "publishedAt",
      title: "Published At",
      type: "datetime",
      validation: (Rule) => Rule.required(),
      initialValue: () => new Date().toISOString(),
    }),

    defineField({
      name: "body",
      title: "Body",
      type: "array",
      of: [{ type: "block" }],
      validation: (Rule) => Rule.required(),
    }),

    // SEO (minimum ama güçlü)
    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      fields: [
        defineField({
          name: "metaTitle",
          title: "Meta Title",
          type: "string",
          validation: (Rule) =>
            Rule.max(60).warning("60 karakteri geçmesin."),
        }),
        defineField({
          name: "metaDescription",
          title: "Meta Description",
          type: "text",
          rows: 2,
          validation: (Rule) =>
            Rule.max(160).warning("160 karakteri geçmesin."),
        }),
        defineField({
          name: "ogImage",
          title: "OG Image",
          type: "image",
          options: { hotspot: true },
        }),
      ],
    }),
  ],

  preview: {
    select: {
      title: "title",
      media: "coverImage",
      lang: "language",
      publishedAt: "publishedAt",
      isFeatured: "isFeatured",
      isEditorPick: "isEditorPick",
    },
    prepare({ title, media, lang, publishedAt, isFeatured, isEditorPick }: any) {
      const badges = [
        lang?.toUpperCase(),
        isFeatured ? "FEATURED" : null,
        isEditorPick ? "PICK" : null,
      ].filter(Boolean);
      const date = publishedAt ? new Date(publishedAt).toISOString().slice(0, 10) : "";
      return {
        title: title || "(untitled)",
        subtitle: `${badges.join(" • ")}${date ? " • " + date : ""}`,
        media,
      };
    },
  },

  orderings: [
    { title: "Newest", name: "newest", by: [{ field: "publishedAt", direction: "desc" }] },
    { title: "Featured first", name: "featuredFirst", by: [
      { field: "isFeatured", direction: "desc" },
      { field: "publishedAt", direction: "desc" },
    ]},
  ],
});
