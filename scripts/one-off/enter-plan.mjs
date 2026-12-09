// Enters events from a plan JSON as DRAFTS, doing what persistEvent does for
// a staff save: event row, flat surface/format/division links, confirmed
// brackets, series, organizer<->venue link. Skips any event that already
// exists (same organizer, date and name). Usage:
//   node scripts/one-off/enter-plan.mjs scripts/one-off/entry-plans/<plan>.json <organizerId> [--go]   (without --go: dry run)
import { createRequire } from 'module';
import fs from 'fs';
const PROJ = '/Users/tom/Desktop/COMPETE-Sports';
const require = createRequire(PROJ + '/package.json');
const postgres = require('postgres');
const zipcodes = require('zipcodes');

const [planPath, organizerId, flag] = process.argv.slice(2);
const GO = flag === '--go';
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const env = Object.fromEntries(fs.readFileSync(PROJ + '/.env.local', 'utf8').split('\n')
  .filter((l) => l.includes('=') && !l.startsWith('#'))
  .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const sql = postgres(env.DATABASE_URL, { prepare: false });

const slugify = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const seriesSlug = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const VENUES = JSON.parse(fs.readFileSync(new URL('./entry-plans/venues.json', import.meta.url), 'utf8'));
const sport = (await sql`select id from sports where slug = 'volleyball'`)[0].id;
const ids = async (table, slugs) => new Map((await sql`select slug, id from ${sql(table)} where sport_id = ${sport} and slug = any(${slugs})`).map((r) => [r.slug, r.id]));
const fmt = await ids('formats', [...new Set(plan.flatMap((e) => e.brackets.map((b) => b.format)))]);
const div = await ids('divisions', ['open', 'aaa', 'aa', 'a', 'bb', 'bbb', 'b', 'masters']);
const surf = await ids('surfaces', ['beach', 'grass', 'indoor', 'turf']);
const sub = await ids('sub_formats', ['shorties', 'kob', 'qob', 'solo-blind-draw', 'partner-blind-draw', 'age-40-plus', 'age-50-plus', 'age-60-plus', 'gender-blind']);
for (const e of plan) for (const b of e.brackets) {
  if (b.subFormat && !sub.get(b.subFormat)) throw new Error('unknown sub-format ' + b.subFormat);
  if (!fmt.get(b.format)) throw new Error('unknown format ' + b.format);
  for (const d of b.divisions) if (!div.get(d)) throw new Error('unknown division ' + d);
}
const hasSuggested = (await sql`select 1 from information_schema.columns where table_name='events' and column_name='registration_deadline_suggested'`).length > 0;

async function venueId(key) {
  const v = VENUES[key];
  if (!v) throw new Error('no venue ' + key);
  if (v.id) return v.id;
  const [found] = await sql`select id from venues where lower(trim(name)) = lower(${v.name}) and lower(trim(city)) = lower(${v.city}) and state = ${v.state}`;
  if (found) return (v.id = found.id);
  if (!GO) return (v.id = 'NEW:' + v.name);
  const z = zipcodes.lookup(v.postal_code);
  const [row] = await sql`insert into venues (name, address_line, city, state, postal_code, latitude, longitude, geo_precision)
    values (${v.name}, ${v.address_line}, ${v.city}, ${v.state}, ${v.postal_code}, ${z?.latitude ?? null}, ${z?.longitude ?? null}, ${z ? 'postal' : null}) returning id`;
  console.log('  + venue', v.name, row.id);
  return (v.id = row.id);
}

async function seriesId(name) {
  const [found] = await sql`select id from event_series where lower(name) = lower(${name}) limit 1`;
  if (found) return found.id;
  let slug = seriesSlug(name) || 'series';
  const [clash] = await sql`select id from event_series where slug = ${slug}`;
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const [row] = await sql`insert into event_series (slug, name, organizer_id) values (${slug}, ${name}, ${organizerId}) returning id`;
  return row.id;
}

let made = 0, skipped = 0;
for (const e of plan) {
  const [dupe] = await sql`select id, status from events where organizer_id = ${organizerId} and starts_on = ${e.date} and lower(name) = lower(${e.name})`;
  if (dupe) { skipped++; console.log('skip (exists)', e.date, e.name); continue; }
  const vid = await venueId(e.venue);
  if (!GO) { console.log('would add', e.date, e.name, '·', e.series ?? '', '·', vid); made++; continue; }
  const city = VENUES[e.venue].city;
  let slug = slugify(`${e.name}-${city}-${e.date}`);
  const [clash] = await sql`select id from events where slug = ${slug}`;
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const [row] = await sql`insert into events (
      slug, name, event_type, sport_id, venue_id, organizer_id, starts_on, ends_on,
      start_time, check_in_time, meeting_time, end_time, is_ongoing, league_days, league_weeks, playoffs,
      registration_deadline, entry_fee_cents, fee_basis, payout_text, event_page_url, flyer_url, notes,
      status, source, created_by, published_at)
    values (${slug}, ${e.name}, 'tournament', ${sport}, ${vid}, ${organizerId}, ${e.date}, ${e.ends_on ?? null},
      ${e.start_time ?? null}, ${e.check_in_time ?? null}, null, null, false, null, null, false,
      ${e.deadline ?? null}, ${e.fee != null ? Math.round(e.fee * 100) : null}, ${e.fee_basis ?? 'per_team'}, null,
      ${e.url}, null, ${e.notes ?? null}, 'draft', 'admin', 'admin', null)
    returning id`;
  const id = row.id;
  const link = async (table, col, map, slugs) => { for (const s of new Set(slugs)) await sql`insert into ${sql(table)} (event_id, ${sql(col)}) values (${id}, ${map.get(s)}) on conflict do nothing`; };
  await link('event_surfaces', 'surface_id', surf, e.brackets.map((b) => b.surface).filter(Boolean));
  await link('event_formats', 'format_id', fmt, e.brackets.map((b) => b.format));
  await link('event_divisions', 'division_id', div, e.brackets.flatMap((b) => b.divisions));
  for (const b of e.brackets) {
    const divisions = b.divisions.length ? b.divisions : [null];
    for (const d of divisions) await sql`insert into event_brackets (event_id, format_id, division_id, sub_format_id, surface_id, confirmed)
      values (${id}, ${fmt.get(b.format)}, ${d ? div.get(d) : null}, ${b.subFormat ? sub.get(b.subFormat) : null}, ${b.surface ? surf.get(b.surface) : null}, true)`;
  }
  if (e.series) await sql`update events set series_id = ${await seriesId(e.series)} where id = ${id}`;
  if (hasSuggested) await sql`update events set registration_deadline_suggested = ${!!e.suggested} where id = ${id}`;
  else if (e.suggested) console.log('  ! 037 not run: deadline not marked suggested for', e.name);
  await sql`insert into organizer_venues (organizer_id, venue_id, source, is_home)
    values (${organizerId}, ${vid}, 'event', not exists (select 1 from organizer_venues where organizer_id = ${organizerId} and is_home))
    on conflict (organizer_id, venue_id) do nothing`;
  made++;
  console.log('added', e.date, e.name, slug);
}
console.log(GO ? 'ADDED' : 'WOULD ADD', made, '· skipped', skipped);
await sql.end();
