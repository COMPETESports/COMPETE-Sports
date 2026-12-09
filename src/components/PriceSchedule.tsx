import type { DiscoveryEvent } from '@/lib/types';
import { formatDate, formatMoney } from '@/lib/format';
import { todayEastern } from '@/lib/price-tiers';

/**
 * The whole price schedule under the entry fee (038, Tom 8 Dec 2026):
 * each earlier price with its "register by" date, then the regular price.
 * Steps already over are shown struck through, so a player can see the
 * price went up rather than wonder why a friend paid less. Nothing renders
 * for an event without a schedule.
 */
export function PriceSchedule({ event }: { event: DiscoveryEvent }) {
  const tiers = event.price_tiers ?? [];
  if (!tiers.length) return null;
  const today = todayEastern();
  const anyLeft = tiers.some((t) => today <= t.ends_on);

  return (
    <div className="mt-2">
      <ul className="space-y-1 text-sm">
        {tiers.map((t) => {
          const over = today > t.ends_on;
          const now = !over && event.fee_tier_ends_on === t.ends_on;
          return (
            <li
              key={t.ends_on}
              className={
                over
                  ? 'text-[color:var(--faint)] line-through'
                  : now
                    ? 'font-bold text-[color:var(--ink)]'
                    : 'text-[color:var(--muted)]'
              }
            >
              {formatMoney(t.price_cents, event.fee_basis)} · {t.label || 'Early price'} · register by{' '}
              {formatDate(t.ends_on, 'short')}
              {now && <span className="t-mono ml-1 text-[10px] uppercase tracking-wider"> — now</span>}
            </li>
          );
        })}
        <li className={anyLeft ? 'text-[color:var(--muted)]' : 'font-bold text-[color:var(--ink)]'}>
          {formatMoney(event.regular_fee_cents ?? null, event.fee_basis)} · Regular price
          {anyLeft ? ` after ${formatDate(tiers[tiers.length - 1].ends_on, 'short')}` : ''}
        </li>
      </ul>
    </div>
  );
}
