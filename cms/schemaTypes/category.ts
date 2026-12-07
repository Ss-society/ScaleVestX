// cms/schemaTypes/category.ts
import { defineType, defineField } from "sanity";

export default defineType({
  name: "category",
  title: "Category",
  type: "document",
  fields: [
    defineField({
      name: "title_tr",
      title: "Title (TR)",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "title_en",
      title: "Title (EN)",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: {
        // genelde EN slug daha iyi olur
        source: "title_en",
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: "order",
      title: "Order",
      type: "number",
      initialValue: 0,
      validation: (Rule) => Rule.min(0).integer(),
    }),
  ],

  preview: {
    select: {
      tr: "title_tr",
      en: "title_en",
    },
    prepare({ tr, en }: any) {
      return {
        title: tr || "(no TR title)",
        subtitle: en ? `EN: ${en}` : "EN missing",
      };
    },
  },

  orderings: [
    { title: "Order", name: "orderAsc", by: [{ field: "order", direction: "asc" }] },
    { title: "TR A→Z", name: "trAsc", by: [{ field: "title_tr", direction: "asc" }] },
    { title: "EN A→Z", name: "enAsc", by: [{ field: "title_en", direction: "asc" }] },
  ],
});
