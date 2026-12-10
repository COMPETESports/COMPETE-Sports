import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getEventBySlug, getLeagueSchedule, getPayoutsAndPrizes, getNearbyEvents, isDeadlineSuggested } from '@/lib/queries';
import { today } from '@/lib/dates';
import {
  formatClock,
  leagueStatus,
  nightsLabel,
  seasonLine,
  underwayLabel,
} from '@/lib/league';
import {
  audienceLine,
  countdownLabel,
  formatDate,
  formatDateRange,
  formatMoney,
  mapsUrl,
  venueLine,
} from '@/lib/format';
import { EventCard } from '@/components/EventCard';
import { AddToCalendar } from '@/components/AddToCalendar';
import { SaveButton } from '@/components/account/SaveButton';
import { ShareButton } from '@/components/ShareButton';
import { currentAccount } from '@/lib/accounts';
import { getRelation } from '@/lib/my-events';
import { getEventOrganizerLink } from '@/lib/organizer-pages';
import { GENDER_LABELS } from '@/lib/types';
import { getSeriesForEvent } from '@/lib/event-series';
import { SeriesDays } from '@/components/SeriesDays';
import { FeeHeadline, PriceSchedule } from '@/components/PriceSchedule';
import { PayoutTable } from '@/components/PayoutTable';
import { noteLines } from '@/lib/note-lines';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: 'Event not found' };

  const where = [event.city, event.state].filter(Boolean).join(', ');
  const when =
    (event.event_type === 'league' || event.event_type === 'open_play') && event.league_days?.length
      ? `${nightsLabel(event.league_days)} from ${formatDate(event.starts_on)}`
      : formatDate(event.starts_on);
  const description = `${when} in ${where}. ${audienceLine(event)}. ${
    event.division_names.length ? `Divisions: ${event.division_names.join(', ')}.` : ''
  }`.trim();

  return {
    title: `${event.name} — ${where}`,
    description,
    openGraph: { title: event.name, description, type: 'website' },
    alternates: { canonical: `/events/${event.slug}` },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const isLeague = event.event_type === 'league' || event.event_type === 'open_play';
  const isOpenPlay = event.event_type === 'open_play';
  const [nearby, schedule, series, deadlineSuggested, money] = await Promise.all([
    getNearbyEvents(event),
    isLeague ? getLeagueSchedule(event.id) : Promise.resolve([]),
    getSeriesForEvent(event.id),
    event.registration_deadline ? isDeadlineSuggested(event.id) : Promise.resolve(false),
    getPayoutsAndPrizes(event.id),
  ]);
  const now = today();
  const league = isLeague ? leagueStatus(event.league_nights, now) : null;
  const statusChip = !league
    ? countdownLabel(event.starts_on)
    : league.phase === 'underway'
      ? `Underway · ${underwayLabel(league)}`
      : league.phase === 'finished'
        ? 'Season over'
        : `Starts ${countdownLabel(event.starts_on).toLowerCase()}`;
  const nightLine = isLeague
    ? [nightsLabel(event.league_days), formatClock(event.start_time)].filter(Boolean).join(' at ')
    : '';
  const genders = [...new Set(event.genders)].map((g) => GENDER_LABELS[g] ?? g);

  const account = await currentAccount();
  const relation = account ? await getRelation(account.id, event.id) : null;
  // Where the organizer's name links, and the email to show -- only one the
  // organizer chose to show (Tom, 7 Dec: emails stay off the public site
  // unless they decide otherwise).
  const organizerLink = await getEventOrganizerLink(event.id);

  // Search engines show tournaments as events when the page says so plainly.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: event.name,
    startDate: event.starts_on,
    endDate: event.ends_on ?? event.starts_on,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    sport: event.sport_name,
    location: {
      '@type': 'Place',
      name: event.venue_name ?? `${event.city}, ${event.state}`,
      address: {
        '@type': 'PostalAddress',
        streetAddress: event.address_line ?? undefined,
        addressLocality: event.city ?? undefined,
        addressRegion: event.state ?? undefined,
        postalCode: event.postal_code ?? undefined,
        addressCountry: 'US',
      },
      ...(event.latitude && event.longitude
        ? { geo: { '@type': 'GeoCoordinates', latitude: event.latitude, longitude: event.longitude } }
        : {}),
    },
    ...(event.organizer_name
      ? { organizer: { '@type': 'Organization', name: event.organizer_name } }
      : {}),
    ...(event.entry_fee_cents !== null
      ? {
          offers: {
            '@type': 'Offer',
            price: (event.entry_fee_cents / 100).toFixed(2),
            priceCurrency: 'USD',
            url: event.event_page_url ?? undefined,
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="band-sun border-b-2 border-[color:var(--line)]">
        <div className="wrap py-8 sm:py-12">
          <Link
            href="/"
            className="t-mono text-[11px] uppercase tracking-[0.15em] text-[color:var(--faint)] hover:text-[color:var(--surf-ink)]"
          >
            ← All events
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {isLeague && <span className="chip-accent">{isOpenPlay ? 'Open play' : 'League'}</span>}
            {event.surface_names.map((name) => (
              <span key={name} className="chip-muted">
                {name}
              </span>
            ))}
            <span className="chip-muted">{event.sport_name}</span>
            <span className="chip-accent">{statusChip}</span>
          </div>

          <h1 className="t-head mt-3 max-w-3xl text-2xl leading-tight sm:text-4xl">
            {event.name}
          </h1>
          <p className="mt-3 text-base text-[color:var(--muted)]">
            {[nightLine, formatDateRange(event.starts_on, event.ends_on), venueLine(event)]
              .filter(Boolean)
              .join(' · ')}
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {event.event_page_url && (
              <a
                href={event.event_page_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="btn-primary"
              >
                Register on organizer site ↗
              </a>
            )}
            <AddToCalendar
              event={event}
              siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? 'https://joincompete.com'}
            />
            <SaveButton
              eventId={event.id}
              relation={relation}
              returnTo={`/events/${event.slug}`}
            />
            <ShareButton
              url={`${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com'}/events/${event.slug}`}
              title={event.name}
            />
            <a
              href={mapsUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Open in maps ↗
            </a>
          </div>
        </div>
      </div>

      <div className="wrap mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          <section className="panel p-5">
            <h2 className="t-kicker mb-4 text-[color:var(--muted)]">Who can play</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Formats" value={event.format_labels.join(', ') || '—'} />
              <Detail label="Divisions" value={event.division_names.join(', ') || '—'} />
              <Detail label="Playing as" value={genders.join(', ') || '—'} />
              <Detail label="Surface" value={event.surface_names.join(', ') || '—'} />
            </dl>
            <p className="t-mono mt-5 border-t-2 border-[color:var(--line)] pt-3 text-[11px] uppercase tracking-[0.12em] text-[color:var(--faint)]">
              Adult recreational event
            </p>
          </section>

          {isLeague && schedule.length > 0 && (
            <LeagueScheduleSection schedule={schedule} today={now} next={league?.nextNight ?? null} title={isOpenPlay ? 'Session dates' : 'Season schedule'} playoffs={!isOpenPlay && event.playoffs} />
          )}

          {event.notes && (
            <section className="panel p-5">
              <h2 className="t-kicker mb-3 text-[color:var(--muted)]">From the organizer</h2>
              {/* One statement per line (Tom, 9 Dec) — see note-lines.ts. */}
              <ul className="space-y-2 text-sm leading-relaxed text-[color:var(--ink)]">
                {noteLines(event.notes).map((line, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--turf)]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="panel p-5">
            <h2 className="t-kicker mb-4 text-[color:var(--muted)]">Where</h2>
            <p className="t-head text-lg">{event.venue_name ?? 'Venue to be announced'}</p>
            {event.address_line && (
              <p className="mt-1 text-sm leading-relaxed text-[color:var(--ink)]">{event.address_line}</p>
            )}
            {/* Source addresses usually already carry the city and state, so
                the second line is only shown when it adds something. */}
            {!(
              event.address_line &&
              event.city &&
              event.address_line.toLowerCase().includes(event.city.toLowerCase())
            ) && (
              <p className="mt-1 text-sm text-[color:var(--ink)]">
                {[event.city, event.state, event.postal_code].filter(Boolean).join(', ')}
              </p>
            )}
            <a
              href={mapsUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost mt-4"
            >
              Get directions ↗
            </a>
            {event.geo_precision === 'city' && (
              <p className="t-mono mt-3 text-[11px] text-[color:var(--faint)]">
                Location approximate to the city centre.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-5">
            <p className="t-kicker text-[color:var(--muted)]">
              {isLeague && !isOpenPlay ? 'Fee for the season' : 'Entry fee'}
            </p>
            <FeeHeadline event={event} />
            <PriceSchedule event={event} />

            <dl className="mt-5 space-y-3 border-t-2 border-[color:var(--line)] pt-4">
              {isLeague ? (
                <>
                  {nightLine && <Detail label="Plays" value={nightLine} small />}
                  <Detail
                    label="Season"
                    value={[seasonLine({ ...event, start_time: null }), formatDateRange(event.starts_on, event.ends_on)]
                      .filter(Boolean)
                      .join(' · ')}
                    small
                  />
                </>
              ) : (
                <Detail label="Date" value={formatDateRange(event.starts_on, event.ends_on)} small />
              )}
              {event.registration_deadline && (
                <Detail
                  label={deadlineSuggested ? 'Register by (suggested)' : 'Register by'}
                  value={
                    deadlineSuggested
                      ? `${formatDate(event.registration_deadline)} — suggested, check with the organizer`
                      : formatDate(event.registration_deadline)
                  }
                  small
                />
              )}
              {event.organizer_name && (
                organizerLink ? (
                  <div>
                    <dt className="t-mono text-[10px] uppercase tracking-[0.15em] text-[color:var(--faint)]">Organizer</dt>
                    <dd className="mt-1 text-sm">
                      <Link href={`/organizers/${organizerLink.slug}`} className="text-[color:var(--surf-ink)] hover:underline">
                        {event.organizer_name} →
                      </Link>
                    </dd>
                  </div>
                ) : (
                  <Detail label="Organizer" value={event.organizer_name} small />
                )
              )}
            </dl>

            {event.event_page_url && (
              <a
                href={event.event_page_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="btn-primary mt-5 w-full"
              >
                Register ↗
              </a>
            )}
            <p className="t-mono mt-3 text-[10px] leading-relaxed text-[color:var(--faint)]">
              Registration is handled by the organizer. COMPETE lists the event
              and sends you to their page.
            </p>
          </div>

          {/* Cash payouts and prizes, apart from the fee (039, Tom 10 Dec). */}
          <PayoutTable payouts={money.payouts} prizes={money.prizes} notes={event.payout_text} />

          {organizerLink?.email && (
            <div className="panel p-5">
              <p className="t-kicker mb-2 text-[color:var(--muted)]">Questions</p>
              <a
                href={`mailto:${organizerLink.email}?subject=${encodeURIComponent(event.name)}`}
                className="break-all text-sm text-[color:var(--surf-ink)] hover:underline"
              >
                {organizerLink.email}
              </a>
            </div>
          )}
        </aside>
      </div>

      {/* The other days of this weekend (8 Dec 2026): each day is its own
          event, and this is where a player sees them together. */}
      {series && (
        <div className="wrap mt-12">
          <SeriesDays series={series.series} days={series.days} currentId={event.id} />
        </div>
      )}

      {nearby.length > 0 && (
        <section className="wrap mt-16">
          <h2 className="t-head mb-4 border-b-2 border-[color:var(--line)] pb-3 text-xl">
            Also near {event.city}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nearby.map((e) => (
              <li key={e.id} className="flex">
                <div className="flex w-full">
                  <EventCard event={e} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Detail({
  label,
  value,
  small,
}: {
  label: string;
  value: string;
  small?: boolean;
}) {
  return (
    <div>
      <dt className="t-mono text-[10px] uppercase tracking-[0.15em] text-[color:var(--faint)]">{label}</dt>
      <dd className={`mt-1 ${small ? 'text-sm' : 'text-base'} text-[color:var(--ink)]`}>{value}</dd>
    </div>
  );
}

/**
 * Every scheduled night, including the ones it does not play.
 *
 * The skipped nights are the point: "no play 26 Nov -- Thanksgiving" answers
 * the question a gap in the dates only raises, which is why 015 stores them
 * rather than computing a clean run of weeks.
 */
function LeagueScheduleSection({
  schedule,
  today,
  next,
  title,
  playoffs = false,
}: {
  title: string;
  /** League ends in playoffs: the last night played is marked (Tom, 23 Nov). */
  playoffs?: boolean;
  schedule: Array<{ plays_on: string; skipped: boolean; note: string | null }>;
  today: string;
  next: string | null;
}) {
  let night = 0;
  const lastNight = playoffs
    ? [...schedule].reverse().find((r) => !r.skipped)?.plays_on ?? null
    : null;
  return (
    <section className="panel p-5" aria-labelledby="season-schedule">
      <h2 id="season-schedule" className="t-kicker mb-4 text-[color:var(--muted)]">
        {title}
      </h2>
      <ol className="divide-y-2 divide-[color:var(--line)]">
        {schedule.map((row) => {
          if (!row.skipped) night += 1;
          const past = row.plays_on < today;
          const isNext = row.plays_on === next;
          return (
            <li
              key={row.plays_on}
              className={`flex items-baseline justify-between gap-3 py-2 text-sm ${
                // White for nights to come, dimmer for nights played, and the
                // next night in the same blue as the organizer link (Tom, 9 Dec).
                isNext
                  ? 'font-semibold text-[color:var(--surf-ink)]'
                  : past
                    ? 'text-[color:var(--muted)]'
                    : 'text-[color:var(--ink)]'
              }`}
            >
              <span className={row.skipped ? 'line-through' : ''}>
                {formatDate(row.plays_on, 'short')}
              </span>
              <span className="t-mono text-right text-[11px] uppercase tracking-wider">
                {row.plays_on === lastNight && (
                  <span className="mr-2 text-[color:var(--indoor)]">Playoffs ·</span>
                )}
                {row.skipped
                  ? `No play${row.note ? ` · ${row.note}` : ''}`
                  : isNext
                    ? `Next · night ${night}`
                    : `Night ${night}`}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
