import type { DiscoveryEvent } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { todayEastern } from '@/lib/price-tiers';

/** "$73.00" — the schedule always shows cents, so its prices line up
 *  (Tom, 10 Dec: "$46.50, $73.00, $93.00"). */
function cents(c: number | null | undefined): string {
  if (c === null || c === undefined) return '—';
  return `$${(c / 100).toFixed(2)}`;
}

/** "$45" — whole dollars stay whole. */
function dollars(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '—';
  const d = cents / 100;
  return d % 1 === 0 ? `$${d.toFixed(0)}` : `$${d.toFixed(2)}`;
}

/**
 * The price a player pays today, big, with the basis small beside it, and
 * one plain line saying how long that price lasts. Reworked 9 Dec 2026 (Tom:
 * the SSOVA fee box was messy and hard to read quickly), so the basis is
 * said once here instead of on every row of the schedule.
 */
export function FeeHeadline({ event }: { event: DiscoveryEvent }) {
  if (event.entry_fee_cents === null || event.entry_fee_cents === undefined) {
    return <p className="t-head mt-1 text-xl text-[color:var(--coral-ink)]">See event page</p>;
  }
  return (
    <div className="mt-1">
      <p className="flex items-baseline gap-1.5">
        <span className="t-head text-3xl text-[color:var(--coral-ink)]">{dollars(event.entry_fee_cents)}</span>
        <span className="t-mono text-xs uppercase tracking-wider text-[color:var(--ink)]">
          {event.fee_basis === 'per_team' ? 'per team' : 'per player'}
        </span>
      </p>
      {event.fee_tier_ends_on && (
        <p className="mt-1 text-sm text-[color:var(--ink)]">
          {event.fee_tier_label || 'Early price'} until {formatDate(event.fee_tier_ends_on, 'short')}
        </p>
      )}
    </div>
  );
}

/**
 * The whole price schedule (038, Tom 8 Dec 2026) as a three-column table:
 * step · price · last day. Today's row is outlined; steps already over are
 * dimmed and struck, so a player can see the price went up rather than
 * wonder why a friend paid less. Nothing renders without a schedule.
 */
export function PriceSchedule({ event }: { event: DiscoveryEvent }) {
  const tiers = event.price_tiers ?? [];
  if (!tiers.length) return null;
  const today = todayEastern();
  const last = tiers[tiers.length - 1].ends_on;

  const rows = [
    ...tiers.map((t) => ({
      key: t.ends_on,
      label: t.label || 'Early price',
      price: t.price_cents,
      when: `by ${formatDate(t.ends_on, 'short')}`,
      over: today > t.ends_on,
      now: today <= t.ends_on && event.fee_tier_ends_on === t.ends_on,
    })),
    {
      key: 'regular',
      label: 'Regular',
      price: event.regular_fee_cents ?? null,
      when: `after ${formatDate(last, 'short')}`,
      over: false,
      now: today > last,
    },
  ];

  return (
    <div className="mt-4">
      <p className="t-kicker mb-2 text-[color:var(--muted)]">Entry fee schedule</p>
      <ul className="space-y-1 text-sm">
        {rows.map((r) => (
          <li
            key={r.key}
            className={`flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 ${
              r.now
                ? 'bg-[color:var(--raised)] text-[color:var(--ink)] ring-1 ring-[color:var(--coral-ink)]'
                : r.over
                  ? 'text-[color:var(--faint)] line-through'
                  : 'text-[color:var(--ink)]'
            }`}
          >
            {/* Label with its date beneath, price on the right edge: every
                price lines up in one column whatever the label's length
                (Tom, 10 Dec). The outline marks today's row. */}
            <span className="min-w-0">
              <span className={r.now ? 'font-bold' : ''}>{r.label}</span>
              {r.now && <span className="sr-only"> (current price)</span>}
              <span className="t-mono block text-xs text-[color:var(--muted)]">{r.when}</span>
            </span>
            <span className={`t-mono shrink-0 tabular-nums ${r.now ? 'font-bold' : ''}`}>{cents(r.price)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
