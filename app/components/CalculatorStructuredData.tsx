import { StructuredData } from "./StructuredData";
import {
  getCalculatorStructuredDataOverrides,
  type FaqItem,
  type HowToConfig,
} from "./calculator-structured-data-config";

export type BreadcrumbItem = { name: string; url?: string };

type CalculatorStructuredDataProps = {
  calculatorId?: string;
  lang: string;
  name: string;
  description: string;
  url: string;
  /** Optional breadcrumb trail for BreadcrumbList schema. Last item may omit url (current page). */
  breadcrumbItems?: BreadcrumbItem[];
  faqItems?: FaqItem[];
  howTo?: HowToConfig;
  includeFaq?: boolean;
  includeHowTo?: boolean;
  includeBreadcrumbList?: boolean;
};

function buildDefaultFaq(name: string, lang: string): FaqItem[] {
  if (lang === "ru") {
    return [
      {
        question: `Что считает ${name}?`,
        answer:
          "Калькулятор выполняет онлайн-расчёт по введённым параметрам и показывает итоговые суммы, чтобы упростить проверку и планирование.",
      },
      {
        question: "Какие данные нужно ввести для расчёта?",
        answer:
          "Обычно достаточно заполнить ключевые входные параметры формы. Чем точнее исходные данные, тем точнее результат.",
      },
      {
        question: "Можно ли использовать результат для проверки вручную?",
        answer:
          "Да, полученный результат подходит как ориентир для самостоятельной проверки и сравнения с другими расчётами.",
      },
    ];
  }

  return [
    {
      question: `What does ${name} calculate?`,
      answer:
        "This calculator runs an online estimate from your input values and returns key totals for quick planning and verification.",
    },
    {
      question: "Which inputs are required for a calculation?",
      answer:
        "You usually need to provide the key parameters shown in the form. More accurate input data leads to more accurate results.",
    },
    {
      question: "Can I use the result for a manual cross-check?",
      answer:
        "Yes. The output can be used as a reference for manual validation and comparison with other methods.",
    },
  ];
}

function buildDefaultHowTo(
  name: string,
  description: string,
  lang: string,
): HowToConfig {
  if (lang === "ru") {
    return {
      name: `Как пользоваться: ${name}`,
      description,
      totalTime: "PT2M",
      steps: [
        {
          name: "Заполните исходные параметры",
          text: "Введите значения в поля формы калькулятора.",
        },
        {
          name: "Проверьте условия расчёта",
          text: "Уточните выбранные параметры и период, если он используется.",
        },
        {
          name: "Получите результат",
          text: "Нажмите кнопку расчёта и изучите итоговые значения.",
        },
        {
          name: "Сохраните результат",
          text: "При необходимости распечатайте или экспортируйте результат.",
        },
      ],
      supplies: ["Исходные данные для расчёта"],
      tools: [name],
    };
  }

  return {
    name: `How to use ${name}`,
    description,
    totalTime: "PT2M",
    steps: [
      {
        name: "Enter input values",
        text: "Fill in the form fields with your initial data.",
      },
      {
        name: "Review calculation options",
        text: "Confirm selected options and period settings, if applicable.",
      },
      {
        name: "Run the calculation",
        text: "Start the calculation and review the resulting totals.",
      },
      {
        name: "Save the output",
        text: "Print or export the result if you need to keep it.",
      },
    ],
    supplies: ["Input values for calculation"],
    tools: [name],
  };
}

function buildDefaultBreadcrumbs(url: string, pageName: string): BreadcrumbItem[] {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/$/, "").split("/").filter(Boolean);
    if (path.length >= 2) {
      const basePath = path.slice(0, -1).join("/");
      const homeUrl = `${u.origin}/${basePath}`;
      return [
        { name: "Home", url: homeUrl },
        { name: pageName, url },
      ];
    }
  } catch {
    // ignore
  }
  return [{ name: pageName, url }];
}

export function CalculatorStructuredData({
  calculatorId,
  lang,
  name,
  description,
  url,
  breadcrumbItems,
  faqItems,
  howTo,
  includeFaq = true,
  includeHowTo = true,
  includeBreadcrumbList = true,
}: CalculatorStructuredDataProps) {
  const preset = getCalculatorStructuredDataOverrides(calculatorId, lang);
  const items = breadcrumbItems ?? buildDefaultBreadcrumbs(url, name);
  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url && { item: item.url }),
    })),
  };

  const webApplicationData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url,
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
  };

  const effectiveFaqItems =
    faqItems ?? preset?.faqItems ?? buildDefaultFaq(name, lang);
  const faqData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: effectiveFaqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const defaultHowTo = buildDefaultHowTo(name, description, lang);
  const effectiveHowTo = howTo ?? preset?.howTo ?? defaultHowTo;
  const shouldRenderFaq = includeFaq && preset?.includeFaq !== false;
  const shouldRenderHowTo = includeHowTo && preset?.includeHowTo !== false;
  const howToData = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: effectiveHowTo.name ?? defaultHowTo.name,
    description: effectiveHowTo.description ?? defaultHowTo.description,
    step: effectiveHowTo.steps.map((step) => ({
      "@type": "HowToStep",
      name: step.name,
      text: step.text,
    })),
    totalTime: effectiveHowTo.totalTime ?? defaultHowTo.totalTime,
    supply: (effectiveHowTo.supplies ?? defaultHowTo.supplies ?? []).map(
      (supply) => ({
        "@type": "HowToSupply",
        name: supply,
      }),
    ),
    tool: (effectiveHowTo.tools ?? defaultHowTo.tools ?? []).map((tool) => ({
      "@type": "HowToTool",
      name: tool,
    })),
    mainEntityOfPage: url,
  };

  return (
    <>
      <StructuredData data={webApplicationData} />
      {includeBreadcrumbList && <StructuredData data={breadcrumbData} />}
      {shouldRenderFaq && <StructuredData data={faqData} />}
      {shouldRenderHowTo && <StructuredData data={howToData} />}
    </>
  );
}
