import { sql } from './db';
import { today } from './dates';
import {
  CLAIM_CODE_DAYS,
  CLAIM_CODE_MAX_TRIES,
  claimCodeMatches,
  hashClaimCode,
  makeClaimCode,
  normaliseClaimCode,
} from './claim-code';
import { linkVenueFromEvent } from './organizer-venue-links';
import { STATES } from './parse-listing';
import { displayPhone } from './phone';

/**
 * Organizer pages (Tom, 7 Dec 2026): the claim process, trust, follows,
 * and what an organizer's public page and home page read.
 *
 * Not a 'use server' file -- these take already-checked arguments. The
 * server actions that call them check who is asking first.
 */

// ---------------------------------------------------------------------
// Who runs what
// ---------------------------------------------------------------------

export interface ManagedOrganizer {
  id: string;
  slug: string;
  name: string;
  trusted: boolean;
}

/** The organizer this account runs, if a claim code has made it theirs. */
export async function getManagedOrganizer(accountId: string): Promise<ManagedOrganizer | null> {
  const [row] = await sql<ManagedOrganizer[]>`
    select o.id, o.slug, o.name, (x.trusted_at is not null) as trusted
      from host_profiles h
      join organizers o on o.id = h.organizer_id
      left join organizer_private x on x.organizer_id = o.id
     where h.account_id = ${accountId}
     limit 1`;
  return row ?? null;
}

async function log(entry: {
  organizerId: string | null;
  claimId?: string | null;
  accountId?: string | null;
  actor: 'organizer' | 'staff' | 'system';
  action: string;
  detail?: string | null;
}): Promise<void> {
  await sql`
    insert into organizer_access_log (organizer_id, claim_id, account_id, actor, action, detail)
    values (${entry.organizerId}, ${entry.claimId ?? null}, ${entry.accountId ?? null},
            ${entry.actor}, ${entry.action}, ${entry.detail ?? null})`;
}

// ---------------------------------------------------------------------
// Finding an organization to claim
// ---------------------------------------------------------------------

export interface ClaimableOrganizer {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  state: string | null;
  events: number;
  managed: boolean;
}

/**
 * Only organizations already public on COMPETE (an approved or archived
 * event), the same rule as the submit form's type-ahead. The CRM's 1,500
 * prospects are not browsable from outside, claim form or not.
 */
export async function findClaimableOrganizers(q: string): Promise<ClaimableOrganizer[]> {
  const term = q.trim();
  if (term.length < 3) return [];
  const like = `%${term.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
  const rows = await sql<ClaimableOrganizer[]>`
    select o.id, o.slug, o.name,
           (select v.city  from events e2 join venues v on v.id = e2.venue_id
             where e2.organizer_id = o.id order by e2.starts_on desc limit 1) as city,
           (select v.state from events e2 join venues v on v.id = e2.venue_id
             where e2.organizer_id = o.id order by e2.starts_on desc limit 1) as state,
           (select count(*)::int from events e
             where e.organizer_id = o.id and e.status in ('approved','archived')) as events,
           exists (select 1 from host_profiles h where h.organizer_id = o.id) as managed
      from organizers o
     where o.name ilike ${like}
       and exists (select 1 from events e where e.organizer_id = o.id
                    and e.status in ('approved','archived'))
     order by events desc, o.name
     limit 8`;
  return [...rows];
}

export async function getClaimableOrganizer(id: string): Promise<ClaimableOrganizer | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await sql<ClaimableOrganizer[]>`
    select o.id, o.slug, o.name,
           (select v.city  from events e2 join venues v on v.id = e2.venue_id
             where e2.organizer_id = o.id order by e2.starts_on desc limit 1) as city,
           (select v.state from events e2 join venues v on v.id = e2.venue_id
             where e2.organizer_id = o.id order by e2.starts_on desc limit 1) as state,
           (select count(*)::int from events e
             where e.organizer_id = o.id and e.status in ('approved','archived')) as events,
           exists (select 1 from host_profiles h where h.organizer_id = o.id) as managed
      from organizers o
     where o.id = ${id}
       and exists (select 1 from events e where e.organizer_id = o.id
                    and e.status in ('approved','archived'))`;
  return row ?? null;
}

// ---------------------------------------------------------------------
// Claims -- the organizer's side
// ---------------------------------------------------------------------

export type ClaimStatus =
  | 'requested' | 'needs_info' | 'approved' | 'denied' | 'claimed' | 'expired' | 'withdrawn';

export interface OwnClaim {
  id: string;
  organizer_id: string | null;
  organization_name: string;
  status: ClaimStatus;
  message: string | null;
  code_expires_at: string | null;
  code_attempts: number;
  created_at: string;
}

/** The account's latest claim, whatever state it is in. */
export async function getOwnClaim(accountId: string): Promise<OwnClaim | null> {
  const [row] = await sql<OwnClaim[]>`
    select id, organizer_id, organization_name, status, message,
           code_expires_at::text, code_attempts, created_at::text
      from organizer_claims
     where account_id = ${accountId}
     order by created_at desc
     limit 1`;
  return row ?? null;
}

export interface ClaimRequest {
  organizerId: string | null;
  organizationName: string;
  fullName: string;
  role: 'owner' | 'director' | 'staff';
  email: string;
  phoneE164: string;
  proofUrl: string | null;
}

export async function createClaim(
  accountId: string,
  req: ClaimRequest,
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const open = await sql<{ id: string }[]>`
    select id from organizer_claims
     where account_id = ${accountId} and status in ('requested','needs_info','approved')`;
  if (open.length) {
    return { ok: false, message: 'You already have a claim waiting. We’ll be in touch about that one first.' };
  }
  const [row] = await sql<{ id: string }[]>`
    insert into organizer_claims
      (account_id, organizer_id, organization_name, full_name, role, email, phone_e164,
       proof_url, adult_confirmed)
    values (${accountId}, ${req.organizerId}, ${req.organizationName}, ${req.fullName},
            ${req.role}, ${req.email}, ${req.phoneE164}, ${req.proofUrl}, true)
    returning id`;
  await log({
    organizerId: req.organizerId, claimId: row.id, accountId,
    actor: 'organizer', action: 'claim_requested',
    detail: `${req.fullName} (${req.role}) asked to manage ${req.organizationName}.`,
  });
  return { ok: true, id: row.id };
}

export async function withdrawClaim(accountId: string, claimId: string): Promise<void> {
  const rows = await sql<{ organizer_id: string | null }[]>`
    update organizer_claims set status = 'withdrawn', code_hash = null
     where id = ${claimId} and account_id = ${accountId}
       and status in ('requested','needs_info','approved')
    returning organizer_id`;
  if (rows.length) {
    await log({ organizerId: rows[0].organizer_id, claimId, accountId,
                actor: 'organizer', action: 'claim_withdrawn' });
  }
}

export type RedeemResult =
  | { ok: true; organizerId: string }
  | { ok: false; message: string };

/**
 * Entering the code Tom texted. Every outcome is written down -- a wrong
 * code, a lock, an expiry and a success -- because "someone tried codes on
 * my claim" is exactly what the history is for.
 */
export async function redeemClaimCode(
  account: { id: string; email: string },
  raw: string,
): Promise<RedeemResult> {
  const code = normaliseClaimCode(raw);
  if (!code) return { ok: false, message: 'A claim code is 6 letters and numbers, like K7M Q4R.' };

  const [claim] = await sql<{
    id: string; organizer_id: string | null; organization_name: string;
    code_hash: string | null; code_expires_at: Date | null; code_attempts: number;
  }[]>`
    select id, organizer_id, organization_name, code_hash, code_expires_at, code_attempts
      from organizer_claims
     where account_id = ${account.id} and status = 'approved'
     order by created_at desc limit 1`;
  if (!claim || !claim.code_hash || !claim.organizer_id) {
    return { ok: false, message: 'There’s no claim code waiting on this account.' };
  }
  const base = { organizerId: claim.organizer_id, claimId: claim.id, accountId: account.id };

  if (claim.code_attempts >= CLAIM_CODE_MAX_TRIES) {
    return { ok: false, message: 'This code is locked after too many tries. We’ll call you to sort it out.' };
  }
  if (claim.code_expires_at && claim.code_expires_at.getTime() < Date.now()) {
    await sql`update organizer_claims set status = 'expired', code_hash = null where id = ${claim.id}`;
    await log({ ...base, actor: 'system', action: 'code_expired' });
    return { ok: false, message: 'That code has expired. We’ll send you a new one — or ask on the claim page.' };
  }

  if (!claimCodeMatches(claim.id, code, claim.code_hash)) {
    const [{ code_attempts: tries }] = await sql<{ code_attempts: number }[]>`
      update organizer_claims set code_attempts = code_attempts + 1
       where id = ${claim.id} returning code_attempts`;
    const left = CLAIM_CODE_MAX_TRIES - tries;
    await log({ ...base, actor: 'organizer', action: left > 0 ? 'code_wrong' : 'code_locked',
                detail: `Attempt ${tries} of ${CLAIM_CODE_MAX_TRIES}.` });
    return {
      ok: false,
      message: left > 0
        ? `That code doesn’t match. ${left} ${left === 1 ? 'try' : 'tries'} left.`
        : 'That code doesn’t match, and it’s now locked. We’ll call you to sort it out.',
    };
  }

  // One manager per organization: the unique index on host_profiles is
  // the real arbiter, so two codes redeemed at once cannot both win.
  try {
    await sql.begin(async (tx) => {
      await tx`
        insert into host_profiles (account_id, organizer_id, organization_name, contact_email)
        values (${account.id}, ${claim.organizer_id}, ${claim.organization_name}, ${account.email})
        on conflict (account_id) do update set organizer_id = excluded.organizer_id`;
      await tx`update accounts set is_host = true where id = ${account.id}`;
      await tx`
        update organizer_claims set status = 'claimed', claimed_at = now(), code_hash = null
         where id = ${claim.id}`;
    });
  } catch {
    await log({ ...base, actor: 'system', action: 'claim_blocked',
                detail: 'Code was right, but the organization already has a manager.' });
    return { ok: false, message: 'Someone else already manages this page. We’ll be in touch.' };
  }
  await log({ ...base, actor: 'organizer', action: 'claimed',
              detail: `Code accepted. ${claim.organization_name} is now managed by this account.` });
  return { ok: true, organizerId: claim.organizer_id };
}

// ---------------------------------------------------------------------
// Claims -- Tom's side
// ---------------------------------------------------------------------

export interface ClaimListRow {
  id: string;
  organization_name: string;
  organizer_id: string | null;
  full_name: string;
  role: string;
  status: ClaimStatus;
  created_at: string;
  code_expires_at: string | null;
  already_managed: boolean;
}

export async function listClaims(): Promise<ClaimListRow[]> {
  const rows = await sql<ClaimListRow[]>`
    select c.id, c.organization_name, c.organizer_id, c.full_name, c.role, c.status,
           c.created_at::text, c.code_expires_at::text,
           exists (select 1 from host_profiles h
                    where h.organizer_id = c.organizer_id
                      and h.account_id <> c.account_id) as already_managed
      from organizer_claims c
     order by (c.status in ('requested','needs_info','approved')) desc, c.created_at desc
     limit 200`;
  return [...rows];
}

export async function countOpenClaims(): Promise<number> {
  try {
    const [{ n }] = await sql<{ n: number }[]>`
      select count(*)::int as n from organizer_claims where status in ('requested','needs_info')`;
    return n;
  } catch {
    // Before migration 032 has run the table is missing; the menu should
    // still draw.
    return 0;
  }
}

export interface ClaimDetail {
  id: string;
  account_id: string | null; // null once the account is deleted (034)
  account_email: string | null;
  account_email_verified: boolean;
  account_created_at: string | null;
  organizer_id: string | null;
  organizer_slug: string | null;
  organizer_name: string | null;
  organization_name: string;
  full_name: string;
  role: string;
  /** What they typed on the claim; null on claims sent before migration 033. */
  email: string | null;
  phone_e164: string;
  proof_url: string | null;
  status: ClaimStatus;
  checklist: Record<string, boolean>;
  message: string | null;
  code_issued_at: string | null;
  code_expires_at: string | null;
  code_attempts: number;
  created_at: string;
  current_manager_email: string | null;
  /** Everything below is the private CRM: shown to Tom, never the claimant. */
  crm_phone: string | null;
  crm_email: string | null;
  crm_website: string | null;
  crm_facebook: string | null;
  crm_instagram: string | null;
  crm_notes: string | null;
  public_website: string | null;
  contacts: { name: string; title: string | null; email: string | null; phone: string | null }[];
  history: { occurred_at: string; actor: string; action: string; detail: string | null }[];
}

export async function getClaimDetail(id: string): Promise<ClaimDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await sql<Omit<ClaimDetail, 'contacts' | 'history'>[]>`
    select c.id, c.account_id, a.email as account_email,
           (a.email_verified_at is not null) as account_email_verified,
           a.created_at::text as account_created_at,
           c.organizer_id, o.slug as organizer_slug, o.name as organizer_name,
           c.organization_name, c.full_name, c.role, to_jsonb(c)->>'email' as email, c.phone_e164, c.proof_url,
           c.status, c.checklist, c.message,
           c.code_issued_at::text, c.code_expires_at::text, c.code_attempts, c.created_at::text,
           (select a2.email from host_profiles h join accounts a2 on a2.id = h.account_id
             where h.organizer_id = c.organizer_id and h.account_id <> c.account_id
             limit 1) as current_manager_email,
           x.phone as crm_phone, x.email as crm_email, x.website as crm_website,
           x.facebook as crm_facebook, x.instagram as crm_instagram, x.notes as crm_notes,
           o.website_url as public_website
      from organizer_claims c
      left join accounts a on a.id = c.account_id
      left join organizers o on o.id = c.organizer_id
      left join organizer_private x on x.organizer_id = c.organizer_id
     where c.id = ${id}`;
  if (!row) return null;
  const contacts = row.organizer_id
    ? await sql<ClaimDetail['contacts']>`
        select name, title, email, phone from organizer_contacts
         where organizer_id = ${row.organizer_id}
         order by is_primary desc, created_at`
    : [];
  const history = await sql<ClaimDetail['history']>`
    select occurred_at::text, actor, action, detail from organizer_access_log
     where claim_id = ${id} order by occurred_at`;
  return { ...row, checklist: row.checklist ?? {}, contacts: [...contacts], history: [...history] };
}

export const CLAIM_ROLE_LABEL: Record<string, string> = {
  owner: 'Owner / director',
  director: 'Tournament director',
  staff: 'Staff',
};

/**
 * Puts the claimant in the organization's Contacts once Tom has approved
 * them (Tom, 7 Dec: "their contact needs to automatically be added").
 *
 * At approval, not at request: by then Tom has called a number he found
 * himself, so the CRM only ever gains people who checked out. A claim
 * that is denied or withdrawn leaves Contacts untouched.
 *
 * If the person is already a contact (same email or same phone digits)
 * that row is filled in and noted rather than duplicated. They become the
 * primary contact only when the organization has none.
 */
async function addClaimantContact(organizerId: string, claim: ClaimDetail): Promise<void> {
  const email = claim.email ?? claim.account_email;
  const phone = displayPhone(claim.phone_e164) ?? claim.phone_e164;
  const digits = claim.phone_e164.replace(/\D/g, '').slice(-10);
  const title = CLAIM_ROLE_LABEL[claim.role] ?? claim.role;
  const stamp = new Date().toLocaleDateString('en-US', {
    timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric',
  });
  const note = `Claimed the organizer page · approved after a call, ${stamp}.`;

  const [existing] = await sql<{ id: string }[]>`
    select id from organizer_contacts
     where organizer_id = ${organizerId}
       and (lower(email) = lower(${email})
            or right(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g'), 10) = ${digits})
     order by is_primary desc, created_at
     limit 1`;
  if (existing) {
    await sql`
      update organizer_contacts set
        title = coalesce(nullif(title, ''), ${title}),
        email = coalesce(nullif(email, ''), ${email}),
        phone = coalesce(nullif(phone, ''), ${phone}),
        notes = case when coalesce(notes, '') = '' then ${note} else notes || ${`\n${note}`} end,
        updated_at = now()
       where id = ${existing.id}`;
    return;
  }
  await sql`
    insert into organizer_contacts (organizer_id, name, title, email, phone, notes, is_primary)
    values (${organizerId}, ${claim.full_name}, ${title}, ${email}, ${phone}, ${note},
            not exists (select 1 from organizer_contacts
                         where organizer_id = ${organizerId} and is_primary))`;
}

export const CHECKLIST = [
  { key: 'proof_link', label: 'The proof link belongs to this organization' },
  { key: 'called_independent', label: 'Called a number from an independent source (website, Facebook, flyer or CRM) — not only the one they typed' },
  { key: 'knows_details', label: 'They described something only the organizer would know (next event, venue, divisions)' },
] as const;

export type ClaimDecision = 'approve' | 'needs_info' | 'deny';

/**
 * Tom's decision on a claim. Whatever he decides, his call notes are
 * added to the organization's CRM notes with the date and the claimant's
 * name (Tom, 7 Dec), so the history stays with the organization rather
 * than with one claim.
 *
 * Approving makes the code, stores only its hash, and returns the code
 * this once for Tom to text. It can't be shown again; approving again
 * makes a fresh one and the old one stops working.
 */
export async function decideClaim(opts: {
  claimId: string;
  decision: ClaimDecision;
  callNotes: string;
  checklist: Record<string, boolean>;
  message: string | null;
  /** For a claim on an organization not yet on COMPETE: the record to attach. */
  organizerId: string | null;
}): Promise<{ ok: true; code?: string } | { ok: false; message: string }> {
  const claim = await getClaimDetail(opts.claimId);
  if (!claim) return { ok: false, message: 'That claim no longer exists.' };
  if (!['requested', 'needs_info', 'approved', 'expired'].includes(claim.status)) {
    return { ok: false, message: `This claim is ${claim.status}; there is nothing to decide.` };
  }

  let organizerId = claim.organizer_id ?? opts.organizerId;
  if (opts.decision === 'approve') {
    if (!opts.checklist.called_independent) {
      return { ok: false, message: 'Tick the independent call first — it’s the step that stops fake claims.' };
    }
    if (!organizerId) {
      return { ok: false, message: 'Pick which organization this claim is for before approving.' };
    }
    if (claim.current_manager_email) {
      return { ok: false, message: `This page is already managed by ${claim.current_manager_email}. Remove them first if this claim should replace them.` };
    }
    const [exists] = await sql<{ id: string }[]>`select id from organizers where id = ${organizerId}`;
    if (!exists) return { ok: false, message: 'That organization no longer exists.' };
  } else {
    organizerId = organizerId ?? null;
  }

  const notes = opts.callNotes.trim();
  if (notes && organizerId) {
    const stamp = new Date().toLocaleDateString('en-US', {
      timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric',
    });
    const header = `--- Claim call · ${stamp} · ${claim.full_name} (${claim.role}) ---`;
    await sql`insert into organizer_private (organizer_id) values (${organizerId})
              on conflict (organizer_id) do nothing`;
    await sql`
      update organizer_private set
        notes = case when coalesce(notes, '') = '' then ${`${header}\n${notes}`}
                     else notes || ${`\n\n${header}\n${notes}`} end,
        last_contacted_at = now()
       where organizer_id = ${organizerId}`;
  }

  const base = { organizerId, claimId: claim.id, accountId: claim.account_id, actor: 'staff' as const };

  if (opts.decision === 'approve') {
    const code = makeClaimCode();
    const expires = new Date(Date.now() + CLAIM_CODE_DAYS * 24 * 60 * 60 * 1000);
    await sql`
      update organizer_claims set
        status = 'approved', organizer_id = ${organizerId},
        checklist = ${sql.json(opts.checklist)}, message = ${opts.message},
        code_hash = ${hashClaimCode(claim.id, code)},
        code_issued_at = now(), code_expires_at = ${expires},
        code_attempts = 0, decided_at = now()
       where id = ${claim.id}`;
    await addClaimantContact(organizerId!, claim);
    await log({ ...base, action: 'approved_code_issued',
                detail: notes ? `Call notes: ${notes}` : 'No call notes.' });
    return { ok: true, code };
  }

  await sql`
    update organizer_claims set
      status = ${opts.decision === 'deny' ? 'denied' : 'needs_info'},
      organizer_id = ${organizerId},
      checklist = ${sql.json(opts.checklist)}, message = ${opts.message},
      code_hash = null, decided_at = now()
     where id = ${claim.id}`;
  await log({ ...base, action: opts.decision === 'deny' ? 'denied' : 'needs_info',
              detail: [opts.message && `Told them: ${opts.message}`, notes && `Call notes: ${notes}`]
                .filter(Boolean).join('\n') || null });
  return { ok: true };
}

// ---------------------------------------------------------------------
// Trust and management, from the organizer's admin page
// ---------------------------------------------------------------------

export interface OrganizerAccess {
  manager_email: string | null;
  manager_name: string | null;
  trusted_at: string | null;
  trusted_note: string | null;
  /** /organizers/<slug> only exists once an event is approved or archived. */
  has_public_page: boolean;
  manager_account_id: string | null;
  /** Everyone who has asked to run this page, newest first (Tom, 7 Dec). */
  claims: OrganizerClaimRow[];
  history: { occurred_at: string; actor: string; action: string; detail: string | null }[];
}

export interface OrganizerClaimRow {
  id: string;
  account_id: string | null;
  full_name: string;
  role_label: string;
  /** Typed on the claim; null on claims from before migration 033. */
  email: string | null;
  account_email: string | null;
  phone: string;
  status: ClaimStatus;
  created_at: string;
  claimed_at: string | null;
}

export async function getOrganizerAccess(organizerId: string): Promise<OrganizerAccess | null> {
  try {
    const [row] = await sql<Omit<OrganizerAccess, 'history' | 'claims'>[]>`
      select (select h.account_id from host_profiles h
               where h.organizer_id = o.id limit 1) as manager_account_id,
             (select a.email from host_profiles h join accounts a on a.id = h.account_id
               where h.organizer_id = o.id limit 1) as manager_email,
             (select a.display_name from host_profiles h join accounts a on a.id = h.account_id
               where h.organizer_id = o.id limit 1) as manager_name,
             x.trusted_at::text, x.trusted_note,
             exists (select 1 from events e where e.organizer_id = o.id
                      and e.status in ('approved','archived')) as has_public_page
        from organizers o
        left join organizer_private x on x.organizer_id = o.id
       where o.id = ${organizerId}`;
    if (!row) return null;
    const history = await sql<OrganizerAccess['history']>`
      select occurred_at::text, actor, action, detail from organizer_access_log
       where organizer_id = ${organizerId} order by occurred_at desc limit 30`;
    // to_jsonb(c)->>'email' rather than c.email so this still reads before
    // migration 033 adds the column.
    const claims = await sql<(Omit<OrganizerClaimRow, 'role_label' | 'phone'> & { role: string; phone_e164: string })[]>`
      select c.id, c.account_id, c.full_name, c.role, to_jsonb(c)->>'email' as email,
             a.email as account_email, c.phone_e164, c.status,
             c.created_at::text, c.claimed_at::text
        from organizer_claims c
        left join accounts a on a.id = c.account_id
       where c.organizer_id = ${organizerId}
       order by c.created_at desc
       limit 20`;
    return {
      ...row,
      claims: claims.map(({ role, phone_e164, ...c }) => ({
        ...c,
        role_label: CLAIM_ROLE_LABEL[role] ?? role,
        phone: displayPhone(phone_e164) ?? phone_e164,
      })),
      history: [...history],
    };
  } catch {
    return null; // 032 not run yet
  }
}

export async function setTrusted(organizerId: string, on: boolean, note: string | null): Promise<void> {
  await sql`insert into organizer_private (organizer_id) values (${organizerId})
            on conflict (organizer_id) do nothing`;
  await sql`
    update organizer_private set
      trusted_at = ${on ? sql`now()` : null},
      trusted_note = ${on ? note : null}
     where organizer_id = ${organizerId}`;
  await log({ organizerId, actor: 'staff', action: on ? 'trusted_on' : 'trusted_off', detail: note });
}

export async function removeManager(organizerId: string, reason: string): Promise<void> {
  const rows = await sql<{ account_id: string }[]>`
    update host_profiles set organizer_id = null
     where organizer_id = ${organizerId} returning account_id`;
  if (rows.length) {
    await log({ organizerId, accountId: rows[0].account_id, actor: 'staff',
                action: 'manager_removed', detail: reason || null });
  }
}

/**
 * Called before staff delete or close an account (Tom, 7 Dec). Any page
 * it manages is released and any claim still in progress is withdrawn,
 * each written to that organization's history -- the same as every other
 * way a manager leaves. Without this, deleting the account dropped the
 * manager silently (host_profiles cascades) and took the claim with it.
 *
 * The claims themselves are kept (migration 034 changed the account link
 * to clear rather than cascade), so "Who claimed this page" still shows
 * who it was.
 */
export async function releaseAccountFromOrganizers(
  accountId: string,
  how: 'deleted' | 'closed',
  reason: string | null,
): Promise<void> {
  const detail = `Their COMPETE account was ${how} by staff${reason ? `: ${reason}` : '.'}`;
  // Read first: an UPDATE ... RETURNING would hand back the cleared value.
  const managed = await sql<{ organizer_id: string }[]>`
    select organizer_id from host_profiles
     where account_id = ${accountId} and organizer_id is not null`;
  for (const m of managed) {
    await sql`update host_profiles set organizer_id = null
               where account_id = ${accountId} and organizer_id = ${m.organizer_id}`;
    await log({ organizerId: m.organizer_id, accountId, actor: 'staff',
                action: 'manager_removed', detail });
  }

  const open = await sql<{ id: string; organizer_id: string | null }[]>`
    update organizer_claims set status = 'withdrawn', code_hash = null, decided_at = now()
     where account_id = ${accountId} and status in ('requested', 'needs_info', 'approved')
    returning id, organizer_id`;
  for (const c of open) {
    await log({ organizerId: c.organizer_id, claimId: c.id, accountId, actor: 'staff',
                action: 'withdrawn', detail });
  }
}

/** Written whenever a Trusted organizer's event goes live without review. */
export async function logTrustedPublish(opts: {
  organizerId: string; accountId: string; eventId: string; eventName: string; venueId: string | null;
}): Promise<void> {
  await linkVenueFromEvent(opts.organizerId, opts.venueId);
  await log({ organizerId: opts.organizerId, accountId: opts.accountId, actor: 'organizer',
              action: 'published_instantly', detail: `${opts.eventName} (${opts.eventId})` });
}

// ---------------------------------------------------------------------
// Follows
// ---------------------------------------------------------------------

export async function setFollow(accountId: string, organizerId: string, on: boolean): Promise<void> {
  if (on) {
    await sql`
      insert into organizer_follows (account_id, organizer_id)
      select ${accountId}, id from organizers where id = ${organizerId}
      on conflict do nothing`;
  } else {
    await sql`delete from organizer_follows where account_id = ${accountId} and organizer_id = ${organizerId}`;
  }
}

export async function isFollowing(accountId: string, organizerId: string): Promise<boolean> {
  const rows = await sql`select 1 from organizer_follows
                          where account_id = ${accountId} and organizer_id = ${organizerId}`;
  return rows.length > 0;
}

// ---------------------------------------------------------------------
// The public page
// ---------------------------------------------------------------------

export interface PublicOrganizer {
  id: string;
  slug: string;
  name: string;
  website_url: string | null;
  managed: boolean;
  about: string | null;
  city: string | null;
  state: string | null;
  email: string | null;
  phone: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  /** 041. The organizer's own (claimed) link wins over the one staff recorded. */
  tiktok_url: string | null;
  running_since: number | null;
  events_all_time: number;
  players_saved: number;
  followers: number;
  seasons: { year: number; events: number }[];
}

/**
 * An organizer's public page. Shown for any organization with an event
 * on COMPETE -- the page exists whether or not anyone has claimed it, the
 * same way an event page does. There is still no index of organizers.
 *
 * Email and phone come only from what the manager chose to show; nothing
 * from the CRM is read here.
 */
export async function getPublicOrganizer(slug: string): Promise<PublicOrganizer | null> {
  // Digital footprint (041, Tom 10 Dec 2026): socials are public by nature,
  // so staff-recorded ones show when the organizer hasn't set their own.
  // Email shows only when someone chose to show it. Before 041 runs, the
  // older query (no TikTok, no staff email) is used instead.
  const full = (with041: boolean) => sql<Omit<PublicOrganizer, 'seasons'>[]>`
    select o.id, o.slug, o.name, o.website_url,
           (h.account_id is not null) as managed,
           h.about,
           coalesce(h.city,
             (select v.city from events e2 join venues v on v.id = e2.venue_id
               where e2.organizer_id = o.id and e2.status in ('approved','archived')
               order by e2.starts_on desc limit 1)) as city,
           coalesce(h.state,
             (select v.state from events e2 join venues v on v.id = e2.venue_id
               where e2.organizer_id = o.id and e2.status in ('approved','archived')
               order by e2.starts_on desc limit 1)) as state,
           case when h.show_email then h.contact_email
                ${with041 ? sql`when x.show_email_public then x.email` : sql``} end as email,
           case when h.show_phone then h.contact_phone end as phone,
           coalesce(h.instagram_url, x.instagram) as instagram_url,
           coalesce(h.facebook_url, x.facebook) as facebook_url,
           ${with041 ? sql`coalesce(h.tiktok_url, x.tiktok)` : sql`x.tiktok`} as tiktok_url,
           (select extract(year from min(e.starts_on))::int from events e
             where e.organizer_id = o.id and e.status in ('approved','archived')) as running_since,
           (select count(*)::int from events e
             where e.organizer_id = o.id and e.status in ('approved','archived')) as events_all_time,
           (select count(distinct ae.account_id)::int from account_events ae
              join events e on e.id = ae.event_id where e.organizer_id = o.id) as players_saved,
           (select count(*)::int from organizer_follows f where f.organizer_id = o.id) as followers
      from organizers o
      left join host_profiles h on h.organizer_id = o.id
      left join organizer_private x on x.organizer_id = o.id
     where o.slug = ${slug}
       and exists (select 1 from events e where e.organizer_id = o.id
                    and e.status in ('approved','archived'))`;
  const [row] = await full(true).catch(() => full(false));
  if (!row) return null;
  const seasons = await sql<{ year: number; events: number }[]>`
    select extract(year from starts_on)::int as year, count(*)::int as events
      from events
     where organizer_id = ${row.id} and status in ('approved','archived')
     group by 1 order by 1 desc`;
  return { ...row, seasons: [...seasons] };
}

/**
 * For the event page: where the organizer's name links to, and the email
 * to show under "Questions" -- only if the organizer chose to show it.
 */
export async function getEventOrganizerLink(eventId: string): Promise<{
  slug: string; email: string | null;
} | null> {
  try {
    const [row] = await sql<{ slug: string; email: string | null }[]>`
      select o.slug, case when h.show_email then h.contact_email end as email
        from events e
        join organizers o on o.id = e.organizer_id
        left join host_profiles h on h.organizer_id = o.id
       where e.id = ${eventId}`;
    return row ?? null;
  } catch {
    return null; // 032 not run yet
  }
}

// ---------------------------------------------------------------------
// The organizer's home page
// ---------------------------------------------------------------------

export interface OrganizerHome {
  followers: number;
  followers_30d: number;
  players_saved: number;
  upcoming: number;
  in_review: number;
  events: { id: string; slug: string; name: string; starts_on: string; status: string; event_type: string; saves: number }[];
  venues: { id: string; name: string; city: string; state: string; is_home: boolean; geo_precision: string }[];
  profile: {
    about: string | null; city: string | null; state: string | null;
    contact_email: string; contact_phone: string | null;
    show_email: boolean; show_phone: boolean;
    instagram_url: string | null; facebook_url: string | null; website_url: string | null;
    tiktok_url: string | null;
  };
}

export async function getOrganizerHome(organizerId: string, accountId: string): Promise<OrganizerHome> {
  const t = today();
  const [stats] = await sql<{ followers: number; followers_30d: number; players_saved: number;
                              upcoming: number; in_review: number }[]>`
    select (select count(*)::int from organizer_follows where organizer_id = ${organizerId}) as followers,
           (select count(*)::int from organizer_follows where organizer_id = ${organizerId}
              and created_at > now() - interval '30 days') as followers_30d,
           (select count(distinct ae.account_id)::int from account_events ae
              join events e on e.id = ae.event_id where e.organizer_id = ${organizerId}) as players_saved,
           (select count(*)::int from events where organizer_id = ${organizerId}
              and status = 'approved' and coalesce(ends_on, starts_on) >= ${t}) as upcoming,
           (select count(*)::int from events where organizer_id = ${organizerId}
              and status = 'pending') as in_review`;
  const events = await sql<OrganizerHome['events']>`
    select e.id, e.slug, e.name, e.starts_on::text, e.status, e.event_type,
           (select count(*)::int from account_events ae where ae.event_id = e.id) as saves
      from events e
     where e.organizer_id = ${organizerId}
       and (e.status in ('pending','approved','declined','cancelled') or e.submitted_by = ${accountId})
     order by (e.status = 'pending') desc, (coalesce(e.ends_on, e.starts_on) >= ${t}) desc,
              case when coalesce(e.ends_on, e.starts_on) >= ${t} then e.starts_on end asc,
              e.starts_on desc
     limit 40`;
  const venues = await sql<OrganizerHome['venues']>`
    select v.id, v.name, v.city, v.state, ov.is_home, v.geo_precision
      from organizer_venues ov join venues v on v.id = ov.venue_id
     where ov.organizer_id = ${organizerId}
     order by ov.is_home desc, v.name`;
  const [profile] = await sql<OrganizerHome['profile'][]>`
    select h.about, h.city, h.state, h.contact_email, h.contact_phone,
           h.show_email, h.show_phone, h.instagram_url, h.facebook_url, o.website_url,
           to_jsonb(h)->>'tiktok_url' as tiktok_url
      from host_profiles h join organizers o on o.id = h.organizer_id
     where h.organizer_id = ${organizerId} and h.account_id = ${accountId}`;
  return { ...stats, events: [...events], venues: [...venues], profile };
}

// ---------------------------------------------------------------------
// Venues, from the organizer's own page
// ---------------------------------------------------------------------

export interface PlaceInput {
  name: string; place_id: string; business_status: string; place_types: string[];
  address_line: string; city: string; state: string; postal_code: string;
  latitude: number | null; longitude: number | null;
}

/**
 * An organizer adds a venue by picking it on Google Maps (Tom, 7 Dec).
 * Same rules as Tom's admin version: a place we already hold is reused by
 * Google's id rather than duplicated, and a new one starts on an exact pin.
 * The organizer can only ever link venues to their own organization.
 */
export async function addOrganizerVenueFromPlace(
  organizerId: string,
  place: PlaceInput,
): Promise<{ ok: boolean; message: string }> {
  const name = place.name?.trim();
  const city = place.city?.trim();
  if (!name || !city) return { ok: false, message: 'Pick a place with a name and a city.' };
  const raw = (place.state ?? '').trim();
  const state = /^[A-Za-z]{2}$/.test(raw) ? raw.toUpperCase() : STATES[raw.toLowerCase()] ?? null;
  if (!state) return { ok: false, message: 'COMPETE lists US venues only for now.' };

  let venueId: string | null = null;
  if (place.place_id) {
    const [existing] = await sql<{ id: string }[]>`
      select id from venues where google_place_id = ${place.place_id} limit 1`;
    venueId = existing?.id ?? null;
  }
  if (!venueId) {
    const hasPin = typeof place.latitude === 'number' && typeof place.longitude === 'number';
    const [venue] = await sql<{ id: string }[]>`
      insert into venues (
        name, address_line, city, state, postal_code,
        latitude, longitude, geo_precision, geocoded_at,
        google_place_id, business_status, place_types
      ) values (
        ${name}, ${place.address_line?.trim() || null}, ${city}, ${state},
        ${place.postal_code?.trim() || null},
        ${hasPin ? place.latitude : null}, ${hasPin ? place.longitude : null},
        ${hasPin ? 'exact' : 'unknown'}, ${hasPin ? new Date() : null},
        ${place.place_id || null}, ${place.business_status || null},
        ${place.place_types?.length ? place.place_types : null}
      ) returning id`;
    venueId = venue.id;
  }
  await sql`
    insert into organizer_venues (organizer_id, venue_id, source)
    values (${organizerId}, ${venueId}, 'stated')
    on conflict (organizer_id, venue_id) do update set source = 'stated'`;
  await sql`
    update organizer_venues set is_home = true
     where organizer_id = ${organizerId} and venue_id = ${venueId}
       and not exists (select 1 from organizer_venues
                        where organizer_id = ${organizerId} and is_home and venue_id <> ${venueId})`;
  await log({ organizerId, actor: 'organizer', action: 'venue_added', detail: `${name}, ${city}, ${state}` });
  return { ok: true, message: `${name} added to your venues.` };
}

export async function setOrganizerHomeVenue(organizerId: string, venueId: string): Promise<void> {
  await sql`
    update organizer_venues set is_home = (venue_id = ${venueId})
     where organizer_id = ${organizerId}
       and exists (select 1 from organizer_venues where organizer_id = ${organizerId} and venue_id = ${venueId})`;
}

export async function removeOrganizerVenue(organizerId: string, venueId: string): Promise<void> {
  // Events are untouched: this says "we don't play here any more".
  await sql`delete from organizer_venues where organizer_id = ${organizerId} and venue_id = ${venueId}`;
}

export interface PageSettings {
  about: string | null;
  city: string | null;
  state: string | null;
  contactEmail: string;
  contactPhone: string | null;
  showEmail: boolean;
  showPhone: boolean;
  websiteUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  tiktokUrl?: string | null;
}

export async function savePageSettings(
  organizerId: string, accountId: string, p: PageSettings,
): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`
      update host_profiles set
        about = ${p.about}, city = ${p.city}, state = ${p.state},
        contact_email = ${p.contactEmail}, contact_phone = ${p.contactPhone},
        show_email = ${p.showEmail}, show_phone = ${p.showPhone && !!p.contactPhone},
        website_url = ${p.websiteUrl},
        instagram_url = ${p.instagramUrl}, facebook_url = ${p.facebookUrl}
       where account_id = ${accountId} and organizer_id = ${organizerId}`;
    // The organization's public website lives on the organizer record, so
    // event pages and the profile agree. Only set, never cleared from here.
    if (p.websiteUrl) {
      await tx`update organizers set website_url = ${p.websiteUrl} where id = ${organizerId}`;
    }
  });
  // 041: outside the transaction, so a save before the migration stands.
  await sql`update host_profiles set tiktok_url = ${p.tiktokUrl ?? null}
             where account_id = ${accountId} and organizer_id = ${organizerId}`.catch(() => undefined);
}
