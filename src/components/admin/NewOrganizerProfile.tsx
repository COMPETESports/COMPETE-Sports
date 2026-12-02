'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createOrganizerFull, type NewOrganizerDraft } from '@/lib/organizers-admin';
import type { OrganizerProfileForm } from '@/lib/organizer-fields';
import {
  TabBar, InfoPanel, PipelinePanel, Field, Tiny, Chevron,
  type SportOpt, type SurfaceOpt, type VenueAddress,
} from './OrganizerProfile';
import { VenueSearch } from './VenueSearch';
import type { VenueOption } from './VenuePicker';
import type { PlaceResult } from './PlacesAutocomplete';

type TabId = 'info' | 'contacts' | 'pipeline' | 'venues';
type Contact = NewOrganizerDraft['contacts'][number] & { key: number };
type Venue =
  | { key: string; kind: 'existing'; venue: VenueOption; is_home: boolean }
  | { key: string; kind: 'place'; place: PlaceResult; is_home: boolean };
type Match = { id: string; name: string; city: string | null; state: string | null; events: number };

const BLANK_FORM: OrganizerProfileForm = {
  name: '', city: '', state: '', website_url: '', contact_email: '',
  category: '', sport_slugs: [], surface_slugs: [], address: '', postal_code: '',
  courts: '', booking_platform: '', phone: '', email: '',
  instagram: '', facebook: '', tiktok: '', social: '',
  status: 'prospect', status_note: '', next_action: '', next_action_on: '',
  notes: '', confidence_score: '',
};

const blankContact = (key: number, is_primary: boolean): Contact => ({
  key, name: '', title: '', email: '', phone: '', notes: '', is_primary,
});

/**
 * "+ New organization", laid out like the organizer profile (Tom, 1 Dec).
 *
 * Same tabs, and the Information and Pipeline tabs are the profile's own
 * panels, not copies -- add a field to the profile and it appears here.
 * Contacts and Venues are drafts held on this screen, because there is no
 * organization to attach them to until Create is pressed. Fill any tab, in
 * any order, then create once. Event History appears on the real page
 * after the first event.
 */
export function NewOrganizerProfile({
  categories, sports, surfaces, venues,
}: {
  categories: { category: string; n: number }[];
  sports: SportOpt[];
  surfaces: SurfaceOpt[];
  venues: VenueOption[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('info');
  const [form, setForm] = useState<OrganizerProfileForm>(BLANK_FORM);
  // One empty person to start: the primary is almost always known.
  const [contacts, setContacts] = useState<Contact[]>([blankContact(0, true)]);
  const [openKeys, setOpenKeys] = useState<number[]>([0]);
  const [nextKey, setNextKey] = useState(1);
  const [linked, setLinked] = useState<Venue[]>([]);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [made, setMade] = useState<{ id: string; notes: string[] } | null>(null);
  const [pending, start] = useTransition();

  // A contact with nothing typed in it is not a contact; it is the empty
  // starter row. Only these are sent.
  const filled = contacts.filter((c) => c.name || c.title || c.email || c.phone || c.notes);

  const setFormAndReset: typeof setForm = (u) => {
    setForm((p) => {
      const next = typeof u === 'function' ? u(p) : u;
      // The duplicate list answers one name. A new name needs a new check.
      if (next.name !== p.name) setMatches(null);
      return next;
    });
  };

  const create = (force: boolean) =>
    start(async () => {
      const res = await createOrganizerFull({
        form,
        contacts: filled.map(({ key: _k, ...c }) => c),
        venues: linked.map((v) =>
          v.kind === 'existing'
            ? { kind: 'existing', id: v.venue.id, is_home: v.is_home }
            : { kind: 'place', place: v.place, is_home: v.is_home }),
        force,
      });
      if (!res.ok) {
        setMsg(res.message);
        setMatches(res.matches ?? null);
        return;
      }
      if (res.notes.length) {
        // Created, but something did not stick -- say what rather than
        // jumping away from it.
        setMade({ id: res.id, notes: res.notes });
        return;
      }
      router.push(`/admin/organizers/${res.id}`);
    });

  // "Or copy from a venue" on the Information tab works from the drafts.
  const venueAddresses: VenueAddress[] = linked.map((v) =>
    v.kind === 'existing'
      ? { venue_id: v.venue.id, name: v.venue.name, address_line: v.venue.address_line,
          city: v.venue.city, state: v.venue.state, postal_code: v.venue.postal_code, is_home: v.is_home }
      : { venue_id: v.key, name: v.place.name, address_line: v.place.address_line,
          city: v.place.city, state: v.place.state, postal_code: v.place.postal_code, is_home: v.is_home });

  const addVenue = (v: Venue) =>
    setLinked((p) => {
      if (p.some((x) => x.key === v.key)) return p;
      // Their first venue is their home until told otherwise -- the same
      // rule the profile's own venue tab follows.
      return [...p, { ...v, is_home: p.length === 0 }];
    });

  const TABS: Array<[TabId, string, number | null]> = [
    ['info', 'Organization Information', null],
    ['contacts', 'Contacts', filled.length],
    ['pipeline', 'Pipeline', null],
    ['venues', 'Venues', linked.length],
  ];

  if (made) {
    return (
      <div className="panel tone-warn mt-6 p-5 text-sm">
        <p className="t-head">Created — but not everything saved:</p>
        <ul className="mt-2 list-disc pl-5">
          {made.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
        <Link href={`/admin/organizers/${made.id}`} className="btn-primary mt-4 inline-flex">
          Open the new organization →
        </Link>
      </div>
    );
  }

  return (
    <>
      <TabBar tabs={TABS} tab={tab} setTab={setTab} />

      {tab === 'info' && (
        <InfoPanel form={form} setForm={setFormAndReset} sports={sports} surfaces={surfaces}
          categories={categories} venueAddresses={venueAddresses} offeringsNote={null} />
      )}

      {tab === 'contacts' && (
        <section className="panel mt-5 p-5">
          <p className="text-xs text-[color:var(--muted)]">
            Private — never shown on the site. Add everyone you know; the
            first one is the primary unless you choose another.
          </p>
          <ul className="mt-4 grid gap-2">
            {contacts.map((c) => {
              const isOpen = openKeys.includes(c.key);
              const set = (k: keyof Omit<Contact, 'key' | 'is_primary'>, v: string) =>
                setContacts((p) => p.map((x) => (x.key === c.key ? { ...x, [k]: v } : x)));
              return (
                <li key={c.key} className="border" style={{ borderColor: 'var(--line)' }}>
                  <button type="button" aria-expanded={isOpen}
                    onClick={() => setOpenKeys((p) => isOpen ? p.filter((k) => k !== c.key) : [...p, c.key])}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-[color:var(--raised)]">
                    <Chevron open={isOpen} />
                    <span className="t-head text-sm">{c.name || 'New contact'}</span>
                    {c.is_primary && (
                      <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--grass)]">
                        primary
                      </span>
                    )}
                    {c.title && <span className="text-xs text-[color:var(--muted)]">{c.title}</span>}
                  </button>
                  {isOpen && (
                    <div className="border-t px-3 py-3" style={{ borderColor: 'var(--line)' }}>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Name" v={c.name} on={(x) => set('name', x)} />
                        <Field label="Role" v={c.title} on={(x) => set('title', x)}
                          placeholder="Owner, league director…" />
                        <Field label="Phone" v={c.phone} on={(x) => set('phone', x)} type="tel" />
                        <Field label="Email" v={c.email} on={(x) => set('email', x)} type="email" />
                        <Field label="Note" v={c.notes} on={(x) => set('notes', x)} className="sm:col-span-2" />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {!c.is_primary && (
                          <Tiny onClick={() => setContacts((p) => p.map((x) => ({ ...x, is_primary: x.key === c.key })))}>
                            Make primary
                          </Tiny>
                        )}
                        <Tiny danger onClick={() => setContacts((p) => {
                          const rest = p.filter((x) => x.key !== c.key);
                          // Never leave the others with nobody marked primary.
                          if (c.is_primary && rest.length) rest[0] = { ...rest[0], is_primary: true };
                          return rest;
                        })}>
                          Remove
                        </Tiny>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn-ghost mt-3 !py-1.5 !text-xs"
            onClick={() => {
              setContacts((p) => [...p, blankContact(nextKey, p.length === 0)]);
              setOpenKeys((p) => [...p, nextKey]);
              setNextKey((k) => k + 1);
            }}>
            + Add {contacts.length ? 'another' : 'a'} contact
          </button>
        </section>
      )}

      {tab === 'pipeline' && <PipelinePanel id={null} form={form} setForm={setFormAndReset} />}

      {tab === 'venues' && (
        <section className="panel mt-6 p-5">
          <p className="mb-3 text-xs text-[color:var(--muted)]">
            Where they play. Search COMPETE&apos;s venues, or Google for one we don&apos;t have yet —
            it is created on an exact pin when you press Create.
          </p>
          <VenueSearch
            venues={venues}
            current=""
            excludeIds={linked.flatMap((v) => (v.kind === 'existing' ? [v.venue.id] : []))}
            footnote="Pick as many as they use. The first becomes their home venue."
            onPickVenue={(venue) => addVenue({ key: venue.id, kind: 'existing', venue, is_home: false })}
            onPickPlace={(place) => addVenue({ key: `g:${place.place_id}`, kind: 'place', place, is_home: false })}
          />

          {linked.length === 0 ? (
            <p className="mt-3 text-sm text-[color:var(--faint)]">No venues yet.</p>
          ) : (
            <ul className="mt-4 grid gap-2">
              {linked.map((v) => {
                const name = v.kind === 'existing' ? v.venue.name : v.place.name;
                const where = v.kind === 'existing'
                  ? [v.venue.address_line, `${v.venue.city}, ${v.venue.state}`]
                  : [v.place.address_line, `${v.place.city}, ${v.place.state}`];
                return (
                  <li key={v.key} className="rounded-xl border p-3"
                    style={{ borderColor: v.is_home ? 'color-mix(in srgb, var(--grass) 45%, transparent)' : 'var(--line)' }}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span className="t-head text-sm">{name}</span>
                      <span className="t-mono text-[11px] text-[color:var(--muted)]">
                        {v.is_home && <span style={{ color: 'var(--grass)' }}>home · </span>}
                        {v.kind === 'existing'
                          ? `${v.venue.event_count} ${v.venue.event_count === 1 ? 'event' : 'events'}`
                          : 'new, from Google'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[color:var(--muted)]">{where.filter(Boolean).join(' · ')}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {!v.is_home && (
                        <button type="button" className="btn-ghost !py-1 !text-[11px]"
                          onClick={() => setLinked((p) => p.map((x) => ({ ...x, is_home: x.key === v.key })))}>
                          Make this their home
                        </button>
                      )}
                      <button type="button" className="btn-ghost !py-1 !text-[11px]"
                        onClick={() => setLinked((p) => {
                          const rest = p.filter((x) => x.key !== v.key);
                          if (v.is_home && rest.length) rest[0] = { ...rest[0], is_home: true };
                          return rest;
                        })}>
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {msg && <p role="status" className="panel tone-warn mt-5 p-3 text-sm">{msg}</p>}

      {matches && matches.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {matches.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/organizers/${m.id}`} target="_blank" rel="noopener"
                className="flex items-center justify-between gap-3 rounded-xl border p-3 hover:border-[color:var(--surf-ink)]"
                style={{ borderColor: 'var(--line)' }}>
                <span>
                  <span className="t-head block text-sm">{m.name}</span>
                  <span className="block text-xs text-[color:var(--muted)]">
                    {[m.city, m.state].filter(Boolean).join(', ') || 'No city'} · {m.events} {m.events === 1 ? 'event' : 'events'}
                  </span>
                </span>
                <span className="t-mono text-[11px] uppercase tracking-wider text-[color:var(--faint)]">Open ↗</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* One button on every tab: fill any of them, in any order, then create. */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {matches && matches.length > 0 ? (
          <button type="button" disabled={pending} onClick={() => create(true)} className="btn-primary disabled:opacity-50">
            {pending ? 'Creating…' : 'None of these — create it'}
          </button>
        ) : (
          <button type="button" disabled={pending || form.name.trim().length < 2}
            onClick={() => create(false)} className="btn-primary disabled:opacity-40">
            {pending ? 'Checking…' : 'Create organization'}
          </button>
        )}
        <Link href="/admin/organizers" className="btn-ghost">Cancel</Link>
        {form.name.trim().length < 2 && (
          <span className="text-[11px] text-[color:var(--faint)]">Needs a name first — Organization Information.</span>
        )}
      </div>
    </>
  );
}
