import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSeriesBySlug } from '@/lib/event-series';
import { formatDateRange } from '@/lib/format';
import { SeriesDays } from '@/components/SeriesDays';
import { ShareButton } from '@/components/ShareButton';

export const dynamic = 'force-dynamic';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const found = await getSeriesBySlug(slug);
  if (!found) return { title: 'Series not found' };
  const { series, days } = found;
  const first = days[0];
  const where = [first.city, first.state].filter(Boolean).join(', ');
  return {
    title: `${series.name}${where ? ` — ${where}` : ''}`,
    description: `${days.length} days of play${where ? ` in ${where}` : ''}. Each day is its own tournament on COMPETE.`,
    alternates: { canonical: `/series/${series.slug}` },
  };
}

/**
 * One series, every day (Tom, 8 Dec 2026): "Waupaca Boatride 2027", with
 * what plays each day. The days are separate events because a player may
 * only play one; this page is where they can see them all and pick.
 *
 * Only public days are shown. A series with none yet is a 404, like an
 * unpublished event.
 */
export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getSeriesBySlug(slug);
  if (!found) notFound();
  const { series, days } = found;

  const first = days[0];
  const lastDay = days[days.length - 1];
  const venues = [...new Set(days.map((d) => d.venue_name).filter(Boolean))];
  const where = [first.city, first.state].filter(Boolean).join(', ');

  return (
    <div className="wrap max-w-3xl py-10">
      <p className="t-kicker text-[color:var(--surf-ink)]">Series · {first.sport_name}</p>
      <h1 className="t-display mt-2 text-3xl sm:text-4xl">{series.name}</h1>
      <p className="mt-3 text-[color:var(--muted)]">
        {formatDateRange(first.starts_on, lastDay.ends_on ?? lastDay.starts_on)}
        {where ? ` · ${where}` : ''}
      </p>
      {venues.length > 0 && (
        <p className="mt-1 text-sm text-[color:var(--faint)]">
          {venues.length === 1 ? venues[0] : `${venues.length} venues: ${venues.join(', ')}`}
        </p>
      )}
      {series.organizer_name && (
        <p className="mt-3 text-sm">
          Run by{' '}
          {series.organizer_slug ? (
            <Link href={`/organizers/${series.organizer_slug}`} className="text-[color:var(--surf-ink)] hover:underline">
              {series.organizer_name}
            </Link>
          ) : (
            series.organizer_name
          )}
        </p>
      )}
      <div className="mt-4">
        <ShareButton url={`${SITE}/series/${series.slug}`} title={series.name} />
      </div>

      <div className="mt-8">
        <h2 className="t-head mb-3 text-lg">Pick your day</h2>
        <SeriesDays series={series} days={days} showHeading={false} />
      </div>
    </div>
  );
}
