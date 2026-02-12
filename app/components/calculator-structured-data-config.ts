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
        question: "Can I still claim if I used a property deduction before?",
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
  "property-sale-tax:ru": {
    faqItems: [
      {
        question: "Когда не нужно платить налог с продажи квартиры?",
        answer:
          "Если срок владения недвижимостью не менее минимального (3 или 5 лет в зависимости от способа приобретения и того, единственное ли это жильё), декларацию подавать и налог платить не нужно.",
      },
      {
        question: "Какой вычет можно применить при продаже квартиры?",
        answer:
          "Можно использовать фиксированный вычет 1 000 000 ₽ или вычесть фактические расходы на покупку этой квартиры. Вычет уменьшает налогооблагаемый доход.",
      },
      {
        question: "Как учитывается кадастровая стоимость?",
        answer:
          "Если цена по договору ниже, чем кадастровая стоимость × понижающий коэффициент, для расчёта налога берётся кадастровая стоимость × коэффициент. С 2025 года коэффициент устанавливают регионы.",
      },
      {
        question: "Какая ставка НДФЛ с продажи квартиры с 2025 года?",
        answer:
          "С 2025 года действует прогрессия: 13% с дохода до 2,4 млн ₽ и 15% с суммы, превышающей 2,4 млн ₽.",
      },
    ],
    howTo: {
      name: "Как рассчитать налог с продажи квартиры",
      description:
        "Онлайн-расчёт НДФЛ с продажи квартиры с учётом срока владения, вычета 1 млн ₽ или расходов на покупку и кадастровой стоимости.",
      totalTime: "PT3M",
      steps: [
        {
          name: "Укажите дату и способ приобретения",
          text: "Выберите, когда возникло право собственности и как квартира была получена (покупка, наследство, дарение и т.д.).",
        },
        {
          name: "Отметьте единственное жильё",
          text: "Если это единственное жильё, минимальный срок владения может быть 3 года.",
        },
        {
          name: "Введите срок владения и суммы",
          text: "Укажите полных лет владения, цену продажи, кадастровую стоимость и понижающий коэффициент.",
        },
        {
          name: "Выберите вычет",
          text: "Укажите вычет 1 000 000 ₽ или фактические расходы на покупку.",
        },
        {
          name: "Получите результат",
          text: "Калькулятор покажет налогооблагаемую базу, сумму налога и пояснение.",
        },
      ],
      supplies: [
        "Данные о продаже и кадастровой стоимости",
        "Сведения о способе и дате приобретения",
      ],
    },
  },
  "loan-interest:ru": {
    faqItems: [
      {
        question: "Как начисляются проценты по договору займа?",
        answer:
          "По ст. 809 ГК РФ проценты начисляются со дня, следующего за днём предоставления займа, по дату его возврата включительно. Формула: P = S × (D / 365) × (R / 100), где S — сумма долга, D — дни, R — годовая ставка в %.",
      },
      {
        question: "Как учитывается досрочная выплата?",
        answer:
          "По умолчанию выплата сначала погашает начисленные проценты, остаток — основной долг. Можно выбрать порядок «погашается только долг».",
      },
      {
        question: "Можно ли менять ставку в течение срока займа?",
        answer:
          "Да. Калькулятор позволяет задать несколько дат изменения ставки и новый процент с каждой даты.",
      },
    ],
    howTo: {
      name: "Как рассчитать проценты по займу",
      description:
        "Онлайн-расчёт процентов по договору займа с учётом смены ставки, досрочных выплат и увеличения долга (ст. 809 ГК РФ).",
      totalTime: "PT2M",
      steps: [
        {
          name: "Введите сумму и даты",
          text: "Укажите сумму займа, дату выдачи и дату возврата.",
        },
        {
          name: "Укажите ставку и изменения",
          text: "Задайте годовую ставку и при необходимости добавьте изменения ставки по датам.",
        },
        {
          name: "Добавьте выплаты и увеличение долга",
          text: "При наличии укажите досрочные выплаты и увеличение суммы займа.",
        },
        {
          name: "Получите результат",
          text: "Калькулятор покажет сумму процентов, итого долг + проценты и таблицу по периодам.",
        },
      ],
      supplies: ["Сумма займа", "Даты выдачи и возврата", "Ставка и события"],
    },
  },
  "gk395:ru": {
    faqItems: [
      {
        question: "Что такое проценты по статье 395 ГК РФ?",
        answer:
          "Это проценты за пользование чужими денежными средствами (например, при просрочке оплаты по договору). Они начисляются по ключевой ставке ЦБ РФ со дня, следующего за надлежащим днём уплаты, по день фактической уплаты, если договором или законом не установлено иное.",
      },
      {
        question: "Как учитывается ключевая ставка?",
        answer:
          "Ключевая ставка берётся на каждый день периода начисления. При её изменении в течение периода расчёт выполняется по частям: для каждого отрезка со своей ставкой отдельно, затем результаты суммируются.",
      },
      {
        question: "Можно ли не начислять проценты за часть периода?",
        answer:
          "Да. В калькуляторе можно указать исключаемые периоды (даты «с» и «по»), в которые проценты не начисляются — например, по соглашению сторон, решению суда или закону.",
      },
      {
        question: "Как учитываются частичные оплаты?",
        answer:
          "Частичная оплата уменьшает сумму долга начиная с указанной даты. Проценты за последующие дни считаются уже с уменьшенного остатка.",
      },
      {
        question: "Учитывается ли НДС в сумме долга?",
        answer:
          "Сумму долга в калькулятор вводите в том виде, в каком она фигурирует в вашем договоре или требовании (включая или не включая НДС — по вашим правилам). Калькулятор считает проценты от введённой суммы.",
      },
    ],
    howTo: {
      name: "Как рассчитать проценты по статье 395 ГК РФ",
      description:
        "Онлайн-расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ с учётом исключаемых периодов, частичных оплат и увеличения долга.",
      totalTime: "PT3M",
      steps: [
        {
          name: "Введите сумму и период",
          text: "Укажите сумму долга в рублях, дату начала и дату окончания периода начисления.",
        },
        {
          name: "Добавьте исключаемые периоды",
          text: "При необходимости укажите периоды, когда проценты не начисляются (по соглашению или решению суда).",
        },
        {
          name: "Укажите частичные оплаты и увеличение долга",
          text: "Введите даты и суммы частичных оплат и увеличения долга — калькулятор пересчитает баланс по периодам.",
        },
        {
          name: "Получите результат",
          text: "Итоговая сумма процентов и таблица по периодам появятся автоматически. Можно сохранить в PDF или Excel.",
        },
      ],
      supplies: ["Сумма долга", "Даты периода", "Ключевая ставка ЦБ РФ"],
    },
  },
};

export function getCalculatorStructuredDataOverrides(
  calculatorId?: string,
  lang?: string,
): CalculatorStructuredDataOverrides | null {
  if (!calculatorId) return null;
  if (lang) {
    const localizedConfig =
      calculatorStructuredDataConfig[`${calculatorId}:${lang}`];
    if (localizedConfig) return localizedConfig;
  }
  return calculatorStructuredDataConfig[calculatorId] ?? null;
}
