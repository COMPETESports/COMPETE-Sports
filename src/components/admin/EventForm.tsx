'use client';

import Link from 'next/link';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { saveEvent, submitEvent, type ActionState } from '@/lib/admin';
import { DeleteEvent } from './DeleteEvent';
import { PasteBox } from './PasteBox';
import { TimeText } from './TimeText';
import { OPEN_PLAY_MAX_WEEKS } from '@/lib/series-dates';
import {
  BracketBuilder,
  type BracketGroup,
  type FormatOption,
  type SubFormatOption,
} from './BracketBuilder';
import {
  LeagueSchedule,
  generateLeagueDates,
  playingRange,
  type LeagueDate,
} from './LeagueSchedule';
import { OrganizerPicker, type OrganizerOption } from './OrganizerPicker';
import { PublicOrgName } from './PublicOrgName';
import { VenueSearch } from './VenueSearch';
import type { VenueOption } from './VenuePicker';
import { venuesForOrganizer } from '@/lib/organizer-venue-options';
import { labelFor } from '@/lib/field-labels';
import type { ParsedListing } from '@/lib/parse-listing';
import type { SeriesOption } from '@/lib/event-series';
import { thursdayBefore } from '@/lib/registration-default';
import { PriceSteps, type PriceStepInput } from './PriceSteps';
import { PayoutsPrizes, bracketLabels } from './PayoutsPrizes';
import type { PayoutInput, PrizeInput } from '@/lib/payouts';

const WEEK = [
  { n: 0, short: 'Sun' }, { n: 1, short: 'Mon' }, { n: 2, short: 'Tue' },
  { n: 3, short: 'Wed' }, { n: 4, short: 'Thu' }, { n: 5, short: 'Fri' },
  { n: 6, short: 'Sat' },
];


export interface RefOption {
  slug: string;
  name: string;
}

export interface EventFormValues {
  id?: string;
  name: string;
  /** tournament | league | open_play. The first question on the form. */
  event_type: string;
  sport: string;
  starts_on: string;
  ends_on: string;
  /**
   * When play actually starts. Every event type has one: first serve at a
   * tournament, tip-off each week at a league, the hour the nets go up at
   * open play.
   */
  start_time: string;
  /** Tournament only: when the doors open and players sign in. */
  check_in_time: string;
  /**
   * Tournament only: the captain's meeting. Separate from check-in by
   * decision - Tom, 3 Nov - because organizers run them as two things.
   * Never required here; it matters most on the organizer-facing form,
   * where a captain needs to know whether to be there early.
   */
  meeting_time: string;
  registration_deadline: string;
  /**
   * Staff only (8 Dec 2026): the series this day belongs to, by name --
   * "Waupaca Boatride 2027". A weekend is one event per day; the series
   * ties the days together. Blank for most events.
   */
  series_name: string;
  /**
   * True when the registration date is COMPETE's suggestion (the Thursday
   * before a weekend event), not the organizer's. Players then see it as
   * "Suggested — check with the organizer" (Tom, 8 Dec 2026).
   */
  registration_deadline_suggested?: boolean;
  /** Earlier prices (038). The entry fee is the regular price after them. */
  price_tiers?: PriceStepInput[];
  /** Cash payouts by bracket and place, and non-cash prizes (039). */
  payouts?: PayoutInput[];
  prizes?: PrizeInput[];
  /** League only. 0 = Sunday. See 015_league_schedule.sql. */
  league_days: number[];
  league_weeks: string;
  league_dates: LeagueDate[];
  playoffs: boolean;
  /** Open play only: when the session ends, and whether it just keeps going. */
  end_time: string;
  is_ongoing: boolean;
  entry_fee: string;
  fee_basis: string;
  payout_text: string;
  event_page_url: string;
  flyer_url: string;
  notes: string;
  venue_name: string;
  /** Set only by a Google lookup. Blank means "geocode it the old way". */
  venue_latitude: string;
  venue_longitude: string;
  venue_place_id: string;
  venue_business_status: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  organizer_name: string;
  organizer_email: string;
  surfaces: string[];
  formats: string[];
  divisions: string[];
  brackets: BracketGroup[];
  status: string;
}

type TextKey = Exclude<
  keyof EventFormValues,
  | 'surfaces'
  | 'formats'
  | 'divisions'
  | 'brackets'
  | 'id'
  | 'league_days'
  | 'league_dates'
  | 'playoffs'
  | 'is_ongoing'
  | 'registration_deadline_suggested'
  | 'price_tiers'
  | 'payouts'
  | 'prizes'
>;

/**
 * The three kinds of event, and what each one is in Tom's words. The
 * description matters: "league" and "open play" are not obvious to
 * someone entering their first event, and a wrong choice here changes
 * every question after it.
 */
const EVENT_TYPES: { slug: string; name: string; blurb: string }[] = [
  { slug: 'tournament', name: 'Tournament', blurb: 'Single or multi-day event' },
  { slug: 'league', name: 'League', blurb: 'Weekly season competition' },
  { slug: 'open_play', name: 'Open Play', blurb: 'Drop in & ball' },
];

export function EventForm({
  values,
  options,
  mode = 'staff',
  asOrganizer,
}: {
  values: EventFormValues;
  /**
   * 'submit' is the public form (22 Nov): it creates a pending event for
   * Tom to review, reads pasted text and links but not images, and has no
   * status, draft or delete controls.
   */
  mode?: 'staff' | 'submit';
  /**
   * Submit mode, from an organizer's own page (7 Dec): the event is theirs,
   * so the organization is fixed and the "who's submitting" and contact
   * questions are skipped. The server checks the account really manages
   * this organizer; this only shapes the form.
   */
  asOrganizer?: OrganizerOption;
  options: {
    surfaces: RefOption[];
    formats: FormatOption[];
    subFormats: SubFormatOption[];
    divisions: RefOption[];
    venues: VenueOption[];
    organizers: OrganizerOption[];
    /** Staff only: existing series, for the series box. */
    series?: SeriesOption[];
  };
}) {
  const submitting = mode === 'submit';
  const [state, action] = useActionState<ActionState | null, FormData>(
    submitting ? submitEvent : saveEvent,
    null,
  );

  /**
   * Both panels that report the outcome of a save - the confirmation and
   * the error summary - render at the top of the form, and after a long
   * event the Save button is a screen or two below them. Without this the
   * page simply sits there and the save looks like it did nothing.
   *
   * Keyed on the id and on the error text so a second save of the same
   * event scrolls again. Safe as an effect: it reads the action state and
   * writes none of it, so there is no loop.
   */
  const outcome = state?.saved?.id ?? state?.message ?? null;
  const lastOutcome = useRef<string | null>(null);

  useEffect(() => {
    if (!state || outcome === lastOutcome.current) return;
    lastOutcome.current = outcome;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: motion ? 'auto' : 'smooth' });
  }, [state, outcome]);

  // Inputs are controlled so the paste box can fill them. `autoFilled`
  // tracks which fields came from a paste, and a field drops out of it the
  // moment the person edits it by hand.
  const [v, setV] = useState<EventFormValues>(values);
  const [autoFilled, setAutoFilled] = useState<Set<string>>(new Set());
  // Public form only: organizer, or a player adding it (23 Nov).
  const [role, setRole] = useState<string>('');

  /**
   * Which organizer the form is about, so the venue box can offer theirs.
   * Tom, 30 Nov: "I want the boxes speaking to each other."
   *
   * A pick from the organizer search is the strongest signal, and holds
   * only while the name box still says that organizer -- retype the name
   * and the pick no longer applies. Without a pick, an exact name match
   * counts, which covers editing an existing event and a name filled in
   * by the paste box. Two organizers with the same name match neither:
   * offering the wrong one's venues is worse than offering none.
   */
  const [pickedOrganizerId, setPickedOrganizerId] = useState('');
  const organizer = useMemo(() => {
    if (submitting) return asOrganizer ?? null;
    const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    const name = norm(v.organizer_name ?? '');
    if (!name) return null;
    const picked = options.organizers.find((o) => o.id === pickedOrganizerId);
    if (picked && norm(picked.name) === name) return picked;
    const same = options.organizers.filter((o) => norm(o.name) === name);
    return same.length === 1 ? same[0] : null;
  }, [submitting, asOrganizer, v.organizer_name, pickedOrganizerId, options.organizers]);
  const organizerVenues = useMemo(
    () => venuesForOrganizer(organizer?.venues, options.venues),
    [organizer, options.venues],
  );

  const set = (
    key: keyof EventFormValues,
    value: string | string[] | number[] | boolean | BracketGroup[] | LeagueDate[] | PriceStepInput[] | PayoutInput[] | PrizeInput[],
  ) => {
    setV((prev) => ({ ...prev, [key]: value }));
    setAutoFilled((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  };

  const toggle = (key: 'surfaces' | 'formats' | 'divisions', slug: string) => {
    setV((prev) => {
      const current = prev[key];
      return {
        ...prev,
        [key]: current.includes(slug)
          ? current.filter((s) => s !== slug)
          : [...current, slug],
      };
    });
    setAutoFilled((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  };

  const applyParsed = (fields: ParsedListing, filled: string[]) => {
    setV((prev) => {
      const next = { ...prev };
      for (const [key, value] of Object.entries(fields)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          if (value.length) (next as Record<string, unknown>)[key] = value;
        } else {
          (next as Record<string, unknown>)[key] = String(value);
        }
      }

      // A pasted announcement gives flat lists, which by their nature cannot
      // say which format ran at which division. Turning that into brackets
      // would be inventing the combinations — the very guess this builder
      // exists to stop.
      //
      // The one safe case is a single format: there is then only one way to
      // read it. Anything more and the builder stays empty for Tom to fill
      // in from what the organizer actually published.
      const parsedFormats = fields.formats ?? [];
      const parsedSurfaces = fields.surfaces ?? [];
      next.brackets =
        parsedFormats.length === 1
          ? [
              {
                // Same rule as format: one is unambiguous, more than one
                // would mean guessing which bracket ran where.
                surface: parsedSurfaces.length === 1 ? parsedSurfaces[0] : null,
                format: parsedFormats[0],
                divisions: fields.divisions ?? [],
              },
            ]
          : [];

      return next;
    });
    setAutoFilled(new Set(filled));
  };

  const err = (field: string) => state?.fieldErrors?.[field];
  const isAuto = (field: string) => autoFilled.has(field);

  const isLeague = v.event_type === 'league';
  const isOpenPlay = v.event_type === 'open_play';

  /**
   * Moving the first night has to move the whole schedule with it.
   * Done here, in the change handler, rather than in an effect watching
   * starts_on -- an effect that writes the state it depends on is what
   * made the search box lag, and the same trap is open here.
   */
  /**
   * Tom, 8 Dec 2026: when the organizer gives no registration date for a
   * weekend event, default to the Thursday before -- organizers usually
   * take late sign-ups to fill spots. Only ever fills an EMPTY box, and
   * says so beside it, so a date the organizer did publish always wins.
   */
  const [deadlineDefaulted, setDeadlineDefaulted] = useState(!!values.registration_deadline_suggested);
  // Worked out from the current values, outside the state updater, so the
  // updater stays pure (React may run it twice).
  const defaultDeadline = (startsOn: string): Partial<EventFormValues> => {
    if (v.registration_deadline && !deadlineDefaulted) return {};
    const thursday = thursdayBefore(startsOn);
    setDeadlineDefaulted(!!thursday);
    return { registration_deadline: thursday ?? '' };
  };
  const setStartDate = (value: string) => {
    const deadline = defaultDeadline(value);
    setV((prev) => ({ ...prev, starts_on: value, ...deadline }));
  };

  const setFirstNight = (value: string) => {
    const deadline = defaultDeadline(value);
    setV((prev) => ({
      ...prev,
      ...deadline,
      starts_on: value,
      league_dates: generateLeagueDates(
        value,
        prev.league_days,
        Number(prev.league_weeks),
        prev.league_dates,
      ),
    }));
  };

  // ends_on for a league is the last night actually played, so every
  // existing query -- the live/past filter, the date sort -- keeps working
  // without knowing what a league is. The server derives this too; this
  // copy only keeps the hidden field honest while the form is open.
  const seasonEnd = playingRange(v.league_dates)?.last ?? '';

  const text = (key: TextKey) => ({
    value: v[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(key, e.target.value),
  });

  return (
    <div className="mt-6 space-y-6">
      {/* Paste-and-parse is for entering something new; editing an existing
          record starts from what is already saved. */}
      {!values.id && <PasteBox onParsed={applyParsed} sport={v.sport} allowImages={!submitting} />}

      <form action={action} className="space-y-6">
        {values.id && <input type="hidden" name="id" value={values.id} />}
        <input type="hidden" name="sport" value={v.sport} />

        {/* "Some fields need fixing" on its own sends you hunting, because
            the field that failed may not even be on screen - a bracket
            rule, or a league field on a tournament. Every error is listed
            here by name, so nothing can hide. Tom, 3 Nov. */}
        {state && !state.saved && state.fieldErrors &&
          Object.keys(state.fieldErrors).length > 0 && (
            <div role="alert" className="panel tone-bad p-4">
              <p className="t-head text-base">
                {Object.keys(state.fieldErrors).length === 1
                  ? '1 field needs fixing'
                  : `${Object.keys(state.fieldErrors).length} fields need fixing`}
              </p>
              <ul className="mt-2 space-y-1.5">
                {Object.entries(state.fieldErrors).map(([key, msg]) => (
                  <li key={key} className="text-sm leading-relaxed">
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.querySelector<HTMLElement>(`[name="${key}"]`);
                        el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
                        el?.focus();
                      }}
                      className="underline underline-offset-2"
                    >
                      <strong>{labelFor(key)}</strong>
                    </button>
                    {' — '}
                    {msg}
                  </li>
                ))}
              </ul>
            </div>
          )}

        {state && !state.saved &&
          !(state.fieldErrors && Object.keys(state.fieldErrors).length > 0) && (
            <p
              role="status"
              className={`panel p-3 text-sm ${state.ok ? 'tone-good' : 'tone-bad'}`}
            >
              {state.message}
            </p>
          )}

        {/* A save that worked ends with somewhere to go. A green line on
            its own leaves you wondering whether publishing to a live site
            actually did anything. Tom, 27 Oct. */}
        {state?.saved && submitting && (
          <div role="status" className="panel tone-good p-4">
            <p className="t-head text-base">{state.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="/submit" className="btn-primary !py-2 !text-xs">Submit another</a>
              <Link href="/events" className="btn-ghost !py-2 !text-xs">Browse events</Link>
            </div>
          </div>
        )}
        {state?.saved && !submitting && (
          <div role="status" className="panel tone-good p-4">
            <p className="t-head text-base">{state.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.saved.status === 'approved' && state.saved.slug && (
                <a
                  href={`/events/${state.saved.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary !py-2 !text-xs"
                >
                  View it on the site ↗
                </a>
              )}
              <Link href="/admin/events" className="btn-ghost !py-2 !text-xs">
                All events
              </Link>
              <Link href="/admin/events/new" className="btn-ghost !py-2 !text-xs">
                Add another
              </Link>
            </div>
          </div>
        )}

        {/* First question, because it decides every question after it.
            Chips rather than a dropdown so all three are visible at once
            with what each one means - nobody entering their first event
            knows that "open play" means drop-in. The branching form comes
            later; this records the answer so the data is right meanwhile. */}
        <Section title="What kind of event">
          <fieldset className="sm:col-span-2">
            <legend className="sr-only">Event type</legend>
            <div className="flex flex-wrap gap-2">
              {EVENT_TYPES.map((t) => {
                const on = v.event_type === t.slug;
                return (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => set('event_type', t.slug)}
                    aria-pressed={on}
                    className="rounded-xl border px-4 py-2.5 text-left transition-colors"
                    style={
                      on
                        ? { borderColor: 'var(--grass)', color: 'var(--grass)' }
                        : { borderColor: 'var(--line)', color: 'var(--muted)' }
                    }
                  >
                    <span className="t-head block text-sm">{t.name}</span>
                    <span className="block text-xs opacity-80">{t.blurb}</span>
                  </button>
                );
              })}
            </div>
            <input type="hidden" name="event_type" value={v.event_type} />
            {err('event_type') && (
              <p className="t-mono mt-2 text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">
                {err('event_type')}
              </p>
            )}
          </fieldset>
        </Section>

        <Section title="Organizer">
          {/* Pick, don't type. saveEvent matches an organizer by a slug
              made from whatever was entered, so "Angry Dragons" where
              "Angry Dragon Volleyball" exists mints a second record and
              splits 36 events across two pages. Tom, 3 Nov. */}
{options.organizers.length > 0 && (
          <OrganizerPicker
            organizers={options.organizers}
            current={v.organizer_name}
            onPick={(o) => {
              setPickedOrganizerId(o.id);
              setV((prev) => ({
                ...prev,
                organizer_name: o.name,
                organizer_email: o.contact_email ?? prev.organizer_email,
              }));
            }}
          />
          )}
          {/* Staff only. The public form has its own organizer_id, from
              PublicOrgName, with its own rules about which records count.
              Sending the id means saveEvent attaches the event to THIS
              record, rather than re-deriving one from a slug of the name. */}
          {!submitting && <input type="hidden" name="organizer_id" value={organizer?.id ?? ''} />}
          {asOrganizer && (
            <div className="sm:col-span-2">
              <input type="hidden" name="organizer_id" value={asOrganizer.id} />
              <input type="hidden" name="organizer_name" value={asOrganizer.name} />
              <input type="hidden" name="submitter_role" value="organizer" />
              <p className="label">Organization</p>
              <p className="t-head mt-1 text-base">{asOrganizer.name}</p>
              <p className="mt-1 text-xs text-[color:var(--muted)]">
                Listed on your page and in COMPETE search once it&apos;s live.
              </p>
            </div>
          )}
          {/* Public form (Tom, 23 Nov): who is submitting decides what
              happens next -- an organizer is claiming the organization. */}
          {submitting && !asOrganizer && (
            <fieldset className="sm:col-span-2">
              <legend className="label">Who&apos;s submitting? {err('submitter_role') && (
                <span className="text-[color:var(--coral-ink)]"> — {err('submitter_role')}</span>
              )}</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {[
                  ['organizer', 'I run this event', 'I’m the organizer or work for them'],
                  ['athlete', 'I’m a player adding it', 'Sharing an event I know about'],
                ].map(([val, title, blurb]) => (
                  <label
                    key={val}
                    className="cursor-pointer rounded-xl border-2 px-4 py-3"
                    style={{
                      borderColor: role === val ? 'var(--grass)' : 'var(--line)',
                      background: role === val ? 'color-mix(in srgb, var(--grass) 8%, transparent)' : 'transparent',
                    }}
                  >
                    <input
                      type="radio"
                      name="submitter_role"
                      value={val}
                      required
                      checked={role === val}
                      onChange={() => setRole(val)}
                      className="sr-only"
                    />
                    <span className="t-head block text-sm">{title}</span>
                    <span className="block text-xs text-[color:var(--muted)]">{blurb}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {!asOrganizer && (
          <Field
            label="Organization name"
            hint={submitting ? 'Start typing — pick it if it’s already on COMPETE.' : undefined}
            error={err('organizer_name')}
            auto={isAuto('organizer_name')}
            className={submitting ? 'sm:col-span-2' : ''}
          >
            {submitting ? (
              <PublicOrgName value={v.organizer_name} onChange={(name) => set('organizer_name', name)} />
            ) : (
              <input name="organizer_name" {...text('organizer_name')} className="field" />
            )}
          </Field>
          )}
          {!submitting && (
            <Field label="Organizer email" error={err('organizer_email')} auto={isAuto('organizer_email')}>
              <input type="email" name="organizer_email" {...text('organizer_email')} className="field" />
            </Field>
          )}
          {/* Public form only (Tom, 22 Nov): who to contact to confirm the
              event. Stored privately, never shown on the site. */}
          {submitting && !asOrganizer && (
            <>
              {/* Stacked, one per row, in the order someone reads a business
                  card (Tom, 22 Nov). */}
              <Field label="Organizer contact — first name (optional)" error={err('organizer_contact_first')} className="sm:col-span-2">
                <input name="organizer_contact_first" autoComplete="off" className="field" />
              </Field>
              <Field label="Organizer contact — last name (optional)" error={err('organizer_contact_last')} className="sm:col-span-2">
                <input name="organizer_contact_last" autoComplete="off" className="field" />
              </Field>
              <Field
                label="Organizer contact — email (optional)"
                hint="Private. We use it only to confirm the event; it is never shown on the site."
                error={err('organizer_email')}
                auto={isAuto('organizer_email')}
                className="sm:col-span-2"
              >
                <input type="email" name="organizer_email" {...text('organizer_email')} className="field" />
              </Field>
              <Field
                label="Organizer contact — phone (optional)"
                hint="Internal use only. Never shown on the site."
                error={err('organizer_contact_phone')}
                className="sm:col-span-2"
              >
                <input type="tel" name="organizer_contact_phone" autoComplete="off" inputMode="tel" className="field" />
              </Field>
            </>
          )}
          <Field
            label="Event / registration page"
            hint="Full URL including https://"
            error={err('event_page_url')}
            auto={isAuto('event_page_url')}
            className="sm:col-span-2"
          >
            <input name="event_page_url" {...text('event_page_url')} className="field" />
          </Field>
          <Field label="Flyer image URL" error={err('flyer_url')} auto={isAuto('flyer_url')} className="sm:col-span-2">
            <input name="flyer_url" {...text('flyer_url')} className="field" />
          </Field>
          <Field label="Notes shown to players" error={err('notes')} auto={isAuto('notes')} className="sm:col-span-2">
            <textarea name="notes" {...text('notes')} rows={4} className="field-area" />
          </Field>
        </Section>
        <Section title={isLeague ? 'Season' : 'Event'}>
          <Field
            label={isLeague ? 'League name' : 'Event name'}
            error={err('name')}
            auto={isAuto('name')}
            className="sm:col-span-2"
          >
            <input name="name" {...text('name')} required className="field" />
          </Field>

          {!submitting && (
            <SeriesField
              value={v.series_name}
              onChange={(name) => set('series_name', name)}
              series={options.series ?? []}
              error={err('series_name')}
            />
          )}

          {/* A league's dates are a schedule, not a span. Asking it for a
              start and an end date produced a season that looked like a
              very long tournament and told a player nothing about which
              night to turn up on. Tom, 31 Oct. */}
          {isOpenPlay ? (
            <>
              {/* Drop in & ball, as a DATED series since 15 Nov 2026. It was
                  "runs until further notice", which read as one date on the
                  site and never expired. Now it works like a league: nights,
                  up to 22 weeks (was 12), every date shown and switchable, renewed by
                  copying it forward. See claude/open-play-schedule-spec.md. */}
              <Field label="First session" error={err('starts_on')} auto={isAuto('starts_on')}>
                <input
                  type="date"
                  name="starts_on"
                  value={v.starts_on}
                  onChange={(e) => setFirstNight(e.target.value)}
                  required
                  className="field"
                />
              </Field>

              <LeagueSchedule
                firstNight={v.starts_on}
                days={v.league_days}
                weeks={v.league_weeks}
                dates={v.league_dates}
                playoffs={false}
                onDaysChange={(d) => set('league_days', d)}
                onWeeksChange={(w) => set('league_weeks', w)}
                onDatesChange={(d) => set('league_dates', d)}
                onPlayoffsChange={() => {}}
                error={err('league_dates') ?? err('league_days') ?? err('league_weeks')}
                weeksLabel="How many weeks will this open play be running?"
                nightsLabel="Which nights does it run?"
                nightsHint="Pick every night it runs — most open play is one or two nights a week."
                maxWeeks={OPEN_PLAY_MAX_WEEKS}
                showPlayoffs={false}
              />

              <Field label="Starts at" error={err('start_time')}>
                <TimeText name="start_time" value={v.start_time} onChange={(t) => set('start_time', t)} />
              </Field>
              <Field label="Ends at" error={err('end_time')}>
                <TimeText name="end_time" value={v.end_time} onChange={(t) => set('end_time', t)} />
              </Field>

              <input type="hidden" name="ends_on" value={seasonEnd} />
              <input type="hidden" name="is_ongoing" value="" />
            </>
          ) : isLeague ? (
            <>
              <Field label="First night" error={err('starts_on')} auto={isAuto('starts_on')}>
                <input
                  type="date"
                  name="starts_on"
                  value={v.starts_on}
                  onChange={(e) => setFirstNight(e.target.value)}
                  required
                  className="field"
                />
              </Field>

              <LeagueSchedule
                firstNight={v.starts_on}
                days={v.league_days}
                weeks={v.league_weeks}
                dates={v.league_dates}
                playoffs={v.playoffs}
                onDaysChange={(d) => set('league_days', d)}
                onWeeksChange={(w) => set('league_weeks', w)}
                onDatesChange={(d) => set('league_dates', d)}
                onPlayoffsChange={(on) => set('playoffs', on)}
                error={err('league_dates') ?? err('league_days')}
              />

              {/* Derived, never typed: the last night actually played. */}
              <input type="hidden" name="ends_on" value={seasonEnd} />
            </>
          ) : (
            <>
              <Field label="Start date" error={err('starts_on')} auto={isAuto('starts_on')}>
                <input
                  type="date"
                  name="starts_on"
                  value={v.starts_on ?? ''}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="field"
                />
              </Field>

              <Field label="End date (if multi-day)" error={err('ends_on')} auto={isAuto('ends_on')}>
                <input type="date" name="ends_on" {...text('ends_on')} className="field" />
              </Field>
            </>
          )}

          {/* Every event type has a start time; only a tournament has a
              check-in. Tom, 3 Nov: "8am check-in, 9am first serve" is how
              a flyer reads, so both belong on the form. Every time on this
              form is a typed box (TimeText) since 1 Dec -- Tom did not like
              the clock pop-up, for tournaments, leagues or open play. The
              server accepts any HH:MM, so an existing 7:03 start loaded for
              editing is shown as "7:03 AM", not rounded. */}
          {v.event_type === 'tournament' && (
            <>
              <Field
                label="Check-in"
                hint="When the doors open"
                error={err('check_in_time')}
                auto={isAuto('check_in_time')}
              >
                <TimeText
                  name="check_in_time"
                  value={v.check_in_time}
                  onChange={(t) => set('check_in_time', t)}
                />
              </Field>
              <Field
                label="Captain's meeting"
                hint="Optional — leave blank if there isn't one"
                error={err('meeting_time')}
                auto={isAuto('meeting_time')}
              >
                <TimeText
                  name="meeting_time"
                  value={v.meeting_time}
                  onChange={(t) => set('meeting_time', t)}
                />
              </Field>
            </>
          )}

          {!isOpenPlay && (
          <Field
            label={v.event_type === 'tournament' ? 'First serve' : 'Start time'}
            hint={v.event_type === 'tournament' ? 'When play actually begins' : 'Same every week'}
            error={err('start_time')}
            auto={isAuto('start_time')}
          >
            <TimeText
              name="start_time"
              value={v.start_time}
              onChange={(t) => set('start_time', t)}
            />
          </Field>
          )}

          <Field
            label={isOpenPlay ? 'Register by (if required)' : 'Register by'}
            hint={
              deadlineDefaulted
                ? 'Suggested: the Thursday before, since the organizer gave no date. Players see it marked “suggested”. Type the real date if they give one.'
                : undefined
            }
            error={err('registration_deadline')}
            auto={isAuto('registration_deadline')}
          >
            <input
              type="date"
              name="registration_deadline"
              value={v.registration_deadline ?? ''}
              onChange={(e) => {
                setDeadlineDefaulted(false);
                set('registration_deadline', e.target.value);
              }}
              className="field"
            />
            <input
              type="hidden"
              name="registration_deadline_suggested"
              value={deadlineDefaulted && v.registration_deadline ? 'on' : ''}
            />
          </Field>

          <Field
            label={isLeague ? 'Fee for the season' : 'Entry fee'}
            hint="Dollars and cents, e.g. 75 or 42.50"
            error={err('entry_fee')}
            auto={isAuto('entry_fee')}
          >
            {/* A money field (Tom, 23 Nov): a $ in front, numbers only, and
                tidied to cents when you leave it -- "75" becomes 75.00. */}
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--muted)]">$</span>
              <input
                name="entry_fee"
                {...text('entry_fee')}
                onBlur={(e) => {
                  const n = Number(e.target.value.replace(/[$,\s]/g, ''));
                  if (e.target.value.trim() && Number.isFinite(n) && n >= 0) set('entry_fee', n.toFixed(2));
                }}
                inputMode="decimal"
                pattern="\$?[0-9]{1,5}([.,][0-9]{0,2})?"
                title="An amount like 75 or 42.50"
                placeholder="0.00"
                className="field !pl-7 tabular-nums"
              />
            </div>
          </Field>

          <Field label="Fee is" auto={isAuto('fee_basis')}>
            <select name="fee_basis" value={v.fee_basis} onChange={(e) => set('fee_basis', e.target.value)} className="field">
              <option value="per_player">Per player</option>
              <option value="per_team">Per team</option>
            </select>
          </Field>

          <PriceSteps
            steps={v.price_tiers ?? []}
            onChange={(next) => set('price_tiers', next)}
            startsOn={isLeague ? (v.league_dates[0]?.plays_on ?? v.starts_on) : v.starts_on}
            basis={v.fee_basis}
            error={err('price_tiers')}
          />

          <PayoutsPrizes
            payouts={v.payouts ?? []}
            prizes={v.prizes ?? []}
            onPayouts={(next) => set('payouts', next)}
            onPrizes={(next) => set('prizes', next)}
            brackets={bracketLabels(v.brackets, options.formats, options.subFormats, options.divisions)}
            error={err('payouts')}
          />

          {/* The old single box (before 039) stays for anything the rows
              can't say: "based on 8 teams per division", "70% payback". */}
          <Field label="Payout notes" error={err('payout_text')} auto={isAuto('payout_text')}>
            <input name="payout_text" {...text('payout_text')} placeholder="Based on 8 teams per division" className="field" />
          </Field>
        </Section>
        <Section title="Who can play">
          {/* Surface used to be a separate checkbox group here, which let
              one event claim all four with no warning. It is now the first
              choice inside each bracket, because a bracket is played on
              one surface. Tom, 21 Oct. Formats and divisions are no longer separate lists. They are
              chosen together, one bracket at a time, and saveEvent derives
              the flat event_formats / event_divisions rows from them — so
              single-axis filters keep working and two-axis filters start
              working. */}
          <BracketBuilder
            formats={options.formats}
            subFormats={options.subFormats}
            canAddSubFormat={!submitting}
            divisions={options.divisions}
            surfaces={options.surfaces}
            groups={v.brackets}
            onChange={(next) => set('brackets', next)}
            error={err('brackets') ?? err('formats') ?? err('divisions')}
          />
          <p className="t-mono sm:col-span-2 text-[11px] uppercase tracking-wider text-[color:var(--faint)]">
            COMPETE lists adult recreational events only.
          </p>
        </Section>
        <Section title="Venue">
          {/* One box for both: our venues first, then Google. Picking a
              Google place we already have reuses our venue. Tom, 17 Nov. */}
          <VenueSearch
            venues={options.venues}
            organizerName={organizer?.name ?? null}
            organizerVenues={organizerVenues}
            current={v.venue_name}
            onPickVenue={(venue, place) =>
              setV((prev) => ({
                ...prev,
                venue_name: venue.name,
                address_line: venue.address_line ?? place?.address_line ?? '',
                city: venue.city,
                state: venue.state,
                postal_code: venue.postal_code ?? place?.postal_code ?? '',
                // Picked through Google: carry its exact pin, which upgrades
                // our venue's approximate one on save. Picked from our own
                // list: leave the venue's pin as it is.
                venue_latitude: place?.latitude == null ? '' : String(place.latitude),
                venue_longitude: place?.longitude == null ? '' : String(place.longitude),
                venue_place_id: place?.place_id ?? '',
                venue_business_status: place?.business_status ?? '',
              }))
            }
            onPickPlace={(place) =>
              setV((prev) => ({
                ...prev,
                venue_name: place.name || prev.venue_name,
                address_line: place.address_line || prev.address_line,
                city: place.city || prev.city,
                state: place.state || prev.state,
                postal_code: place.postal_code || prev.postal_code,
                venue_latitude: place.latitude === null ? '' : String(place.latitude),
                venue_longitude: place.longitude === null ? '' : String(place.longitude),
                venue_place_id: place.place_id,
                venue_business_status: place.business_status,
              }))
            }
          />

          <input type="hidden" name="venue_latitude" value={v.venue_latitude} />
          <input type="hidden" name="venue_longitude" value={v.venue_longitude} />
          <input type="hidden" name="venue_place_id" value={v.venue_place_id} />
          <input type="hidden" name="venue_business_status" value={v.venue_business_status} />

          {v.venue_business_status.startsWith('CLOSED') && (
            <p
              className="sm:col-span-2 rounded-xl border px-3 py-2 text-xs"
              style={{
                borderColor: 'color-mix(in srgb, var(--beach) 60%, transparent)',
                color: 'var(--beach)',
              }}
            >
              <strong>Google reports this place as {v.venue_business_status.toLowerCase().replace(/_/g, ' ')}.</strong>{' '}
              Worth checking with the organizer before publishing an event there.
            </p>
          )}

          {v.venue_latitude && (
            <p
              className="sm:col-span-2 rounded-xl border px-3 py-2 text-xs"
              style={{
                borderColor: 'color-mix(in srgb, var(--grass) 45%, transparent)',
                color: 'var(--grass)',
              }}
            >
              Exact coordinates captured from Google — this venue will sit on the
              building, not in the middle of its ZIP code.
            </p>
          )}

          <Field label="Venue name" error={err('venue_name')} auto={isAuto('venue_name')} className="sm:col-span-2">
            <input name="venue_name" {...text('venue_name')} required className="field" />
          </Field>
          <Field label="Street address" error={err('address_line')} auto={isAuto('address_line')} className="sm:col-span-2">
            <input name="address_line" {...text('address_line')} className="field" />
          </Field>
          <Field label="City" error={err('city')} auto={isAuto('city')}>
            <input name="city" {...text('city')} required className="field" />
          </Field>
          <Field label="State" hint="Two letters" error={err('state')} auto={isAuto('state')}>
            <input name="state" {...text('state')} maxLength={2} required className="field uppercase" />
          </Field>
          <Field
            label="ZIP code"
            hint="Used for radius search"
            error={err('postal_code')}
            auto={isAuto('postal_code')}
          >
            <input name="postal_code" {...text('postal_code')} inputMode="numeric" className="field" />
          </Field>
        </Section>
        {!submitting && <Section title="Publishing">
          <Field label="Status" hint="Only approved events appear publicly">
            <select name="status" value={v.status} onChange={(e) => set('status', e.target.value)} className="field">
              <option value="draft">Draft — not public</option>
              <option value="pending">Submitted — waiting for review</option>
              <option value="approved">Approved — live on the site</option>
              <option value="declined">Declined</option>
              <option value="cancelled">Cancelled</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </Section>}

        <div className="flex flex-wrap items-center gap-2">
          <Submit isEdit={!!values.id} submitting={submitting} />
          {!submitting && (<>
          {/* One click parks it, whatever the status dropdown says. A
              clicked submit button is the only one whose name the browser
              sends, so saveEvent can tell this apart from a normal save. */}
          <button type="submit" name="intent" value="draft" className="btn-ghost">
            Save as draft
          </button>
          <Link href="/admin/events" className="btn-ghost">
            Back to list
          </Link>
          {values.id && (
            <DeleteEvent id={values.id} name={values.name || 'this event'} status={values.status} />
          )}
          </>)}
        </div>
      </form>
    </div>
  );
}

function Submit({ isEdit, submitting }: { isEdit: boolean; submitting: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? 'Saving…' : submitting ? 'Submit for review' : isEdit ? 'Save changes' : 'Create event'}
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="panel p-5">
      <legend className="t-kicker px-2 text-[color:var(--surf-ink)]">{title}</legend>
      <div className="mt-2 grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function AutoBadge() {
  return (
    <span className="t-mono ml-2 border border-[color:var(--surf-ink)] px-1 py-px text-[9px] uppercase tracking-wider text-[color:var(--surf-ink)]">
      from paste
    </span>
  );
}

function Field({
  label,
  hint,
  error,
  auto,
  className = '',
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  auto?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label flex items-center">
        {label}
        {auto && <AutoBadge />}
      </span>
      <span className={auto ? 'block border-l-2 border-[color:var(--surf-ink)] pl-2' : 'block'}>
        {children}
      </span>
      {hint && !error && <span className="t-mono mt-1 block text-[10px] text-[color:var(--faint)]">{hint}</span>}
      {error && (
        <span className="t-mono mt-1 block text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">
          {error}
        </span>
      )}
    </label>
  );
}

function CheckGroup({
  legend,
  name,
  options,
  selected,
  onToggle,
  error,
  auto,
}: {
  legend: string;
  name: string;
  options: RefOption[];
  selected: string[];
  onToggle: (slug: string) => void;
  error?: string;
  auto?: boolean;
}) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="label flex items-center">
        {legend}
        {auto && <AutoBadge />}
      </legend>
      <div className={`flex flex-wrap gap-1.5 ${auto ? 'border-l-2 border-[color:var(--surf-ink)] pl-2' : ''}`}>
        {options.map((opt) => (
          <label key={opt.slug} className="toggle-chip">
            <input
              type="checkbox"
              name={name}
              value={opt.slug}
              checked={selected.includes(opt.slug)}
              onChange={() => onToggle(opt.slug)}
              className="sr-only"
            />
            {opt.name}
          </label>
        ))}
      </div>
      {error && (
        <p className="t-mono mt-1 text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/**
 * "Part of a series" (Tom, 8 Dec 2026). A weekend or festival is listed
 * one event per day; this names the series the day belongs to so players
 * see the days together. Pick an existing series or type a new name. The
 * line under the box says which will happen, before anything is saved.
 */
function SeriesField({
  value,
  onChange,
  series,
  error,
}: {
  value: string;
  onChange: (name: string) => void;
  series: SeriesOption[];
  error?: string;
}) {
  const typed = value.trim().replace(/\s+/g, ' ');
  const match = typed ? series.find((s) => s.name.toLowerCase() === typed.toLowerCase()) : undefined;
  const span = (s: SeriesOption) =>
    s.first_on && s.last_on && s.first_on !== s.last_on
      ? `${shortDate(s.first_on)} – ${shortDate(s.last_on)}`
      : s.first_on
        ? shortDate(s.first_on)
        : 'no days yet';
  return (
    <Field
      label="Part of a series (optional)"
      hint="For a weekend or festival, one event per day — e.g. Waupaca Boatride 2027"
      error={error}
      className="sm:col-span-2"
    >
      <input
        name="series_name"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        list="series-options"
        autoComplete="off"
        className="field"
      />
      <datalist id="series-options">
        {series.map((s) => (
          <option key={s.id} value={s.name}>
            {[s.organizer_name, `${s.days} day${s.days === 1 ? '' : 's'}`, span(s)].filter(Boolean).join(' · ')}
          </option>
        ))}
      </datalist>
      {typed && (
        <span className="mt-1.5 block text-xs text-[color:var(--muted)]">
          {match ? (
            <>
              Joins <strong className="text-[color:var(--ink)]">{match.name}</strong> — {match.days} day
              {match.days === 1 ? '' : 's'} so far, {span(match)}.
            </>
          ) : (
            <>
              A <strong className="text-[color:var(--ink)]">new series</strong> — made when you save.
            </>
          )}
        </span>
      )}
    </Field>
  );
}

function shortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
