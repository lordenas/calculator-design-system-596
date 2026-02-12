"use client";

import { useTranslation } from "react-i18next";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  ReferenceDot,
} from "recharts";

// Sample data generator for mortgage calculator
const generateAmortizationData = () => {
  const principal = 100000;
  const rate = 5 / 100 / 12;
  const months = 30 * 12;

  const data = [];
  let balance = principal;

  for (let i = 1; i <= Math.min(months, 360); i += 12) {
    const payment =
      (principal * rate * Math.pow(1 + rate, months)) /
      (Math.pow(1 + rate, months) - 1);
    const interest = balance * rate * 12;
    const principalPaid = payment * 12 - interest;
    balance = Math.max(0, balance - principalPaid);

    const year = Math.round((i / 12) * 10) / 10;
    data.push({
      year: Math.round(i / 12),
      balance: Math.round(balance),
      paid: Math.round(principalPaid),
      interest: Math.round(interest),
    });
  }

  return data;
};

type CurrencyFormatter = (value: number) => string;

const defaultFormatCurrency: CurrencyFormatter = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const defaultFormatCurrencyCompact: CurrencyFormatter = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

interface BalanceChartProps {
  title?: string;
  formatCurrency?: CurrencyFormatter;
  formatCurrencyCompact?: CurrencyFormatter;
  data?: {
    year: number;
    balance: number;
    paid: number;
    interest: number;
  }[];
  /** Year when loan would be paid off without early repayments (shows vertical line + dot) */
  payoffYearWithoutEarly?: number;
  /** Year when loan is paid off with early repayments (shows vertical line + dot) */
  payoffYearWithEarly?: number;
}

export function BalanceChart({
  title = "Balance Over Time",
  formatCurrency = defaultFormatCurrency,
  formatCurrencyCompact = defaultFormatCurrencyCompact,
  data,
  payoffYearWithoutEarly,
  payoffYearWithEarly,
}: BalanceChartProps) {
  const { t } = useTranslation("common");
  const chartData = data ?? generateAmortizationData();

  return (
    <div
      role="img"
      aria-label={`${title}. ${chartData.length} data points shown.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart
          data={chartData}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="2 2"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tick={{ dy: 5 }}
            interval={5}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tickFormatter={(value) => formatCurrencyCompact(Number(value))}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "6px",
              fontSize: "11px",
              padding: "6px 8px",
            }}
            formatter={(value: any) => formatCurrency(Number(value))}
          />
          {payoffYearWithoutEarly != null && (
            <>
              <ReferenceLine
                x={payoffYearWithoutEarly}
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="4 4"
                strokeOpacity={0.8}
              />
              <ReferenceDot
                x={payoffYearWithoutEarly}
                y={0}
                r={4}
                fill="hsl(var(--primary))"
                stroke="hsl(var(--background))"
                strokeWidth={1}
              />
            </>
          )}
          {payoffYearWithEarly != null &&
            payoffYearWithEarly !== payoffYearWithoutEarly && (
              <>
                <ReferenceLine
                  x={payoffYearWithEarly}
                  stroke="hsl(var(--success))"
                  strokeWidth={2}
                />
                <ReferenceDot
                  x={payoffYearWithEarly}
                  y={0}
                  r={5}
                  fill="hsl(var(--success))"
                  stroke="hsl(var(--background))"
                  strokeWidth={1}
                />
              </>
            )}
          <Line
            type="monotone"
            dataKey="balance"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={false}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface InterestBreakdownChartProps {
  title?: string;
  formatCurrency?: CurrencyFormatter;
  formatCurrencyCompact?: CurrencyFormatter;
  /** Optional formatter for X-axis ticks (e.g. month index → "М12") */
  xAxisTickFormatter?: (value: number) => string;
  /** X-axis tick interval (default 5 for yearly; use e.g. 11 for monthly to show every 12th) */
  xAxisInterval?: number;
  data?: {
    year: number;
    balance: number;
    paid: number;
    interest: number;
  }[];
}

export function InterestBreakdownChart({
  title = "Payment Breakdown",
  formatCurrency = defaultFormatCurrency,
  formatCurrencyCompact = defaultFormatCurrencyCompact,
  xAxisTickFormatter,
  xAxisInterval = 5,
  data,
}: InterestBreakdownChartProps) {
  const { t } = useTranslation("common");
  const chartData = data ?? generateAmortizationData();

  return (
    <div
      role="img"
      aria-label={`${title}. ${chartData.length} bars shown for principal and interest.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={chartData}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="2 2"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tick={{ dy: 5 }}
            interval={xAxisInterval}
            tickFormatter={
              xAxisTickFormatter
                ? (value: number) => xAxisTickFormatter(value)
                : undefined
            }
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tickFormatter={(value) => formatCurrencyCompact(Number(value))}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "6px",
              fontSize: "11px",
              padding: "6px 8px",
            }}
            formatter={(value: any) => formatCurrency(Number(value))}
          />
          <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }} />
          <Bar
            dataKey="paid"
            fill="hsl(var(--primary))"
            name={t("calculator.charts.labels.principal")}
          />
          <Bar
            dataKey="interest"
            fill="hsl(var(--accent))"
            name={t("calculator.charts.labels.interest")}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface CumulativeChartProps {
  title?: string;
  formatCurrency?: CurrencyFormatter;
  formatCurrencyCompact?: CurrencyFormatter;
  data?: {
    year: number;
    totalPaid: number;
    totalInterest: number;
  }[];
}

export function CumulativeChart({
  title = "Cumulative Payments",
  formatCurrency = defaultFormatCurrency,
  formatCurrencyCompact = defaultFormatCurrencyCompact,
  data,
}: CumulativeChartProps) {
  const { t } = useTranslation("common");
  const chartData =
    data ??
    (() => {
      const baseData = generateAmortizationData();
      let cumulativePaid = 0;
      let cumulativeInterest = 0;
      return baseData.map((item) => {
        cumulativePaid += item.paid;
        cumulativeInterest += item.interest;
        return {
          year: item.year,
          totalPaid: Math.round(cumulativePaid),
          totalInterest: Math.round(cumulativeInterest),
        };
      });
    })();

  return (
    <div
      role="img"
      aria-label={`${title}. ${chartData.length} cumulative points shown.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart
          data={chartData}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="2 2"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tick={{ dy: 5 }}
            interval={5}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tickFormatter={(value) => formatCurrencyCompact(Number(value))}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "6px",
              fontSize: "11px",
              padding: "6px 8px",
            }}
            formatter={(value: any) => formatCurrency(Number(value))}
          />
          <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }} />
          <Line
            type="monotone"
            dataKey="totalPaid"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={false}
            name={t("calculator.charts.labels.totalPrincipal")}
            isAnimationActive={true}
          />
          <Line
            type="monotone"
            dataKey="totalInterest"
            stroke="hsl(var(--accent))"
            strokeWidth={2}
            dot={false}
            name={t("calculator.charts.labels.totalInterest")}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface PrincipalInterestChartProps {
  title?: string;
  principal?: number;
  totalInterest?: number;
  overpaymentPercent?: number;
  formatCurrency?: CurrencyFormatter;
}

export function PrincipalInterestChart({
  title = "Total Breakdown",
  principal = 100000,
  totalInterest = 64530,
  overpaymentPercent,
  formatCurrency = defaultFormatCurrency,
}: PrincipalInterestChartProps) {
  const { t } = useTranslation("common");
  const data = [
    { name: t("calculator.charts.labels.principal"), value: principal },
    { name: t("calculator.charts.labels.interest"), value: totalInterest },
  ];

  const interestPercent =
    overpaymentPercent !== undefined
      ? overpaymentPercent.toFixed(1)
      : principal > 0
        ? ((totalInterest / principal) * 100).toFixed(1)
        : "0.0";

  return (
    <div
      role="img"
      aria-label={`${title}. ${t("calculator.charts.labels.principal")} ${formatCurrency(
        principal,
      )}. ${t("calculator.charts.labels.interest")} ${formatCurrency(
        totalInterest,
      )}.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-4">{title}</h3>
      <div className="flex flex-col md:flex-row gap-6 items-center justify-center">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
            >
              <Cell fill="hsl(var(--primary))" />
              <Cell fill="hsl(var(--accent))" />
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "6px",
                fontSize: "11px",
              }}
              formatter={(value: any) => formatCurrency(Number(value))}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="flex flex-col gap-3 min-w-[180px]">
          <div className="flex items-center gap-3">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: "hsl(var(--primary))" }}
            ></div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("calculator.charts.labels.principal")}
              </p>
              <p className="font-semibold text-sm text-foreground">
                {formatCurrency(principal)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: "hsl(var(--accent))" }}
            ></div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("calculator.charts.labels.interest")}
              </p>
              <p className="font-semibold text-sm text-foreground">
                {formatCurrency(totalInterest)}
              </p>
            </div>
          </div>
          <div className="mt-2 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground mb-1">
              {t("calculator.stats.overpayment")}
            </p>
            <p className="font-bold text-base text-accent">
              {interestPercent}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CalculatorStatsProps {
  monthlyPayment?: number;
  /** First payment amount (for differentiated schedule). When set with monthlyPaymentEnd, shows range "from X to Y". */
  monthlyPaymentStart?: number;
  /** Last payment amount (for differentiated schedule). */
  monthlyPaymentEnd?: number;
  totalInterest?: number;
  totalDebt?: number;
  overpaymentPercent?: number;
  formatCurrency?: CurrencyFormatter;
  testIdPrefix?: string;
}

export function CalculatorStats({
  monthlyPayment = 536.82,
  monthlyPaymentStart,
  monthlyPaymentEnd,
  totalInterest = 64530,
  totalDebt = 164530,
  overpaymentPercent = 13.23,
  formatCurrency = defaultFormatCurrency,
  testIdPrefix,
}: CalculatorStatsProps) {
  const { t } = useTranslation("common");
  const monthlyPaymentId = testIdPrefix
    ? `${testIdPrefix}-monthly-payment`
    : undefined;
  const totalInterestId = testIdPrefix
    ? `${testIdPrefix}-total-interest`
    : undefined;
  const totalDebtId = testIdPrefix ? `${testIdPrefix}-total-debt` : undefined;
  const overpaymentId = testIdPrefix
    ? `${testIdPrefix}-overpayment`
    : undefined;

  const showPaymentRange =
    monthlyPaymentStart != null &&
    monthlyPaymentEnd != null &&
    Math.abs(monthlyPaymentStart - monthlyPaymentEnd) > 0.01;
  const paymentDisplay = showPaymentRange ? (
    t("calculator.stats.monthlyPaymentRange", {
      first: formatCurrency(monthlyPaymentStart),
      last: formatCurrency(monthlyPaymentEnd),
    })
  ) : (
    formatCurrency(monthlyPayment)
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="bg-white border border-border rounded-lg p-4">
        <p className="text-xs text-muted-foreground mb-1">
          {t("calculator.stats.monthlyPayment")}
        </p>
        <p className="font-bold text-lg md:text-xl text-primary">
          <span data-testid={monthlyPaymentId}>{paymentDisplay}</span>
        </p>
      </div>

      <div className="bg-white border border-border rounded-lg p-4">
        <p className="text-xs text-muted-foreground mb-1">
          {t("calculator.stats.accruedInterest")}
        </p>
        <p className="font-bold text-lg md:text-xl text-accent">
          <span data-testid={totalInterestId}>
            {formatCurrency(totalInterest)}
          </span>
        </p>
      </div>

      <div className="bg-white border border-border rounded-lg p-4">
        <p className="text-xs text-muted-foreground mb-1">
          {t("calculator.stats.debtPlusInterest")}
        </p>
        <p className="font-bold text-lg md:text-xl text-foreground">
          <span data-testid={totalDebtId}>{formatCurrency(totalDebt)}</span>
        </p>
      </div>

      <div className="bg-white border border-border rounded-lg p-4">
        <p className="text-xs text-muted-foreground mb-1">
          {t("calculator.stats.overpayment")}
        </p>
        <p className="font-bold text-lg md:text-xl text-orange-600">
          <span data-testid={overpaymentId}>
            {overpaymentPercent.toFixed(2)}%
          </span>
        </p>
      </div>
    </div>
  );
}

/** Annual inflation rates by year (bar chart). */
export interface InflationRatesChartProps {
  title?: string;
  data: { year: string; rate: number }[];
  rateLabel?: string;
}

export function InflationRatesChart({
  title = "Annual inflation rates",
  data,
  rateLabel = "Rate (%)",
}: InflationRatesChartProps) {
  if (!data.length) return null;
  return (
    <div
      role="img"
      aria-label={`${title}. ${data.length} years.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={data}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="2 2"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tick={{ dy: 5 }}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tickFormatter={(value) => `${Number(value)}%`}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "6px",
              fontSize: "11px",
              padding: "6px 8px",
            }}
            formatter={(value: unknown) => `${Number(value).toFixed(2)}%`}
          />
          <Bar dataKey="rate" fill="hsl(var(--primary))" name={rateLabel} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Cumulative price index (base 100 at start of period). */
export interface InflationCumulativeChartProps {
  title?: string;
  data: { year: number; index: number }[];
  indexLabel?: string;
}

export function InflationCumulativeChart({
  title = "Cumulative price index",
  data,
  indexLabel = "Index",
}: InflationCumulativeChartProps) {
  if (!data.length) return null;
  return (
    <div
      role="img"
      aria-label={`${title}. ${data.length} points.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart
          data={data}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="2 2"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tick={{ dy: 5 }}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tickFormatter={(value) => String(Number(value).toFixed(0))}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "6px",
              fontSize: "11px",
              padding: "6px 8px",
            }}
            formatter={(value: unknown) => Number(value).toFixed(2)}
          />
          <Line
            type="monotone"
            dataKey="index"
            stroke="hsl(var(--accent))"
            strokeWidth={2}
            dot={{ r: 3 }}
            name={indexLabel}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Progressive (cumulative) inflation in percent over the period. */
export interface InflationProgressiveChartProps {
  title?: string;
  data: { year: number; cumulativePercent: number }[];
  percentLabel?: string;
}

export function InflationProgressiveChart({
  title = "Progressive inflation over period",
  data,
  percentLabel = "Cumulative inflation (%)",
}: InflationProgressiveChartProps) {
  if (!data.length) return null;
  return (
    <div
      role="img"
      aria-label={`${title}. ${data.length} points.`}
      className="bg-white border border-border rounded-lg p-4 md:p-5"
    >
      <h3 className="font-semibold text-sm text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart
          data={data}
          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="2 2"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tick={{ dy: 5 }}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            style={{ fontSize: "11px" }}
            tickFormatter={(value) => `${Number(value).toFixed(0)}%`}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "6px",
              fontSize: "11px",
              padding: "6px 8px",
            }}
            formatter={(value: unknown) => `${Number(value).toFixed(2)}%`}
          />
          <Line
            type="monotone"
            dataKey="cumulativePercent"
            stroke="hsl(var(--chart-2, var(--primary)))"
            strokeWidth={2}
            dot={{ r: 3 }}
            name={percentLabel}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
