export type TermUnit = "years" | "months";
export type PaymentType = "annuity" | "differentiated";
export type RecalcMode = "payment" | "term";
export type RegularPeriod = "1W" | "1M" | "2M" | "3M" | "6M" | "1Y";
export type PaymentDayOption = "issue" | "last" | `day-${number}`;

export type RateChange = {
  id: string;
  startDate: string;
  rate: number;
  recalcMode: RecalcMode;
};

export type OneTimeRepayment = {
  id: string;
  date: string;
  amount: number;
  recalcMode: RecalcMode;
  principalOnly: boolean;
  nextPaymentInterestOnly: boolean;
};

export type RegularRepayment = {
  id: string;
  startDate: string;
  endDate?: string;
  period: RegularPeriod;
  amount: number;
  recalcMode: RecalcMode;
  tieToPaymentDate: boolean;
  principalOnly: boolean;
  nextPaymentInterestOnly: boolean;
};

export type PaymentDayChange = {
  enabled: boolean;
  date: string;
  chargeIntermediateInterest: boolean;
};

export type HolidayPaymentType = "none" | "interest";

export type LoanHoliday = {
  enabled: boolean;
  startDate: string;
  durationMonths: number;
  paymentType: HolidayPaymentType;
};

export type CreditEarlyRepaymentInput = {
  principal: number;
  term: number;
  termUnit: TermUnit;
  issueDate: string;
  annualRate: number;
  rateChanges: RateChange[];
  paymentType: PaymentType;
  paymentDay: PaymentDayOption;
  firstPaymentInterestOnly: boolean;
  skipFirstMonth: boolean;
  increasePaymentToInterest: boolean;
  roundPayment: boolean;
  shiftWeekend: boolean;
  paymentDayChange?: PaymentDayChange;
  earlyRepayments: {
    oneTime: OneTimeRepayment[];
    regular: RegularRepayment[];
  };
  overallMonthlyPaymentEnabled: boolean;
  overallMonthlyPaymentAmount: number;
  loanHoliday?: LoanHoliday;
};

export type ScheduleRow = {
  index: number;
  date: string;
  payment: number;
  interest: number;
  principal: number;
  extraPayment: number;
  balance: number;
  rate: number;
  note?: string;
};

export type ChartYearRow = {
  year: number;
  balance: number;
  paid: number;
  interest: number;
};

export type CumulativeRow = {
  year: number;
  totalPaid: number;
  totalInterest: number;
};

export type CreditEarlyRepaymentResult = {
  schedule: ScheduleRow[];
  monthlyPayment: number;
  totalInterest: number;
  totalPayment: number;
  totalPrincipal: number;
  overpaymentPercent: number;
  yearlyBreakdown: ChartYearRow[];
  cumulative: CumulativeRow[];
  totalEarlyRepayments: number;
  savingsFromEarlyRepayments: number;
  termReductionMonths: number;
};

const toDate = (value: string) => {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addMonths = (date: Date, months: number) => {
  const next = new Date(date.getTime());
  const desiredMonth = next.getMonth() + months;
  const desiredYear = next.getFullYear() + Math.floor(desiredMonth / 12);
  const normalizedMonth = ((desiredMonth % 12) + 12) % 12;
  next.setFullYear(desiredYear, normalizedMonth, 1);
  const lastDay = new Date(desiredYear, normalizedMonth + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), lastDay));
  return next;
};

const addDays = (date: Date, days: number) => {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
};

const lastDayOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

const shiftWeekendIfNeeded = (date: Date, enabled: boolean) => {
  if (!enabled) {
    return date;
  }
  const weekday = date.getDay();
  if (weekday === 6) {
    return addDays(date, 2);
  }
  if (weekday === 0) {
    return addDays(date, 1);
  }
  return date;
};

const daysBetween = (d1: Date, d2: Date): number =>
  Math.max(0, Math.round((d2.getTime() - d1.getTime()) / 86400000));

const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const daysInYear = (date: Date): number =>
  isLeapYear(date.getFullYear()) ? 366 : 365;

const calcAnnuityPayment = (
  balance: number,
  monthlyRate: number,
  months: number,
) => {
  if (months <= 0) {
    return 0;
  }
  if (monthlyRate === 0) {
    return balance / months;
  }
  const factor = Math.pow(1 + monthlyRate, months);
  return (balance * monthlyRate * factor) / (factor - 1);
};

const calcAnnuityTerm = (
  balance: number,
  monthlyRate: number,
  payment: number,
) => {
  if (balance <= 0) {
    return 0;
  }
  if (monthlyRate === 0) {
    return payment > 0 ? Math.ceil(balance / payment) : 0;
  }
  if (payment <= balance * monthlyRate) {
    return 0;
  }
  const numerator = Math.log(payment / (payment - balance * monthlyRate));
  const denominator = Math.log(1 + monthlyRate);
  return Math.ceil(numerator / denominator);
};

const getPaymentDate = (
  issueDate: Date,
  monthIndex: number,
  paymentDay: PaymentDayOption,
  skipFirstMonth: boolean,
) => {
  const offset = skipFirstMonth ? 1 : 0;
  const base = addMonths(issueDate, monthIndex + offset);
  let day = base.getDate();

  if (paymentDay === "issue") {
    day = issueDate.getDate();
  } else if (paymentDay === "last") {
    day = lastDayOfMonth(base);
  } else if (paymentDay.startsWith("day-")) {
    const parsed = Number(paymentDay.replace("day-", ""));
    day = Number.isFinite(parsed) ? parsed : base.getDate();
  }

  const lastDay = lastDayOfMonth(base);
  base.setDate(Math.min(day, lastDay));
  return base;
};

const isDateWithinRange = (value: Date, start?: Date, end?: Date) => {
  if (start && value < start) {
    return false;
  }
  if (end && value > end) {
    return false;
  }
  return true;
};

const generateRegularOccurrences = (repayment: RegularRepayment) => {
  const start = toDate(repayment.startDate);
  if (!start) {
    return [];
  }
  const end = repayment.endDate ? toDate(repayment.endDate) : null;
  if (repayment.tieToPaymentDate) {
    return [];
  }
  const occurrences: Date[] = [];
  let current = start;
  const maxIterations = 600;
  let count = 0;

  while (current && count < maxIterations) {
    if (end && current > end) {
      break;
    }
    occurrences.push(current);
    switch (repayment.period) {
      case "1W":
        current = addDays(current, 7);
        break;
      case "1M":
        current = addMonths(current, 1);
        break;
      case "2M":
        current = addMonths(current, 2);
        break;
      case "3M":
        current = addMonths(current, 3);
        break;
      case "6M":
        current = addMonths(current, 6);
        break;
      case "1Y":
        current = addMonths(current, 12);
        break;
      default:
        current = addMonths(current, 1);
        break;
    }
    count += 1;
  }

  return occurrences;
};

export const calculateCreditEarlyRepayment = (
  input: CreditEarlyRepaymentInput,
): CreditEarlyRepaymentResult => {
  const issueDate = toDate(input.issueDate);
  if (!issueDate || input.principal <= 0 || input.term <= 0) {
    return {
      schedule: [],
      monthlyPayment: 0,
      totalInterest: 0,
      totalPayment: 0,
      totalPrincipal: 0,
      overpaymentPercent: 0,
      yearlyBreakdown: [],
      cumulative: [],
      totalEarlyRepayments: 0,
      savingsFromEarlyRepayments: 0,
      termReductionMonths: 0,
    };
  }

  const termMonths = input.termUnit === "years" ? input.term * 12 : input.term;
  const sortedRateChanges = [...input.rateChanges]
    .filter((item) => item.startDate && item.rate >= 0)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const oneTime = input.earlyRepayments.oneTime
    .filter((item) => item.date && item.amount > 0)
    .map((item) => ({
      ...item,
      dateObj: toDate(item.date),
    }))
    .filter(
      (item): item is OneTimeRepayment & { dateObj: Date } =>
        item.dateObj !== null,
    );
  const regular = input.earlyRepayments.regular.filter(
    (item) => item.startDate && item.amount > 0,
  );
  const regularOccurrences = regular.flatMap((item) =>
    generateRegularOccurrences(item).map((date) => ({
      repayment: item,
      date,
    })),
  );

  let balance = input.principal;
  let remainingMonths = termMonths;
  let currentAnnualRate = input.annualRate / 100;
  let currentMonthlyRate = currentAnnualRate / 12;
  let currentMonthlyPayment =
    input.paymentType === "annuity"
      ? calcAnnuityPayment(balance, currentMonthlyRate, remainingMonths)
      : 0;
  let currentPrincipalPayment =
    input.paymentType === "differentiated"
      ? balance / Math.max(1, remainingMonths)
      : 0;
  let rateChangeIndex = 0;
  let totalInterest = 0;
  let totalPayment = 0;
  let totalPrincipal = 0;
  let nextPaymentInterestOnly = input.firstPaymentInterestOnly;

  const schedule: ScheduleRow[] = [];
  let prevPaymentDate = issueDate;
  const overrideDate = input.paymentDayChange?.enabled
    ? toDate(input.paymentDayChange.date)
    : null;
  const holidayStart = input.loanHoliday?.enabled
    ? toDate(input.loanHoliday.startDate)
    : null;
  const holidayEnd =
    input.loanHoliday?.enabled && holidayStart
      ? addMonths(holidayStart, input.loanHoliday.durationMonths)
      : null;

  // Process early repayments that fall on or before the issue date.
  // Calcus.ru applies these before any interest is calculated, reducing
  // the balance so the first period accrues interest on the lower amount.
  const issueDateEvents = [
    ...oneTime
      .filter((item) => item.dateObj.getTime() <= issueDate.getTime())
      .map((item) => ({
        amount: item.amount,
        recalcMode: item.recalcMode,
        nextInterestOnly: item.nextPaymentInterestOnly,
      })),
    ...regularOccurrences
      .filter((item) => item.date.getTime() <= issueDate.getTime())
      .map((item) => ({
        amount: item.repayment.amount,
        recalcMode: item.repayment.recalcMode,
        nextInterestOnly: item.repayment.nextPaymentInterestOnly,
      })),
  ];

  if (issueDateEvents.length > 0) {
    let issueDateExtra = 0;
    let issueDateRecalc: RecalcMode | null = null;
    for (const evt of issueDateEvents) {
      issueDateExtra += evt.amount;
      if (evt.nextInterestOnly) {
        nextPaymentInterestOnly = true;
      }
      if (evt.recalcMode === "term") {
        issueDateRecalc = "term";
      } else if (!issueDateRecalc) {
        issueDateRecalc = "payment";
      }
    }

    balance -= issueDateExtra;
    if (balance < 0) {
      balance = 0;
    }

    if (issueDateRecalc) {
      if (input.paymentType === "annuity") {
        if (issueDateRecalc === "term") {
          const newTerm = calcAnnuityTerm(
            balance,
            currentMonthlyRate,
            currentMonthlyPayment,
          );
          remainingMonths = newTerm || remainingMonths;
        } else {
          currentMonthlyPayment = calcAnnuityPayment(
            balance,
            currentMonthlyRate,
            remainingMonths,
          );
        }
      } else {
        if (issueDateRecalc === "term") {
          const newTerm = Math.ceil(balance / currentPrincipalPayment);
          remainingMonths = newTerm || remainingMonths;
        } else {
          currentPrincipalPayment = balance / Math.max(1, remainingMonths);
        }
      }
    }

    totalPayment += issueDateExtra;
    totalPrincipal += issueDateExtra;

    schedule.push({
      index: 0,
      date: formatDate(issueDate),
      payment: 0,
      interest: 0,
      principal: 0,
      extraPayment: issueDateExtra,
      balance,
      rate: currentAnnualRate * 100,
      note: "Early repayment on issue date",
    });
  }

  const maxIterations = termMonths + 240;
  for (let index = 1; index <= maxIterations && balance > 0; index += 1) {
    const basePaymentDate =
      index === 1 && overrideDate
        ? overrideDate
        : getPaymentDate(
            issueDate,
            index,
            input.paymentDay,
            input.skipFirstMonth,
          );
    let paymentDate = shiftWeekendIfNeeded(basePaymentDate, input.shiftWeekend);

    if (
      index === 1 &&
      overrideDate &&
      input.paymentDayChange?.chargeIntermediateInterest
    ) {
      const expectedFirst = getPaymentDate(
        issueDate,
        1,
        input.paymentDay,
        input.skipFirstMonth,
      );
      if (overrideDate.getTime() - expectedFirst.getTime() > 31 * 86400000) {
        const intermediateDate = shiftWeekendIfNeeded(
          addMonths(expectedFirst, 1),
          input.shiftWeekend,
        );
        const intDays = daysBetween(prevPaymentDate, intermediateDate);
        const intYearDays = daysInYear(intermediateDate);
        const intermediateInterest =
          (balance * currentAnnualRate * intDays) / intYearDays;
        totalInterest += intermediateInterest;
        totalPayment += intermediateInterest;
        schedule.push({
          index: 0,
          date: formatDate(intermediateDate),
          payment: intermediateInterest,
          interest: intermediateInterest,
          principal: 0,
          extraPayment: 0,
          balance: balance,
          rate: currentAnnualRate * 100,
          note: "Intermediate interest payment",
        });
        prevPaymentDate = intermediateDate;
      }
    }

    while (
      rateChangeIndex < sortedRateChanges.length &&
      sortedRateChanges[rateChangeIndex].startDate &&
      toDate(sortedRateChanges[rateChangeIndex].startDate) &&
      toDate(sortedRateChanges[rateChangeIndex].startDate) <= paymentDate
    ) {
      const change = sortedRateChanges[rateChangeIndex];
      currentAnnualRate = change.rate / 100;
      currentMonthlyRate = currentAnnualRate / 12;
      if (input.paymentType === "annuity") {
        if (change.recalcMode === "payment") {
          currentMonthlyPayment = calcAnnuityPayment(
            balance,
            currentMonthlyRate,
            remainingMonths,
          );
        } else {
          const newTerm = calcAnnuityTerm(
            balance,
            currentMonthlyRate,
            currentMonthlyPayment,
          );
          remainingMonths = newTerm || remainingMonths;
        }
      } else {
        if (change.recalcMode === "payment") {
          currentPrincipalPayment = balance / Math.max(1, remainingMonths);
        } else {
          const newTerm = Math.ceil(balance / currentPrincipalPayment);
          remainingMonths = newTerm || remainingMonths;
        }
      }
      rateChangeIndex += 1;
    }

    const periodDays = daysBetween(prevPaymentDate, paymentDate);
    const periodYearDays = daysInYear(paymentDate);
    const interest =
      (balance * currentAnnualRate * periodDays) / periodYearDays;
    const isHoliday =
      input.loanHoliday?.enabled &&
      holidayStart &&
      holidayEnd &&
      isDateWithinRange(paymentDate, holidayStart, holidayEnd);

    let payment =
      input.paymentType === "annuity"
        ? currentMonthlyPayment
        : currentPrincipalPayment + interest;
    let principalPayment = payment - interest;
    let note = "";

    if (nextPaymentInterestOnly) {
      payment = interest;
      principalPayment = 0;
      note = "Interest-only payment";
      nextPaymentInterestOnly = false;
    }

    if (isHoliday && input.loanHoliday) {
      if (input.loanHoliday.paymentType === "interest") {
        // Pay only interest, no principal reduction
        payment = interest;
        principalPayment = 0;
      } else {
        // "none" - no payment at all, interest capitalizes
        payment = 0;
        principalPayment = -interest; // negative = interest added to balance
      }
      note = "Loan holiday";
    }

    if (input.increasePaymentToInterest && payment < interest) {
      payment = interest;
      principalPayment = 0;
      note = note || "Payment adjusted to interest";
    }

    if (input.roundPayment) {
      payment = Math.round(payment);
      principalPayment = payment - interest;
    }

    balance -= principalPayment;

    const extraEvents = oneTime.filter(
      (item) => item.dateObj > prevPaymentDate && item.dateObj <= paymentDate,
    );

    const regularEvents = regularOccurrences.filter(
      (item) => item.date > prevPaymentDate && item.date <= paymentDate,
    );

    const tiedRegularEvents = regular.filter((item) => item.tieToPaymentDate);
    const tiedEvents = tiedRegularEvents.filter((item) => {
      const start = toDate(item.startDate);
      const end = item.endDate ? toDate(item.endDate) : null;
      return start && isDateWithinRange(paymentDate, start, end);
    });

    const extraPayments = [
      ...extraEvents.map((item) => ({
        amount: item.amount,
        recalcMode: item.recalcMode,
        nextPaymentInterestOnly: item.nextPaymentInterestOnly,
      })),
      ...regularEvents.map((item) => ({
        amount: item.repayment.amount,
        recalcMode: item.repayment.recalcMode,
        nextPaymentInterestOnly: item.repayment.nextPaymentInterestOnly,
      })),
      ...tiedEvents.map((item) => ({
        amount: item.amount,
        recalcMode: item.recalcMode,
        nextPaymentInterestOnly: item.nextPaymentInterestOnly,
      })),
    ];

    const extraFromOverall =
      input.overallMonthlyPaymentEnabled &&
      input.overallMonthlyPaymentAmount > 0
        ? Math.max(0, input.overallMonthlyPaymentAmount - payment)
        : 0;

    if (extraFromOverall > 0) {
      extraPayments.push({
        amount: extraFromOverall,
        recalcMode: "term",
        nextPaymentInterestOnly: false,
      });
    }

    let extraPaymentTotal = 0;
    let recalcAfterExtra: RecalcMode | null = null;
    for (const extra of extraPayments) {
      extraPaymentTotal += extra.amount;
      if (extra.nextPaymentInterestOnly) {
        nextPaymentInterestOnly = true;
      }
      if (extra.recalcMode === "term") {
        recalcAfterExtra = "term";
      } else if (!recalcAfterExtra) {
        recalcAfterExtra = "payment";
      }
    }

    if (extraPaymentTotal > 0) {
      balance -= extraPaymentTotal;
    }

    totalInterest += interest;
    totalPayment += payment + extraPaymentTotal;
    totalPrincipal += Math.max(0, principalPayment) + extraPaymentTotal;

    if (balance < 0) {
      balance = 0;
    }

    remainingMonths = Math.max(remainingMonths - 1, 0);

    if (recalcAfterExtra) {
      if (input.paymentType === "annuity") {
        if (recalcAfterExtra === "term") {
          const newTerm = calcAnnuityTerm(
            balance,
            currentMonthlyRate,
            currentMonthlyPayment,
          );
          remainingMonths = newTerm || remainingMonths;
        } else {
          currentMonthlyPayment = calcAnnuityPayment(
            balance,
            currentMonthlyRate,
            remainingMonths,
          );
        }
      } else {
        if (recalcAfterExtra === "term") {
          const newTerm = Math.ceil(balance / currentPrincipalPayment);
          remainingMonths = newTerm || remainingMonths;
        } else {
          currentPrincipalPayment = balance / Math.max(1, remainingMonths);
        }
      }
    }

    schedule.push({
      index,
      date: formatDate(paymentDate),
      payment,
      interest,
      principal: Math.max(0, principalPayment),
      extraPayment: extraPaymentTotal,
      balance,
      rate: currentAnnualRate * 100,
      note,
    });

    prevPaymentDate = paymentDate;
    if (remainingMonths <= 0 && balance <= 0) {
      break;
    }
  }

  const yearlyTotals = new Map<number, ChartYearRow>();
  schedule.forEach((row) => {
    const year = Math.floor((row.index - 1) / 12) + 1;
    const existing = yearlyTotals.get(year);
    if (existing) {
      existing.paid += row.principal + row.extraPayment;
      existing.interest += row.interest;
      existing.balance = row.balance;
    } else {
      yearlyTotals.set(year, {
        year,
        balance: row.balance,
        paid: row.principal + row.extraPayment,
        interest: row.interest,
      });
    }
  });

  const yearlyBreakdown = Array.from(yearlyTotals.values()).sort(
    (a, b) => a.year - b.year,
  );
  let cumulativePaid = 0;
  let cumulativeInterest = 0;
  const cumulative: CumulativeRow[] = yearlyBreakdown.map((row) => {
    cumulativePaid += row.paid;
    cumulativeInterest += row.interest;
    return {
      year: row.year,
      totalPaid: Math.round(cumulativePaid),
      totalInterest: Math.round(cumulativeInterest),
    };
  });

  const monthlyPayment =
    input.paymentType === "annuity" ? currentMonthlyPayment : 0;
  const totalPrincipalValue = schedule.length
    ? schedule.reduce((sum, row) => sum + row.principal + row.extraPayment, 0)
    : 0;
  const totalInterestValue = schedule.length
    ? schedule.reduce((sum, row) => sum + row.interest, 0)
    : 0;
  const totalPaymentValue = schedule.length
    ? schedule.reduce((sum, row) => sum + row.payment + row.extraPayment, 0)
    : 0;
  const overpaymentPercent =
    input.principal > 0
      ? ((totalPaymentValue - input.principal) / input.principal) * 100
      : 0;

  const totalEarlyRepayments = schedule.reduce(
    (sum, row) => sum + row.extraPayment,
    0,
  );

  let baselineTotalPayment = 0;
  const initialMonthlyRate = input.annualRate / 100 / 12;
  if (input.paymentType === "annuity") {
    const baselinePayment = calcAnnuityPayment(
      input.principal,
      initialMonthlyRate,
      termMonths,
    );
    baselineTotalPayment = baselinePayment * termMonths;
  } else {
    const basePrincipalPmt = input.principal / termMonths;
    let bal = input.principal;
    for (let i = 0; i < termMonths; i += 1) {
      baselineTotalPayment += basePrincipalPmt + bal * initialMonthlyRate;
      bal -= basePrincipalPmt;
    }
  }

  const savingsFromEarlyRepayments = Math.max(
    0,
    baselineTotalPayment - totalPaymentValue,
  );

  const actualPaymentMonths = schedule.filter((row) => row.index > 0).length;
  const termReductionMonths = Math.max(0, termMonths - actualPaymentMonths);

  return {
    schedule,
    monthlyPayment,
    totalInterest: totalInterestValue,
    totalPayment: totalPaymentValue,
    totalPrincipal: totalPrincipalValue,
    overpaymentPercent,
    yearlyBreakdown,
    cumulative,
    totalEarlyRepayments,
    savingsFromEarlyRepayments,
    termReductionMonths,
  };
};
