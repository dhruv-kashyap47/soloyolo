/**
 * Sprint 0 spike — Frankfurter v2 rate direction, provider attribution and
 * caching inputs. This is a reporting source, not a tax/accounting feed.
 *
 * Only currency codes and dates leave the Worker. Rates are fetched by the
 * daily cron and cached in Turso; no normal API request calls Frankfurter.
 *
 * Verified 2026-12-05: the current API is /v2/rates (not /v1/latest). It
 * returns one record per pair, quote units per 1 base unit, and `expand=providers`
 * adds a per-record array of { key, date, rate, excluded? }. AED is covered by
 * a synthesized peg row whose provider entries are all excluded; the blended
 * rate is still usable for reporting and must be attributed as Frankfurter.
 */

export interface FrankfurterProvider {
  key: string;
  date: string;
  rate: number;
  excluded?: boolean;
}

export interface FrankfurterRate {
  date: string;
  base: string;
  quote: string;
  /** Quote units per one base unit. */
  rate: number;
  providers?: FrankfurterProvider[];
}

export interface NormalizedRate {
  /** Decimal string: base units per one quote unit. */
  rate: string;
  asOfDate: string;
  source: 'frankfurter';
  providersJson: string | null;
}

export function normalizeQuote(record: FrankfurterRate): NormalizedRate {
  if (!Number.isFinite(record.rate) || record.rate <= 0) {
    throw new Error(`Invalid rate for ${record.quote}`);
  }
  return {
    rate: (1 / record.rate).toFixed(10),
    asOfDate: record.date,
    source: 'frankfurter',
    providersJson: record.providers ? JSON.stringify(record.providers) : null,
  };
}

export async function fetchQuote(
  base: string,
  quoteCurrency: string,
  fetchImpl: typeof fetch = fetch,
  date?: string,
): Promise<NormalizedRate> {
  const url = new URL('https://api.frankfurter.dev/v2/rates');
  url.searchParams.set('base', base);
  url.searchParams.set('quotes', quoteCurrency);
  url.searchParams.set('expand', 'providers');
  if (date) url.searchParams.set('date', date);
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Frankfurter returned ${response.status}`);
  const records = (await response.json()) as FrankfurterRate[];
  const record = records.find((candidate) => candidate.quote === quoteCurrency);
  if (!record) throw new Error(`Unsupported quote currency: ${quoteCurrency}`);
  return normalizeQuote(record);
}

export const REQUIRED_PAIRS = [
  ['USD', 'EUR'],
  ['USD', 'GBP'],
  ['USD', 'CAD'],
  ['USD', 'AUD'],
  ['USD', 'CHF'],
  ['USD', 'INR'],
  ['USD', 'AED'],
] as const;
