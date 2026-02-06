"use client";

import { createInstance, type Resource } from "i18next";
import { I18nextProvider } from "react-i18next";
import { initReactI18next } from "react-i18next";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { defaultLanguage } from "@shared/i18n-config";

type I18nProviderProps = {
  language: string;
  resources: Resource;
  children: ReactNode;
};

export function I18nProvider({
  language,
  resources,
  children,
}: I18nProviderProps) {
  const i18n = useMemo(() => {
    const instance = createInstance();
    instance.use(initReactI18next).init({
      lng: language,
      fallbackLng: defaultLanguage,
      resources,
      defaultNS: "common",
      interpolation: { escapeValue: false },
      initImmediate: false,
    });
    return instance;
  }, [language, resources]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
