import type { CurrencyCode } from "./types";

interface ExchangeRateResponse {
  result?: unknown;
  base_code?: unknown;
  rates?: Record<string, unknown>;
}

interface CachedRates {
  expiresAt: number;
  rates: Record<string, unknown>;
}

const RATE_CACHE_TTL_MS = 60 * 60 * 1000;
const rateCache = new Map<CurrencyCode, CachedRates>();

export class ExchangeRateError extends Error {
  constructor() {
    super("Could not retrieve a valid exchange rate. Currency was not changed.");
    this.name = "ExchangeRateError";
  }
}

export async function getExchangeRate(
  from: CurrencyCode,
  to: CurrencyCode
): Promise<number> {
  const cachedRates = rateCache.get(from);
  let rates =
    cachedRates && cachedRates.expiresAt > Date.now()
      ? cachedRates.rates
      : undefined;
  if (!rates) {
    let response: Response;
    try {
      response = await fetch(`https://open.er-api.com/v6/latest/${from}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ExchangeRateError();
    }

    if (!response.ok) {
      throw new ExchangeRateError();
    }

    let data: ExchangeRateResponse;
    try {
      data = (await response.json()) as ExchangeRateResponse;
    } catch {
      throw new ExchangeRateError();
    }

    if (
      data.result !== "success" ||
      data.base_code !== from ||
      !data.rates ||
      typeof data.rates !== "object"
    ) {
      throw new ExchangeRateError();
    }

    rates = data.rates;
    rateCache.set(from, {
      rates,
      expiresAt: Date.now() + RATE_CACHE_TTL_MS,
    });
  }

  const rate = rates[to];
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
    throw new ExchangeRateError();
  }

  return rate;
}
