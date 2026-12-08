import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { CHECKLIST, CLAIM_ROLE_LABEL, getClaimDetail } from '@/lib/organizer-pages';
import { loadOrganizerOptions } from '@/lib/ref-data';
import { displayPhone } from '@/lib/phone';
import { formatDate } from '@/lib/format';
import { ClaimDecision } from '@/components/admin/ClaimDecision';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Claim review', robots: { index: false, follow: false } };

/**
 * One claim, for Tom (7 Dec). What the claimant typed on the left; what
 * we know independently on the right -- the CRM's private fields, which
 * the claimant never sees. The point of the page is the comparison.
 */
export default async function ClaimReviewPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isSignedIn())) redirect('/admin');
  const { id } = await params;
  const c = await getClaimDetail(id);
  if (!c) notFound();
  const decidable = ['requested', 'needs_info', 'approved', 'expired'].includes(c.status);
  const organizers = decidable && !c.organizer_id ? await loadOrganizerOptions() : [];

  return (
    <div className="wrap grid gap-6 py-10">
      <Link href="/admin/claims" className="text-sm underline">← All claims</Link>
      <div>
        <h1 className="t-head text-2xl">{c.organizer_name ?? c.organization_name}</h1>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          Claim sent {formatDate(c.created_at.slice(0, 10), 'short')} · status: {c.status}
          {c.organizer_id && <> · <Link href={`/admin/organizers/${c.organizer_id}`} className="underline">organizer record</Link></>}
          {c.organizer_slug && <> · <Link href={`/organizers/${c.organizer_slug}`} className="underline">public page</Link></>}
        </p>
        {c.current_manager_email && (
          <p className="panel tone-warn mt-3 p-3 text-sm">
            Already managed by {c.current_manager_email}. Tell them about this request before deciding.
          </p>
        )}
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="panel p-5">
          <p className="t-kicker mb-2 text-[color:var(--muted)]">What the claimant typed</p>
          <dl className="grid gap-1 text-sm">
            <Row k="Name" v={`${c.full_name} · ${CLAIM_ROLE_LABEL[c.role] ?? c.role}`} />
            <Row k="Email" v={c.email ?? '— (not asked before 7 Dec)'} />
            <Row k="Cell" v={displayPhone(c.phone_e164) ?? c.phone_e164} />
            <Row k="Proof" v={c.proof_url ? <a href={c.proof_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">{c.proof_url}</a> : '—'} />
            <Row k="Account" v={c.account_email
              ? `${c.account_email}${c.account_email_verified ? ' · confirmed' : ' · NOT confirmed'} · since ${formatDate((c.account_created_at ?? '').slice(0, 10), 'short')}`
              : 'Account since deleted — what they typed on the claim is kept'} />
            <Row k="Adult" v="Said yes (18+)" />
          </dl>
        </div>
        <div className="panel p-5">
          <p className="t-kicker mb-2 text-[color:var(--muted)]">What we know on our own · private</p>
          {c.organizer_id ? (
            <dl className="grid gap-1 text-sm">
              <Row k="CRM phone" v={c.crm_phone ?? '—'} match={!!c.crm_phone && digits(c.crm_phone) === digits(c.phone_e164)} />
              <Row k="CRM email" v={c.crm_email ?? '—'} match={!!c.crm_email && !!c.email && c.crm_email.toLowerCase() === c.email.toLowerCase()} />
              <Row k="Website" v={c.crm_website ?? c.public_website ?? '—'} />
              <Row k="Facebook" v={c.crm_facebook ?? '—'} />
              <Row k="Instagram" v={c.crm_instagram ?? '—'} />
              {c.contacts.map((p, i) => (
                <Row key={i} k={i === 0 ? 'Contacts' : ''}
                  v={[p.name, p.title, p.phone, p.email].filter(Boolean).join(' · ')}
                  match={!!p.phone && digits(p.phone) === digits(c.phone_e164)} />
              ))}
            </dl>
          ) : (
            <p className="text-sm text-[color:var(--muted)]">Not on COMPETE yet — nothing on file. Find their number on their own website or Facebook page.</p>
          )}
        </div>
      </section>

      {decidable ? (
        <ClaimDecision
          claimId={c.id}
          checklist={CHECKLIST}
          initial={c.checklist}
          needsOrganizer={!c.organizer_id}
          organizers={organizers}
          organizationName={c.organizer_name ?? c.organization_name}
        />
      ) : (
        <p className="panel p-5 text-sm text-[color:var(--muted)]">This claim is {c.status}. Nothing to decide.</p>
      )}

      {c.crm_notes && (
        <details className="panel p-5">
          <summary className="t-head cursor-pointer">CRM notes</summary>
          <p className="mt-3 whitespace-pre-line text-sm text-[color:var(--muted)]">{c.crm_notes}</p>
        </details>
      )}

      <section>
        <h2 className="list-head">Claim history</h2>
        <ul className="mt-3 grid gap-1 text-sm">
          {c.history.map((h, i) => (
            <li key={i} className="text-[color:var(--muted)]">
              <span className="t-mono text-[11px] text-[color:var(--faint)]">{h.occurred_at.slice(0, 16)}</span>{' '}
              <strong className="text-[color:var(--ink)]">{h.action.replace(/_/g, ' ')}</strong> ({h.actor})
              {h.detail && <span className="whitespace-pre-line"> — {h.detail}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function digits(s: string): string {
  return s.replace(/\D/g, '').slice(-10);
}

function Row({ k, v, match }: { k: string; v: React.ReactNode; match?: boolean }) {
  return (
    <div className="grid grid-cols-[100px_1fr] gap-2">
      <dt className="text-[color:var(--faint)]">{k}</dt>
      <dd>
        {v}
        {match && <span className="ml-2 text-xs text-[color:var(--grass)]">matches what they typed</span>}
      </dd>
    </div>
  );
}
