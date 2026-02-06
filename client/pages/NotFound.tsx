"use client";

import { useParams, usePathname } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { useTranslation } from "react-i18next";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

const NotFound = () => {
  const pathname = usePathname();
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      pathname,
    );
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main
        id="main-content"
        className="flex-grow flex items-center justify-center px-4 md:px-6 py-12"
      >
        <div className="text-center max-w-md">
          <h2 className="sr-only">404</h2>
          <div className="mb-8">
            <p
              aria-hidden="true"
              className="text-6xl md:text-7xl font-bold text-primary mb-2"
            >
              404
            </p>
            <div className="h-1 w-16 bg-accent mx-auto rounded-full"></div>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
            {t("notFound.title")}
          </h1>
          <p className="text-muted-foreground mb-8">
            {t("notFound.description")}
          </p>
          <Link
            href={`/${currentLanguage}/${currentCountry}`}
            className="inline-flex items-center justify-center px-6 py-3 bg-accent hover:bg-accent/90 text-accent-foreground font-medium rounded-lg transition-colors"
          >
            {t("notFound.backHome")}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
