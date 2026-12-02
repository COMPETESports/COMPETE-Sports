'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { VenueSearch } from './VenueSearch';
import type { VenueOption } from './VenuePicker';
import type { PlaceResult } from './PlacesAutocomplete';
import type { OfferedVenue } from '@/lib/organizer-venue-options';
import { finishMove, moveOrganizerEvents } from '@/lib/organizers-admin';
import { deleteVenue } from '@/lib/venues-admin';

/**
 * "Move these events to…" on one venue group of an organizer's history.
 *
 * Tom, 30 Nov: Chucktown's 20 events sat on a placeholder venue called
 * "Charleston" and all belonged at Gahagan Park. Pick the venue, read the
 * sentence that says exactly what will happen, press the button. Only
 * this organizer's events move -- anyone else's at the same venue stay.
 *
 * Nothing is written until the confirm button. If the old venue is left
 * with no events at all, it offers to delete it, as a second, separate
 * choice: an empty venue might still be a real place worth keeping.
 */
export function MoveEvents({
  organizerId,
  organizerName,
  fromVenueId,
  fromName,
  count,
  venues,
  offered,
}: {
  organizerId: string;
  organizerName: string;
  fromVenueId: string | null;
  fromName: string;
  count: number;
  venues: VenueOption[];
  offered: OfferedVenue<VenueOption>[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<
    | { kind: 'existing'; venueId: string; label: string }
    | { kind: 'place'; place: PlaceResult; label: string }
    | null
  >(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [emptied, setEmptied] = useState<{ id: string; name: string } | null>(null);
  const [pending, start] = useTransition();

  const events = `${count} ${count === 1 ? 'event' : 'events'}`;

  function move() {
    if (!target) return;
    start(async () => {
      const res = await moveOrganizerEvents({
        organizerId,
        fromVenueId,
        to:
          target.kind === 'existing'
            ? { kind: 'existing', venueId: target.venueId }
            : { kind: 'place', place: target.place },
      });
      setResult(res);
      if (res.ok) {
        setTarget(null);
        setEmptied(res.emptied ?? null);
        if (!res.emptied) router.refresh();
      }
    });
  }

  function removeEmpty() {
    if (!emptied) return;
    start(async () => {
      const res = await deleteVenue(emptied.id);
      setResult(res);
      setEmptied(null);
      router.refresh();
    });
  }

  if (result?.ok) {
    return (
      <div className="panel tone-good mt-3 p-3 text-sm">
        <p>{result.message}</p>
        {emptied && (
          <div className="mt-2 grid gap-2">
            <p className="text-xs text-[color:var(--muted)]">
              <strong className="text-[color:var(--ink)]">{emptied.name}</strong> now holds no
              events from anyone. Delete the venue record? Cannot be undone.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={removeEmpty} disabled={pending} className="btn-primary !py-2 !text-xs disabled:opacity-50">
                {pending ? 'Deleting…' : `Delete ${emptied.name}`}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(async () => { await finishMove(organizerId); setEmptied(null); router.refresh(); })}
                className="btn-ghost !py-2 !text-xs"
              >
                Keep it
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost mt-3 !py-2 !text-xs">
        Move these {events} to…
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border p-4" style={{ borderColor: 'color-mix(in srgb, var(--indoor) 45%, transparent)' }}>
      <p className="t-head text-sm">Move {organizerName}&apos;s {events} from {fromName} to…</p>
      <div className="mt-3 grid">
        <VenueSearch
          venues={venues}
          current=""
          organizerName={organizerName}
          organizerVenues={offered}
          excludeIds={fromVenueId ? [fromVenueId] : []}
          footnote="Their venues first. Anything else: type a name, address or city — a Google pick sets an exact pin."
          // A venue we hold is always moved to as itself, even when it was
          // reached through Google -- treating it as a new place would mint
          // a twin of a venue that has no Google id yet.
          onPickVenue={(v) => setTarget({ kind: 'existing', venueId: v.id, label: v.name })}
          onPickPlace={(place) => setTarget({ kind: 'place', place, label: place.name })}
        />
      </div>

      {target && (
        <div className="panel mt-3 p-3 text-sm">
          Move <strong>{events}</strong> from <strong>{fromName}</strong> to{' '}
          <strong>{target.label}</strong>
          {target.kind === 'place' && ' (new to COMPETE, with an exact pin)'}? Only{' '}
          {organizerName}&apos;s events move.
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={move} disabled={!target || pending} className="btn-primary !py-2 !text-xs disabled:opacity-50">
          {pending ? 'Moving…' : target ? `Move ${events}` : 'Pick a venue first'}
        </button>
        <button type="button" onClick={() => { setOpen(false); setTarget(null); setResult(null); }} className="btn-ghost !py-2 !text-xs">
          Cancel
        </button>
      </div>

      {result && !result.ok && (
        <p role="status" className="panel tone-bad mt-2 p-2 text-xs">{result.message}</p>
      )}
    </div>
  );
}
