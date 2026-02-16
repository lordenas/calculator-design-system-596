/**
 * Клиентская обёртка расчёта отпускных: подставляет праздничные дни из производственного календаря РФ.
 */

import {
  calcOtpusknye,
  type OtpusknyeInput,
  type OtpusknyeResult,
} from "@shared/otpusknye";
import { getHolidayDatesInRange } from "@shared/production-calendar-ru";

export type { OtpusknyeInput, OtpusknyeResult } from "@shared/otpusknye";
export { calcOtpusknye, AVG_DAYS_PER_MONTH } from "@shared/otpusknye";

/**
 * Рассчитывает отпускные и подставляет список праздничных дней в отпуске (для РФ)
 * из производственного календаря, если holidayDatesInVacation не задан.
 */
export function calcOtpusknyeWithHolidays(
  input: OtpusknyeInput
): OtpusknyeResult | null {
  const holidayDates =
    input.holidayDatesInVacation?.length !== undefined &&
    input.holidayDatesInVacation.length > 0
      ? input.holidayDatesInVacation
      : getHolidayDatesInRange(input.vacationStart, input.vacationEnd);

  return calcOtpusknye({
    ...input,
    holidayDatesInVacation: holidayDates,
  });
}
