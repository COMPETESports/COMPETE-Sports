'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { trust, unmanage } from '@/app/admin/claims/actions';
import Link from 'next/link';
import type { OrganizerAccess as Access, OrganizerClaimRow } from '@/lib/organizer-pages';

/**
 * Who runs this organizer's page, who has asked to, and whether they're
 * Trusted (7 Dec). Sits at the top of the Organization Information tab so
 * the claimant's name, role, email and cell are on the first screen of the
 * record (Tom, 7 Dec), not only in the CRM notes.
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
      {access.claims.length > 0 && (
        <div className="grid gap-2">
          <p className="t-kicker text-[color:var(--muted)]">Who claimed this page</p>
          <ul className="grid gap-2">
            {access.claims.map((c) => (
              <ClaimantRow key={c.id} c={c} isManager={c.account_id === access.manager_account_id} />
            ))}
          </ul>
        </div>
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

const CLAIM_STATUS: Record<string, string> = {
  requested: 'Waiting for our call', needs_info: 'Needs more info', approved: 'Code sent',
  claimed: 'Claimed', denied: 'Denied', expired: 'Code expired', withdrawn: 'Withdrawn',
};

function ClaimantRow({ c, isManager }: { c: OrganizerClaimRow; isManager: boolean }) {
  const label = c.status === 'claimed'
    ? (isManager ? 'Manages the page' : 'Claimed · since removed')
    : CLAIM_STATUS[c.status] ?? c.status;
  // Not the surface hues: green and blue mean grass and indoor here.
  const chip = c.status === 'claimed' && isManager ? 'chip-accent'
    : ['requested', 'needs_info', 'approved'].includes(c.status) ? 'chip-warn' : 'chip-muted';
  const email = c.email ?? c.account_email;
  const deleted = c.account_id === null;
  return (
    <li className="grid gap-1 rounded-xl border-2 border-[color:var(--line)] px-3 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p>
          <strong>{c.full_name}</strong>
          <span className="text-[color:var(--muted)]"> · {c.role_label}</span>
        </p>
        <p className="text-[color:var(--muted)]">
          {email && <><a href={`mailto:${email}`} className="break-all hover:underline">{email}</a>{' · '}</>}
          <a href={`tel:${c.phone}`} className="hover:underline">{c.phone}</a>
        </p>
        {deleted && (
          <p className="text-xs text-[color:var(--faint)]">Their COMPETE account has since been deleted</p>
        )}
        {c.email && c.account_email && c.email !== c.account_email && (
          <p className="text-xs text-[color:var(--faint)]">Signs in as {c.account_email}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <span className={chip}>{label}</span>
        <span className="t-mono text-[11px] text-[color:var(--faint)]">{(c.claimed_at ?? c.created_at).slice(0, 10)}</span>
        <Link href={`/admin/claims/${c.id}`} className="text-xs underline">Review ↗</Link>
      </div>
    </li>
  );
}
