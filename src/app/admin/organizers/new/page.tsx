import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { organizerCategories } from '@/lib/organizers-admin';
import { NewOrganizerProfile } from '@/components/admin/NewOrganizerProfile';
import { loadVenueOptions, loadSportSurfaceOptions } from '@/lib/ref-data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'New organization', robots: { index: false, follow: false } };

export default async function NewOrganizerPage() {
  if (!(await isSignedIn())) redirect('/admin');
  const [categories, venues, taxonomy] = await Promise.all([
    organizerCategories(),
    loadVenueOptions(),
    loadSportSurfaceOptions(),
  ]);
  return (
    <div className="wrap py-8">
      <Link href="/admin/organizers" className="t-kicker text-[color:var(--muted)] hover:text-[color:var(--surf-ink)]">
        ← All organizers
      </Link>
      <h1 className="t-display mt-3 text-2xl sm:text-3xl">New organization</h1>
      <p className="t-mono mt-1 text-[11px] uppercase tracking-[0.15em] text-[color:var(--faint)]">
        Fill any tab, then create once · Event History appears after their first event
      </p>
      <NewOrganizerProfile
        categories={categories}
        sports={taxonomy.sports}
        surfaces={taxonomy.surfaces}
        venues={venues}
      />
    </div>
  );
}
