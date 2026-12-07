'use client';

import { useState, useTransition } from 'react';
import { trust, unmanage } from '@/app/admin/claims/actions';
import type { OrganizerAccess as Access } from '@/lib/organizer-pages';

/**
 * Who runs this organizer's page, and whether they're Trusted (7 Dec).
 * Trusted is switched by hand once a relationship exists; it lets their
 * events go live without review, and each such publish is in the history.
 */
export function OrganizerAccess({ organizerId, slug, access }: { organizerId: string; slug: string; access: Access }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState('');
  const trusted = !!access.trusted_at;

  return (
    <section className="panel mt-6 grid gap-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="t-head">Organizer page</h2>
        <a href={`/organizers/${slug}`} target="_blank" rel="noopener" className="text-sm underline">Public page ↗</a>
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
              onClick={() => start(() => trust(organizerId, !trusted, note))}>
              {trusted ? 'Remove Trusted' : 'Make Trusted — events go live instantly'}
            </button>
            <button type="button" className="btn-ghost" disabled={pending}
              onClick={() => {
                const reason = window.prompt(`Remove ${access.manager_email} as manager? Why?`);
                if (reason !== null) start(() => unmanage(organizerId, reason));
              }}>
              Remove manager
            </button>
          </div>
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
