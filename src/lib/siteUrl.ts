export function getSiteUrl() {
  // Vite: PROD ortamı
  if (import.meta.env.PROD) return "https://scalevestx.com";
  // Local dev
  return "http://localhost:5173";
}
