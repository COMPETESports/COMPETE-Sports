import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { listSeriesOptions } from '@/lib/event-series';
import { SeriesDays } from '@/components/SeriesDays';
import type { DiscoveryEvent } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Series', robots: { index: false, follow: false } };

/**
 * Staff: every series, and how one looks to players (Tom, 8 Dec 2026).
 *
 * A weekend or festival is listed one event per day. A series is the name
 * that ties those days together; it is made from the event form ("Part of
 * a series"), not here, so it can never exist without a day in it.
 *
 * The preview at the bottom uses Waupaca Boatride 2027 as researched on
 * 8 Dec (docs/claude/events-to-enter.md). It is drawn from sample values
 * on this page only: nothing is saved and none of it is public.
 */
export default async function SeriesAdminPage() {
  if (!(await isSignedIn())) redirect('/admin');
  const series = await listSeriesOptions();

  return (
    <div className="wrap max-w-3xl py-10">
      <p className="t-kicker text-[color:var(--surf-ink)]">Staff</p>
      <h1 className="t-display mt-2 text-3xl">Series</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--muted)]">
        A weekend or festival is listed as <strong>one event per day</strong>, because
        each day has its own offerings and a player may only play one. A series ties
        the days together. To start one, open the first day&apos;s event and type a name
        in <strong>Part of a series</strong>. Then <strong>Duplicate</strong> it for the
        next day — the copy stays in the series.
      </p>

      <h2 className="t-head mt-8 text-lg">All series</h2>
      {series.length === 0 ? (
        <p className="mt-2 text-sm text-[color:var(--muted)]">None yet.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-[color:var(--faint)]">
            <tr>
              <th className="py-2 pr-3 font-normal">Series</th>
              <th className="py-2 pr-3 font-normal">Organizer</th>
              <th className="py-2 pr-3 font-normal">Days</th>
              <th className="py-2 font-normal">Dates</th>
            </tr>
          </thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.id} className="border-t border-[color:var(--line)]">
                <td className="py-2 pr-3">
                  <Link href={`/admin/events?status=all&q=${encodeURIComponent(s.name)}`} className="hover:underline">
                    {s.name}
                  </Link>
                </td>
                <td className="py-2 pr-3 text-[color:var(--muted)]">{s.organizer_name ?? '—'}</td>
                <td className="py-2 pr-3">{s.days}</td>
                <td className="py-2 text-[color:var(--muted)]">
                  {s.first_on ?? '—'}
                  {s.last_on && s.last_on !== s.first_on ? ` → ${s.last_on}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 className="t-head mt-12 text-lg">How players see it — preview</h2>
      <p className="mt-1 max-w-xl text-sm text-[color:var(--muted)]">
        Waupaca Boatride 2027 as researched on 8 Dec. Sample only: nothing here is saved
        or public. On each day&apos;s event page this panel appears under the details, with
        that day marked; the series also gets its own page.
      </p>
      <div className="mt-4">
        <SeriesDays
          series={{ name: 'Waupaca Boatride 2027', slug: 'preview' }}
          days={PREVIEW}
          currentId="sat"
          href={false}
        />
      </div>
    </div>
  );
}

function day(
  id: string,
  name: string,
  starts_on: string,
  ends_on: string | null,
  formats: string[],
  surfaces: [string, string][],
  divisions: string[],
  venue = 'Brighton Acres',
): DiscoveryEvent {
  return {
    id, slug: id, name, event_type: 'tournament', starts_on, ends_on,
    registration_deadline: null, entry_fee_cents: null, fee_basis: 'per_team',
    payout_text: null, event_page_url: null, flyer_url: null, notes: null,
    status: 'approved', featured: false, featured_rank: null, featured_until: null,
    sport_slug: 'volleyball', sport_name: 'Volleyball',
    surface_slugs: surfaces.map(([slug]) => slug), surface_names: surfaces.map(([, n]) => n),
    organizer_name: 'Waupaca Boatride', organizer_email: null,
    venue_name: venue, address_line: null, city: 'Oshkosh', state: 'WI', postal_code: null,
    latitude: null, longitude: null, geo_precision: null,
    format_slugs: [], format_names: formats, format_labels: formats, genders: [],
    division_slugs: [], division_names: divisions,
    start_time: null, league_days: null, league_weeks: null, playoffs: false,
    league_nights: [], distance_miles: null,
  };
}

const GRASS: [string, string] = ['grass', 'Grass'];
const BEACH: [string, string] = ['beach', 'Beach'];

const PREVIEW: DiscoveryEvent[] = [
  day('avp', 'AVP Sand Doubles', '2027-07-07', '2027-07-09', ["Men's Doubles", "Women's Doubles"], [BEACH], ['Open']),
  day('fri-grass', 'Waupaca Boatride — Friday Grass', '2027-07-09', null, ["Men's Doubles", "Women's Doubles", 'Coed Quads'], [GRASS], ['AA', 'A', 'BB', 'B']),
  day('fri-under6', "Waupaca Boatride — Under 6' Sand Doubles", '2027-07-09', null, ['Doubles – Shorties'], [BEACH], [], "Rev's Bowl Bar & Grill"),
  day('sat', 'Waupaca Boatride — Triples', '2027-07-10', null, ["Men's Triples", "Women's Triples"], [GRASS], ['AA', 'A', 'BB', 'B']),
  day('sun', 'Waupaca Boatride — Sunday Grass', '2027-07-11', null, ['Coed Doubles', 'Reverse Coed Quads'], [GRASS], ['AA', 'A', 'BB', 'B']),
];
