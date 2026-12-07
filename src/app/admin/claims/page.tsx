import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { listClaims, type ClaimListRow } from '@/lib/organizer-pages';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Claims', robots: { index: false, follow: false } };

const STATUS: Record<string, string> = {
  requested: 'Needs a call', needs_info: 'Waiting on them', approved: 'Code sent',
  claimed: 'Claimed', denied: 'Denied', expired: 'Code expired', withdrawn: 'Withdrawn',
};

/** Organizer claims waiting on Tom (7 Dec). Open ones first. */
export default async function ClaimsPage() {
  if (!(await isSignedIn())) redirect('/admin');
  let rows: ClaimListRow[] = [];
  try {
    rows = await listClaims();
  } catch {
    return <div className="wrap py-10"><p className="panel tone-warn p-5">Run migration 032 first.</p></div>;
  }

  return (
    <div className="wrap py-10">
      <h1 className="t-head text-2xl">Organizer claims</h1>
      <p className="mt-2 max-w-2xl text-sm text-[color:var(--muted)]">
        Call each one on a number you found yourself, then approve to get the claim code to text them.
        Your call notes are saved to the organization&apos;s CRM notes.
      </p>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-[color:var(--muted)]">No claims yet.</p>
      ) : (
        <ul className="mt-6 grid gap-2">
          {rows.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/claims/${c.id}`}
                className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-xl border-2 border-[color:var(--line)] bg-[color:var(--surface)] px-4 py-3 hover:border-[color:var(--line-strong)]">
                <span className="t-head min-w-0 flex-1">{c.organization_name}</span>
                <span className="text-sm text-[color:var(--muted)]">{c.full_name} · {c.role}</span>
                {c.already_managed && <span className="chip-warn">Already claimed</span>}
                {!c.organizer_id && <span className="chip-muted">New organization</span>}
                <span className={['requested', 'needs_info'].includes(c.status) ? 'chip-accent' : 'chip-muted'}>
                  {STATUS[c.status] ?? c.status}
                </span>
                <span className="t-mono text-[11px] uppercase text-[color:var(--faint)]">
                  {formatDate(c.created_at.slice(0, 10), 'short')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
