import Link from 'next/link';
import type { DiscoveryEvent } from '@/lib/types';
import { audienceLine, formatDate, formatMoney } from '@/lib/format';

const surfaceDot: Record<string, string> = {
  beach: 'var(--beach)',
  grass: 'var(--grass)',
  turf: 'var(--turf)',
  indoor: 'var(--indoor)',
};

/**
 * One line per event, for the month sections of a long organizer schedule
 * (Tom, 10 Dec 2026). Date · name and place · today's price; the whole row
 * opens the event. The full card is kept for the next few.
 */
export function EventRow({ event, todayIso }: { event: DiscoveryEvent; todayIso: string }) {
  const running = event.starts_on < todayIso;
  const where = [event.city, event.state].filter(Boolean).join(', ');
  const dot = surfaceDot[event.surface_slugs?.[0] ?? ''];
  return (
    <li>
      <Link
        href={`/events/${event.slug}`}
        className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-baseline gap-3 rounded-md px-3 py-2.5 hover:bg-[color:var(--raised)] max-sm:grid-cols-[4.5rem_minmax(0,1fr)]"
      >
        <span className="t-mono text-xs uppercase tracking-wider text-[color:var(--muted)]">
          {running ? 'Under way' : formatDate(event.starts_on, 'short')}
        </span>
        <span className="min-w-0">
          <span className="flex items-baseline gap-2 font-semibold text-[color:var(--ink)]">
            {dot && <span aria-hidden className="inline-block h-2 w-2 shrink-0 translate-y-[-1px] rounded-full" style={{ background: dot }} />}
            <span className="sm:truncate">{event.name}</span>
          </span>
          <span className="block text-xs text-[color:var(--muted)] sm:truncate">
            {[where, audienceLine(event)].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className="t-mono whitespace-nowrap text-sm text-[color:var(--ink)] max-sm:col-start-2">
          {formatMoney(event.entry_fee_cents, event.fee_basis)}
        </span>
      </Link>
    </li>
  );
}
