import { redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { sql } from '@/lib/db';
import { AGE_BRACKETS } from '@/lib/account-fields';
import Link from 'next/link';
import { displayPhone } from '@/lib/phone';
import { looksLikeBotName } from '@/lib/bot-check';
import { deleteSelected } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Players', robots: { index: false, follow: false } };

/**
 * Every player account, newest first, with how to reach them. Tom, 19 Nov:
 * "where will I, as the admin, see my user database?" Staff-only, like the
 * rest of /admin. A phone number shows only with the text consent beside it,
 * because a number without consent is not permission to text it.
 */
interface Player {
  id: string;
  display_name: string;
  email: string;
  verified: boolean;
  joined: string;
  home_postal_code: string | null;
  home_city: string | null;
  home_state: string | null;
  age_bracket: string | null;
  gender: string | null;
  phone_e164: string | null;
  sms_ok: boolean;
  sports: string | null;
}

const AGE = Object.fromEntries(AGE_BRACKETS.map((b) => [b.value, b.label]));

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; bots?: string; ok?: string; err?: string }>;
}) {
  if (!(await isSignedIn())) redirect('/admin');
  const { q = '', bots, ok, err } = await searchParams;
  const search = q.trim();
  const like = `%${search}%`;

  const rows = await sql<Player[]>`
    select a.id, a.display_name, a.email,
           (a.email_verified_at is not null) as verified,
           to_char(a.created_at at time zone 'America/Chicago', 'Mon DD, YYYY') as joined,
           p.home_postal_code, p.home_city, p.home_state, p.age_bracket, p.gender, p.phone_e164,
           -- Consent is an append-only log: the latest entry per purpose counts.
           exists (select 1 from (select distinct on (c.purpose) c.action
                                    from sms_consents c
                                   where c.account_id = a.id
                                   order by c.purpose, c.occurred_at desc) last
                    where last.action = 'granted') as sms_ok,
           (select string_agg(sp.name, ', ' order by sp.name)
              from athlete_sports s join sports sp on sp.id = s.sport_id
             where s.account_id = a.id) as sports
      from accounts a
      left join athlete_profiles p on p.account_id = a.id
     -- An erased closed account is only a shell holding legal records;
     -- there is no person left to manage, so it is counted, not listed.
     where a.email not like '%@closed.invalid'
       and (${search} = '' or a.display_name ilike ${like} or a.email ilike ${like}
            or p.home_city ilike ${like} or p.home_postal_code ilike ${like})
     order by a.created_at desc
     limit 500`;

  const [{ total, erased }] = await sql<{ total: number; erased: number }[]>`
    select count(*) filter (where email not like '%@closed.invalid')::int as total,
           count(*) filter (where email like '%@closed.invalid')::int as erased
      from accounts`;
  const flagged = rows.filter((r) => looksLikeBotName(r.display_name));
  const shown = bots ? flagged : rows;

  return (
    <div className="wrap py-10">
      <p className="t-kicker text-[color:var(--surf-ink)]">Staff</p>
      <h1 className="t-display mt-2 text-3xl">Players</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--muted)]">
        {total} {total === 1 ? 'account' : 'accounts'}, newest first. Account
        shows whether the email is verified; Texts shows whether they enrolled in text messages.
        {erased > 0 && (
          <> {erased} closed {erased === 1 ? 'account is' : 'accounts are'} not listed: personal
          details erased, only the text-consent and age records kept by policy.</>
        )}
      </p>

      {ok && <p className="panel tone-good mt-4 max-w-xl p-3 text-sm">{ok}</p>}
      {err && <p role="alert" className="panel tone-warn mt-4 max-w-xl p-3 text-sm">{err}</p>}

      <form className="mt-6 flex max-w-xl gap-2">
        <input name="q" defaultValue={search} placeholder="Name, email, city or ZIP" className="field" />
        <button className="btn-primary">Search</button>
      </form>

      {flagged.length > 0 && (
        <p className="mt-4 text-sm">
          <strong>{flagged.length}</strong> {flagged.length === 1 ? 'name looks' : 'names look'} machine-generated.{' '}
          {bots ? (
            <Link href="/admin/players" className="underline">Show everyone</Link>
          ) : (
            <Link href="/admin/players?bots=1" className="underline">Show only those</Link>
          )}
        </p>
      )}

      {/* One form around the table, so ticked rows can be deleted together. */}
      <form action={deleteSelected}>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input name="confirm" placeholder="Type DELETE" className="field max-w-[10rem]" />
        <button className="btn-ghost" style={{ color: 'var(--beach)', borderColor: 'var(--beach)' }}>
          Delete ticked accounts
        </button>
        <span className="text-xs text-[color:var(--faint)]">
          Accounts with text-consent or age records are closed instead: details erased, email freed, legal records kept.
        </span>
      </div>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--faint)]">
            <tr>
              <th className="py-2 pr-2" aria-label="Select" />
              <th className="py-2 pr-4">Player</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Account</th>
              <th className="py-2 pr-4">Phone</th>
              <th className="py-2 pr-4">Texts</th>
              <th className="py-2 pr-4">Home</th>
              <th className="py-2 pr-4">Age</th>
              <th className="py-2 pr-4">Plays</th>
              <th className="py-2 pr-4">Joined</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={10} className="py-6 text-[color:var(--muted)]">
                  {search ? `Nobody matches “${search}”.` : 'No players yet.'}
                </td>
              </tr>
            )}
            {shown.map((r) => (
              <tr key={r.id} className="border-t" style={{ borderColor: 'var(--line)' }}>
                <td className="py-2.5 pr-2">
                  <input type="checkbox" name="ids" value={r.id} defaultChecked={Boolean(bots)} aria-label={`Select ${r.display_name}`} />
                </td>
                <td className="py-2.5 pr-4 font-semibold">
                  <Link href={`/admin/players/${r.id}`} className="underline decoration-[color:var(--surf)]">{r.display_name}</Link>
                  {looksLikeBotName(r.display_name) && <span className="chip-muted ml-2">bot?</span>}
                </td>
                <td className="py-2.5 pr-4">
                  <a href={`mailto:${r.email}`} className="underline decoration-[color:var(--surf)]">{r.email}</a>
                </td>
                <td className="py-2.5 pr-4 whitespace-nowrap" style={{ color: r.verified ? 'var(--grass)' : 'var(--faint)' }}>
                  {r.verified ? 'Verified' : 'Unverified'}
                </td>
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  {r.phone_e164 ? displayPhone(r.phone_e164) : <span className="text-[color:var(--faint)]">—</span>}
                </td>
                {/* Enrolled = agreed to texts; Declined = did not (or withdrew). */}
                <td className="py-2.5 pr-4 whitespace-nowrap" style={{ color: r.sms_ok ? 'var(--grass)' : 'var(--faint)' }}>
                  {r.sms_ok ? 'Enrolled' : 'Declined'}
                </td>
                <td className="py-2.5 pr-4">
                  {r.home_city ? `${r.home_city}, ${r.home_state}` : <span className="text-[color:var(--faint)]">—</span>}
                </td>
                <td className="py-2.5 pr-4">{r.age_bracket ? AGE[r.age_bracket] ?? r.age_bracket : '—'}</td>
                <td className="py-2.5 pr-4">{r.sports ?? <span className="text-[color:var(--faint)]">—</span>}</td>
                <td className="py-2.5 pr-4 whitespace-nowrap">{r.joined}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </form>
    </div>
  );
}
