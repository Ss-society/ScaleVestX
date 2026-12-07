export const BLOG_LIST_QUERY = `
*[_type=="post" && defined(publishedAt) && language==$lang] | order(isFeatured desc, publishedAt desc)[0...$limit]{
  _id,
  title,
  "slug": slug.current,
  excerpt,
  "category": category->title,
  "author": author->name,
  publishedAt,
  readingMinutes,
  isFeatured,
  isEditorPick,
  coverImage
}
`;
