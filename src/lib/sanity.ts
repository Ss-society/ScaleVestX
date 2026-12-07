import { createClient } from "@sanity/client";
import imageUrlBuilder from "@sanity/image-url";

export const sanity = createClient({
  projectId: import.meta.env.VITE_SANITY_PROJECT_ID,
  dataset: import.meta.env.VITE_SANITY_DATASET,
  apiVersion: "2024-10-01",
  useCdn: true,
});

const builder = imageUrlBuilder(sanity);
export function urlFor(source: any) {
  return builder.image(source);
}
