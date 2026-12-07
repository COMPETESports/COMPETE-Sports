'use client';

import { useState, useTransition } from 'react';
import { PlacesAutocomplete } from '@/components/admin/PlacesAutocomplete';
import { addVenue, dropVenue, makeHomeVenue } from '@/app/account/host/actions';
import type { OrganizerHome } from '@/lib/organizer-pages';

/**
 * The organizer's venues. New ones come from a Google Maps search (Tom,
 * 7 Dec), so each starts on an exact pin rather than a guess from a ZIP.
 */
export function VenuesPanel({ venues }: { venues: OrganizerHome['venues'] }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="grid gap-3">
      {venues.length ? (
        <ul className="grid gap-2">
          {venues.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border-2 border-[color:var(--line)] px-3 py-2">
              <span className="min-w-0 flex-1 text-sm">
                <span className="font-semibold">{v.name}</span>
                <span className="text-[color:var(--muted)]"> · {v.city}, {v.state}</span>
                {v.is_home && <span className="chip-accent ml-2">Home</span>}
              </span>
              {!v.is_home && (
                <button type="button" disabled={pending} className="text-xs underline"
                  onClick={() => start(() => makeHomeVenue(v.id))}>Make home</button>
              )}
              <button type="button" disabled={pending} className="text-xs text-[color:var(--faint)] underline"
                onClick={() => start(() => dropVenue(v.id))}>Remove</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[color:var(--muted)]">No venues yet.</p>
      )}
      <div>
        <p className="label">Add a venue — search Google Maps</p>
        <PlacesAutocomplete
          onPick={(place) =>
            start(async () => {
              const res = await addVenue(place);
              setMessage(res.message);
            })
          }
        />
        {message && <p role="status" className="mt-2 text-xs text-[color:var(--muted)]">{message}</p>}
      </div>
    </div>
  );
}
