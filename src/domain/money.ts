import { CURRENCY, type CurrencyCode } from "./types";

/** Pounds to integer pence, rounded half away from zero via Math.round. */
export function poundsToPence(pounds: number): number {
  return Math.round((pounds + Number.EPSILON) * 100);
}

export function formatPence(
  pence: number,
  currency: CurrencyCode = CURRENCY,
): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
  }).format(pence / 100);
}
