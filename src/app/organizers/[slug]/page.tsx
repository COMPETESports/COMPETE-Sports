import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { currentAccount } from '@/lib/accounts';
import { getPublicOrganizer, isFollowing } from '@/lib/organizer-pages';
import { getOrganizerUpcomingEvents } from '@/lib/queries';
import { displayPhone } from '@/lib/phone';
import { EventCard } from '@/components/EventCard';
import { EventRow } from '@/components/EventRow';
import { GENDER_LABEL, gendersOffered, groupSchedule } from '@/lib/schedule-groups';
import { today } from '@/lib/dates';
import { footprint } from '@/lib/social-links';
import { FollowButton } from '@/components/FollowButton';
import { ShareButton } from '@/components/ShareButton';

export const dynamic = 'force-dynamic';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const org = await getPublicOrganizer(slug).catch(() => null);
  if (!org) return { title: 'Organizer not found' };
  const where = [org.city, org.state].filter(Boolean).join(', ');
  return {
    title: org.name,
    description: `${org.name}${where ? ` · ${where}` : ''} — upcoming tournaments, leagues and open play on COMPETE.`,
  };
}

/**
 * An organizer's public page (Tom, 7 Dec 2026): "like a Facebook page for
 * their club", built for players looking for their next event.
 *
 * Exists for any organization with an event on COMPETE, claimed or not --
 * the same way an event page does. Reached from event pages; there is
 * still no browsable index of organizers.
 *
 * What it never shows: ratings or reviews, comments, anything from the
 * CRM, or an email or phone the organizer has not chosen to show.
 */
export default async function OrganizerPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ g?: string }>;
}) {
  const { slug } = await params;
  const { g } = await searchParams;
  const org = await getPublicOrganizer(slug);
  if (!org) notFound();

  const [allEvents, account] = await Promise.all([getOrganizerUpcomingEvents(org.id), currentAccount()]);
  // Gender chips (Tom, 10 Dec): only when the organizer runs more than one.
  const genders = gendersOffered(allEvents);
  const gender = g && genders.includes(g) ? g : null;
  const events = gender ? allEvents.filter((e) => e.genders?.includes(gender)) : allEvents;
  const todayIso = today();
  const { next, months } = groupSchedule(events, todayIso);
  const following = account ? await isFollowing(account.id, org.id) : false;
  const where = [org.city, org.state].filter(Boolean).join(', ');
  const pastSeasons = org.seasons;

  const signals = [
    where,
    org.running_since && `Running since ${org.running_since}`,
    org.players_saved > 0 && `${org.players_saved} ${org.players_saved === 1 ? 'player' : 'players'} saved an event`,
  ].filter(Boolean);

  const links = footprint({
    web: org.website_url,
    facebook: org.facebook_url,
    instagram: org.instagram_url,
    tiktok: org.tiktok_url,
  });

  return (
    <>
      <div className="band-sun border-b-2 border-[color:var(--line)]">
        <div className="wrap py-8 sm:py-12">
          <p className="t-kicker text-[color:var(--surf-ink)]">Organizer</p>
          <div className="mt-3 flex flex-wrap items-end gap-6">
            <div
              aria-hidden
              className="t-display flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-3xl"
              style={{ background: 'var(--beach)', color: 'var(--void)' }}
            >
              {initials(org.name)}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="t-head text-2xl leading-tight sm:text-4xl">{org.name}</h1>
              <p className="mt-2 text-base text-[color:var(--muted)]">{signals.join(' · ')}</p>
              {org.managed && (
                <p className="t-mono mt-2 text-[11px] uppercase tracking-[0.12em] text-[color:var(--grass)]">
                  ✓ Run by the organizer
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FollowButton organizerId={org.id} slug={org.slug} following={following} count={org.followers} />
              <ShareButton url={`${SITE}/organizers/${org.slug}`} title={org.name} />
              {org.website_url && (
                <a href={org.website_url} target="_blank" rel="noopener noreferrer nofollow" className="btn-ghost">
                  Website ↗
                </a>
              )}
            </div>
          </div>
          <p className="mt-3 text-xs text-[color:var(--faint)]">
            Follow to hear when they add or change an event.
          </p>
        </div>
      </div>

      <div className="wrap grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <h2 className="list-head">
            Upcoming <span>{events.length}</span>
          </h2>
          {genders.length > 1 && (
            <nav aria-label="Show events for" className="mt-4 flex flex-wrap gap-2">
              {[null, ...genders].map((x) => (
                <Link
                  key={x ?? 'all'}
                  href={x ? `/organizers/${org.slug}?g=${x}` : `/organizers/${org.slug}`}
                  scroll={false}
                  aria-current={gender === x ? 'true' : undefined}
                  className={`chip !px-3.5 !py-1 !text-xs ${
                    gender === x
                      ? 'border-[color:var(--surf-ink)] bg-[color:var(--raised)] text-[color:var(--surf-ink)]'
                      : 'border-[color:var(--line-strong)] text-[color:var(--muted)] hover:text-[color:var(--ink)]'
                  }`}
                >
                  {x ? GENDER_LABEL[x] : 'All'}
                </Link>
              ))}
            </nav>
          )}
          {events.length ? (
            <>
              {/* The next few as full cards (one per row, Tom 9 Dec); a long
                  schedule continues month by month, the first month open
                  (Tom, 10 Dec: SSOVA lists ~70). */}
              <div className="mt-4 grid gap-4">
                {next.map((e) => <EventCard key={e.id} event={e} wide />)}
              </div>
              {months.length > 0 && (
                <div className="mt-8 space-y-3">
                  <p className="t-kicker text-[color:var(--muted)]">Later</p>
                  {months.map((m, i) => (
                    <details key={m.key} open={i === 0} className="panel group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                        <span className="t-head text-lg">{m.label}</span>
                        <span className="t-mono flex items-center gap-3 text-xs uppercase tracking-wider text-[color:var(--muted)]">
                          {m.events.length} {m.events.length === 1 ? 'event' : 'events'}
                          <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
                        </span>
                      </summary>
                      <ul className="divide-y divide-[color:var(--line)] border-t border-[color:var(--line)] px-1 py-1">
                        {m.events.map((e) => <EventRow key={e.id} event={e} todayIso={todayIso} />)}
                      </ul>
                    </details>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="mt-4 text-sm text-[color:var(--muted)]">
              {gender
                ? `Nothing ${GENDER_LABEL[gender]} listed right now.`
                : 'Nothing upcoming listed right now. Follow to hear when the next one is posted.'}
            </p>
          )}
        </section>

        <aside className="grid content-start gap-4">
          {org.about && (
            <div className="panel p-5">
              <p className="t-kicker mb-2 text-[color:var(--muted)]">About</p>
              <p className="whitespace-pre-line text-sm leading-relaxed">{org.about}</p>
            </div>
          )}

          {/* Their digital footprint, in place of the venue list (Tom,
              10 Dec 2026): where players can follow and reach them. */}
          {(links.length > 0 || org.email || org.phone) && (
            <div className="panel p-5">
              <p className="t-kicker mb-3 text-[color:var(--muted)]">Find them</p>
              <ul className="grid gap-2.5 text-sm">
                {links.map((l) => (
                  <li key={l.kind}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="group flex items-baseline justify-between gap-3"
                    >
                      <span className="text-[color:var(--muted)]">{l.name}</span>
                      <span className="min-w-0 truncate text-right font-semibold text-[color:var(--surf-ink)] group-hover:underline">
                        {l.label} ↗
                      </span>
                    </a>
                  </li>
                ))}
                {org.email && (
                  <li className="flex items-baseline justify-between gap-3">
                    <span className="text-[color:var(--muted)]">Email</span>
                    <a href={`mailto:${org.email}`} className="min-w-0 break-all text-right font-semibold text-[color:var(--surf-ink)] hover:underline">
                      {org.email}
                    </a>
                  </li>
                )}
                {org.phone && (
                  <li className="flex items-baseline justify-between gap-3">
                    <span className="text-[color:var(--muted)]">Phone</span>
                    <span className="font-semibold">{displayPhone(org.phone)}</span>
                  </li>
                )}
              </ul>
            </div>
          )}

          {pastSeasons.length > 0 && (
            <div className="panel p-5">
              <p className="t-kicker mb-2 text-[color:var(--muted)]">Track record on COMPETE</p>
              <ul className="grid gap-1 text-sm text-[color:var(--muted)]">
                {pastSeasons.map((s) => (
                  <li key={s.year}>
                    <span className="text-[color:var(--ink)]">{s.year}</span> · {s.events} {s.events === 1 ? 'event' : 'events'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!org.managed && (
            <p className="text-xs leading-relaxed text-[color:var(--faint)]">
              Run {org.name}? <Link href={`/account/host?claim=${org.id}`} className="underline">Claim this page</Link> —
              free, and a real person checks every claim.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

function initials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  return (words.slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
}
