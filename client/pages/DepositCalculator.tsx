"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, Printer, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calculateDeposit,
  type DepositInput,
  type OneTimeTopUp,
  type RegularTopUp,
  type OneTimeWithdrawal,
  type RegularWithdrawal,
  type TermUnit,
  type CompoundFrequency,
  type PayoutFrequency,
} from "@/lib/deposit";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format } from "date-fns";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type DepositCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full min-w-0 px-2.5 py-1.5 h-10 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";
const selectClass = cn(inputClass, "select-arrow");

function formatDateRu(dateStr: string): string {
  if (!dateStr) return dateStr;
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = `${d.getDate()}`.padStart(2, "0");
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

function formatMoney(value: number, currency = "RUB"): string {
  const sym = currency === "USD" ? "$" : currency === "EUR" ? "€" : "₽";
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + ` ${sym}`
  );
}

const COMPOUND_OPTIONS: { value: CompoundFrequency; label: string }[] = [
  { value: "1D", label: "Ежедневно" },
  { value: "1W", label: "Еженедельно" },
  { value: "1M", label: "Ежемесячно" },
  { value: "3M", label: "Раз в квартал" },
  { value: "6M", label: "Раз в полгода" },
  { value: "1Y", label: "Раз в год" },
];

const PAYOUT_OPTIONS: { value: PayoutFrequency; label: string }[] = [
  { value: "end", label: "В конце срока" },
  { value: "1M", label: "Ежемесячно" },
  { value: "3M", label: "Раз в квартал" },
  { value: "6M", label: "Раз в полгода" },
  { value: "1Y", label: "Раз в год" },
];

const PERIOD_OPTIONS: { value: "1M" | "2M" | "3M" | "6M" | "1Y"; label: string }[] = [
  { value: "1M", label: "Раз в месяц" },
  { value: "2M", label: "Раз в 2 месяца" },
  { value: "3M", label: "Раз в квартал" },
  { value: "6M", label: "Раз в полгода" },
  { value: "1Y", label: "Раз в год" },
];

function DepositTaxHelpContent() {
  return (
    <div className="space-y-5 text-sm text-foreground">
      <p className="text-muted-foreground leading-relaxed">
        С 2023 года налог на процентный доход по вкладам физлиц считается по новым правилам (ст. 214.2 НК РФ в редакции 259-ФЗ). Ранее действовавшие правила (налог при превышении ставкой вклада ключевой + 5%) отменены.
      </p>

      <section>
        <h4 className="font-semibold text-foreground mb-2">Как считается сейчас</h4>
        <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground leading-relaxed">
          <li>Ставка НДФЛ: <strong className="text-foreground">13%</strong> с дохода до 2 400 000 ₽ в год и <strong className="text-foreground">15%</strong> сверх этой суммы (п. 1 ст. 224 НК РФ).</li>
          <li>Доходы по всем вкладам и счетам суммируются. Необлагаемый лимит применяется к совокупному доходу за год.</li>
          <li>Необлагаемая сумма за год: <strong className="text-foreground">1 000 000 ₽ × КС</strong>, где КС — максимальная ключевая ставка ЦБ РФ на 1-е число каждого месяца расчётного года (подп. 1 п. 5 ст. 214.2 НК РФ).</li>
          <li>Налог считает ФНС; уплата — до <strong className="text-foreground">1 декабря</strong> года, следующего за расчётным (п. 6 ст. 214.2 НК РФ).</li>
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-muted/30 p-4">
        <h4 className="font-semibold text-foreground mb-2">Пример расчёта</h4>
        <p className="text-muted-foreground mb-2">
          У Марины в 2025 году два вклада: 800 000 ₽ под 14% и 500 000 ₽ под 11%. Ключевая ставка ЦБ на 1-е число месяцев года — 18%. Необлагаемый доход: 1 000 000 × 18% = 180 000 ₽.
        </p>
        <ul className="list-decimal pl-5 space-y-1 text-muted-foreground">
          <li>Доход по первому вкладу: 800 000 × 14% = 112 000 ₽.</li>
          <li>Доход по второму: 500 000 × 11% = 55 000 ₽.</li>
          <li>Совокупный доход: 167 000 ₽.</li>
          <li>Облагаемый доход: 167 000 − 180 000 = 0 ₽ (вычет больше дохода).</li>
          <li>НДФЛ к уплате: 0 ₽.</li>
        </ul>
      </section>

      <section>
        <h4 className="font-semibold text-foreground mb-2">Перенос неиспользованного вычета (259-ФЗ)</h4>
        <p className="text-muted-foreground leading-relaxed">
          Для вкладов сроком <strong className="text-foreground">от 15 месяцев</strong> с выплатой процентов <strong className="text-foreground">в конце срока</strong> неиспользованный вычет по годам без дохода можно перенести на год, в котором проценты выплачены (п. 6 ст. 214.2 НК РФ). При ежемесячной или иной периодической капитализации вычет применяется каждый год отдельно, перенос не используется.
        </p>
      </section>

      <section>
        <h4 className="font-semibold text-foreground mb-2">Вопрос — ответ</h4>
        <dl className="space-y-3">
          <div>
            <dt className="font-medium text-foreground">Нужно ли самому подавать декларацию по процентам с вкладов?</dt>
            <dd className="text-muted-foreground mt-1 pl-0">Нет. Банки передают данные в ФНС; налоговая начисляет НДФЛ и присылает уведомление. Уплатить нужно до 1 декабря следующего года.</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Учитываются ли в расчёте валютные вклады?</dt>
            <dd className="text-muted-foreground mt-1 pl-0">Да. Процентный доход по валютным вкладам пересчитывается в рубли по курсу ЦБ на дату получения дохода и включается в облагаемую базу.</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Что если доход за год меньше необлагаемой суммы?</dt>
            <dd className="text-muted-foreground mt-1 pl-0">Налог не возникает. При выплате процентов в конце срока неиспользованный вычет за годы без дохода можно перенести на год выплаты (при соблюдении условий по сроку вклада).</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Откуда берётся ключевая ставка для калькулятора?</dt>
            <dd className="text-muted-foreground mt-1 pl-0">В расчёте используются типовые значения по годам (например, 16% для 2026 г., 15,5% для 2027–2028 гг.). Для точного расчёта сверяйтесь с данными ЦБ РФ на 1-е число каждого месяца соответствующего года.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

function getDefaultStartDate(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export default function DepositCalculatorPage({
  calculatorId = "deposit",
  breadcrumbItems,
}: DepositCalculatorProps) {
  const params = useParams();
  const [currency, setCurrency] = useState<"RUB" | "USD" | "EUR">("RUB");
  const [principal, setPrincipal] = useState(1_000_000);
  const [startDate, setStartDate] = useState(() => getDefaultStartDate());
  const [term, setTerm] = useState(24);
  const [termUnit, setTermUnit] = useState<TermUnit>("months");
  const [annualRatePercent, setAnnualRatePercent] = useState(12);
  const [capitalization, setCapitalization] = useState(true);
  const [compoundFrequency, setCompoundFrequency] = useState<CompoundFrequency>("1M");
  const [payoutFrequency, setPayoutFrequency] = useState<PayoutFrequency>("end");
  const [oneTimeTopUps, setOneTimeTopUps] = useState<OneTimeTopUp[]>([]);
  const [regularTopUps, setRegularTopUps] = useState<RegularTopUp[]>([]);
  const [oneTimeWithdrawals, setOneTimeWithdrawals] = useState<OneTimeWithdrawal[]>([]);
  const [regularWithdrawals, setRegularWithdrawals] = useState<RegularWithdrawal[]>([]);
  const [minimumBalance, setMinimumBalance] = useState(0);
  const [keyRatePercent, setKeyRatePercent] = useState(16);
  const [taxRatePercent, setTaxRatePercent] = useState(13);

  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const input: DepositInput = useMemo(
    () => ({
      principal,
      startDate,
      term,
      termUnit,
      annualRatePercent,
      capitalization,
      compoundFrequency,
      payoutFrequency,
      oneTimeTopUps: oneTimeTopUps.filter((t) => t.date && t.amount > 0),
      regularTopUps: regularTopUps.filter((r) => r.startDate && r.amount > 0),
      oneTimeWithdrawals: oneTimeWithdrawals.filter((w) => w.date && w.amount > 0),
      regularWithdrawals: regularWithdrawals.filter((r) => r.startDate && r.amount > 0),
      minimumBalance,
      keyRatePercent,
      taxRatePercent,
    }),
    [
      principal,
      startDate,
      term,
      termUnit,
      annualRatePercent,
      capitalization,
      compoundFrequency,
      payoutFrequency,
      oneTimeTopUps,
      regularTopUps,
      oneTimeWithdrawals,
      regularWithdrawals,
      minimumBalance,
      keyRatePercent,
      taxRatePercent,
    ]
  );

  const debouncedInput = useDebouncedValue(input, 500);

  const result = useMemo(() => {
    if (debouncedInput.principal <= 0 || !debouncedInput.startDate || debouncedInput.term <= 0) return null;
    return calculateDeposit(debouncedInput);
  }, [debouncedInput]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор вкладов",
    description: "Расчёт процентов по вкладу с капитализацией, пополнениями и снятиями",
    searches: [],
  };

  const handlePrintFull = useCallback(() => {
    document.body.classList.add("print-refinancing-full");
    window.print();
    document.body.classList.remove("print-refinancing-full");
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    if (!resultsCardRef.current || !result) return;
    document.body.classList.add("pdf-capturing");
    setIsCapturingPdf(true);
    await new Promise((r) => setTimeout(r, 200));
    try {
      await exportFullToPdf(resultsCardRef.current, "deposit-calculation.pdf", 2);
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const addOneTimeTopUp = useCallback(() => {
    setOneTimeTopUps((prev) => [...prev, { date: startDate, amount: 0 }]);
  }, [startDate]);

  const updateOneTimeTopUp = useCallback((i: number, patch: Partial<OneTimeTopUp>) => {
    setOneTimeTopUps((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }, []);

  const removeOneTimeTopUp = useCallback((i: number) => {
    setOneTimeTopUps((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const addRegularTopUp = useCallback(() => {
    setRegularTopUps((prev) => [...prev, { startDate, period: "1M", amount: 0 }]);
  }, [startDate]);

  const updateRegularTopUp = useCallback((i: number, patch: Partial<RegularTopUp>) => {
    setRegularTopUps((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }, []);

  const removeRegularTopUp = useCallback((i: number) => {
    setRegularTopUps((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const addOneTimeWithdrawal = useCallback(() => {
    setOneTimeWithdrawals((prev) => [...prev, { date: startDate, amount: 0 }]);
  }, [startDate]);

  const updateOneTimeWithdrawal = useCallback((i: number, patch: Partial<OneTimeWithdrawal>) => {
    setOneTimeWithdrawals((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }, []);

  const removeOneTimeWithdrawal = useCallback((i: number) => {
    setOneTimeWithdrawals((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const addRegularWithdrawal = useCallback(() => {
    setRegularWithdrawals((prev) => [...prev, { startDate, period: "1M", amount: 0 }]);
  }, [startDate]);

  const updateRegularWithdrawal = useCallback((i: number, patch: Partial<RegularWithdrawal>) => {
    setRegularWithdrawals((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }, []);

  const removeRegularWithdrawal = useCallback((i: number) => {
    setRegularWithdrawals((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const lang = typeof params?.lang === "string" ? params.lang : "ru";
  const country = typeof params?.country === "string" ? params.country : "ru";
  const baseUrl = `/${lang}/${country}`;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {(breadcrumbItems?.length ?? 0) > 0 && (
        <div className="px-4 md:px-6 py-3 border-b border-border">
          <div className="container max-w-7xl mx-auto">
            <VisibleBreadcrumbs items={breadcrumbItems ?? []} />
          </div>
        </div>
      )}

      <div className="px-4 md:px-6 py-4 border-b border-border">
        <div className="container max-w-7xl mx-auto">
          <Link
            href={baseUrl}
            className="inline-flex items-center gap-2 text-primary hover:text-primary-navy-light transition-colors"
          >
            <ChevronLeft size={18} />
            <span>Назад к калькуляторам</span>
          </Link>
        </div>
      </div>

      <main id="main-content" className="flex-1 px-4 md:px-6 py-8 md:py-12">
        <div className="container max-w-7xl mx-auto space-y-8 md:space-y-10">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              {metadata.name}
            </h1>
            {metadata.description && (
              <p className="mt-2 text-muted-foreground text-sm md:text-base">
                {metadata.description}
              </p>
            )}
          </div>

          <Card className="text-card-foreground rounded-xl border border-border bg-card shadow-sm border-l-4 border-l-accent">
            <CardContent className="p-6 md:p-8 space-y-8 pt-6">
              {/* Основные параметры */}
              <section className="space-y-4" aria-labelledby="deposit-main-heading">
                <h2 id="deposit-main-heading" className="text-base font-semibold text-foreground pb-2 border-b border-border">
                  Основные параметры вклада
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Валюта</Label>
                    <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as "RUB" | "USD" | "EUR")}
                        className={selectClass}
                      >
                      <option value="RUB">RUB ₽</option>
                      <option value="USD">USD $</option>
                      <option value="EUR">EUR €</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dep-principal" className="text-sm font-medium">
                      Сумма вклада
                    </Label>
                    <Input
                      id="dep-principal"
                      type="text"
                      inputMode="numeric"
                      value={formatNumberInput(principal)}
                      onChange={(e) => setPrincipal(Math.max(0, parseNumberInput(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dep-start" className="text-sm font-medium">
                      Дата начала
                    </Label>
                    <Input
                      id="dep-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dep-term" className="text-sm font-medium">
                      Срок
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="dep-term"
                        type="text"
                        inputMode="numeric"
                        value={term}
                        onChange={(e) => setTerm(Math.max(0, parseNumberInput(e.target.value) || 0))}
                        className={cn(inputClass, "flex-1 min-w-0")}
                      />
                      <select
                        value={termUnit}
                        onChange={(e) => setTermUnit(e.target.value as TermUnit)}
                        className={cn(selectClass, "w-[7.5rem] shrink-0")}
                        aria-label="Единица срока"
                      >
                        <option value="days">дней</option>
                        <option value="months">месяцев</option>
                        <option value="years">лет</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dep-rate" className="text-sm font-medium">
                      Процентная ставка, % годовых
                    </Label>
                    <Input
                      id="dep-rate"
                      type="text"
                      inputMode="decimal"
                      value={formatNumberInput(annualRatePercent)}
                      onChange={(e) =>
                        setAnnualRatePercent(Math.max(0, parseNumberInput(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* Капитализация и выплаты */}
              <section className="rounded-lg border border-border bg-muted/20 p-4 md:p-5 space-y-4" aria-labelledby="deposit-cap-heading">
                <h2 id="deposit-cap-heading" className="text-base font-semibold text-foreground">
                  Капитализация и выплаты
                </h2>
                <RadioGroup
                  value={capitalization ? "yes" : "no"}
                  onValueChange={(v) => setCapitalization(v === "yes")}
                  className="flex flex-wrap gap-6"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="yes" id="cap-yes" />
                    <Label htmlFor="cap-yes" className="font-normal cursor-pointer text-sm">
                      С капитализацией
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="no" id="cap-no" />
                    <Label htmlFor="cap-no" className="font-normal cursor-pointer text-sm">
                      Без капитализации
                    </Label>
                  </div>
                </RadioGroup>
                {capitalization ? (
                  <div className="space-y-2 max-w-xs">
                    <Label className="text-sm text-muted-foreground">
                      Периодичность капитализации
                    </Label>
                    <select
                      value={compoundFrequency}
                      onChange={(e) =>
                        setCompoundFrequency(e.target.value as CompoundFrequency)}
                      className={selectClass}
                    >
                      {COMPOUND_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2 max-w-xs">
                    <Label className="text-sm text-muted-foreground">
                      Выплата процентов
                    </Label>
                    <select
                      value={payoutFrequency}
                      onChange={(e) =>
                        setPayoutFrequency(e.target.value as PayoutFrequency)}
                      className={selectClass}
                    >
                      {PAYOUT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </section>

              {/* Пополнения */}
              <section className="rounded-lg border-2 border-success/40 bg-success/5 p-4 md:p-5 space-y-3" aria-labelledby="deposit-topups-heading">
                <h2 id="deposit-topups-heading" className="text-base font-semibold text-foreground pb-2 border-b border-success/30">
                  Пополнения
                </h2>
                <div className="space-y-2">
                  {oneTimeTopUps.map((t, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center gap-2 p-3 rounded-lg border border-border bg-background"
                    >
                      <span className="text-xs text-muted-foreground shrink-0 w-full sm:w-auto sm:min-w-[7rem]" aria-hidden>
                        Разовое пополнение
                      </span>
                      <Input
                        type="date"
                        value={t.date}
                        onChange={(e) => updateOneTimeTopUp(i, { date: e.target.value })}
                        className={cn(inputClass, "min-w-[10rem] max-w-[12rem] shrink-0")}
                        aria-label="Дата пополнения"
                      />
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="Сумма"
                        value={formatNumberInput(t.amount)}
                        onChange={(e) =>
                          updateOneTimeTopUp(i, {
                            amount: Math.max(0, parseNumberInput(e.target.value)),
                          })}
                        className={cn(inputClass, "min-w-[6rem] max-w-[8rem] shrink-0")}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeOneTimeTopUp(i)}
                        aria-label="Удалить пополнение"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                  {regularTopUps.map((r, i) => (
                    <div
                      key={`r-${i}`}
                      className="flex flex-wrap items-center gap-2 p-3 rounded-lg border border-border bg-background"
                    >
                      <span className="text-xs text-muted-foreground shrink-0 w-full sm:w-auto sm:min-w-[7rem]" aria-hidden>
                        Регулярное пополнение
                      </span>
                      <Input
                        type="date"
                        value={r.startDate}
                        onChange={(e) => updateRegularTopUp(i, { startDate: e.target.value })}
                        className={cn(inputClass, "min-w-[10rem] max-w-[12rem] shrink-0")}
                        aria-label="Дата начала"
                      />
                      <select
                        value={r.period}
                        onChange={(e) =>
                          updateRegularTopUp(i, {
                            period: e.target.value as "1M" | "2M" | "3M" | "6M" | "1Y",
                          })}
                        className={cn(selectClass, "min-w-[8rem] max-w-[10rem] shrink-0")}
                        aria-label="Периодичность"
                      >
                        {PERIOD_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="Сумма"
                        value={formatNumberInput(r.amount)}
                        onChange={(e) =>
                          updateRegularTopUp(i, {
                            amount: Math.max(0, parseNumberInput(e.target.value)),
                          })}
                        className={cn(inputClass, "min-w-[5rem] max-w-[7rem] shrink-0")}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeRegularTopUp(i)}
                        aria-label="Удалить пополнение"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={addOneTimeTopUp}>
                    + Разовое пополнение
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={addRegularTopUp}>
                    + Регулярное пополнение
                  </Button>
                </div>
              </section>

              {/* Частичные снятия */}
              <section className="rounded-lg border-2 border-destructive/40 bg-destructive/5 p-4 md:p-5 space-y-3" aria-labelledby="deposit-withdrawals-heading">
                <h2 id="deposit-withdrawals-heading" className="text-base font-semibold text-foreground pb-2 border-b border-destructive/30">
                  Частичные снятия
                </h2>
                <div className="space-y-2">
                  {oneTimeWithdrawals.map((w, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center gap-2 p-3 rounded-lg border border-border bg-background"
                    >
                      <span className="text-xs text-muted-foreground shrink-0 w-full sm:w-auto sm:min-w-[7rem]" aria-hidden>
                        Разовое снятие
                      </span>
                      <Input
                        type="date"
                        value={w.date}
                        onChange={(e) =>
                          updateOneTimeWithdrawal(i, { date: e.target.value })}
                        className={cn(inputClass, "min-w-[10rem] max-w-[12rem] shrink-0")}
                        aria-label="Дата снятия"
                      />
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="Сумма"
                        value={formatNumberInput(w.amount)}
                        onChange={(e) =>
                          updateOneTimeWithdrawal(i, {
                            amount: Math.max(0, parseNumberInput(e.target.value)),
                          })}
                        className={cn(inputClass, "min-w-[6rem] max-w-[8rem] shrink-0")}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeOneTimeWithdrawal(i)}
                        aria-label="Удалить снятие"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                  {regularWithdrawals.map((r, i) => (
                    <div
                      key={`rw-${i}`}
                      className="flex flex-wrap items-center gap-2 p-3 rounded-lg border border-border bg-background"
                    >
                      <span className="text-xs text-muted-foreground shrink-0 w-full sm:w-auto sm:min-w-[7rem]" aria-hidden>
                        Регулярное снятие
                      </span>
                      <Input
                        type="date"
                        value={r.startDate}
                        onChange={(e) =>
                          updateRegularWithdrawal(i, { startDate: e.target.value })}
                        className={cn(inputClass, "min-w-[10rem] max-w-[12rem] shrink-0")}
                        aria-label="Дата начала"
                      />
                      <select
                        value={r.period}
                        onChange={(e) =>
                          updateRegularWithdrawal(i, {
                            period: e.target.value as "1M" | "2M" | "3M" | "6M" | "1Y",
                          })}
                        className={cn(selectClass, "min-w-[8rem] max-w-[10rem] shrink-0")}
                        aria-label="Периодичность"
                      >
                        {PERIOD_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="Сумма"
                        value={formatNumberInput(r.amount)}
                        onChange={(e) =>
                          updateRegularWithdrawal(i, {
                            amount: Math.max(0, parseNumberInput(e.target.value)),
                          })}
                        className={cn(inputClass, "min-w-[5rem] max-w-[7rem] shrink-0")}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeRegularWithdrawal(i)}
                        aria-label="Удалить снятие"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addOneTimeWithdrawal}
                  >
                    + Разовое снятие
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRegularWithdrawal}
                  >
                    + Регулярное снятие
                  </Button>
                </div>
                {regularWithdrawals.length > 0 && (
                  <div className="pt-2 space-y-2 max-w-xs">
                    <Label htmlFor="dep-min" className="text-sm font-medium">
                      Неснижаемый остаток
                    </Label>
                    <Input
                      id="dep-min"
                      type="text"
                      inputMode="numeric"
                      value={formatNumberInput(minimumBalance)}
                      onChange={(e) =>
                        setMinimumBalance(Math.max(0, parseNumberInput(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                )}
              </section>

              {/* Налог (для РФ) */}
              <section className="rounded-lg border border-border bg-muted/10 p-4 md:p-5 space-y-4" aria-labelledby="deposit-tax-heading">
                <h2 id="deposit-tax-heading" className="text-sm font-semibold text-muted-foreground">
                  Налог (для расчёта НДФЛ по вкладам в РФ)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
                  <div className="space-y-2">
                    <Label htmlFor="dep-keyrate" className="text-sm">
                      Ключевая ставка ЦБ, %
                    </Label>
                    <Input
                      id="dep-keyrate"
                      type="text"
                      inputMode="decimal"
                      value={formatNumberInput(keyRatePercent)}
                      onChange={(e) =>
                        setKeyRatePercent(Math.max(0, parseNumberInput(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dep-taxrate" className="text-sm">
                      Ставка НДФЛ, %
                    </Label>
                    <Input
                      id="dep-taxrate"
                      type="text"
                      inputMode="numeric"
                      value={formatNumberInput(taxRatePercent)}
                      onChange={(e) =>
                        setTaxRatePercent(Math.max(0, parseNumberInput(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>
            </CardContent>
          </Card>

          <section className="pt-6 md:pt-8 border-t border-border space-y-6 md:space-y-8" aria-labelledby="deposit-results-heading">
            <h2 id="deposit-results-heading" className="text-lg font-bold text-foreground sr-only">
              Результаты расчёта
            </h2>
            <div className="bg-card border border-border rounded-xl p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-bold text-foreground">Результат</h2>
                  {result && (
                    <div className="hide-in-pdf-capture flex flex-wrap gap-2 print:hidden">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrintFull}
                        className="gap-1.5"
                      >
                        <Printer size={14} />
                        Печать
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadPdf}
                        disabled={isCapturingPdf}
                        className="gap-1.5"
                      >
                        <Download size={14} />
                        Скачать PDF
                      </Button>
                    </div>
                  )}
                </div>
                {isCapturingPdf && result && (
                  <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border text-sm text-muted-foreground print:hidden">
                    Формирование PDF…
                  </div>
                )}
                <div
                  ref={resultsCardRef}
                  className="print-area-full space-y-6"
                  aria-live="polite"
                >
                  {result ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Начисленные проценты
                          </p>
                          <p className="text-xl font-bold text-foreground">
                            {formatMoney(result.totalInterest, currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Сумма вклада с процентами
                          </p>
                          <p className="text-xl font-bold text-success">
                            {formatMoney(result.totalReturn, currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Сумма пополнений
                          </p>
                          <p className="text-sm text-foreground">
                            {formatMoney(result.totalTopUps - principal, currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Сумма снятий
                          </p>
                          <p className="text-sm text-foreground">
                            {formatMoney(result.totalWithdrawals, currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Эффективная ставка
                          </p>
                          <p className="text-sm font-medium text-foreground">
                            {result.effectiveRatePercent.toFixed(2)} %
                          </p>
                        </div>
                        {result.totalTax > 0 && (
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
                              Налог (НДФЛ)
                              <Dialog>
                                <DialogTrigger asChild>
                                  <button
                                    type="button"
                                    className="text-accent hover:underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-ring rounded"
                                    aria-label="Как рассчитывается налог"
                                  >
                                    Как рассчитывается?
                                  </button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                                  <DialogHeader>
                                    <DialogTitle>Как считается налог на доход по вкладам</DialogTitle>
                                  </DialogHeader>
                                  <DepositTaxHelpContent />
                                </DialogContent>
                              </Dialog>
                            </p>
                            <p className="text-sm text-foreground">
                              {formatMoney(result.totalTax, currency)}
                            </p>
                          </div>
                        )}
                      </div>

                      {result.blockedWithdrawals.length > 0 && (
                        <div className="p-3 rounded-lg border border-amber-500/50 bg-amber-500/10 text-sm text-foreground">
                          <p className="font-medium mb-1">Снятия не выполнены (ниже неснижаемого остатка):</p>
                          <ul className="list-disc pl-5">
                            {result.blockedWithdrawals.map((b, i) => (
                              <li key={i}>
                                {b.date}: {formatMoney(b.amount, currency)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {result.schedule.length > 0 && (
                        <div className="overflow-auto max-h-[65vh] sm:max-h-[520px] print:max-h-none pdf-capture-expand">
                          <h3 className="text-sm font-semibold text-foreground mb-2">
                            График начисления
                          </h3>
                          <table className="w-full text-sm border border-border rounded-lg whitespace-nowrap tabular-nums">
                            <thead className="sticky top-0 bg-card border-b border-border z-10">
                              <tr>
                                <th className="text-left px-3 py-2 font-medium">Дата</th>
                                <th className="text-left px-3 py-2 font-medium">Событие</th>
                                <th className="text-right px-3 py-2 font-medium">Изменение</th>
                                <th className="text-right px-3 py-2 font-medium">Проценты</th>
                                <th className="text-right px-3 py-2 font-medium">Баланс</th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.schedule.map((row, i) => {
                                const isTopup = row.eventType === "deposit" || row.eventType === "topup" || row.eventType === "interest";
                                const isWithdrawal = row.eventType === "withdrawal";
                                return (
                                  <tr
                                    key={i}
                                    className="border-b border-border last:border-b-0"
                                  >
                                    <td className="px-3 py-2 text-foreground">{formatDateRu(row.date)}</td>
                                    <td className="px-3 py-2 text-foreground">{row.label}</td>
                                    <td
                                      className={cn(
                                        "px-3 py-2 text-right",
                                        isTopup && row.amountDelta !== 0 && "text-success bg-success/10 font-medium",
                                        isWithdrawal && "text-destructive bg-destructive/10 font-medium"
                                      )}
                                    >
                                      {row.amountDelta !== 0
                                        ? (row.amountDelta > 0 ? "+ " : "") +
                                          formatMoney(row.amountDelta, currency)
                                        : "—"}
                                    </td>
                                    <td className="px-3 py-2 text-right text-foreground">
                                      {row.interestAccrued > 0
                                        ? formatMoney(row.interestAccrued, currency)
                                        : "—"}
                                    </td>
                                    <td className="px-3 py-2 text-right text-foreground">
                                      {formatMoney(row.balance, currency)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {result.taxRows.length > 0 && (
                        <div>
                          <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2 flex-wrap">
                            Налог на доход по вкладам
                            <Dialog>
                              <DialogTrigger asChild>
                                <button
                                  type="button"
                                  className="text-accent hover:underline underline-offset-2 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-ring rounded"
                                >
                                  Как рассчитывается?
                                </button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Как считается налог на доход по вкладам</DialogTitle>
                                </DialogHeader>
                                <DepositTaxHelpContent />
                              </DialogContent>
                            </Dialog>
                          </h3>
                          <table className="w-full text-sm border border-border rounded-lg tabular-nums">
                            <thead className="bg-muted/50 border-b border-border">
                              <tr>
                                <th className="text-left px-3 py-2 font-medium">Год</th>
                                <th className="text-right px-3 py-2 font-medium">Доход</th>
                                <th className="text-right px-3 py-2 font-medium">Вычет</th>
                                <th className="text-right px-3 py-2 font-medium">Налогообл.</th>
                                <th className="text-right px-3 py-2 font-medium">Налог</th>
                                <th className="text-left px-3 py-2 font-medium">Уплатить до</th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.taxRows.map((r) => (
                                <tr
                                  key={r.year}
                                  className="border-b border-border last:border-b-0"
                                >
                                  <td className="px-3 py-2">{r.year}</td>
                                  <td className="px-3 py-2 text-right">
                                    {formatMoney(r.income, currency)}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {formatMoney(r.deduction, currency)}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {formatMoney(r.taxableIncome, currency)}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {formatMoney(r.taxAmount, currency)}
                                  </td>
                                  <td className="px-3 py-2">{formatDateRu(r.payByDate)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Графики */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:break-inside-avoid">
                        <div className="bg-card border border-border rounded-lg p-4 md:p-5">
                          <h3 className="text-sm font-semibold text-foreground mb-3">Динамика баланса</h3>
                          <ResponsiveContainer width="100%" height={240}>
                            <LineChart
                              data={result.schedule.map((row) => ({
                                date: formatDateRu(row.date),
                                balance: row.balance,
                              }))}
                              margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
                            >
                              <CartesianGrid strokeDasharray="2 2" stroke="hsl(var(--border))" vertical={false} />
                              <XAxis
                                dataKey="date"
                                stroke="hsl(var(--muted-foreground))"
                                style={{ fontSize: "10px" }}
                                tick={{ dy: 5 }}
                                interval="preserveStartEnd"
                              />
                              <YAxis
                                stroke="hsl(var(--muted-foreground))"
                                style={{ fontSize: "10px" }}
                                tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} млн` : `${(v / 1e3).toFixed(0)} тыс`)}
                              />
                              <Tooltip
                                formatter={(value: number) => [formatMoney(value, currency), "Баланс"]}
                                labelFormatter={(label) => `Дата: ${label}`}
                                contentStyle={{ fontSize: "12px" }}
                              />
                              <Line
                                type="monotone"
                                dataKey="balance"
                                stroke="hsl(var(--primary))"
                                strokeWidth={2}
                                dot={false}
                                name="Баланс"
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="bg-card border border-border rounded-lg p-4 md:p-5">
                          <h3 className="text-sm font-semibold text-foreground mb-3">Структура итога</h3>
                          <ResponsiveContainer width="100%" height={240}>
                            <PieChart>
                              <Pie
                                data={(() => {
                                  const invested = Math.max(0, result.totalTopUps - result.totalWithdrawals);
                                  const interest = result.totalInterest;
                                  const total = invested + interest;
                                  if (total <= 0) return [];
                                  return [
                                    { name: "Вложено", value: invested, fill: "hsl(var(--chart-1, var(--primary)))" },
                                    { name: "Проценты", value: interest, fill: "hsl(var(--success))" },
                                  ].filter((d) => d.value > 0);
                                })()}
                                cx="50%"
                                cy="50%"
                                innerRadius={50}
                                outerRadius={80}
                                paddingAngle={2}
                                dataKey="value"
                                nameKey="name"
                                label={({ name, percent }) => (percent > 0.02 ? `${name} ${(percent * 100).toFixed(0)}%` : "")}
                              />
                              <Tooltip
                                formatter={(value: number, name: string) => {
                                  const total = result.totalTopUps - result.totalWithdrawals + result.totalInterest;
                                  const pct = total > 0 ? ((value / total) * 100).toFixed(1) : "0";
                                  return [`${formatMoney(value, currency)} (${pct}%)`, name];
                                }}
                              />
                              <Legend />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Укажите сумму вклада, срок и ставку для расчёта.
                    </p>
                  )}
                </div>
            </div>
          </section>

          <article className="mt-8 md:mt-10 space-y-8" aria-labelledby="deposit-seo-heading">
            <h2 id="deposit-seo-heading" className="text-xl font-bold text-foreground scroll-mt-6">
              Как рассчитать вклад: формулы, налоги и примеры
            </h2>

            <section className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Зачем считать вклад заранее</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Банковский вклад — один из самых понятных способов сохранить и приумножить деньги. Чтобы сравнить предложения банков и понять, сколько вы получите с учётом процентов и налогов, удобно использовать калькулятор. Он считает проценты по стандартным формулам: при капитализации — сложный процент (доход прибавляется к сумме вклада и дальше начисляется на увеличенную сумму), без капитализации — простой процент или единая выплата в конце срока. Учитываются пополнения, частичные снятия и неснижаемый остаток. Налог на доход по вкладам (НДФЛ) в РФ считается по правилам ст. 214.2 НК РФ: необлагаемая сумма = 1 000 000 ₽ × ключевая ставка ЦБ за год, остальное облагается по ставке 13% или 15%.
              </p>
            </section>

            <section className="rounded-xl border border-success/30 bg-success/5 p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Пример 1: Андрей — вклад без налога</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Андрей открыл вклад 500 000 ₽ на год под 14% с ежемесячной капитализацией. За год он заработал около 74 800 ₽ процентов. Ключевая ставка ЦБ в том году была 16%, значит необлагаемый доход = 1 000 000 × 16% = 160 000 ₽. Доход Андрея (74 800 ₽) меньше этой суммы — <strong className="text-foreground">налог платить не нужно</strong>. Вся сумма процентов остаётся у него.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Вывод:</strong> если процентный доход за год не превышает необлагаемый лимит (1 млн × ключевая ставка ЦБ), НДФЛ с вклада не возникает.
              </p>
            </section>

            <section className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Пример 2: Людмила — вклад с налогом</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                У Людмилы два вклада: 1 200 000 ₽ под 15% и 800 000 ₽ под 12%. За год проценты составили 180 000 ₽ и 96 000 ₽ — всего 276 000 ₽. Необлагаемый лимит при ключевой ставке 16% = 160 000 ₽. Облагаемый доход: 276 000 − 160 000 = 116 000 ₽. НДФЛ 13%: 116 000 × 0,13 = <strong className="text-foreground">15 080 ₽</strong> — эту сумму нужно будет заплатить до 1 декабря следующего года по уведомлению из ФНС.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Вывод:</strong> считаются все проценты по всем вкладам за год. С совокупной суммы дохода вычитается необлагаемый лимит, с разницы платится НДФЛ.
              </p>
            </section>

            <section className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Формулы расчёта</h3>
              <div className="rounded-lg border border-border bg-background p-4 font-mono text-sm space-y-2 text-foreground">
                <div>Проценты за период = Баланс × (ставка / 100) × (дней / 365)</div>
                <div>При капитализации: новый баланс = баланс + начисленные проценты</div>
                <div>Эффективная ставка = (Начисленные проценты / Начальная сумма) × (365 / дней) × 100%</div>
              </div>
              <p className="text-xs text-muted-foreground">
                Калькулятор учитывает високосные годы (365 или 366 дней), пополнения и снятия, а также периодичность капитализации или выплат.
              </p>
            </section>

            <section className="rounded-xl border-l-4 border-l-primary bg-card p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Перенос неиспользованного вычета</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Если вклад открыт <strong className="text-foreground">не менее чем на 15 месяцев</strong> и проценты выплачиваются <strong className="text-foreground">в конце срока</strong>, в первые годы доход по вкладу равен нулю (проценты ещё не выплачены), а в последний год вы получаете все проценты сразу. Чтобы не применять вычет только за один год, закон (259-ФЗ, ст. 214.2 НК РФ) разрешает переносить неиспользованный вычет с годов, в которых дохода не было, на год выплаты процентов. Тогда к вычету за год выплаты суммируются условные вычеты за все годы действия вклада, и налог получается меньше. Для вкладов с ежемесячной или иной периодической капитализацией доход возникает каждый год, поэтому перенос не применяется — вычет используется по каждому году отдельно.
              </p>
            </section>

            <section className="rounded-xl border-l-4 border-l-accent bg-muted/10 p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Как и когда платить налог на доход по вкладам</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Налог считает <strong className="text-foreground">ФНС</strong>: банки передают данные о ваших вкладах и выплаченных процентах, налоговая начисляет НДФЛ и направляет уведомление. Платить нужно <strong className="text-foreground">не позднее 1 декабря</strong> года, следующего за тем, в котором получен доход. Например, налог за 2025 год — до 1 декабря 2026 года. Подавать декларацию по доходам с вкладов не требуется — достаточно оплатить по уведомлению.
              </p>
            </section>

            <section className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Выдержки из законов</h3>
              <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <li className="pl-3 border-l-2 border-border">
                  <strong className="text-foreground">НК РФ, ст. 214.2 (доходы по вкладам).</strong> Процентный доход физлиц по рублёвым и валютным вкладам облагается НДФЛ. Не подлежит налогообложению сумма дохода, рассчитанная как произведение 1 000 000 ₽ и максимальной ключевой ставки ЦБ на 1-е число каждого месяца расчётного года.
                </li>
                <li className="pl-3 border-l-2 border-border">
                  <strong className="text-foreground">НК РФ, ст. 224.</strong> Налоговая ставка 13% — с доходов до 2 400 000 ₽ в год; 15% — с части дохода, превышающей 2 400 000 ₽.
                </li>
                <li className="pl-3 border-l-2 border-border">
                  <strong className="text-foreground">259-ФЗ (перенос вычета).</strong> Для вкладов сроком от 15 месяцев с выплатой процентов в конце срока неиспользованный вычет по годам, в которых доход не получен, переносится на год фактической выплаты процентов.
                </li>
              </ul>
            </section>

            <section className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Вопросы и ответы</h3>
              <dl className="space-y-4">
                <div className="pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <dt className="text-sm font-medium text-foreground mb-1">Нужно ли самому считать налог с вклада?</dt>
                  <dd className="text-sm text-muted-foreground leading-relaxed">Нет. Сумму НДФЛ считает ФНС по данным от банков и присылает уведомление. Вам нужно только оплатить до 1 декабря следующего года.</dd>
                </div>
                <div className="pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <dt className="text-sm font-medium text-foreground mb-1">Учитываются ли валютные вклады?</dt>
                  <dd className="text-sm text-muted-foreground leading-relaxed">Да. Процентный доход по валютным вкладам пересчитывается в рубли по курсу ЦБ на дату получения и включается в облагаемый доход вместе с рублёвыми вкладами.</dd>
                </div>
                <div className="pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <dt className="text-sm font-medium text-foreground mb-1">Что выгоднее — капитализация или выплата в конце?</dt>
                  <dd className="text-sm text-muted-foreground leading-relaxed">При одинаковой ставке вклад с капитализацией даёт больший итоговый доход: проценты начисляются на растущую сумму. Калькулятор позволяет сравнить оба варианта.</dd>
                </div>
                <div className="pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <dt className="text-sm font-medium text-foreground mb-1">Почему в калькуляторе итог по налогу может отличаться от реального?</dt>
                  <dd className="text-sm text-muted-foreground leading-relaxed">В расчёте используются типовые значения ключевой ставки по годам. Фактический необлагаемый лимит определяется по ставкам ЦБ на 1-е число каждого месяца соответствующего года — их можно уточнить на сайте ЦБ РФ.</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-foreground mb-1">Как пользоваться калькулятором?</dt>
                  <dd className="text-sm text-muted-foreground leading-relaxed">Укажите сумму вклада, дату начала и срок (в днях, месяцах или годах), годовую ставку. Выберите капитализацию с периодичностью или выплату в конце срока. При необходимости добавьте пополнения и снятия, задайте неснижаемый остаток и ключевую ставку ЦБ для расчёта налога.</dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-3">
              <h3 className="text-base font-semibold text-foreground">Как пользоваться калькулятором</h3>
              <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                <li>Введите сумму вклада, дату начала и срок (в днях, месяцах или годах).</li>
                <li>Укажите годовую процентную ставку.</li>
                <li>Включите капитализацию и выберите периодичность или выберите выплату процентов в конце срока.</li>
                <li>Добавьте пополнения и снятия при необходимости.</li>
                <li>Задайте неснижаемый остаток и при необходимости ключевую ставку ЦБ для расчёта налога.</li>
              </ul>
            </section>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
