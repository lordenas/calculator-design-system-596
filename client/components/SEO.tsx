"use client";

import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  keywords?: string[];
  url?: string;
  image?: string;
  type?: "website" | "article";
  author?: string;
  publishDate?: string;
  modifiedDate?: string;
}

export function SEO({
  title,
  description,
  keywords = [],
  url = typeof window !== "undefined" ? window.location.href : "",
  image = "https://calcify.example.com/og-image.jpg",
  type = "website",
  author,
  publishDate,
  modifiedDate,
}: SEOProps) {
  useEffect(() => {
    // Set title
    document.title = title;

    // Set meta description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement("meta");
      metaDescription.setAttribute("name", "description");
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute("content", description);

    // Set keywords
    if (keywords.length > 0) {
      let metaKeywords = document.querySelector('meta[name="keywords"]');
      if (!metaKeywords) {
        metaKeywords = document.createElement("meta");
        metaKeywords.setAttribute("name", "keywords");
        document.head.appendChild(metaKeywords);
      }
      metaKeywords.setAttribute("content", keywords.join(", "));
    }

    // Set canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", url);

    // Open Graph tags
    const ogTags = [
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
      { property: "og:type", content: type },
    ];

    if (author) {
      ogTags.push({ property: "og:author", content: author });
    }

    ogTags.forEach(({ property, content }) => {
      let meta = document.querySelector(`meta[property="${property}"]`);
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("property", property);
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", content);
    });

    // Twitter Card tags
    const twitterTags = [
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ];

    twitterTags.forEach(({ name, content }) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", name);
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", content);
    });

    // Article metadata
    if (publishDate) {
      let meta = document.querySelector(
        'meta[property="article:published_time"]',
      );
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("property", "article:published_time");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", publishDate);
    }

    if (modifiedDate) {
      let meta = document.querySelector(
        'meta[property="article:modified_time"]',
      );
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("property", "article:modified_time");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", modifiedDate);
    }
  }, [
    title,
    description,
    keywords,
    url,
    image,
    type,
    author,
    publishDate,
    modifiedDate,
  ]);

  return null;
}

interface StructuredDataProps {
  data: Record<string, any>;
}

export function StructuredData({ data }: StructuredDataProps) {
  useEffect(() => {
    // Remove old structured data
    const oldScript = document.querySelector(
      'script[type="application/ld+json"]',
    );
    if (oldScript) {
      oldScript.remove();
    }

    // Create new structured data script
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [data]);

  return null;
}

interface CalculatorSEOProps {
  calculatorName: string;
  calculatorDescription: string;
  relatedSearches?: string[];
}

export function CalculatorSEO({
  calculatorName,
  calculatorDescription,
  relatedSearches = [],
}: CalculatorSEOProps) {
  const title = `${calculatorName} | Calcify - Free Online Calculator`;
  const description = `${calculatorDescription} Use our free online ${calculatorName.toLowerCase()} to calculate accurate results instantly.`;
  const keywords = [
    calculatorName,
    `${calculatorName} calculator`,
    `free ${calculatorName.toLowerCase()}`,
    "financial calculator",
    "online calculator",
    ...relatedSearches,
  ];

  const baseUrl =
    typeof window !== "undefined"
      ? `${window.location.protocol}//${window.location.host}`
      : "";
  const currentUrl =
    typeof window !== "undefined" ? window.location.href : baseUrl;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${calculatorName} - Calcify`,
    description: description,
    url: currentUrl,
    applicationCategory: "FinanceApplication",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    creator: {
      "@type": "Organization",
      name: "Calcify",
      url: baseUrl,
    },
  };

  return (
    <>
      <SEO
        title={title}
        description={description}
        keywords={keywords}
        url={currentUrl}
        type="website"
      />
      <StructuredData data={structuredData} />
    </>
  );
}
