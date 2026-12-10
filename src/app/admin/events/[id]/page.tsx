import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { loadOrganizerOptions, loadRefOptions, loadVenueOptions } from '@/lib/ref-data';
import {
  hhmm,
  iso,
  isUuid,
  loadBrackets,
  loadEvent,
  loadLeagueDates,
} from '@/lib/event-form-data';
import { EventForm } from '@/components/admin/EventForm';
import { ReviewSubmission } from '@/components/admin/ReviewSubmission';
import { sql } from '@/lib/db';
import { getPayoutsAndPrizes, getPriceSteps, isDeadlineSuggested } from '@/lib/queries';
import { payoutsToInput } from '@/lib/payouts';
import { listSeriesOptions, seriesNameForEvent, staffSeriesDays } from '@/lib/event-series';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Edit event', robots: { index: false, follow: false } };

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isSignedIn())) redirect('/admin');
  const { id } = await params;

  if (!isUuid(id)) notFound();

  // One loader, shared with duplicate. Written 28 Oct for exactly this
  // reason: this page used to carry its own copy of the query, and adding
  // the league columns on 31 Oct meant adding them twice - which is the
  // silent-blank-field bug the shared module exists to prevent.
  const row = await loadEvent(id);
  if (!row) notFound();

  const isSeries = row.event_type === 'league' || row.event_type === 'open_play';
  const leagueDates = isSeries ? await loadLeagueDates(id) : [];

  // Existing brackets, grouped back into the shape the builder edits.
  //
  // `confirmed` matters here. Migration 006 backfilled a bracket for every
  // cross-product combination of the old flat lists, all of them
  // confirmed = false, because the 2022-24 sheets never recorded which
  // combinations actually ran. Loading those into the builder and saving
  // would silently promote a guess to a stated fact, so the page warns
  // first and makes editing an old event a verification step.
  // Grouped by format AND sub-format: Men's Doubles and Men's Doubles
  // Blind Draw are two brackets, not one with a stray flag.
  const bracketRows = await loadBrackets(id);

  const brackets = bracketRows.map((b) => ({
    surface: b.surface,
    format: b.format,
    subFormat: b.sub_format,
    divisions: b.divisions ?? [],
  }));
  const guessedBrackets = bracketRows.some((b) => !b.confirmed);

  // Two smaller batches, not one of ten: see the pool note in db.ts.
  const [options, venues, organizers] = await Promise.all([
    loadRefOptions(row.sport_slug),
    loadVenueOptions(),
    loadOrganizerOptions(),
  ]);
  const [[submission], seriesOptions, seriesName, seriesDays] = await Promise.all([
    // Public submissions (22 Nov): who sent it, and any decline reason.
    sql<{ email: string | null; submitted_at: string | null; review_note: string | null; status: string; contact: string | null; submitter_role: string | null }[]>`
      select a.email,
             to_char(e.submitted_at at time zone 'America/Chicago', 'Mon FMDD, YYYY at FMHH12:MI AM') as submitted_at,
             e.review_note, e.status, e.submitter_role,
             (select concat_ws(' · ', c.name, c.email, c.phone)
                from organizer_contacts c
               where c.organizer_id = e.organizer_id
                 and c.notes like ${'%(event ' + id + ').'}
               limit 1) as contact
        from events e left join accounts a on a.id = e.submitted_by
       where e.id = ${id} and e.source = 'submission'`,
    listSeriesOptions(),
    seriesNameForEvent(id),
    staffSeriesDays(id),
  ]);
  const deadlineSuggested = row.registration_deadline ? await isDeadlineSuggested(id) : false;
  const priceSteps = await getPriceSteps(id);
  const money = await getPayoutsAndPrizes(id);

  return (
    <div className="wrap max-w-3xl py-10">
      <Link
        href="/admin/events"
        className="t-mono text-[11px] uppercase tracking-[0.15em] text-[color:var(--faint)] hover:text-[color:var(--surf-ink)]"
      >
        ← Events
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <h1 className="t-head text-2xl">{row.name}</h1>
        <div className="flex flex-wrap gap-2">
          {/* The fastest way to enter the Sunday of a Saturday-and-Sunday
              pair, which Tom notes is most of what gets called a two-day
              tournament. */}
          <Link href={`/admin/events/new?from=${row.id}`} className="btn-ghost">
            Duplicate
          </Link>
          {/* Renew = a copy that carries on where this one ends: same
              nights, weeks and everything else, dates following on from
              the last one, ready to change before saving. Staff-only. */}
          {row.event_type === 'open_play' && (
            <Link href={`/admin/events/new?from=${row.id}&renew=1`} className="btn-primary">
              Renew
            </Link>
          )}
          {row.status === 'approved' && (
            <Link href={`/events/${row.slug}`} className="btn-ghost">
              View public page ↗
            </Link>
          )}
        </div>
      </div>

      {/* The other days of this event's series (8 Dec 2026), so Tom can
          step from Saturday to Sunday while entering a weekend. */}
      {seriesDays.series && (
        <div className="panel mt-4 p-3 text-sm">
          <p>
            Part of <strong>{seriesDays.series.name}</strong>
            {' · '}
            <Link href={`/series/${seriesDays.series.slug}`} className="text-[color:var(--surf-ink)] hover:underline">
              public page ↗
            </Link>
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {seriesDays.days.map((d) => (
              <li key={d.id}>
                {d.id === row.id ? (
                  <span className="chip chip-accent">{dayLabel(d.starts_on)} · this one</span>
                ) : (
                  <Link href={`/admin/events/${d.id}`} className="chip chip-muted hover:underline">
                    {dayLabel(d.starts_on)} · {d.name}
                    {d.status !== 'approved' ? ` (${d.status})` : ''}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {submission && (submission.status === 'pending' || submission.status === 'declined') && (
        <ReviewSubmission
          id={row.id}
          status={submission.status}
          submitter={submission.email}
          submittedAt={submission.submitted_at}
          reviewNote={submission.review_note}
          contact={submission.contact}
          role={submission.submitter_role}
        />
      )}

      {guessedBrackets && (
        <p className="panel tone-warn mt-4 p-3 text-sm">
          The brackets below were <strong>guessed</strong> when this event was
          imported — every combination of its formats and divisions, because
          the source never recorded which ones actually ran. Check them against
          what the organizer published and remove any that did not happen.
          Saving marks them as confirmed.
        </p>
      )}

      {row.latitude === null && (
        <p className="panel tone-warn mt-4 p-3 text-sm">
          This venue has no map coordinates, so the event will not show up in
          radius search. Add a ZIP code and save to fix it.
        </p>
      )}

      <EventForm
        options={{ ...options, venues, organizers, series: seriesOptions }}
        values={{
          id: row.id,
          name: row.name,
          event_type: row.event_type ?? 'tournament',
          sport: row.sport_slug,
          starts_on: iso(row.starts_on),
          ends_on: iso(row.ends_on),
          start_time: hhmm(row.start_time),
          check_in_time: hhmm(row.check_in_time),
          meeting_time: hhmm(row.meeting_time),
          registration_deadline: iso(row.registration_deadline),
          series_name: seriesName,
          registration_deadline_suggested: deadlineSuggested,
          price_tiers: priceSteps,
          payouts: payoutsToInput(money.payouts),
          prizes: money.prizes.map((p) => ({ bracket: p.bracket_label ?? '', description: p.description })),
          league_days: row.league_days ?? [],
          league_weeks: row.league_weeks === null ? '' : String(row.league_weeks),
          league_dates: leagueDates,
          playoffs: row.playoffs ?? false,
          end_time: hhmm(row.end_time),
          is_ongoing: row.is_ongoing ?? false,
          entry_fee: row.entry_fee_cents === null ? '' : (row.entry_fee_cents / 100).toFixed(2),
          fee_basis: row.fee_basis,
          payout_text: row.payout_text ?? '',
          event_page_url: row.event_page_url ?? '',
          flyer_url: row.flyer_url ?? '',
          notes: row.notes ?? '',
          venue_name: row.venue_name ?? '',
          venue_latitude: '',
          venue_longitude: '',
          venue_place_id: '',
          venue_business_status: '',
          address_line: row.address_line ?? '',
          city: row.city ?? '',
          state: row.state ?? '',
          postal_code: row.postal_code ?? '',
          organizer_name: row.organizer_name ?? '',
          organizer_email: row.organizer_email ?? '',
          surfaces: row.surfaces ?? [],
          formats: row.formats ?? [],
          divisions: row.divisions ?? [],
          brackets,
          status: row.status,
        }}
      />
    </div>
  );
}

/** "Sat Jul 10" — a series day as Tom scans for it. */
function dayLabel(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}
