/**
 * Payouts and prizes (039, Tom 10 Dec 2026). Pure helpers shared by the
 * event form, the save and the event page; no database here.
 *
 * A payout row is one bracket's share of the pot and how it splits by
 * place. Tom's example:
 *   $1,000 pot · Men's Open $600 (1st $400, 2nd $200)
 *              · Women's Open $400 (1st $300, 2nd $100)
 * A prize row is something given rather than cash ("backpack, volleyball,
 * merch"), optionally tied to a bracket.
 */

export interface PayoutPlace {
  place: number;
  amount_cents: number;
}

export interface Payout {
  /** The bracket it goes to, as labelled on the form; null = whole event. */
  bracket_label: string | null;
  amount_cents: number;
  places: PayoutPlace[];
}

export interface Prize {
  bracket_label: string | null;
  description: string;
}

/** What the form edits: dollars as typed. */
export interface PayoutInput {
  bracket: string;
  amount: string;
  /** Index 0 = 1st place. Blank = not split for that place. */
  places: string[];
}

export interface PrizeInput {
  bracket: string;
  description: string;
}

const MAX_ROWS = 24;
const MAX_PLACES = 8;

/** "$1,000" / "400.50" / "" → cents, or null when blank or not a number. */
export function dollarsToCents(text: string): number | null {
  const t = String(text ?? '').replace(/[$,\s]/g, '');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

/** Form rows → what the save stores. Rows with no amount are dropped. */
export function payoutsFromInput(rows: PayoutInput[]): Payout[] {
  return rows
    .map((r) => {
      const amount = dollarsToCents(r.amount);
      const places: PayoutPlace[] = [];
      r.places.forEach((p, i) => {
        const c = dollarsToCents(p);
        if (c !== null) places.push({ place: i + 1, amount_cents: c });
      });
      // A split typed without a pool total: the pool is the split's sum.
      const total = amount ?? (places.length ? places.reduce((s, p) => s + p.amount_cents, 0) : null);
      return total === null
        ? null
        : { bracket_label: r.bracket.trim() || null, amount_cents: total, places };
    })
    .filter((p): p is Payout => p !== null);
}

export function prizesFromInput(rows: PrizeInput[]): Prize[] {
  return rows
    .filter((r) => r.description.trim())
    .map((r) => ({ bracket_label: r.bracket.trim() || null, description: r.description.trim() }));
}

/** Stored rows → form rows (for editing and Duplicate). */
export function payoutsToInput(rows: Payout[]): PayoutInput[] {
  return rows.map((r) => {
    const places: string[] = [];
    for (const p of r.places) places[p.place - 1] = (p.amount_cents / 100).toFixed(2);
    return {
      bracket: r.bracket_label ?? '',
      amount: (r.amount_cents / 100).toFixed(2),
      places: Array.from(places, (x) => x ?? ''),
    };
  });
}

/** JSON from the hidden form field, cleaned; anything malformed is dropped. */
export function readPayouts(raw: unknown): Payout[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ROWS).flatMap((r) => {
      const amount = Number(r?.amount_cents);
      if (!Number.isInteger(amount) || amount <= 0) return [];
      const places = (Array.isArray(r?.places) ? r.places : [])
        .slice(0, MAX_PLACES)
        .map((p: unknown) => ({
          place: Number((p as PayoutPlace)?.place),
          amount_cents: Number((p as PayoutPlace)?.amount_cents),
        }))
        .filter((p: PayoutPlace) => Number.isInteger(p.place) && p.place >= 1 && Number.isInteger(p.amount_cents) && p.amount_cents > 0);
      const label = typeof r?.bracket_label === 'string' && r.bracket_label.trim() ? r.bracket_label.trim().slice(0, 120) : null;
      return [{ bracket_label: label, amount_cents: amount, places }];
    });
  } catch {
    return [];
  }
}

export function readPrizes(raw: unknown): Prize[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ROWS).flatMap((r) => {
      const d = typeof r?.description === 'string' ? r.description.trim().slice(0, 200) : '';
      if (!d) return [];
      const label = typeof r?.bracket_label === 'string' && r.bracket_label.trim() ? r.bracket_label.trim().slice(0, 120) : null;
      return [{ bracket_label: label, description: d }];
    });
  } catch {
    return [];
  }
}

/** A problem the organizer must fix, or null. */
export function payoutProblems(rows: Payout[]): string | null {
  for (const r of rows) {
    const split = r.places.reduce((s, p) => s + p.amount_cents, 0);
    if (split > r.amount_cents) {
      return `${r.bracket_label ?? 'The whole-event payout'}: the places add up to ${money(split)}, more than its ${money(r.amount_cents)}.`;
    }
  }
  const seen = new Set<string>();
  for (const r of rows) {
    const k = r.bracket_label ?? '';
    if (seen.has(k)) return `${r.bracket_label ?? 'Whole event'} is listed twice in the payouts. Put its places in one row.`;
    seen.add(k);
  }
  return null;
}

export function totalPot(rows: Payout[]): number {
  return rows.reduce((s, r) => s + r.amount_cents, 0);
}

/** "$1,000.00" — cents always, so columns line up (Tom, 10 Dec). */
export function money(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}
