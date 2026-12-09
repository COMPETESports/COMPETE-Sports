/**
 * Price schedules (Tom, 8 Dec 2026): "Early bird: $100 per team if
 * registered by 12/12 ... Final pricing: $150 per team if registered after
 * 12/19", and the price players see changes by itself when a date passes.
 *
 * The event's own fee is the REGULAR price, the one that applies after
 * every earlier price has ended. Each earlier price is a step with the last
 * day it applies. Pure functions, no database: tested in
 * tests/price-tiers.test.ts.
 */

export interface PriceTier {
  /** "Early bird", "Super early bird"… Optional. */
  label: string | null;
  price_cents: number;
  /** Last day this price applies, "YYYY-MM-DD" ("if registered by"). */
  ends_on: string;
}

export interface CurrentPrice {
  cents: number | null;
  /** Label of the step that applies today; null for the regular price. */
  label: string | null;
  /** Last day of today's price; null when it is the regular price. */
  ends_on: string | null;
  /** True while an earlier (cheaper) step applies. */
  early: boolean;
}

/**
 * Today's date in US Eastern time. A price ends at midnight in the
 * earliest mainland time zone, so nobody is shown a price that has
 * already ended where the organizer is.
 */
export function todayEastern(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Steps sorted earliest first, with bad rows dropped. */
export function sortTiers(tiers: PriceTier[] | null | undefined): PriceTier[] {
  return (tiers ?? [])
    .filter((t) => t && /^\d{4}-\d{2}-\d{2}$/.test(String(t.ends_on).slice(0, 10)) && Number.isFinite(Number(t.price_cents)))
    .map((t) => ({
      label: t.label?.trim() || null,
      price_cents: Number(t.price_cents),
      ends_on: String(t.ends_on).slice(0, 10),
    }))
    .sort((a, b) => a.ends_on.localeCompare(b.ends_on));
}

/** The price that applies on `today` ("YYYY-MM-DD"). */
export function currentPrice(
  regularCents: number | null,
  tiers: PriceTier[] | null | undefined,
  today: string,
): CurrentPrice {
  const step = sortTiers(tiers).find((t) => today <= t.ends_on);
  if (step) return { cents: step.price_cents, label: step.label, ends_on: step.ends_on, early: true };
  return { cents: regularCents, label: null, ends_on: null, early: false };
}

/**
 * Problems with a schedule, keyed for the form. Empty when it is fine.
 * - every step needs a price and a date;
 * - no two steps may end on the same day;
 * - a step cannot end after the event starts;
 * - a schedule needs a regular price to end on.
 */
export function tierProblems(
  tiers: { label?: string | null; price?: string; price_cents?: number | null; ends_on?: string | null }[],
  startsOn: string | null,
  regularCents: number | null,
): string | null {
  if (!tiers.length) return null;
  if (regularCents === null) return 'Add the regular price in Entry fee — the price after the last date.';
  const seen = new Set<string>();
  for (const t of tiers) {
    if (t.price_cents === null || t.price_cents === undefined || !Number.isFinite(t.price_cents) || t.price_cents < 0)
      return 'Every price step needs a price.';
    if (!t.ends_on || !/^\d{4}-\d{2}-\d{2}$/.test(t.ends_on)) return 'Every price step needs its "registered by" date.';
    if (seen.has(t.ends_on)) return 'Two price steps end on the same day.';
    seen.add(t.ends_on);
    if (startsOn && t.ends_on > startsOn) return `A price step ends after the event starts (${startsOn}).`;
  }
  return null;
}
