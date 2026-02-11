/**
 * Сумма прописью для рублей: целая часть в словах + " рублей XX копеек".
 * Округление до целых рублей: копейки всегда "00".
 */

const ones = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
const onesFem = ["", "одна", "две", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
const tens = ["", "десять", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

function tripleToWords(value: number, useFem: boolean): string {
  const o = value % 10;
  const t = Math.floor((value % 100) / 10);
  const h = Math.floor(value / 100);
  const parts: string[] = [];
  if (h > 0) parts.push(hundreds[h]);
  if (t === 1) {
    parts.push(teens[o]);
  } else {
    if (t > 0) parts.push(tens[t]);
    const words = useFem ? onesFem : ones;
    if (o > 0) parts.push(words[o]);
  }
  return parts.join(" ");
}

/** Целое число (рублей) в словах, затем " рублей 00 копеек" */
export function rublesInWords(amountRubles: number): string {
  const n = Math.max(0, Math.round(amountRubles));
  if (n === 0) return "ноль рублей 00 копеек";

  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1_000);
  const rest = n % 1_000;

  const parts: string[] = [];

  if (millions > 0) {
    const m = tripleToWords(millions, false);
    parts.push(m + " " + plural(millions, "миллион", "миллиона", "миллионов"));
  }
  if (thousands > 0) {
    const th = tripleToWords(thousands, true);
    parts.push(th + " " + plural(thousands, "тысяча", "тысячи", "тысяч"));
  }
  if (rest > 0 || parts.length === 0) {
    const r = tripleToWords(rest, false);
    if (r) parts.push(r);
  }

  const words = parts.join(" ").trim();
  const rub = plural(n, "рубль", "рубля", "рублей");
  return words + " " + rub + " 00 копеек";
}
