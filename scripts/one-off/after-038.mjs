// Run after Tom has run migrations 037 and 038. Idempotent.
//  1. SSOVA early-bird schedules (from each VolleyballLife listing).
//  2. Pottstown Sunday quads: coed quads – Gender-blind (was men's + women's quads).
//  3. Pottstown Sat/Sun: suggested registration date Thu Jun 24, 2027.
// node after-038.mjs [--go]
import { createRequire } from 'module';
import fs from 'fs';
const PROJ = '/Users/tom/Desktop/COMPETE-Sports';
const require = createRequire(PROJ + '/package.json');
const postgres = require('postgres');
const env = Object.fromEntries(fs.readFileSync(PROJ + '/.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const sql = postgres(env.DATABASE_URL, { prepare: false });
const GO = process.argv[2] === '--go';
const SSOVA = '5efa0ae8-f259-49d0-973c-30cdb45b29c6';
const POTT = '0f880d42-40ff-4d5c-800b-0a4fbd7689f1';

const has = async (table, col) => (await sql`select 1 from information_schema.columns where table_name=${table} and (${col}::text is null or column_name=${col})`).length > 0;
if (!(await has('event_price_tiers', null)) || !(await has('sub_formats', 'is_common'))) { console.log('038 has not run yet.'); process.exit(1); }

// 1
const plan = JSON.parse(fs.readFileSync(new URL('./ssova-tiers.json', import.meta.url), 'utf8'));
let added = 0;
for (const p of plan) {
  const like = p.kind === 'sun' ? 'SSOVA Coed Doubles%' : "SSOVA Men's & Women's Doubles%";
  const evs = await sql`select id, name from events where organizer_id=${SSOVA} and starts_on=${p.date} and name like ${like}`;
  if (evs.length !== 1) { console.log('  ? no single match', p.date, p.kind, evs.length); continue; }
  const [{ n }] = await sql`select count(*)::int n from event_price_tiers where event_id=${evs[0].id}`;
  if (n) continue;
  if (GO) for (const t of p.tiers) await sql`insert into event_price_tiers (event_id,label,price_cents,ends_on) values (${evs[0].id},${t.label},${t.price_cents},${t.ends_on})`;
  added++;
}
console.log(GO ? 'schedules added' : 'schedules to add', added);

// 2
const [sun] = await sql`select id from events where organizer_id=${POTT} and name='Pottstown Rumble — Sunday' and starts_on='2027-06-27'`;
const ids = Object.fromEntries((await sql`select f.slug, f.id from formats f join sports s on s.id=f.sport_id where s.slug='volleyball' and f.slug in ('mens-quads','womens-quads','coed-quads')`).map((r) => [r.slug, r.id]));
const [gb] = await sql`select id from sub_formats where slug='gender-blind'`;
if (sun && gb && GO) {
  await sql.begin(async (t) => {
    await t`delete from event_brackets where event_id=${sun.id} and format_id in (${ids['mens-quads']}, ${ids['womens-quads']})`;
    await t`delete from event_formats where event_id=${sun.id} and format_id in (${ids['mens-quads']}, ${ids['womens-quads']})`;
    for (const d of ['aa', 'a', 'bb', 'b']) await t`insert into event_brackets (event_id,format_id,division_id,sub_format_id,surface_id,confirmed)
      select ${sun.id}, ${ids['coed-quads']}, dv.id, ${gb.id}, (select id from surfaces where slug='grass' and sport_id=dv.sport_id), true
      from divisions dv join sports s on s.id=dv.sport_id where s.slug='volleyball' and dv.slug=${d} on conflict do nothing`;
    await t`insert into event_formats (event_id, format_id) values (${sun.id}, ${ids['coed-quads']}) on conflict do nothing`;
  });
}
console.log(GO ? 'Pottstown quads → coed quads – Gender-blind' : 'Pottstown quads would change', !!sun);

// 3
if (await has('events', 'registration_deadline_suggested')) {
  const r = GO ? await sql`update events set registration_deadline='2027-06-24', registration_deadline_suggested=true
    where organizer_id=${POTT} and name in ('Pottstown Rumble — Saturday','Pottstown Rumble — Sunday') and starts_on in ('2027-06-26','2027-06-27') and registration_deadline is null` : { count: 'n/a' };
  console.log('Pottstown suggested deadlines set', r.count);
} else console.log('037 has not run yet: Pottstown deadlines left blank.');
await sql.end();
