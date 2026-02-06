"use client";

import { useEffect } from "react";

type HtmlLangSetterProps = {
  language: string;
};

export function HtmlLangSetter({ language }: HtmlLangSetterProps) {
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
      document.documentElement.dir =
        language === "ar" || language === "pes" ? "rtl" : "ltr";
    }
  }, [language]);

  return null;
}
