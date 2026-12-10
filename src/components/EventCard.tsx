import Link from 'next/link';
import type { DiscoveryEvent } from '@/lib/types';
import {
  audienceLine,
  countdownLabel,
  formatDateRange,
  formatDistance,
  formatMoney,
  priceStepNote,
  venueLine,
} from '@/lib/format';
import { today } from '@/lib/dates';
import { leagueStatus, nightsLabel, nightsShort, seasonLine, underwayLabel } from '@/lib/league';

const surfaceChip: Record<string, string> = {
  beach: 'chip-beach',
  grass: 'chip-grass',
  turf: 'chip-turf',
  indoor: 'chip-indoor',
  outdoor: 'chip-turf',
};

/**
 * `wide` is set by callers that give the card a whole row to itself — the
 * search results page. It is a prop rather than an `lg:` breakpoint because
 * breakpoints read the viewport, not the card: on a wide screen the
 * homepage still shows two cards a row, and a side panel sized for a
 * full-width card would eat half of one of those.
 */
const eventTypeLabel: Record<string, string> = {
  tournament: 'Tournament',
  league: 'League',
  open_play: 'Open play',
};

export function EventCard({ event, wide = false }: { event: DiscoveryEvent; wide?: boolean }) {
  const distance = formatDistance(event.distance_miles);

  // A league is a night and a season, not a date. Its date block shows the
  // NEXT night it plays -- which is also what search sorts it by -- so an
  // underway league reads "Nov 17" rather than a start date in the past.
  // A dated series: a league, or open play since 15 Nov 2026. Both show
  // their nights and next date, e.g. "Tuesdays & Thursdays" (Tom's call).
  const isLeague = event.event_type === 'league' || event.event_type === 'open_play';
  const league = isLeague ? leagueStatus(event.league_nights, today()) : null;
  const shownOn = league?.nextNight ?? event.starts_on;
  const [y, m, d] = shownOn.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));

  const statusChip = !league
    ? countdownLabel(event.starts_on)
    : league.phase === 'underway'
      ? underwayLabel(league)
      : league.phase === 'finished'
        ? 'Season over'
        : `Starts ${countdownLabel(event.starts_on).toLowerCase()}`;

  // Two lines (Tom, 9 Dec): the shape of the season, then when it runs.
  //   "Wednesdays · 9 weeks · 6:30 PM · Playoffs"
  //   "Wed, Nov 4 – Wed, Dec 30, 2026"
  // Only what the organizer stated; any part they did not is left out.
  const seasonShape = isLeague
    ? [nightsLabel(event.league_days), seasonLine(event)].filter(Boolean).join(' · ')
    : '';
  const seasonDates = isLeague ? formatDateRange(event.starts_on, event.ends_on) : '';
  const stepNote = priceStepNote(event);
  const price = (
    <span className={`t-mono block whitespace-nowrap font-bold text-[color:var(--coral-ink)] ${wide ? 'text-base' : 'text-sm'}`}>
      {formatMoney(event.entry_fee_cents, event.fee_basis)}
      {stepNote && (
        <span className="block text-[10px] font-normal uppercase tracking-wider text-[color:var(--muted)]">
          {stepNote}
        </span>
      )}
    </span>
  );

  return (
    /* w-full matters: the card is a Link, which sizes to its content unless
       told otherwise.

       Layout (Tom, 9 Dec): no divider between the details and the price.
       The price sits top right, the organizer bottom right on every card
       (wrapping onto a second line rather than running sideways), and the
       body text is the same off-white as the title so it reads at a glance.
       On a `wide` card (search results) the right column is part of the
       same panel; on a narrow card it drops below the details. A minimum
       height keeps a page of results uniform; leagues may grow past it. */
    <Link
      href={`/events/${event.slug}`}
      className={`card group flex w-full flex-row items-stretch p-0 ${wide ? 'sm:min-h-[11.5rem]' : 'min-h-[13rem]'}`}
    >
      {/* Date block — the thing a player scans for first. */}
      <div className="flex w-24 shrink-0 flex-col items-center justify-center border-r-2 border-[color:var(--line)] bg-[color:var(--surface)] py-5">
        {league?.phase === 'underway' && (
          <span className="t-mono mb-1 text-[9px] uppercase tracking-[0.15em] text-[color:var(--faint)]">
            Next night
          </span>
        )}
        <span className="t-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[color:var(--coral-ink)]">
          {date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
        </span>
        <span className="t-head text-4xl leading-none">{date.getUTCDate()}</span>
        <span className="t-mono mt-1 text-[10px] text-[color:var(--faint)]">
          {isLeague && (event.league_days?.length ?? 0) > 1
            ? nightsShort(event.league_days)
            : date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}
        </span>
      </div>

      {/* Two bands (Tom, 9 Dec). Top: the details, with the price top right
          on a wide card. Bottom: the format line on the left and the
          organizer on the right, sharing one row, so a long organizer name
          uses the free space beside it and stays on one line unless it
          truly can't fit. On a narrow card the price joins the bottom band. */}
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex min-w-0 gap-6">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {/* Every card names its type, so a tournament reads as plainly as a league. */}
              <span className="chip-accent">{eventTypeLabel[event.event_type] ?? 'Tournament'}</span>
              {event.surface_names.map((name, i) => (
                <span key={name} className={surfaceChip[event.surface_slugs[i]] ?? 'chip-muted'}>
                  {name}
                </span>
              ))}
              <span className="chip-muted">{statusChip}</span>
            </div>

            <h3 className="t-head line-clamp-2 text-lg leading-snug text-[color:var(--ink)] group-hover:text-[color:var(--surf-ink)]">
              {event.name}
            </h3>

            <p className="mt-2 text-[15px] leading-snug text-[color:var(--ink)]">
              {venueLine(event)}
              {distance && <span className="text-[color:var(--muted)]"> · {distance}</span>}
            </p>
            {seasonShape && (
              <p className="mt-1 text-sm font-semibold leading-snug text-[color:var(--ink)]">{seasonShape}</p>
            )}
            {seasonDates && <p className="mt-1.5 text-sm leading-snug text-[color:var(--ink)]">{seasonDates}</p>}
          </div>

          {wide && <div className="hidden shrink-0 text-right sm:block">{price}</div>}
        </div>

        <p className="t-mono mt-1.5 line-clamp-2 text-xs uppercase tracking-wider text-[color:var(--ink)]">
          {audienceLine(event)}
        </p>

        {/* flex-wrap + a minimum width on the organizer: when the price and
            its early-bird note leave too little room (three cards a row), the
            organizer drops to its own line instead of being squeezed to a
            letter per line (Tom, 10 Dec). */}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5 pt-3">
          <div className={wide ? 'sm:hidden' : ''}>{price}</div>
          {event.organizer_name && (
            <span className="ml-auto min-w-[9rem] max-w-full text-right text-xs leading-snug text-[color:var(--ink)]">
              {event.organizer_name}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
