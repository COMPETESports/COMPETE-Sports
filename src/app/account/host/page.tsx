import Link from 'next/link';
import { currentAccount } from '@/lib/accounts';
import {
  getClaimableOrganizer,
  getManagedOrganizer,
  getOrganizerHome,
  getOwnClaim,
  type ManagedOrganizer,
  type OwnClaim,
} from '@/lib/organizer-pages';
import { formatDate } from '@/lib/format';
import { ClaimForm } from '@/components/organizer/ClaimForm';
import { CodeForm } from '@/components/organizer/CodeForm';
import { PageSettingsForm } from '@/components/organizer/PageSettingsForm';
import { VenuesPanel } from '@/components/organizer/VenuesPanel';
import { withdrawOwnClaim } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your organization', robots: { index: false } };

/**
 * The organizer's side of COMPETE (Tom, 7 Dec 2026). One address, three
 * states: no claim yet (find your organization and ask), a claim in
 * progress (waiting for Tom's call, then the code), or a page you run.
 */
export default async function HostPage({
  searchParams,
}: {
  searchParams: Promise<{ claim?: string; welcome?: string }>;
}) {
  const sp = await searchParams;
  const account = (await currentAccount())!;

  let managed: ManagedOrganizer | null;
  let claim: OwnClaim | null;
  try {
    [managed, claim] = await Promise.all([getManagedOrganizer(account.id), getOwnClaim(account.id)]);
  } catch {
    return (
      <div className="panel tone-warn max-w-2xl p-6">
        <p className="t-head text-lg">Organizer pages aren&apos;t switched on yet</p>
        <p className="mt-2 text-sm">Database update 032 hasn&apos;t been run.</p>
      </div>
    );
  }

  if (managed) return <OrganizerHomeView org={managed} accountId={account.id} welcome={sp.welcome === '1'} />;

  if (!account.email_verified_at) {
    return (
      <div className="panel tone-warn max-w-2xl p-6">
        <p className="t-head text-lg">Confirm your email first</p>
        <p className="mt-2 text-sm">
          We sent a link to <strong>{account.email}</strong>. Click it, then come back to claim your organization&apos;s page.
        </p>
      </div>
    );
  }

  const open = claim && ['requested', 'needs_info', 'approved'].includes(claim.status);
  const initial = sp.claim ? await getClaimableOrganizer(sp.claim) : null;

  return (
    <div className="grid max-w-3xl gap-6">
      <div>
        <h2 className="t-head text-xl">Run events? Claim your organization&apos;s page</h2>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">
          Your page lists your upcoming events, venues and past seasons, and players can follow you to hear
          about new and changed events. Free. Registration stays wherever you run it today.
        </p>
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        <Step n={1} title="Tell us who you are" active={!open} done={!!open} />
        <Step n={2} title="We call you" active={claim?.status === 'requested' || claim?.status === 'needs_info'}
              done={claim?.status === 'approved'} />
        <Step n={3} title="Enter your claim code" active={claim?.status === 'approved'} done={false} />
      </ol>

      {claim && open ? (
        <ClaimInProgress claim={claim} />
      ) : (
        <>
          {claim?.status === 'denied' && (
            <div className="panel tone-bad p-4 text-sm">
              We couldn&apos;t confirm your last claim{claim.message ? `: ${claim.message}` : '.'} You can ask again below.
            </div>
          )}
          {claim?.status === 'expired' && (
            <div className="panel tone-warn p-4 text-sm">
              Your claim code expired before it was used. Send the request again and we&apos;ll issue a new one.
            </div>
          )}
          <ClaimForm initial={initial} accountEmail={account.email} />
        </>
      )}

      <section className="grid gap-3 sm:grid-cols-2">
        <div className="panel p-4">
          <p className="t-head text-[color:var(--grass)]">Verified</p>
          <p className="mt-1 text-sm text-[color:var(--muted)]">Once your code works. You manage your page and submit events; each is checked before it goes live, usually within a day.</p>
        </div>
        <div className="panel p-4">
          <p className="t-head text-[color:var(--turf-soft)]">Trusted</p>
          <p className="mt-1 text-sm text-[color:var(--muted)]">Once we&apos;ve worked together. Your events go live the moment you post them. Every change is logged.</p>
        </div>
      </section>
    </div>
  );
}

function Step({ n, title, active, done }: { n: number; title: string; active: boolean; done: boolean }) {
  return (
    <li
      className="rounded-xl border-2 px-4 py-3"
      style={{ borderColor: active ? 'var(--grass)' : 'var(--line)' }}
      aria-current={active ? 'step' : undefined}
    >
      <span className="t-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--faint)]">
        Step {n} {done && '· done'}
      </span>
      <span className="t-head block text-sm">{title}</span>
    </li>
  );
}

function ClaimInProgress({ claim }: { claim: OwnClaim }) {
  if (claim.status === 'approved') {
    return (
      <div className="panel grid gap-4 p-6">
        <div>
          <p className="t-kicker text-[color:var(--beach)]">Step 3 · Enter your claim code</p>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            We&apos;ve confirmed you run <strong className="text-[color:var(--ink)]">{claim.organization_name}</strong>.
            Enter the 6-character code we texted you. It works once, only on this account
            {claim.code_expires_at && <>, until {formatDate(claim.code_expires_at.slice(0, 10), 'short')}</>}.
          </p>
        </div>
        <CodeForm />
      </div>
    );
  }
  return (
    <div className="panel grid gap-3 p-6">
      <p className="t-kicker text-[color:var(--indoor)]">Step 2 · We call you</p>
      <p className="t-head">
        {claim.status === 'needs_info' ? 'We need a little more' : 'Request received'} — {claim.organization_name}
      </p>
      {claim.status === 'needs_info' && claim.message && (
        <p className="panel tone-warn p-3 text-sm">{claim.message}</p>
      )}
      <ul className="grid gap-1 text-sm text-[color:var(--muted)]">
        <li>• Expect a call from COMPETE within two business days. We confirm using contact details we find ourselves.</li>
        <li>• We never ask for a password or payment on the call.</li>
        <li>• If someone already manages this page, they&apos;re told about your request.</li>
      </ul>
      <form action={withdrawOwnClaim}>
        <button type="submit" className="text-xs text-[color:var(--faint)] underline">Withdraw this request</button>
      </form>
    </div>
  );
}

async function OrganizerHomeView({ org, accountId, welcome }: { org: ManagedOrganizer; accountId: string; welcome: boolean }) {
  const home = await getOrganizerHome(org.id, accountId);
  const live = home.events.filter((e) => e.status === 'approved');

  return (
    <div className="grid gap-8">
      {welcome && (
        <div className="panel tone-good p-4 text-sm">
          You&apos;re in — {org.name} is now yours to run. Start by checking your page details below.
        </div>
      )}

      <section className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="t-head text-2xl">{org.name}</h2>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            <span className="text-[color:var(--grass)]">{org.trusted ? 'Trusted ✓' : 'Verified ✓'}</span>
            {' · '}
            {org.trusted ? 'your events go live as soon as you post them' : 'new events are reviewed, usually within a day'}
          </p>
        </div>
        <Link href={`/organizers/${org.slug}`} className="btn-ghost">View your public page ↗</Link>
        <Link href="/account/host/submit" className="btn-primary">+ Submit an event</Link>
      </section>

      <section>
        <h3 className="list-head">So far</h3>
        <p className="mt-1 text-xs text-[color:var(--faint)]">Measured by COMPETE. Page views and clicks to your registration come later.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat value={home.followers} label="Players follow you"
                note={home.followers_30d ? `+${home.followers_30d} in the last 30 days` : 'they hear about new and changed events'} />
          <Stat value={home.players_saved} label="Players saved an event" note="all seasons" />
          <Stat value={home.upcoming} label="Upcoming events listed" note="live now" />
          <Stat value={home.in_review} label="In review" note="usually live within a day" />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <h3 className="list-head">Your events <span>{home.events.length}</span></h3>
          {home.events.length ? (
            <ul className="mt-3 grid gap-2">
              {home.events.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border-2 border-[color:var(--line)] px-3 py-2">
                  <StatusChip status={e.status} />
                  <span className="min-w-0 flex-1 text-sm font-semibold">
                    {e.status === 'approved'
                      ? <Link href={`/events/${e.slug}`} className="hover:underline">{e.name}</Link>
                      : e.name}
                  </span>
                  <span className="t-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--faint)]">
                    {formatDate(e.starts_on, 'short')}{e.saves > 0 && ` · ${e.saves} saved`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[color:var(--muted)]">Nothing yet. <Link href="/account/host/submit" className="underline">Submit your first event</Link>.</p>
          )}
          {live.length > 0 && (
            <p className="mt-3 text-xs text-[color:var(--faint)]">
              Need to change a live event? Email hello@joincompete.com for now — editing your own events is next.
            </p>
          )}
        </section>

        <aside className="grid content-start gap-6">
          <div className="panel p-5">
            <h3 className="t-head mb-3">Your venues</h3>
            <VenuesPanel venues={home.venues} />
          </div>
        </aside>
      </div>

      <section className="panel p-6">
        <h3 className="t-head mb-4 text-lg">Your public page</h3>
        <PageSettingsForm profile={home.profile} />
      </section>
    </div>
  );
}

function Stat({ value, label, note }: { value: number; label: string; note: string }) {
  return (
    <div className="panel p-4">
      <p className="t-display text-3xl">{value.toLocaleString()}</p>
      <p className="t-head text-sm">{label}</p>
      <p className="text-xs text-[color:var(--faint)]">{note}</p>
    </div>
  );
}

function StatusChip({ status }: { status: string }) {
  const label: Record<string, string> = {
    approved: 'Live', pending: 'In review', declined: 'Not approved', cancelled: 'Cancelled',
    archived: 'Past', draft: 'Draft',
  };
  // Not the surface chips: green and blue mean grass and indoor on this
  // site, so a status must not borrow them.
  const cls = status === 'approved' ? 'chip-accent' : status === 'pending' ? 'chip-warn' : 'chip-muted';
  return <span className={cls}>{label[status] ?? status}</span>;
}
