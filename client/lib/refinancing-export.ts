import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";
import type { RefinancingScheduleRow } from "./refinancing";
import type { SchedulePeriod } from "./refinancing";

/** Font is loaded from project: public/fonts/Roboto-Regular.ttf (run `pnpm run setup:fonts` once) */
const PDF_FONT_PATH = "/fonts/Roboto-Regular.ttf";

let cachedFontBase64: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunk = 8192;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(
      null,
      bytes.subarray(i, i + chunk) as unknown as number[],
    );
  }
  return typeof btoa !== "undefined" ? btoa(binary) : "";
}

async function getPdfFontBase64(): Promise<string> {
  if (cachedFontBase64) return cachedFontBase64;
  const res = await fetch(PDF_FONT_PATH);
  if (!res.ok) throw new Error("PDF font not found. Run: pnpm run setup:fonts");
  const buffer = await res.arrayBuffer();
  cachedFontBase64 = arrayBufferToBase64(buffer);
  return cachedFontBase64;
}

export type TableExportColumns = {
  year: string;
  month: string;
  payment: string;
  principal: string;
  interest: string;
  balance: string;
  total: string;
};

export type TableTotals = {
  payment: number;
  principal: number;
  interest: number;
};

function buildTableData(
  rows: RefinancingScheduleRow[],
  totals: TableTotals,
  period: SchedulePeriod,
  columns: TableExportColumns,
  formatCurrency: (value: number, digits?: number) => string,
): { headers: string[]; bodyRows: (string | number)[][]; footerRow: (string | number)[] } {
  const headers =
    period === "month"
      ? [columns.year, columns.month, columns.payment, columns.principal, columns.interest, columns.balance]
      : [columns.year, columns.payment, columns.principal, columns.interest, columns.balance];

  const bodyRows = rows.map((row) => {
    if (period === "month" && row.month != null) {
      return [
        row.year,
        row.month,
        formatCurrency(row.payment, 2),
        formatCurrency(row.principal, 2),
        formatCurrency(row.interest, 2),
        formatCurrency(row.balance, 2),
      ];
    }
    return [
      row.year,
      formatCurrency(row.payment, 2),
      formatCurrency(row.principal, 2),
      formatCurrency(row.interest, 2),
      formatCurrency(row.balance, 2),
    ];
  });

  const footerRow =
    period === "month"
      ? [columns.total, "", formatCurrency(totals.payment, 2), formatCurrency(totals.principal, 2), formatCurrency(totals.interest, 2), formatCurrency(0, 2)]
      : [columns.total, formatCurrency(totals.payment, 2), formatCurrency(totals.principal, 2), formatCurrency(totals.interest, 2), formatCurrency(0, 2)];

  return { headers, bodyRows, footerRow };
}

export function exportTableToExcel(
  rows: RefinancingScheduleRow[],
  totals: TableTotals,
  period: SchedulePeriod,
  columns: TableExportColumns,
  formatCurrency: (value: number, digits?: number) => string,
  filename = "refinancing-schedule.xlsx",
): void {
  const { headers, bodyRows, footerRow } = buildTableData(
    rows,
    totals,
    period,
    columns,
    formatCurrency,
  );
  const data = [headers, ...bodyRows, footerRow];
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Schedule");
  XLSX.writeFile(wb, filename);
}

export async function exportTableToPdf(
  rows: RefinancingScheduleRow[],
  totals: TableTotals,
  period: SchedulePeriod,
  columns: TableExportColumns,
  formatCurrency: (value: number, digits?: number) => string,
  filename = "refinancing-schedule.pdf",
): Promise<void> {
  const { headers, bodyRows, footerRow } = buildTableData(
    rows,
    totals,
    period,
    columns,
    formatCurrency,
  );
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  let fontName: string | undefined;
  try {
    const fontBase64 = await getPdfFontBase64();
    doc.addFileToVFS("Roboto-Regular.ttf", fontBase64);
    doc.addFont(
      "Roboto-Regular.ttf",
      "Roboto",
      "normal",
      undefined,
      "Identity-H",
    );
    doc.setFont("Roboto", "normal");
    fontName = "Roboto";
  } catch {
    // Fallback: keep default font if Roboto fails to load (e.g. offline)
  }
  const fontStyle = fontName ? { font: fontName } : {};
  const forceNormal = fontName ? { fontStyle: "normal" as const } : {};
  autoTable(doc, {
    head: [headers],
    body: bodyRows,
    foot: [footerRow],
    showHead: "everyPage",
    showFoot: "lastPage",
    theme: "grid",
    styles: { fontSize: 8, ...fontStyle },
    headStyles: {
      fillColor: [200, 200, 200],
      ...fontStyle,
      ...forceNormal,
    },
    bodyStyles: fontStyle,
    footStyles: {
      fillColor: [220, 220, 220],
      ...fontStyle,
      ...forceNormal,
    },
  });
  doc.save(filename);
}

export function printTable(
  rows: RefinancingScheduleRow[],
  totals: TableTotals,
  period: SchedulePeriod,
  columns: TableExportColumns,
  formatCurrency: (value: number, digits?: number) => string,
  title = "Refinancing schedule",
): void {
  const { headers, bodyRows, footerRow } = buildTableData(
    rows,
    totals,
    period,
    columns,
    formatCurrency,
  );
  const theadCells = headers.map((h) => `<th style="border:1px solid #333;padding:6px 8px;text-align:left;background:#eee;">${escapeHtml(h)}</th>`).join("");
  const bodyTrs = bodyRows
    .map(
      (row) =>
        `<tr>${row.map((c) => `<td style="border:1px solid #333;padding:4px 8px;">${escapeHtml(String(c))}</td>`).join("")}</tr>`,
    )
    .join("");
  const footCells = footerRow.map((c) => `<td style="border:1px solid #333;padding:6px 8px;font-weight:bold;background:#eee;">${escapeHtml(String(c))}</td>`).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body style="font-family:sans-serif;padding:16px;"><h2>${escapeHtml(title)}</h2><table style="border-collapse:collapse;width:100%;"><thead><tr>${theadCells}</tr></thead><tbody>${bodyTrs}</tbody><tfoot><tr>${footCells}</tr></tfoot></table></body></html>`;
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.focus();
  w.onload = () => {
    w.print();
    w.close();
  };
  // Fallback if onload fires before print dialog
  setTimeout(() => {
    try {
      if (w.closed) return;
      w.print();
      w.close();
    } catch {
      // ignore
    }
  }, 500);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PDF_PAGE_MARGIN_MM = 10;

export async function exportFullToPdf(
  element: HTMLElement,
  filename = "refinancing-calculation.pdf",
  scale = 2,
): Promise<void> {
  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
  });
  const imgData = canvas.toDataURL("image/png");
  const imgW = canvas.width;
  const imgH = canvas.height;
  const a4W = 210;
  const a4H = 297;
  const margin = PDF_PAGE_MARGIN_MM;
  const contentW = a4W - 2 * margin;
  const contentH = a4H - 2 * margin;
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const ratio = imgW / imgH;
  let w = contentW;
  let h = contentW / ratio;
  if (h > contentH) {
    h = contentH;
    w = contentH * ratio;
  }
  const x = margin + (contentW - w) / 2;
  const y = margin;
  pdf.addImage(imgData, "PNG", x, y, w, h);
  pdf.save(filename);
}
