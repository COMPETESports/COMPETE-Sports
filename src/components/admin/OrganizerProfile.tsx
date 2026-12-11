'use client';

import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { surfaceKey } from '@/lib/organizer-fields';
import { useRouter } from 'next/navigation';
import { PlacesAutocomplete } from '@/components/admin/PlacesAutocomplete';
import { followUpCalendarLink } from '@/lib/calendar';
import {
  saveOrganizerProfile, addOrganizerContact, saveOrganizerContact,
  deleteOrganizerContact, makeContactPrimary,
} from '@/lib/organizers-admin';
import {
  ORGANIZER_STATUSES, ORGANIZER_STATUS_LABEL, ORGANIZER_STATUS_HINT,
  CONFIDENCE, type OrganizerContact, type OrganizerProfileForm,
} from '@/lib/organizer-fields';

export interface SportOpt { slug: string; name: string }
export interface SurfaceOpt { slug: string; name: string; sport_slug: string }


/**
 * One organization, everything about it, on one screen.
 *
 * Replaces two screens that used to disagree. Before 9 Nov the editable
 * fields lived on the CRM page and the events and venues lived here, so
 * updating someone while on the phone meant two tabs and a guess about
 * which was true. Tom, 4 Nov: "all of these components need to be
 * operating cohesively."
 *
 * The public/private seam is deliberately invisible. Name, city, state
 * and website go to `organizers`, which the public site reads;
 * everything else goes to `organizer_private`, which it cannot. From
 * the phone it is one organization, so it is one form.
 */
export interface VenueAddress {
  venue_id: string;
  name: string;
  address_line: string | null;
  city: string;
  state: string;
  postal_code: string | null;
  is_home: boolean;
}

type TabId = 'info' | 'contacts' | 'pipeline' | 'venues' | 'history';

/**
 * One organization, everything about it, behind five tabs.
 *
 * Replaces two screens that used to disagree. Before 9 Nov the editable
 * fields lived on the CRM page and the events and venues lived here, so
 * updating someone while on the phone meant two tabs and a guess about
 * which was true. Tom, 4 Nov: "all of these components need to be
 * operating cohesively."
 *
 * Tabs rather than one long scroll, Tom 9 Nov. Organization Information
 * and Pipeline edit one shared form, so the save bar stays put across
 * both and an edit started on one tab is not lost by moving to the
 * other -- nothing is written until Save, and any unsaved change is
 * marked on the tab itself.
 *
 * The public/private seam is deliberately invisible. Name, city, state
 * and website go to `organizers`, which the public site reads;
 * everything else goes to `organizer_private`, which it cannot. From
 * the phone it is one organization, so it is one form.
 */
export function OrganizerProfile({
  id, initial, contacts, sports, surfaces, offeringsNote,
  venueAddresses, venuesSlot, historySlot, eventCount, categories = [], infoSlot,
  crmMain, crmSide,
}: {
  /** 042: the touch-point timeline (left) and summary + next actions (right) on Pipeline. */
  crmMain?: React.ReactNode;
  crmSide?: React.ReactNode;
  /** Shown at the top of Organization Information: who runs the page and who claimed it. */
  infoSlot?: React.ReactNode;
  /** Types already in use, most common first, for the Type picker. */
  categories?: { category: string; n: number }[];
  id: string;
  initial: OrganizerProfileForm;
  contacts: OrganizerContact[];
  sports: SportOpt[];
  surfaces: SurfaceOpt[];
  offeringsNote: string | null;
  venueAddresses: VenueAddress[];
  venuesSlot: React.ReactNode;
  historySlot: React.ReactNode;
  eventCount: number;
}) {
  const [tab, setTab] = useState<TabId>('info');
  const [form, setForm] = useState<OrganizerProfileForm>(initial);
  const [saved, setSaved] = useState<OrganizerProfileForm>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  // Compared against the last saved state rather than the first render,
  // so the marker clears after a save instead of sticking until reload.
  const dirty = profileKey(form) !== profileKey(saved);

  const TABS: Array<[TabId, string, number | null]> = [
    ['info', 'Organization Information', null],
    ['contacts', 'Contacts', contacts.length],
    ['pipeline', 'Pipeline', null],
    ['venues', 'Venues', venueAddresses.length],
    ['history', 'Event History', eventCount],
  ];

  return (
    <>
      <TabBar tabs={TABS} tab={tab} setTab={setTab}
        flagged={dirty ? ['info', 'pipeline'] : []}>
        {/* Not a panel: opens the event form with this organizer filled in. */}
        <Link href={`/admin/events/new?organizer=${id}`}
          className="t-head ml-auto whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-[13px]"
          style={{ color: 'var(--grass)' }}>
          + New event
        </Link>
      </TabBar>

      {tab === 'info' && infoSlot}
      {tab === 'info' && (
        <InfoPanel form={form} setForm={setForm} sports={sports} surfaces={surfaces}
          categories={categories} venueAddresses={venueAddresses} offeringsNote={offeringsNote} />
      )}

      {tab === 'contacts' && (
        <section className="panel mt-5 p-5">
          <p className="text-xs text-[color:var(--muted)]">
            Open a person with the arrow and type straight into it — the
            committee that runs a tournament is rarely one person.
          </p>
          <ContactList id={id} contacts={contacts} />
        </section>
      )}

      {tab === 'pipeline' && <PipelinePanel id={id} form={form} setForm={setForm} crmMain={crmMain} crmSide={crmSide} />}

      {tab === 'venues' && <div>{venuesSlot}</div>}
      {tab === 'history' && <div>{historySlot}</div>}

      {(tab === 'info' || tab === 'pipeline') && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" disabled={pending || !dirty}
            onClick={() => start(async () => {
              const res = await saveOrganizerProfile(id, form);
              setMsg({ ok: res.ok, text: res.message });
              if (res.ok) setSaved(form);
            })}
            className="btn-primary disabled:opacity-40">
            {pending ? 'Saving…' : dirty ? 'Save organization' : 'Saved'}
          </button>
          {dirty && (
            <Tiny disabled={pending} onClick={() => { setForm(saved); setMsg(null); }}>
              Undo changes
            </Tiny>
          )}
          {msg && (
            <span role="status" className="text-sm"
              style={{ color: msg.ok ? 'var(--grass)' : 'var(--coral-ink)' }}>
              {msg.text}
            </span>
          )}
        </div>
      )}
    </>
  );
}

/** Order-insensitive fingerprint of the form, for "unsaved changes". */
export function profileKey(f: OrganizerProfileForm): string {
  return JSON.stringify({ ...f, sport_slugs: [...f.sport_slugs].sort(), surface_slugs: [...f.surface_slugs].sort() });
}

/* ==================================================================== */

/**
 * The tab strip. Shared with "+ New organization" (Tom, 1 Dec: "laid out
 * like the organizer profile"), so the two screens cannot drift apart.
 */
export function TabBar<T extends string>({
  tabs, tab, setTab, flagged = [], children,
}: {
  tabs: Array<[T, string, number | null]>;
  tab: T;
  setTab: (t: T) => void;
  /** Tabs holding unsaved changes, marked with a dot. */
  flagged?: T[];
  /** Extra items at the right-hand end (e.g. "+ New event"). */
  children?: React.ReactNode;
}) {
  return (
    <nav className="mt-6 flex gap-1 overflow-x-auto border-b"
      style={{ borderColor: 'var(--line)' }} aria-label="Organizer sections">
      {tabs.map(([key, label, count]) => {
        const on = tab === key;
        return (
          <button key={key} type="button" onClick={() => setTab(key)}
            aria-current={on ? 'page' : undefined}
            className="t-head whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] transition-colors"
            style={{
              borderColor: on ? 'var(--grass)' : 'transparent',
              color: on ? 'var(--ink)' : 'var(--muted)',
            }}>
            {label}
            {count !== null && (
              <span className="t-mono ml-1.5 text-[11px]" style={{ color: 'var(--faint)' }}>
                {count}
              </span>
            )}
            {flagged.includes(key) && <span style={{ color: 'var(--beach)' }} title="Unsaved changes"> •</span>}
          </button>
        );
      })}
      {children}
    </nav>
  );
}

type SetForm = React.Dispatch<React.SetStateAction<OrganizerProfileForm>>;

/** Organization Information: identity, address, sports, links. */
export function InfoPanel({
  form, setForm, sports, surfaces, categories, venueAddresses, offeringsNote,
}: {
  form: OrganizerProfileForm;
  setForm: SetForm;
  sports: SportOpt[];
  surfaces: SurfaceOpt[];
  categories: { category: string; n: number }[];
  venueAddresses: VenueAddress[];
  offeringsNote: string | null;
}) {
  const set = <K extends keyof OrganizerProfileForm>(k: K, v: OrganizerProfileForm[K]) =>
    setForm((p) => ({ ...p, [k]: v }));
  // Surfaces belong to a sport, so only the ones for the sports actually
  // selected are offered. A pickleball-only organization is never shown
  // "Grass", the same rule the event filters follow.
  const offered = surfaces.filter((s) => form.sport_slugs.includes(s.sport_slug));

  const toggle = (key: 'sport_slugs' | 'surface_slugs', slug: string) => {
    const have = form[key];
    const next = have.includes(slug) ? have.filter((x) => x !== slug) : [...have, slug];
    if (key === 'sport_slugs') {
      // Dropping a sport drops its surfaces with it, or the record would
      // claim beach volleyball from an organization that no longer runs
      // volleyball at all.
      const keep = surfaces.filter((s) => next.includes(s.sport_slug)).map(surfaceKey);
      setForm((p) => ({
        ...p, sport_slugs: next,
        surface_slugs: p.surface_slugs.filter((x) => keep.includes(x)),
      }));
    } else {
      set(key, next);
    }
  };

  const useAddress = (v: VenueAddress) =>
    setForm((p) => ({
      ...p,
      address: v.address_line ?? p.address,
      city: v.city || p.city,
      state: v.state || p.state,
      postal_code: v.postal_code ?? p.postal_code,
    }));

  return (
    <section className="panel mt-5 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" v={form.name} on={(x) => set('name', x)} className="sm:col-span-2" />
        {/* Type to search the types already in use, or enter a new one. */}
        <Field label="Type" v={form.category} on={(x) => set('category', x)}
          list="organizer-types" placeholder="Start typing to search…"
          hint="Pick an existing type so they group together; type a new one if none fit." />
        <datalist id="organizer-types">
          {categories.map((c) => (
            <option key={c.category} value={c.category}>{`${c.n} ${c.n === 1 ? 'organizer' : 'organizers'}`}</option>
          ))}
        </datalist>
        <Field label="Registration platform" v={form.booking_platform}
          on={(x) => set('booking_platform', x)} hint="LeagueApps, paper, none…" />
        <Field label="Phone" v={form.phone} on={(x) => set('phone', x)} type="tel" />
        <Field label="Email" v={form.email} on={(x) => set('email', x)} type="email" />
        {/* CRM details stay private unless someone chooses otherwise (041,
            Tom 10 Dec 2026: SSOVA's published address). */}
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-[color:var(--muted)]">
          <input
            type="checkbox"
            checked={!!form.show_email_public}
            onChange={(e) => set('show_email_public', e.target.checked)}
            disabled={!form.email.trim()}
            className="h-4 w-4"
          />
          Show this email on their public page
        </label>
      </div>

      {/* Looked up rather than typed. Every venue in this database sat
          on an approximate pin because addresses were hand-entered;
          the same mistake is available here one field at a time. */}
      <h3 className="t-head mt-6 text-sm text-[color:var(--muted)]">Address</h3>
      <p className="mt-1 text-xs text-[color:var(--faint)]">
        Search Google and the four fields below fill themselves.
      </p>
      <div className="mt-2">
        <PlacesAutocomplete
          onPick={(place) =>
            setForm((p) => ({
              ...p,
              address: place.address_line || p.address,
              city: place.city || p.city,
              state: place.state || p.state,
              postal_code: place.postal_code || p.postal_code,
            }))
          }
        />
      </div>

      {venueAddresses.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="t-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--faint)]">
            or copy from a venue
          </span>
          {venueAddresses.slice(0, 4).map((v) => (
            <button key={v.venue_id} type="button" onClick={() => useAddress(v)}
              className="t-mono border px-2.5 py-1 text-[11px]"
              style={{ borderColor: 'var(--line-strong)', color: 'var(--muted)' }}>
              {v.name}{v.is_home ? ' ★' : ''}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Address" v={form.address} on={(x) => set('address', x)}
          className="sm:col-span-2" />
        <Field label="City" v={form.city} on={(x) => set('city', x)} />
        <Field label="State" v={form.state} on={(x) => set('state', x.toUpperCase())}
          maxLength={2} hint="Two letters, like MO" />
        <Field label="ZIP" v={form.postal_code} on={(x) => set('postal_code', x)} />
        <Field label="Courts" v={form.courts} on={(x) => set('courts', x)}
          hint="Free text — “8 sand, 2 indoor”" />
      </div>

      {/* An organization can run more than one sport. 'both' used to be
          a single-select pretending to be a multi-select. */}
      <h3 className="t-head mt-6 text-sm text-[color:var(--muted)]">Sports</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {sports.map((s) => (
          <Check key={s.slug} label={s.name}
            on={form.sport_slugs.includes(s.slug)}
            toggle={() => toggle('sport_slugs', s.slug)} />
        ))}
      </div>

      <h3 className="t-head mt-5 text-sm text-[color:var(--muted)]">Surfaces they run on</h3>
      {form.sport_slugs.length === 0 ? (
        <p className="mt-2 text-xs text-[color:var(--faint)]">
          Pick a sport first — surfaces belong to one.
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {offered.map((s) => (
            <Check key={`${s.sport_slug}-${s.slug}`}
              label={form.sport_slugs.length > 1 ? `${s.name} (${s.sport_slug})` : s.name}
              on={form.surface_slugs.includes(surfaceKey(s))}
              toggle={() => toggle('surface_slugs', surfaceKey(s))} />
          ))}
        </div>
      )}

      {offeringsNote && (
        <div className="mt-4 border-l-2 pl-3" style={{ borderColor: 'var(--line-strong)' }}>
          <p className="t-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--faint)]">
            From research
          </p>
          <p className="mt-0.5 text-[13px] text-[color:var(--muted)]">{offeringsNote}</p>
        </div>
      )}

      <h3 className="t-head mt-6 text-sm text-[color:var(--muted)]">Digital presence</h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <LinkField label="Website" kind="web" v={form.website_url}
          on={(x) => set('website_url', x)} placeholder="joincompete.com" />
        <LinkField label="Instagram" kind="instagram" v={form.instagram}
          on={(x) => set('instagram', x)} placeholder="@handle" />
        <LinkField label="Facebook" kind="facebook" v={form.facebook}
          on={(x) => set('facebook', x)} />
        <LinkField label="TikTok" kind="tiktok" v={form.tiktok}
          on={(x) => set('tiktok', x)} placeholder="@handle" />
        <LinkField label="Other (X, YouTube, Discord…)" kind="web" v={form.social}
          on={(x) => set('social', x)} />
      </div>
    </section>
  );
}

/**
 * Pipeline: where the conversation is, and what happens next. With no
 * `id` yet (a new organization) the calendar link waits for the save,
 * because its event links back to the profile.
 */
export function PipelinePanel({
  id, form, setForm, crmMain, crmSide,
}: {
  id: string | null;
  form: OrganizerProfileForm;
  setForm: SetForm;
  crmMain?: React.ReactNode;
  crmSide?: React.ReactNode;
}) {
  const set = <K extends keyof OrganizerProfileForm>(k: K, v: OrganizerProfileForm[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  // 042 (Tom, 11 Dec 2026): the CRM layout. Stage across the top like
  // Pipedrive; touch points on the left, each saved on its own; summary,
  // next actions and the deal details on the right.
  if (crmMain && crmSide) {
    return (
      <div className="mt-5 grid gap-5">
        <StageBar value={form.status} on={(x) => set('status', x)} />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <div className="min-w-0">{crmMain}</div>
          <div className="grid min-w-0 content-start gap-5">
            {crmSide}
            <section className="panel grid gap-4 p-5">
              <h2 className="t-head text-base">Details</h2>
              <Pick label="Confidence" v={form.confidence_score}
                on={(x) => set('confidence_score', x)}
                options={[['', 'Not judged yet'], ...CONFIDENCE]}
                hint="Whether it is going anywhere — separate from the stage" />
              <Field label="Why" v={form.status_note} on={(x) => set('status_note', x)}
                hint="Especially for “not a fit”, so the same dead end is not walked twice" />
              <label className="grid gap-1">
                <span className="t-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[color:var(--faint)]">
                  Background notes
                </span>
                <textarea rows={5} value={form.notes}
                  onChange={(e) => set('notes', e.target.value)} className="field-area" />
                <span className="text-[11px] text-[color:var(--faint)]">
                  Standing facts about them. Conversations go in a touch point.
                </span>
              </label>
              <p className="text-[11px] text-[color:var(--faint)]">Stage, confidence, why and notes save with the Save bar.</p>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="panel mt-5 p-5">
      {id && (
        <p className="tone-warn mb-4 rounded-lg p-3 text-xs">
          Touch points, next actions and the summary appear here once migration 042 has run.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Pick label="Status" v={form.status} on={(x) => set('status', x)}
          options={ORGANIZER_STATUSES.map((s) => [s, ORGANIZER_STATUS_LABEL[s]])}
          hint={ORGANIZER_STATUS_HINT[form.status]} />
        <Pick label="Confidence" v={form.confidence_score}
          on={(x) => set('confidence_score', x)}
          options={[['', 'Not judged yet'], ...CONFIDENCE]}
          hint="Separate from status — the stage says where the conversation is, this says whether it is going anywhere" />
        <Field label="Why" v={form.status_note} on={(x) => set('status_note', x)}
          hint="Especially for “not a fit”, so the same dead end is not walked twice" />
        <Field label="Next action" v={form.next_action} on={(x) => set('next_action', x)} />
        <Field label="By when" v={form.next_action_on} on={(x) => set('next_action_on', x)}
          type="date" hint="Anything dated sorts to the top of the list" />
      </div>

      {/* One click from a follow-up date to Tom's calendar (15 Nov). It
          reads what is on screen, so it works before saving too. */}
      {id ? (
        <FollowUpLink id={id} name={form.name} action={form.next_action}
          date={form.next_action_on} phone={form.phone} />
      ) : (
        <p className="mt-3 text-[11px] text-[color:var(--faint)]">
          The “Add to Google Calendar” button appears here once the organization is created.
        </p>
      )}

      <label className="mt-4 grid gap-1">
        <span className="t-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[color:var(--faint)]">
          Notes
        </span>
        <textarea rows={8} value={form.notes}
          onChange={(e) => set('notes', e.target.value)} className="field-area" />
      </label>
    </section>
  );
}

/** The pipeline stages as one bar, the current one lit; click to move. */
function StageBar({ value, on }: { value: string; on: (v: string) => void }) {
  const live = ORGANIZER_STATUSES.filter((s) => s !== 'not_a_fit');
  const at = live.indexOf(value as (typeof live)[number]);
  return (
    <div className="panel p-3">
      <div className="flex flex-wrap items-stretch gap-1" role="radiogroup" aria-label="Pipeline stage">
        {live.map((s, i) => {
          const reached = at >= 0 && i <= at;
          return (
            <button key={s} type="button" role="radio" aria-checked={value === s} onClick={() => on(s)}
              title={ORGANIZER_STATUS_HINT[s]}
              className="t-head min-w-[7rem] flex-1 px-3 py-2 text-center text-xs"
              style={{
                clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%, 10px 50%)',
                background: reached ? 'var(--surf-pale)' : 'var(--raised, #1f1830)',
                color: value === s ? 'var(--ink)' : reached ? 'var(--surf-ink)' : 'var(--faint)',
                fontWeight: value === s ? 700 : 500,
              }}>
              {ORGANIZER_STATUS_LABEL[s]}
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={value === 'not_a_fit'} onClick={() => on('not_a_fit')}
          className="t-head rounded-full border px-3 py-2 text-xs"
          style={value === 'not_a_fit'
            ? { borderColor: 'var(--coral-ink)', color: 'var(--coral-ink)' }
            : { borderColor: 'var(--line)', color: 'var(--faint)' }}>
          Not a fit
        </button>
      </div>
      <p className="mt-2 px-1 text-[11px] text-[color:var(--faint)]">{ORGANIZER_STATUS_HINT[value]}</p>
    </div>
  );
}

/* ==================================================================== */

interface Draft { name: string; title: string; email: string; phone: string; notes: string }
const BLANK: Draft & { is_primary: boolean } = {
  name: '', title: '', email: '', phone: '', notes: '', is_primary: false,
};

const draftOf = (c: OrganizerContact): Draft => ({
  name: c.name, title: c.title ?? '', email: c.email ?? '',
  phone: c.phone ?? '', notes: c.notes ?? '',
});

/**
 * The people at an organization.
 *
 * Each collapses to one line and opens with the arrow. Open means
 * editable — Tom, 9 Nov: "I don't want to have to click edit to
 * actually modify the information." Typing marks the row changed and
 * Save appears; nothing is written until it is pressed.
 *
 * The primary contact starts open, because on a call that is the one
 * you want showing.
 */
function ContactList({ id, contacts }: { id: string; contacts: OrganizerContact[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<Record<string, boolean>>(
    () => Object.fromEntries(contacts.map((c) => [c.id, c.is_primary])),
  );
  const [drafts, setDrafts] = useState<Record<string, Draft>>(
    () => Object.fromEntries(contacts.map((c) => [c.id, draftOf(c)])),
  );
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ ...BLANK });
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // After a save the server sends fresh rows; the drafts have to follow
  // or the form would keep showing what was typed before the round trip.
  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, Draft> = {};
      for (const c of contacts) next[c.id] = prev[c.id] ?? draftOf(c);
      return next;
    });
    setOpen((prev) => {
      const next: Record<string, boolean> = {};
      for (const c of contacts) next[c.id] = prev[c.id] ?? c.is_primary;
      return next;
    });
  }, [contacts]);

  const dirty = (c: OrganizerContact) => {
    const d = drafts[c.id];
    if (!d) return false;
    const o = draftOf(c);
    return (Object.keys(o) as Array<keyof Draft>).some((k) => o[k] !== d[k]);
  };

  const setField = (cid: string, k: keyof Draft, v: string) =>
    setDrafts((p) => ({ ...p, [cid]: { ...p[cid], [k]: v } }));

  const run = (fn: () => Promise<{ ok: boolean; message: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) { setErr(r.message); return; }
      setErr(null);
      after?.();
      router.refresh();
    });

  return (
    <div className="mt-4">
      {contacts.length === 0 && !adding && (
        <p className="text-xs text-[color:var(--muted)]">Nobody recorded yet.</p>
      )}

      <ul className="grid gap-2">
        {contacts.map((c) => {
          const isOpen = open[c.id] ?? false;
          const d = drafts[c.id] ?? draftOf(c);
          const changed = dirty(c);
          return (
            <li key={c.id} className="border" style={{ borderColor: 'var(--line)' }}>
              <button type="button" onClick={() => setOpen((p) => ({ ...p, [c.id]: !p[c.id] }))}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-[color:var(--raised)]">
                <Chevron open={isOpen} />
                <span className="t-head text-sm">{c.name}</span>
                {c.is_primary && (
                  <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--grass)]">
                    primary
                  </span>
                )}
                {c.title && <span className="text-xs text-[color:var(--muted)]">{c.title}</span>}
                {changed && (
                  <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--beach)]">
                    unsaved
                  </span>
                )}
                {!isOpen && c.phone && (
                  <span className="t-mono ml-auto text-[11px] text-[color:var(--muted)]">
                    {c.phone}
                  </span>
                )}
              </button>

              {isOpen && (
                <div className="border-t px-3 py-3" style={{ borderColor: 'var(--line)' }}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Name" v={d.name} on={(x) => setField(c.id, 'name', x)} />
                    <Field label="Role" v={d.title} on={(x) => setField(c.id, 'title', x)} />
                    <Field label="Phone" v={d.phone} on={(x) => setField(c.id, 'phone', x)} type="tel" />
                    <Field label="Email" v={d.email} on={(x) => setField(c.id, 'email', x)} type="email" />
                    <Field label="Note" v={d.notes} on={(x) => setField(c.id, 'notes', x)} className="sm:col-span-2" />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button type="button" disabled={pending || !changed}
                      onClick={() => run(() => saveOrganizerContact(c.id, d))}
                      className="btn-primary !py-1.5 !text-xs disabled:opacity-40">
                      {pending ? 'Saving…' : changed ? 'Save contact' : 'Saved'}
                    </button>
                    {changed && (
                      <Tiny disabled={pending}
                        onClick={() => setDrafts((p) => ({ ...p, [c.id]: draftOf(c) }))}>
                        Undo
                      </Tiny>
                    )}
                    {!c.is_primary && (
                      <Tiny disabled={pending} onClick={() => run(() => makeContactPrimary(id, c.id))}>
                        Make primary
                      </Tiny>
                    )}
                    <Tiny disabled={pending} danger onClick={() => run(() => deleteOrganizerContact(c.id))}>
                      Remove
                    </Tiny>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {adding ? (
        <div className="mt-3 border p-3" style={{ borderColor: 'var(--line)' }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" v={draft.name} on={(x) => setDraft((p) => ({ ...p, name: x }))} />
            <Field label="Role" v={draft.title} on={(x) => setDraft((p) => ({ ...p, title: x }))} />
            <Field label="Phone" v={draft.phone} on={(x) => setDraft((p) => ({ ...p, phone: x }))} type="tel" />
            <Field label="Email" v={draft.email} on={(x) => setDraft((p) => ({ ...p, email: x }))} type="email" />
            <Field label="Note" v={draft.notes} on={(x) => setDraft((p) => ({ ...p, notes: x }))} className="sm:col-span-2" />
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.is_primary}
              onChange={(e) => setDraft((p) => ({ ...p, is_primary: e.target.checked }))}
              className="h-4 w-4" />
            <span>
              Primary contact
              {contacts.length > 0 && (
                <span className="ml-1 text-[11px] text-[color:var(--faint)]">
                  — stands down whoever holds it now
                </span>
              )}
            </span>
          </label>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={pending}
              onClick={() => run(() => addOrganizerContact(id, draft),
                () => { setDraft({ ...BLANK }); setAdding(false); })}
              className="btn-primary !py-1.5 !text-xs disabled:opacity-50">
              {pending ? 'Adding…' : 'Add contact'}
            </button>
            <button type="button" onClick={() => { setAdding(false); setErr(null); }}
              className="btn-ghost !py-1.5 !text-xs">Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)}
          className="btn-ghost mt-3 !py-1.5 !text-xs">
          + Add another contact
        </button>
      )}

      {err && <p className="mt-2 text-xs text-[color:var(--coral-ink)]">{err}</p>}
    </div>
  );
}

/* ==================================================================== */

/**
 * Turn what was typed into something openable.
 *
 * These fields hold whatever the researcher wrote — a bare domain, an
 * @handle, sometimes a full URL. Null when there is nothing worth a
 * link, so the icon simply does not appear.
 */
function hrefFor(kind: string, raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  const handle = t.replace(/^@/, '').replace(/^\/+/, '');
  if (!handle) return null;
  if (kind === 'instagram') return `https://instagram.com/${handle}`;
  if (kind === 'tiktok') return `https://tiktok.com/@${handle}`;
  if (kind === 'facebook') return `https://facebook.com/${handle}`;
  if (!t.includes('.')) return null;   // not a domain, so not a link
  return `https://${t}`;
}

function LinkField({
  label, kind, v, on, placeholder,
}: {
  label: string; kind: string; v: string; on: (v: string) => void; placeholder?: string;
}) {
  const href = hrefFor(kind, v);
  return (
    <label className="grid gap-1">
      <span className="flex items-center gap-2">
        <span className="t-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[color:var(--faint)]">
          {label}
        </span>
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="t-mono text-[10px] uppercase tracking-wider underline underline-offset-2"
            style={{ color: 'var(--indoor)' }}>
            open ↗
          </a>
        )}
      </span>
      <input value={v} onChange={(e) => on(e.target.value)}
        placeholder={placeholder} className="field" />
    </label>
  );
}

function Check({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <label
      className="flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-[13px]"
      style={{
        borderColor: on ? 'var(--grass)' : 'var(--line-strong)',
        color: on ? 'var(--ink)' : 'var(--muted)',
        background: on ? 'color-mix(in srgb, var(--grass) 12%, transparent)' : 'transparent',
      }}>
      <input type="checkbox" checked={on} onChange={toggle} className="h-3.5 w-3.5" />
      {label}
    </label>
  );
}

export function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"
      className="shrink-0 transition-transform duration-150"
      style={{ transform: open ? 'rotate(90deg)' : 'none', color: 'var(--faint)' }}>
      <path d="M4 2 L8 6 L4 10" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Field({
  label, v, on, hint, type = 'text', maxLength, placeholder, className = '', list,
}: {
  label: string; v: string; on: (v: string) => void; hint?: string;
  type?: string; maxLength?: number; placeholder?: string; className?: string;
  /** id of a <datalist> to suggest from as you type. */
  list?: string;
}) {
  return (
    <label className={`grid gap-1 ${className}`}>
      <span className="t-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[color:var(--faint)]">
        {label}
      </span>
      <input type={type} value={v} onChange={(e) => on(e.target.value)}
        maxLength={maxLength} placeholder={placeholder} list={list} className="field" />
      {hint && <span className="text-[11px] text-[color:var(--faint)]">{hint}</span>}
    </label>
  );
}

function Pick({
  label, v, on, options, hint,
}: {
  label: string; v: string; on: (v: string) => void;
  options: Array<readonly [string, string]>; hint?: string;
}) {
  return (
    <label className="grid gap-1">
      <span className="t-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[color:var(--faint)]">
        {label}
      </span>
      <select value={v} onChange={(e) => on(e.target.value)} className="field">
        {options.map(([val, l]) => <option key={val} value={val}>{l}</option>)}
      </select>
      {hint && <span className="text-[11px] text-[color:var(--faint)]">{hint}</span>}
    </label>
  );
}

export function Tiny({
  children, onClick, disabled, danger,
}: {
  children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="t-mono text-[10px] uppercase tracking-wider underline underline-offset-2 disabled:opacity-40"
      style={{ color: danger ? 'var(--coral-ink)' : 'var(--faint)' }}>
      {children}
    </button>
  );
}

function FollowUpLink({
  id, name, action, date, phone,
}: {
  id: string; name: string; action: string; date: string; phone: string;
}) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com';
  const href = followUpCalendarLink({
    organizer: name || 'Organizer',
    action,
    date,
    phone,
    profileUrl: `${site}/admin/organizers/${id}`,
  });
  if (!href) {
    return (
      <p className="mt-3 text-[11px] text-[color:var(--faint)]">
        Set a “By when” date to add this follow-up to Google Calendar.
      </p>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4 !py-2 !text-xs">
      📅 Add to Google Calendar
    </a>
  );
}
