/**
 * VAT calculation: add VAT to amount or exclude VAT from amount.
 * All amounts rounded to 2 decimal places.
 */

export type VatResult = {
  amountExcl: number;
  vatAmount: number;
  amountWithVat: number;
  rateUsed: number;
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Add VAT to amount (exclusive of tax).
 * amountWithVat = amountExcl * (1 + rate/100)
 */
export function addVat(amountExcl: number, ratePercent: number): VatResult {
  const rate = Math.max(0, Math.min(100, ratePercent));
  const vatAmount = round2((amountExcl * rate) / 100);
  const amountWithVat = round2(amountExcl + vatAmount);
  return {
    amountExcl: round2(amountExcl),
    vatAmount,
    amountWithVat,
    rateUsed: rate,
  };
}

/**
 * Exclude VAT from amount (inclusive of tax).
 * amountExcl = amountWithVat / (1 + rate/100)
 */
export function excludeVat(amountWithVat: number, ratePercent: number): VatResult {
  const rate = Math.max(0, Math.min(100, ratePercent));
  if (rate >= 100) {
    return {
      amountExcl: 0,
      vatAmount: round2(amountWithVat),
      amountWithVat: round2(amountWithVat),
      rateUsed: rate,
    };
  }
  const amountExcl = round2(amountWithVat / (1 + rate / 100));
  const vatAmount = round2(amountWithVat - amountExcl);
  return {
    amountExcl,
    vatAmount,
    amountWithVat: round2(amountWithVat),
    rateUsed: rate,
  };
}
