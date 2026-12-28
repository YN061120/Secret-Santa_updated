"use client";
import { useEffect, useState } from "react";
export type Lang = "ar" | "en";
function apply(l: Lang) {
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  try { localStorage.setItem("lang", l); } catch {}
  dispatchEvent(new Event("lang"));
}
export function useLang() {
  const [lang, set] = useState<Lang>("ar");
  useEffect(() => {
    const read = () => set(document.documentElement.lang === "en" ? "en" : "ar");
    addEventListener("lang", read);
    try { if (localStorage.getItem("lang") === "en") apply("en"); } catch {}
    read();
    return () => removeEventListener("lang", read);
  }, []);
  return [lang, apply] as const;
}
