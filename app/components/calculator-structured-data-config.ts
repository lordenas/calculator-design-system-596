export type FaqItem = {
  question: string;
  answer: string;
};

export type HowToStepItem = {
  name: string;
  text: string;
};

export type HowToConfig = {
  name?: string;
  description?: string;
  steps: HowToStepItem[];
  totalTime?: string;
  supplies?: string[];
  tools?: string[];
};

export type CalculatorStructuredDataOverrides = {
  faqItems?: FaqItem[];
  howTo?: HowToConfig;
  includeFaq?: boolean;
  includeHowTo?: boolean;
};

const calculatorStructuredDataConfig: Record<
  string,
  CalculatorStructuredDataOverrides
> = {
  "property-deduction:ru": {
    faqItems: [
      {
        question: "Сколько можно вернуть по имущественному вычету за квартиру?",
        answer:
          "Максимальный возврат НДФЛ составляет до 260 000 ₽: это 13% от лимита 2 000 000 ₽ по расходам на покупку жилья.",
      },
      {
        question: "Как рассчитывается сумма возврата НДФЛ?",
        answer:
          "Сначала берётся база вычета: min(стоимость квартиры, 2 000 000 ₽). Затем рассчитывается лимит возврата: база × 13%. Фактически вернуть можно не больше НДФЛ, уплаченного за соответствующие годы.",
      },
      {
        question:
          "Если НДФЛ за год меньше доступного вычета, что происходит с остатком?",
        answer:
          "Неиспользованный остаток имущественного вычета переносится на следующие годы, пока не будет полностью выбран.",
      },
      {
        question:
          "Можно ли получить имущественный вычет, если он уже использовался ранее?",
        answer:
          "Это зависит от периода первой покупки. Если вычет применялся после 2014 года и лимит не исчерпан, остаток может быть использован. Для покупок до 2014 года перенос обычно не применяется.",
      },
    ],
    howTo: {
      name: "Как рассчитать имущественный вычет при покупке квартиры",
      description:
        "Пошаговый онлайн-расчёт возврата НДФЛ за квартиру с учётом лимита 2 млн ₽ и дохода по годам.",
      totalTime: "PT3M",
      steps: [
        {
          name: "Введите стоимость квартиры",
          text: "Укажите цену покупки недвижимости в рублях.",
        },
        {
          name: "Выберите год покупки",
          text: "От года покупки зависит перечень лет для учёта дохода и возврата НДФЛ.",
        },
        {
          name: "Отметьте использование вычета ранее",
          text: "Если вы уже получали имущественный вычет, укажите период и сумму возврата.",
        },
        {
          name: "Заполните доходы по годам",
          text: "Введите официальный доход, с которого удерживался НДФЛ.",
        },
        {
          name: "Получите результат",
          text: "Калькулятор покажет сумму к возврату сейчас и остаток на будущие годы.",
        },
      ],
      supplies: [
        "Данные о стоимости недвижимости",
        "Сведения о доходах и уплаченном НДФЛ",
      ],
    },
  },
  "property-deduction:en": {
    faqItems: [
      {
        question:
          "How much can I claim with the property tax deduction in Russia?",
        answer:
          "The maximum personal income tax refund is up to 260,000 RUB, which is 13% of the 2,000,000 RUB deduction base for home purchase costs.",
      },
      {
        question: "How is the refund amount calculated?",
        answer:
          "First, the deduction base is determined as min(property price, 2,000,000 RUB). Then the refund cap is base × 13%. The actual refund is limited by the PIT paid for the relevant years.",
      },
      {
        question:
          "What if my paid PIT is lower than the available deduction amount?",
        answer:
          "The unused part of the property deduction carries forward to future years until fully claimed.",
      },
      {
        question:
          "Can I still claim if I used a property deduction before?",
        answer:
          "It depends on when the previous deduction was used. If it was after 2014 and your limit was not fully exhausted, the remaining amount may still be available.",
      },
    ],
    howTo: {
      name: "How to calculate a property tax deduction for home purchase",
      description:
        "Step-by-step online estimate of your PIT refund for property purchase with the 2,000,000 RUB base cap and yearly income limits.",
      totalTime: "PT3M",
      steps: [
        {
          name: "Enter the property price",
          text: "Provide the home purchase price in RUB.",
        },
        {
          name: "Select the purchase year",
          text: "The purchase year determines which years are considered for PIT refund calculations.",
        },
        {
          name: "Specify previous deduction usage",
          text: "If you claimed property deduction before, select the period and provide the refunded amount.",
        },
        {
          name: "Fill in yearly income values",
          text: "Enter your official taxable income for the available years.",
        },
        {
          name: "Review the result",
          text: "The calculator shows the amount available now and the remaining balance for future years.",
        },
      ],
      supplies: [
        "Property purchase details",
        "Income and paid PIT information",
      ],
    },
  },
};

export function getCalculatorStructuredDataOverrides(
  calculatorId?: string,
  lang?: string,
): CalculatorStructuredDataOverrides | null {
  if (!calculatorId) return null;
  if (lang) {
    const localizedConfig = calculatorStructuredDataConfig[`${calculatorId}:${lang}`];
    if (localizedConfig) return localizedConfig;
  }
  return calculatorStructuredDataConfig[calculatorId] ?? null;
}
