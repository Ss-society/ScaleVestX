import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en/common.json";
import tr from "./locales/tr/common.json";

const saved = localStorage.getItem("svx_lang");
const initialLng = saved === "en" || saved === "tr" ? saved : (navigator.language?.toLowerCase().startsWith("tr") ? "tr" : "en");

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: en },
      tr: { common: tr },
    },
    lng: initialLng,
    fallbackLng: "en",
    defaultNS: "common",
    ns: ["common"],
    interpolation: { escapeValue: false },
  });

export default i18n;
