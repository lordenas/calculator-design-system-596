export type CategoryIconName =
  | "DollarSign"
  | "Percent"
  | "TrendingUp"
  | "Building2"
  | "Briefcase"
  | "Home"
  | "Car"
  | "Scale";

export type Category = {
  id: string;
  name: string;
  description: string;
  icon?: CategoryIconName;
  color?: string;
  accent?: string;
};

export type PopularCalculator = {
  id: string;
  name: string;
  description: string;
  category: string;
  uses: number;
  path?: string;
};

export const categories: Category[] = [
  {
    id: "finance",
    name: "Finance",
    description: "Loan, mortgage, and investment calculators",
    icon: "DollarSign",
    color: "from-blue-50 to-blue-100",
    accent: "text-blue-600",
  },
  {
    id: "taxes",
    name: "Taxes",
    description: "Tax calculations and deductions",
    icon: "Percent",
    color: "from-purple-50 to-purple-100",
    accent: "text-purple-600",
  },
  {
    id: "salary",
    name: "Salary",
    description: "Salary and income calculations",
    icon: "TrendingUp",
    color: "from-green-50 to-green-100",
    accent: "text-green-600",
  },
  {
    id: "investments",
    name: "Investments",
    description: "Investment and portfolio analysis",
    icon: "Building2",
    color: "from-orange-50 to-orange-100",
    accent: "text-orange-600",
  },
  {
    id: "business",
    name: "Business",
    description: "Business and accounting tools",
    icon: "Briefcase",
    color: "from-red-50 to-red-100",
    accent: "text-red-600",
  },
  {
    id: "home",
    name: "Home & Life",
    description: "Everyday household calculations",
    icon: "Home",
    color: "from-amber-50 to-amber-100",
    accent: "text-amber-600",
  },
  {
    id: "automotive",
    name: "Automotive",
    description: "Vehicle ownership and insurance calculators",
    icon: "Car",
    color: "from-cyan-50 to-cyan-100",
    accent: "text-cyan-700",
  },
  {
    id: "legal",
    name: "Юридические",
    description: "Юридические расчёты: индексация, алименты, прожиточный минимум",
    icon: "Scale",
    color: "from-indigo-50 to-indigo-100",
    accent: "text-indigo-600",
  },
];

export const popularCalculators: PopularCalculator[] = [
  {
    id: "mortgage",
    name: "Mortgage Calculator",
    description: "Calculate monthly payments and amortization schedules",
    category: "Finance",
    uses: 2300000,
  },
  {
    id: "tax-return",
    name: "Tax Return Calculator",
    description: "Estimate your tax return and filing status",
    category: "Taxes",
    uses: 1800000,
  },
  {
    id: "salary",
    name: "Salary Calculator",
    description: "Calculate take-home pay and deductions",
    category: "Salary",
    uses: 1500000,
  },
  {
    id: "investment",
    name: "Investment Calculator",
    description: "Project investment returns over time",
    category: "Investments",
    uses: 1200000,
  },
  {
    id: "compound-interest",
    name: "Compound Interest Calculator",
    description: "Calculate interest earned on savings",
    category: "Finance",
    uses: 980000,
  },
  {
    id: "loan",
    name: "Loan Calculator",
    description: "Calculate loan payments and total interest",
    category: "Finance",
    uses: 850000,
  },
  {
    id: "refinancing",
    name: "Refinancing Calculator",
    description: "Compare current loan with refinancing terms and see savings",
    category: "Finance",
    uses: 500000,
  },
  {
    id: "microloan",
    name: "Payday Loan Calculator",
    description:
      "Calculate microloan interest, overdue penalties, and total repayment",
    category: "Finance",
    uses: 750000,
  },
  {
    id: "inflation",
    name: "Inflation Calculator",
    description: "Calculate inflation and price change over time",
    category: "Finance",
    uses: 900000,
  },
  {
    id: "vat",
    name: "VAT Calculator",
    description: "Calculate VAT, add or exclude tax by country",
    category: "Taxes",
    uses: 800000,
    path: "/vat",
  },
  {
    id: "ndfl",
    name: "Калькулятор НДФЛ",
    description: "Расчёт НДФЛ с учётом прогрессивной шкалы 2025",
    category: "Taxes",
    uses: 500000,
    path: "/ndfl",
  },
  {
    id: "peni",
    name: "Калькулятор пеней",
    description:
      "Расчёт пеней по налогам, ЖКХ и задержке зарплаты по ключевой ставке ЦБ РФ",
    category: "Taxes",
    uses: 400000,
    path: "/peni",
  },
  {
    id: "gk395",
    name: "Калькулятор процентов по статье 395 ГК РФ",
    description:
      "Расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ",
    category: "Taxes",
    uses: 200000,
    path: "/gk395",
  },
];

export type CalculatorMetadata = {
  name: string;
  description: string;
  searches: string[];
  /** Optional path to OG image (e.g. "/og-ndfl.png") for this calculator. */
  ogImagePath?: string;
};

export const calculatorMetadata: Record<string, CalculatorMetadata> = {
  mortgage: {
    name: "Mortgage Calculator",
    description:
      "Calculate mortgage payments, amortization schedules, and interest with our free mortgage calculator.",
    searches: [
      "mortgage calculator",
      "home loan calculator",
      "mortgage payment calculator",
      "mortgage interest calculator",
      "mortgage amortization calculator",
      "house payment calculator",
    ],
  },
  salary: {
    name: "Salary Calculator",
    description:
      "Calculate your take-home pay, taxes, and deductions with our free salary calculator.",
    searches: [
      "salary calculator",
      "take-home pay calculator",
      "paycheck calculator",
      "tax calculator",
      "net salary calculator",
    ],
  },
  loan: {
    name: "Loan Calculator",
    description:
      "Calculate loan payments, total interest, and amortization schedules for any loan.",
    searches: [
      "loan calculator",
      "personal loan calculator",
      "loan payment calculator",
      "loan interest calculator",
    ],
  },
  "tax-return": {
    name: "Tax Return Calculator",
    description:
      "Estimate your tax return and refund amount with our free tax calculator.",
    searches: [
      "tax return calculator",
      "tax refund calculator",
      "tax calculator",
      "income tax calculator",
    ],
  },
  investment: {
    name: "Investment Calculator",
    description:
      "Calculate investment returns, compound interest, and portfolio growth projections.",
    searches: [
      "investment calculator",
      "investment return calculator",
      "compound interest calculator",
      "roi calculator",
    ],
  },
  deposit: {
    name: "Калькулятор вкладов",
    description:
      "Расчёт процентов по вкладу с капитализацией, пополнениями, снятиями и налогом на доход.",
    searches: [
      "калькулятор вкладов",
      "калькулятор депозита",
      "вклад с капитализацией",
      "deposit calculator",
      "savings calculator",
    ],
  },
  "credit-early-repayment": {
    name: "Credit Calculator with Early Repayment",
    description:
      "Calculate loan payments with early repayments, rate changes, and holiday adjustments.",
    searches: [
      "credit calculator with early repayment",
      "loan early repayment calculator",
      "credit schedule calculator",
      "early repayment loan calculator",
    ],
  },
  refinancing: {
    name: "Refinancing Calculator",
    description:
      "Calculate refinancing savings: compare current loan payments and interest with new terms.",
    searches: [
      "refinancing calculator",
      "loan refinancing calculator",
      "mortgage refinancing calculator",
      "refinance calculator",
    ],
  },
  microloan: {
    name: "Microloan Calculator",
    description:
      "Calculate microloan or payday loan interest, overdue penalties, and total amount to repay.",
    searches: [
      "microloan calculator",
      "payday loan calculator",
      "short-term loan calculator",
      "installment loan calculator",
      "personal loan calculator",
    ],
  },
  inflation: {
    name: "Inflation Calculator",
    description:
      "Calculate inflation over a period, price change, and savings depreciation using World Bank data.",
    searches: [
      "inflation calculator",
      "inflation rate calculator",
      "price change calculator",
      "purchasing power calculator",
      "CPI calculator",
    ],
  },
  vat: {
    name: "VAT Calculator",
    description:
      "Calculate VAT or sales tax: add tax to amount or exclude tax from amount. Select country for automatic rate.",
    searches: [
      "VAT calculator",
      "calculator НДС",
      "НДС онлайн",
      "MwSt Rechner",
      "Mehrwertsteuer Berechnen",
      "VAT rates EU calculator",
      "sales tax calculator",
    ],
  },
  ndfl: {
    name: "Калькулятор НДФЛ",
    description:
      "Бесплатный калькулятор НДФЛ по НК РФ: прогрессивная шкала с 2025 года, все виды дохода (зарплата, продажа имущества, аренда, дивиденды, вклады, призы), вычеты, районный коэффициент и северная надбавка. Расчёт до и после налога.",
    searches: [
      "калькулятор НДФЛ",
      "расчёт НДФЛ",
      "подоходный налог калькулятор",
      "НДФЛ онлайн",
      "калькулятор подоходного налога",
      "прогрессивная шкала НДФЛ",
      "калькулятор НДФЛ с вычетом",
      "налог на доходы физических лиц калькулятор",
    ],
  },
  peni: {
    name: "Калькулятор пеней онлайн — расчёт по налогам, ЖКХ и зарплате",
    description:
      "Бесплатный калькулятор пеней: штраф за просрочку налогов и взносов (1/300, 1/150), пени за коммунальные услуги, компенсация за задержку зарплаты (ст. 236 ТК РФ). Ключевая ставка ЦБ РФ, ст. 75 НК РФ. Расчёт по дням с учётом изменения ставки.",
    searches: [
      "калькулятор пеней",
      "расчёт пеней",
      "пени по налогам",
      "пени по налогам калькулятор",
      "пени ЖКХ",
      "калькулятор пеней по налогам",
      "компенсация за задержку зарплаты",
      "ключевая ставка пеней",
      "пени 1/300 ключевой ставки",
      "калькулятор пеней онлайн",
    ],
  },
  "property-deduction": {
    name: "Калькулятор имущественного вычета",
    description:
      "Расчёт налогового вычета при покупке квартиры: лимит 2 млн ₽, возврат НДФЛ до 260 000 ₽. Учёт ранее использованного вычета, дохода по годам и остатка на последующие годы.",
    searches: [
      "калькулятор имущественного вычета",
      "налоговый вычет при покупке квартиры",
      "вычет за квартиру",
      "имущественный вычет калькулятор",
      "возврат НДФЛ за квартиру",
      "как рассчитать имущественный вычет",
      "3-НДФЛ имущественный вычет",
      "вычет при покупке жилья",
      "налоговый вычет 260000",
      "калькулятор вычета за квартиру онлайн",
      "имущественный вычет в 2026 году",
      "декларация 3-ндфл вычет за квартиру",
      "расчет налогового вычета при покупке квартиры",
    ],
  },
  "property-sale-tax": {
    name: "Калькулятор налога с продажи квартиры",
    description:
      "Расчёт НДФЛ с продажи квартиры: срок владения 3 или 5 лет, вычет 1 млн ₽ или расходы на покупку, учёт кадастровой стоимости. Ставки 13% и 15% с 2025 года.",
    searches: [
      "калькулятор налога с продажи квартиры",
      "налог с продажи квартиры",
      "НДФЛ с продажи недвижимости",
      "налог с продажи квартиры калькулятор",
      "калькулятор НДФЛ при продаже квартиры",
      "срок владения 3 года продажа квартиры",
      "налог с продажи квартиры 2025",
      "вычет 1 миллион при продаже квартиры",
    ],
  },
  "loan-interest": {
    name: "Калькулятор процентов по договору займа",
    description:
      "Расчёт процентов по займу (ст. 809 ГК РФ): смена ставки, досрочные выплаты, увеличение долга. Проценты со дня, следующего за выдачей, по дату возврата включительно.",
    searches: [
      "калькулятор процентов по займу",
      "проценты по договору займа",
      "ст. 809 ГК РФ",
      "расчёт процентов по займу",
      "калькулятор процентов по займу онлайн",
      "проценты по займу формула",
    ],
  },
  gk395: {
    name: "Калькулятор процентов по статье 395 ГК РФ",
    description:
      "Расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ: период, исключения, частичные оплаты, увеличение долга.",
    searches: [
      "калькулятор 395 ГК РФ",
      "проценты по 395 ГК",
      "проценты за пользование чужими деньгами",
      "ключевая ставка проценты расчёт",
      "ст 395 ГК РФ калькулятор",
      "проценты по статье 395 ГК РФ",
    ],
  },
  "penalty-contract": {
    name: "Калькулятор неустойки по договору",
    description:
      "Расчёт неустойки по договору: календарные или рабочие дни, ставка в % годовых, % в день или твёрдая сумма, лимит, исключаемые периоды, частичные оплаты и доп. задолженности.",
    searches: [
      "калькулятор неустойки",
      "расчёт неустойки по договору",
      "неустойка по договору калькулятор",
      "калькулятор неустойки по договору онлайн",
      "рабочие дни неустойка",
      "неустойка процент годовых",
    ],
  },
  "penalty-ddu": {
    name: "Калькулятор неустойки по ДДУ",
    description:
      "Расчёт неустойки по договору участия в долевом строительстве (214-ФЗ): физлицо 1/150, юрлицо 1/300 ключевой ставки, моратории, ст. 193 ГК.",
    searches: [
      "калькулятор неустойки по ДДУ",
      "неустойка по ДДУ 214-ФЗ",
      "расчёт неустойки ДДУ",
      "неустойка по долевому строительству калькулятор",
    ],
  },
  "unused-vacation": {
    name: "Калькулятор неиспользуемого отпуска",
    description:
      "Расчёт дней неиспользованного отпуска и компенсации при увольнении по ТК РФ: 28 дней в год, исключаемые периоды, средний дневной заработок.",
    searches: [
      "калькулятор неиспользуемого отпуска",
      "компенсация за неиспользованный отпуск при увольнении",
      "расчёт отпуска при увольнении",
      "дни отпуска калькулятор",
    ],
  },
  otpusknye: {
    name: "Калькулятор отпускных",
    description:
      "Расчёт отпускных по ТК РФ и ПП 922: расчётный период 12 месяцев, исключаемые периоды, средняя или помесячная зарплата, повышения, праздничные дни не оплачиваются.",
    searches: [
      "калькулятор отпускных",
      "расчёт отпускных",
      "отпускные онлайн",
      "средний дневной заработок",
      "отпускные 2026",
    ],
  },
  osago: {
    name: "Калькулятор ОСАГО",
    description:
      "Расчёт стоимости полиса ОСАГО по коэффициентам ЦБ РФ: тип ТС, регион, мощность, стаж и возраст водителей, КБМ, период использования.",
    searches: [
      "калькулятор осаго",
      "рассчитать осаго онлайн",
      "стоимость полиса осаго",
      "калькулятор осаго 2026",
      "осаго коэффициенты кт км квс кбм",
      "цена осаго по параметрам",
    ],
  },
  "transport-tax": {
    name: "Калькулятор транспортного налога",
    description:
      "Расчёт транспортного налога по региону РФ, виду ТС, мощности, периоду владения и повышающему коэффициенту.",
    searches: [
      "калькулятор транспортного налога",
      "расчёт транспортного налога",
      "транспортный налог по регионам",
      "ставка транспортного налога",
      "калькулятор транспортного налога 2026",
    ],
  },
  "rastamozhka-auto": {
    name: "Калькулятор растаможки автомобилей",
    description:
      "Расчёт таможенного сбора, пошлины, утильсбора, акциза и НДС при ввозе автомобиля в РФ.",
    searches: [
      "калькулятор растаможки",
      "растаможка авто",
      "таможенная пошлина на авто",
      "утилизационный сбор",
      "растаможка автомобиля 2026",
    ],
  },
  "auto-loan": {
    name: "Auto Loan Calculator",
    description:
      "Calculate auto loan monthly payment, total interest, overpayment, and repayment schedule with optional residual payment.",
    searches: [
      "auto loan calculator",
      "car loan calculator",
      "auto loan payment",
      "car finance calculator",
      "balloon payment car loan",
    ],
  },
  "fuel-consumption": {
    name: "Калькулятор расхода топлива",
    description:
      "Расчёт расхода топлива за поездку и среднего расхода на 100 км. Два режима: по расходу и расстоянию или по расстоянию и объёму заправки.",
    searches: [
      "калькулятор расхода топлива",
      "расход топлива на 100 км",
      "расход бензина",
      "стоимость поездки по топливу",
      "расход топлива калькулятор",
    ],
  },
  "insurance-tenure": {
    name: "Калькулятор страхового стажа",
    description:
      "Онлайн расчёт страхового стажа по трудовой книжке и дополнительным периодам; процент оплаты больничного 60/80/100%.",
    searches: [
      "калькулятор стажа",
      "страховой стаж",
      "стаж для больничного",
      "стаж по трудовой книжке",
    ],
  },
  "subsistence-minimum": {
    name: "Калькулятор расчёта суммы, кратной прожиточному минимуму в регионе",
    description:
      "Расчёт индексации алиментов по ст. 117 СК РФ: сумма кратная ПМ по региону и кварталу для соответствующей социально-демографической группы.",
    searches: [
      "калькулятор прожиточного минимума",
      "сумма кратная ПМ",
      "индексация алиментов ст. 117 СК РФ",
      "ПМ по региону",
    ],
  },
  "alimony-indexation": {
    name: "Калькулятор расчёта индексации алиментов (ст. 117 СК РФ)",
    description:
      "Расчёт индексации размера алиментов по ст. 117 СК РФ по уровню прожиточного минимума: с 01.12.2011 года, подробная таблица по кварталам.",
    searches: [
      "калькулятор индексации алиментов",
      "индексация алиментов ст. 117 СК РФ",
      "расчёт индексации алиментов по прожиточному минимуму",
    ],
  },
};

export const categoryData: Record<
  string,
  { name: string; description: string }
> = {
  finance: {
    name: "Finance",
    description: "Loan, mortgage, and investment calculators",
  },
  taxes: { name: "Taxes", description: "Tax calculations and deductions" },
  salary: { name: "Salary", description: "Salary and income calculations" },
  investments: {
    name: "Investments",
    description: "Investment and portfolio analysis",
  },
  business: {
    name: "Business",
    description: "Business and accounting tools",
  },
  home: {
    name: "Home & Life",
    description: "Everyday household calculations",
  },
  automotive: {
    name: "Automotive",
    description: "Vehicle ownership and insurance calculators",
  },
  legal: {
    name: "Юридические",
    description: "Юридические расчёты: индексация алиментов, сумма кратная ПМ по ст. 117 СК РФ",
  },
};

export const calculatorsByCategory: Record<
  string,
  {
    id: string;
    name: string;
    description: string;
    uses: number;
    path?: string;
  }[]
> = {
  finance: [
    {
      id: "mortgage",
      name: "Mortgage Calculator",
      description: "Calculate monthly payments and amortization schedules",
      uses: 2300000,
    },
    {
      id: "credit-early-repayment",
      name: "Credit Early Repayment Calculator",
      description: "Plan payments with early repayments and rate changes",
      uses: 620000,
      path: "/credit-early-repayment",
    },
    {
      id: "refinancing",
      name: "Refinancing Calculator",
      description:
        "Compare current loan with refinancing terms and see savings",
      uses: 500000,
      path: "/refinancing",
    },
    {
      id: "microloan",
      name: "Payday Loan Calculator",
      description:
        "Calculate microloan interest, overdue penalties, and total repayment",
      uses: 750000,
      path: "/microloan",
    },
    {
      id: "inflation",
      name: "Inflation Calculator",
      description: "Calculate inflation and price change over time",
      uses: 900000,
      path: "/inflation",
    },
    {
      id: "loan-interest",
      name: "Калькулятор процентов по займу",
      description:
        "Проценты по договору займа (ст. 809 ГК РФ), смена ставки, досрочные выплаты",
      uses: 280000,
      path: "/loan-interest",
    },
    {
      id: "loan",
      name: "Loan Calculator",
      description: "Calculate loan payments and total interest",
      uses: 850000,
    },
    {
      id: "compound-interest",
      name: "Compound Interest Calculator",
      description: "Calculate interest earned on savings",
      uses: 980000,
    },
  ],
  taxes: [
    {
      id: "tax-return",
      name: "Tax Return Calculator",
      description: "Estimate your tax return and filing status",
      uses: 1800000,
    },
    {
      id: "vat",
      name: "VAT Calculator",
      description: "Calculate VAT, add or exclude tax by country",
      uses: 800000,
      path: "/vat",
    },
    {
      id: "ndfl",
      name: "Калькулятор НДФЛ",
      description: "Расчёт НДФЛ с учётом прогрессивной шкалы 2025",
      uses: 500000,
      path: "/ndfl",
    },
    {
      id: "peni",
      name: "Калькулятор пеней",
      description: "Расчёт пеней по налогам, ЖКХ и задержке зарплаты",
      uses: 400000,
      path: "/peni",
    },
    {
      id: "gk395",
      name: "Калькулятор процентов по статье 395 ГК РФ",
      description:
        "Расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ",
      uses: 200000,
      path: "/gk395",
    },
    {
      id: "penalty-contract",
      name: "Калькулятор неустойки по договору",
      description:
        "Расчёт неустойки по договору: календарные/рабочие дни, ставка, лимит, исключения, выплаты",
      uses: 180000,
      path: "/penalty-contract",
    },
    {
      id: "penalty-ddu",
      name: "Калькулятор неустойки по ДДУ",
      description:
        "Расчёт неустойки по ДДУ (214-ФЗ): 1/150 и 1/300 ключевой ставки, моратории, ст. 193 ГК",
      uses: 120000,
      path: "/penalty-ddu",
    },
    {
      id: "property-deduction",
      name: "Калькулятор имущественного вычета",
      description:
        "Налоговый вычет при покупке квартиры, возврат НДФЛ до 260 000 ₽",
      uses: 350000,
      path: "/property-deduction",
    },
    {
      id: "property-sale-tax",
      name: "Калькулятор налога с продажи квартиры",
      description: "НДФЛ с продажи квартиры, срок владения, вычет 1 млн ₽",
      uses: 300000,
      path: "/property-sale-tax",
    },
  ],
  salary: [
    {
      id: "salary",
      name: "Salary Calculator",
      description: "Calculate take-home pay and deductions",
      uses: 1500000,
    },
    {
      id: "otpusknye",
      name: "Калькулятор отпускных",
      description:
        "Расчёт отпускных по ТК РФ и ПП 922: расчётный период, исключаемые периоды, повышения зарплаты",
      uses: 300000,
      path: "/otpusknye",
    },
    {
      id: "unused-vacation",
      name: "Калькулятор неиспользуемого отпуска",
      description:
        "Расчёт неиспользованных дней отпуска и компенсации при увольнении (ТК РФ)",
      uses: 250000,
      path: "/unused-vacation",
    },
    {
      id: "insurance-tenure",
      name: "Калькулятор страхового стажа",
      description:
        "Онлайн расчёт страхового стажа по трудовой книжке; больничный 60/80/100%",
      uses: 200000,
      path: "/insurance-tenure",
    },
  ],
  investments: [
    {
      id: "investment",
      name: "Investment Calculator",
      description: "Project investment returns over time",
      uses: 1200000,
    },
    {
      id: "deposit",
      name: "Калькулятор вкладов",
      description: "Расчёт вклада с капитализацией, пополнениями и снятиями",
      uses: 800000,
      path: "/deposit",
    },
  ],
  business: [
    {
      id: "breakeven",
      name: "Break-Even Calculator",
      description: "Determine when your business will be profitable",
      uses: 450000,
    },
  ],
  home: [
    {
      id: "utility",
      name: "Utility Cost Calculator",
      description: "Estimate monthly utility bills",
      uses: 320000,
    },
  ],
  automotive: [
    {
      id: "osago",
      name: "Калькулятор ОСАГО",
      description: "Расчёт стоимости полиса ОСАГО по коэффициентам ЦБ РФ",
      uses: 220000,
      path: "/osago",
    },
    {
      id: "transport-tax",
      name: "Калькулятор транспортного налога",
      description:
        "Расчёт налога на автомобиль и другие ТС по ставкам регионов РФ",
      uses: 240000,
      path: "/transport-tax",
    },
    {
      id: "rastamozhka-auto",
      name: "Калькулятор растаможки автомобилей",
      description:
        "Таможенный сбор, пошлина, утильсбор, акциз и НДС при ввозе авто в РФ",
      uses: 180000,
      path: "/rastamozhka-auto",
    },
    {
      id: "auto-loan",
      name: "Auto Loan Calculator",
      description:
        "Calculate monthly payment, overpayment, and repayment schedule for car financing",
      uses: 260000,
      path: "/auto-loan",
    },
    {
      id: "fuel-consumption",
      name: "Калькулятор расхода топлива",
      description:
        "Расчёт расхода за поездку и среднего расхода на 100 км по расстоянию и объёму топлива",
      uses: 150000,
      path: "/fuel-consumption",
    },
  ],
  legal: [
    {
      id: "subsistence-minimum",
      name: "Калькулятор расчёта суммы, кратной прожиточному минимуму в регионе",
      description:
        "Расчёт индексации алиментов по ст. 117 СК РФ: сумма кратная ПМ по региону и кварталу",
      uses: 120000,
      path: "/subsistence-minimum",
    },
    {
      id: "alimony-indexation",
      name: "Калькулятор расчёта индексации алиментов (ст. 117 СК РФ)",
      description:
        "Расчёт индексации алиментов по уровню прожиточного минимума с 01.12.2011, подробная таблица по кварталам",
      uses: 100000,
      path: "/alimony-indexation",
    },
  ],
};

const allCountries = [
  "global",
  "ru",
  "us",
  "uk",
  "de",
  "fr",
  "iran",
  "pl",
  "ua",
  "es",
  "kz",
  "br",
  "in",
  "by",
  "uz",
  "eg",
  "ae",
  "sa",
  "qa",
  "nl",
  "se",
];

export const calculatorAvailability: Record<string, string[]> = {
  mortgage: allCountries,
  "tax-return": allCountries,
  salary: allCountries,
  investment: allCountries,
  deposit: allCountries,
  "compound-interest": allCountries,
  loan: allCountries,
  "credit-early-repayment": allCountries,
  refinancing: allCountries,
  microloan: allCountries,
  inflation: allCountries,
  vat: allCountries,
  ndfl: ["ru"],
  peni: ["ru"],
  gk395: ["ru"],
  "penalty-contract": ["ru"],
  "penalty-ddu": ["ru"],
  "unused-vacation": ["ru"],
  "insurance-tenure": ["ru"],
  otpusknye: ["ru"],
  "property-deduction": ["ru"],
  "property-sale-tax": ["ru"],
  "loan-interest": ["ru"],
  breakeven: allCountries,
  utility: allCountries,
  osago: ["ru"],
  "transport-tax": ["ru"],
  "rastamozhka-auto": ["ru"],
  "auto-loan": allCountries,
  "fuel-consumption": allCountries,
  "subsistence-minimum": ["ru"],
  "alimony-indexation": ["ru"],
};

export const isCalculatorAvailable = (id: string, country: string) => {
  const available = calculatorAvailability[id];
  if (!available) {
    return true;
  }

  return available.includes(country) || available.includes("global");
};

export const getAvailableCalculatorsByCategory = (
  categoryId: string,
  country: string,
) => {
  const calculators = calculatorsByCategory[categoryId] ?? [];
  return calculators.filter((calculator) =>
    isCalculatorAvailable(calculator.id, country),
  );
};

export const getAvailablePopularCalculators = (country: string) =>
  popularCalculators.filter((calculator) =>
    isCalculatorAvailable(calculator.id, country),
  );

export const getAvailableCategories = (country: string) =>
  categories.filter((category) => {
    const calculators = calculatorsByCategory[category.id] ?? [];
    return calculators.some((calculator) =>
      isCalculatorAvailable(calculator.id, country),
    );
  });

/** Path segment for a calculator (e.g. "vat" or "calculator/mortgage") for URL building. */
export function getCalculatorPathSegment(id: string, path?: string): string {
  if (path) return path.replace(/^\//, "");
  return `calculator/${id}`;
}

/** All calculators with id and path segment for sitemap/routing. */
export function getAllCalculatorRoutes(): { id: string; segment: string }[] {
  const seen = new Set<string>();
  const result: { id: string; segment: string }[] = [];
  for (const list of Object.values(calculatorsByCategory)) {
    for (const calc of list) {
      if (seen.has(calc.id)) continue;
      seen.add(calc.id);
      result.push({
        id: calc.id,
        segment: getCalculatorPathSegment(calc.id, calc.path),
      });
    }
  }
  return result;
}
