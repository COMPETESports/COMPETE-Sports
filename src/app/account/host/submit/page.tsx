import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/accounts';
import { sql } from '@/lib/db';
import { getManagedOrganizer } from '@/lib/organizer-pages';
import { loadRefOptions, loadVenueOptions } from '@/lib/ref-data';
import { EMPTY_EVENT } from '@/lib/event-form-empty';
import { EventForm } from '@/components/admin/EventForm';
import type { OrganizerOption } from '@/components/admin/OrganizerPicker';
import type { OrganizerVenueLink } from '@/lib/organizer-venue-options';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Submit an event', robots: { index: false } };

/**
 * An organizer submitting their own event (Tom, 7 Dec). The same form as
 * /submit, with the organization fixed to theirs and their venues offered
 * first. Check-in, captain's meeting and first serve appear for a
 * tournament; "somewhere new" in the venue box searches Google Maps.
 */
export default async function OrganizerSubmitPage() {
  const account = (await currentAccount())!;
  const org = await getManagedOrganizer(account.id).catch(() => null);
  if (!org) redirect('/account/host');

  const [options, venues, links] = await Promise.all([
    loadRefOptions('volleyball'),
    loadVenueOptions(),
    sql<OrganizerVenueLink[]>`
      select ov.venue_id, ov.is_home, ov.source,
             (select count(*)::int from events e
               where e.organizer_id = ${org.id} and e.venue_id = ov.venue_id) as events_here
        from organizer_venues ov where ov.organizer_id = ${org.id}`,
  ]);
  const asOrganizer: OrganizerOption = {
    id: org.id, name: org.name, contact_email: null, event_count: 0,
    last_event: null, last_city: null, last_state: null, venues: [...links],
  };

  return (
    <div className="grid max-w-3xl gap-4">
      <Link href="/account/host" className="text-sm underline">← Your organization</Link>
      <h2 className="t-head text-2xl">Submit an event</h2>
      <p className="text-sm text-[color:var(--muted)]">
        Paste a flyer or post and we fill what we can, or type it in.
        {org.trusted
          ? ' You’re Trusted, so it goes live as soon as you send it.'
          : ' We check it before it goes live — usually within a day.'}
        {' '}Brackets you enter show to players as confirmed by the organizer.
      </p>
      <EventForm
        mode="submit"
        asOrganizer={asOrganizer}
        values={EMPTY_EVENT}
        options={{ ...options, venues, organizers: [] }}
      />
    </div>
  );
}
