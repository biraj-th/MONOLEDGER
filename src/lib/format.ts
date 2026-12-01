import type { BillingCycle, CurrencyCode } from "./types";

const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; locale: string; decimals: number }
> = {
  USD: { symbol: "$", locale: "en-US", decimals: 2 },
  EUR: { symbol: "€", locale: "de-DE", decimals: 2 },
  GBP: { symbol: "£", locale: "en-GB", decimals: 2 },
  NPR: { symbol: "Rs.", locale: "en-NP", decimals: 2 },
};

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = "USD",
  compact = false
): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.USD;
  if (compact && Math.abs(amount) >= 1000) {
    const k = amount / 1000;
    return `${meta.symbol}${k.toFixed(1)}k`;
  }
  const formatted = Math.abs(amount).toLocaleString("en-US", {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });
  return amount < 0 ? `-${meta.symbol}${formatted}` : `${meta.symbol}${formatted}`;
}

export function formatDateISO(dateStr: string): string {
  if (!dateStr) return "";
  return dateStr.slice(0, 10);
}

export function monthlyEquivalent(amount: number, cycle: BillingCycle): number {
  if (cycle === "Annual") return amount / 12;
  if (cycle === "Quarterly") return amount / 3;
  return amount;
}

export function annualEquivalent(amount: number, cycle: BillingCycle): number {
  if (cycle === "Annual") return amount;
  if (cycle === "Quarterly") return amount * 4;
  return amount * 12;
}

export function daysUntil(dateStr: string): number {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 999;
  const target = new Date(y, m - 1, d);
  return Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
