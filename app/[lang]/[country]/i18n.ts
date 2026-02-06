import { createInstance, type Resource } from "i18next";
import fs from "node:fs/promises";
import path from "node:path";
import { i18nNamespaces, type I18nNamespace } from "@shared/i18n-config";

const localesPath = path.join(process.cwd(), "public", "locales");

const loadResource = async (language: string, namespace: I18nNamespace) => {
  const filePath = path.join(localesPath, language, `${namespace}.json`);
  const file = await fs.readFile(filePath, "utf-8");
  return JSON.parse(file) as Record<string, unknown>;
};

export const getI18nResources = async (
  language: string,
  namespaces: I18nNamespace[] = [...i18nNamespaces],
) => {
  const resources: Resource = {
    [language]: {},
  };

  for (const namespace of namespaces) {
    resources[language] ??= {};
    resources[language]![namespace] = await loadResource(language, namespace);
  }

  return resources;
};

export const getServerTranslation = async (
  language: string,
  namespaces: I18nNamespace[] = [...i18nNamespaces],
) => {
  const resources = await getI18nResources(language, namespaces);
  const i18nInstance = createInstance();

  await i18nInstance.init({
    lng: language,
    fallbackLng: "en",
    resources,
    ns: namespaces,
    defaultNS: "common",
    interpolation: { escapeValue: false },
    initImmediate: false,
  });

  return { t: i18nInstance.t.bind(i18nInstance), resources };
};
