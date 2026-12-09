import Link from 'next/link';
import type { DiscoveryEvent } from '@/lib/types';
import { formatDateRange } from '@/lib/format';

const surfaceChip: Record<string, string> = {
  beach: 'chip-beach',
  grass: 'chip-grass',
  turf: 'chip-turf',
  indoor: 'chip-indoor',
};

/**
 * The days of one series, side by side (Tom, 8 Dec 2026).
 *
 * A weekend is listed one event per day, because each day has its own
 * offerings and a player may only play one of them. This panel is how
 * those separate days still read as one festival: what plays each day, at
 * a glance, so a player who can only make Sunday finds Sunday.
 *
 * Shown on each day's event page (with that day marked), on the series
 * page, and on the staff preview. `href` is false in the preview, where
 * the days are samples and must not link anywhere.
 */
export function SeriesDays({
  series,
  days,
  currentId,
  showHeading = true,
  href = true,
}: {
  series: { name: string; slug: string };
  days: DiscoveryEvent[];
  currentId?: string;
  showHeading?: boolean;
  href?: boolean;
}) {
  const first = days[0]?.starts_on;
  const lastDay = days[days.length - 1];
  const last = lastDay ? (lastDay.ends_on ?? lastDay.starts_on) : null;

  return (
    <section className="panel p-5">
      {showHeading && (
        <>
          <p className="t-kicker text-[color:var(--surf-ink)]">Part of a series</p>
          <h2 className="t-head mt-1 text-xl">
            {href ? (
              <Link href={`/series/${series.slug}`} className="hover:underline">
                {series.name}
              </Link>
            ) : (
              series.name
            )}
          </h2>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            {days.length} days of play
            {first ? ` · ${formatDateRange(first, last)}` : ''}. Each day is its own
            tournament — enter one or several.
          </p>
        </>
      )}

      <ol className={`${showHeading ? 'mt-4' : ''} grid gap-2`}>
        {days.map((d) => {
          const here = d.id === currentId;
          const body = (
            <div
              className="flex items-start gap-4 rounded-xl border-2 px-4 py-3"
              style={{
                borderColor: here ? 'var(--surf-ink)' : 'var(--line)',
                background: here ? 'color-mix(in srgb, var(--surf-ink) 8%, transparent)' : 'transparent',
              }}
            >
              <DayBlock iso={d.starts_on} endIso={d.ends_on} />
              <div className="min-w-0 flex-1">
                <p className="t-head text-base leading-snug">
                  {d.name}
                  {here && (
                    <span className="t-mono ml-2 text-[10px] uppercase tracking-wider text-[color:var(--surf-ink)]">
                      · You&apos;re here
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-sm text-[color:var(--muted)]">
                  {d.format_labels.length ? d.format_labels.join(' · ') : 'Formats to be announced'}
                </p>
                {(d.surface_names.length > 0 || d.division_names.length > 0) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {d.surface_names.map((name, i) => (
                      <span key={name} className={surfaceChip[d.surface_slugs[i]] ?? 'chip-muted'}>
                        {name}
                      </span>
                    ))}
                    {d.division_names.length > 0 && (
                      <span className="text-xs text-[color:var(--faint)]">{d.division_names.join(', ')}</span>
                    )}
                  </div>
                )}
                {d.venue_name && (
                  <p className="mt-1 text-xs text-[color:var(--faint)]">{d.venue_name}</p>
                )}
              </div>
            </div>
          );
          return (
            <li key={d.id}>
              {href && !here ? (
                <Link href={`/events/${d.slug}`} className="block hover:opacity-90">
                  {body}
                </Link>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** "SAT / Jul 10" — the day first, because the day is the choice. */
function DayBlock({ iso, endIso }: { iso: string; endIso: string | null }) {
  const d = new Date(`${iso}T12:00:00Z`);
  const weekday = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const spans = endIso && endIso !== iso;
  const endWeekday = spans
    ? new Date(`${endIso}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
    : null;
  return (
    <div className="w-16 shrink-0 text-center">
      <p className="t-mono text-[11px] uppercase tracking-wider text-[color:var(--surf-ink)]">
        {weekday}
        {endWeekday ? `–${endWeekday}` : ''}
      </p>
      <p className="t-head text-sm">{date}</p>
    </div>
  );
}
