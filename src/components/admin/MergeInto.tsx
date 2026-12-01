'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { VenueSearch } from './VenueSearch';
import type { VenueOption } from './VenuePicker';
import { mergeVenues } from '@/lib/venues-admin';

/**
 * "Merge this venue into…" -- any venue, found by search.
 *
 * The sibling list above only offers records with a similar name, which
 * is how most duplicates look. The 2022 import made a different kind:
 * placeholders named after a city ("Charleston") that are really a park
 * nobody named. Those share no words with the real record, so they need
 * a search. Tom, 30 Nov.
 *
 * This page's venue is the one that goes: its events, organizer links and
 * any address it has move to the one picked, and this record is deleted.
 */
export function MergeInto({
  venueId,
  venueName,
  eventCount,
  venues,
}: {
  venueId: string;
  venueName: string;
  eventCount: number;
  venues: VenueOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<VenueOption | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const events = `${eventCount} ${eventCount === 1 ? 'event' : 'events'}`;

  function merge() {
    if (!target) return;
    start(async () => {
      const res = await mergeVenues(venueId, target.id);
      if (res.ok) router.push(`/admin/venues/${target.id}`);
      else setError(res.message);
    });
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost mt-3 !py-1.5 !text-xs">
        Merge this venue into another…
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border p-4" style={{ borderColor: 'color-mix(in srgb, var(--beach) 45%, transparent)' }}>
      <p className="t-head text-sm" style={{ color: 'var(--beach)' }}>Merge {venueName} into…</p>
      <div className="mt-3 grid">
        <VenueSearch
          venues={venues}
          current=""
          excludeIds={[venueId]}
          footnote={note ?? 'Pick the venue these events really happened at. It must already be on COMPETE.'}
          onPickVenue={(v) => { setTarget(v); setNote(null); }}
          onPickPlace={(p) => {
            setTarget(null);
            setNote(`${p.name} isn't on COMPETE yet. Give this venue a real pin instead (button above), or add ${p.name} first.`);
          }}
        />
      </div>

      {target && (
        <div className="panel mt-3 p-3 text-sm">
          Move <strong>{events}</strong> and every organizer link from <strong>{venueName}</strong> to{' '}
          <strong>{target.name}</strong> ({target.city}, {target.state}), then delete{' '}
          <strong>{venueName}</strong>. Cannot be undone.
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={merge} disabled={!target || pending} className="btn-primary !py-2 !text-xs disabled:opacity-50">
          {pending ? 'Merging…' : target ? `Merge into ${target.name}` : 'Pick a venue first'}
        </button>
        <button type="button" onClick={() => { setOpen(false); setTarget(null); setError(null); }} className="btn-ghost !py-2 !text-xs">
          Cancel
        </button>
      </div>
      {error && <p role="status" className="panel tone-bad mt-2 p-2 text-xs">{error}</p>}
    </div>
  );
}
