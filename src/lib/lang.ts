export type Lang = "tr" | "en";
const KEY = "svx_lang";

export function getLang(): Lang {
  const saved = localStorage.getItem(KEY);
  if (saved === "tr" || saved === "en") return saved;

  const nav = (navigator.language || "tr").toLowerCase();
  return nav.startsWith("tr") ? "tr" : "en";
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
}
