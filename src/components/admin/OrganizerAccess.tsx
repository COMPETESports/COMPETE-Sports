'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { trust, unmanage } from '@/app/admin/claims/actions';
import type { OrganizerAccess as Access } from '@/lib/organizer-pages';

/**
 * Who runs this organizer's page, and whether they're Trusted (7 Dec).
 * Trusted is switched by hand once a relationship exists; it lets their
 * events go live without review, and each such publish is in the history.
 */
export function OrganizerAccess({ organizerId, slug, access }: { organizerId: string; slug: string; access: Access }) {
  const [pending, start] = useTransition();
  // revalidatePath alone left the panel showing the old manager until a
  // reload (7 Dec), so each change also refreshes the page explicitly.
  const router = useRouter();
  const [note, setNote] = useState('');
  // An inline reason box, not window.prompt: prompts are blocked in some
  // browsers and easy to dismiss by accident on a phone.
  const [removing, setRemoving] = useState(false);
  const [reason, setReason] = useState('');
  const trusted = !!access.trusted_at;

  return (
    <section className="panel mt-6 grid gap-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="t-head">Organizer page</h2>
        {access.has_public_page ? (
          <a href={`/organizers/${slug}`} target="_blank" rel="noopener" className="text-sm underline">Public page ↗</a>
        ) : (
          <span className="text-xs text-[color:var(--faint)]">No public page until an event is live</span>
        )}
      </div>
      {access.manager_email ? (
        <>
          <p className="text-sm">
            Managed by <strong>{access.manager_name}</strong> ({access.manager_email}) ·{' '}
            <span className="text-[color:var(--grass)]">{trusted ? 'Trusted' : 'Verified'}</span>
            {trusted && access.trusted_note && <span className="text-[color:var(--muted)]"> — {access.trusted_note}</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {!trusted && (
              <input value={note} onChange={(e) => setNote(e.target.value)} className="field max-w-sm"
                placeholder="Why trusted (e.g. partner since Dec, 3 clean events)" />
            )}
            <button type="button" className={trusted ? 'btn-ghost' : 'btn-primary'} disabled={pending}
              onClick={() => start(async () => { await trust(organizerId, !trusted, note); router.refresh(); })}>
              {trusted ? 'Remove Trusted' : 'Make Trusted — events go live instantly'}
            </button>
            {!removing && (
              <button type="button" className="btn-ghost" disabled={pending} onClick={() => setRemoving(true)}>
                Remove manager
              </button>
            )}
          </div>
          {removing && (
            <div className="grid gap-2 rounded-xl border-2 border-[color:var(--line)] p-3">
              <label className="grid gap-1 text-sm">
                <span>Remove {access.manager_email} as manager? Why? (kept in the history)</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} className="field max-w-md"
                  placeholder="e.g. test claim, left the organization" autoFocus />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary" disabled={pending}
                  onClick={() => start(async () => { await unmanage(organizerId, reason); setRemoving(false); setReason(''); router.refresh(); })}>
                  {pending ? 'Removing…' : 'Remove manager'}
                </button>
                <button type="button" className="btn-ghost" disabled={pending} onClick={() => setRemoving(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-[color:var(--muted)]">Nobody manages this page yet.</p>
      )}
      {access.history.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm">History ({access.history.length})</summary>
          <ul className="mt-2 grid gap-1 text-xs text-[color:var(--muted)]">
            {access.history.map((h, i) => (
              <li key={i}>
                <span className="t-mono text-[color:var(--faint)]">{h.occurred_at.slice(0, 16)}</span>{' '}
                <strong className="text-[color:var(--ink)]">{h.action.replace(/_/g, ' ')}</strong> ({h.actor})
                {h.detail && <> — {h.detail}</>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
