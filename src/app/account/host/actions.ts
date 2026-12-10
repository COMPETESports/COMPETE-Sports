'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { currentAccount, emailProblem, getAthleteProfile, normaliseEmail } from '@/lib/accounts';
import { normalisePhone } from '@/lib/phone';
import {
  addOrganizerVenueFromPlace,
  createClaim,
  findClaimableOrganizers,
  getClaimableOrganizer,
  getManagedOrganizer,
  getOwnClaim,
  redeemClaimCode,
  removeOrganizerVenue,
  savePageSettings,
  setOrganizerHomeVenue,
  withdrawClaim,
  type ClaimableOrganizer,
  type PlaceInput,
} from '@/lib/organizer-pages';

/**
 * The organizer's side of organizer pages (Tom, 7 Dec 2026). Every action
 * starts by asking who is signed in and what they actually manage; nothing
 * trusts an id sent from the browser.
 */

export type HostState = { error?: string; notice?: string } | null;

function str(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function cleanUrl(raw: string): string | null | false {
  if (!raw) return null;
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('.')) return false;
    return url.slice(0, 300);
  } catch {
    return false;
  }
}

export async function searchClaimable(q: string): Promise<ClaimableOrganizer[]> {
  const account = await currentAccount();
  if (!account?.email_verified_at) return [];
  return findClaimableOrganizers(String(q ?? '').slice(0, 80));
}

export async function requestClaim(_prev: HostState, data: FormData): Promise<HostState> {
  const account = await currentAccount();
  if (!account) return { error: 'Sign in first.' };
  if (!account.email_verified_at) return { error: 'Confirm your email address first — use the link we sent you.' };

  const athlete = await getAthleteProfile(account.id);
  if (athlete?.age_bracket === 'under_18') {
    return { error: 'Organizer pages are for adults (18 and over).' };
  }
  if (await getManagedOrganizer(account.id)) {
    return { error: 'This account already manages an organization.' };
  }

  let organizerId: string | null = str(data, 'organizer_id') || null;
  let organizationName = str(data, 'organization_name');
  if (organizerId) {
    const org = await getClaimableOrganizer(organizerId);
    if (!org) return { error: 'We couldn’t find that organization. Search again.' };
    organizerId = org.id;
    organizationName = org.name;
  }
  if (organizationName.length < 2) return { error: 'Which organization do you run?' };
  if (organizationName.length > 120) return { error: 'That organization name is too long.' };

  const fullName = str(data, 'full_name');
  if (fullName.length < 2 || fullName.length > 120) return { error: 'Your full name, please.' };

  const roleRaw = str(data, 'role');
  const role = roleRaw === 'owner' || roleRaw === 'director' || roleRaw === 'staff' ? roleRaw : null;
  if (!role) return { error: 'Pick your role.' };

  const email = normaliseEmail(str(data, 'email'));
  if (!email) return { error: 'Your email, please.' };
  const emailIssue = emailProblem(email);
  if (emailIssue) return { error: `Email: ${emailIssue.toLowerCase()}` };

  const phone = normalisePhone(str(data, 'phone'));
  if (!phone.ok) return { error: `Cell phone: ${phone.error.toLowerCase()}` };

  const proof = cleanUrl(str(data, 'proof_url'));
  if (proof === false) return { error: 'That link doesn’t look right.' };
  if (!proof) return { error: 'Add a link that shows you run it — your website, Facebook page or a flyer.' };

  if (data.get('adult') !== 'on') {
    return { error: 'Confirm you’re 18 or older and run or work for this organization.' };
  }

  const res = await createClaim(account.id, {
    organizerId, organizationName, fullName, role, email, phoneE164: phone.e164, proofUrl: proof,
  });
  if (!res.ok) return { error: res.message };
  revalidatePath('/account/host');
  revalidatePath('/admin/claims');
  return { notice: 'Request sent. Expect a call from COMPETE within two business days.' };
}

export async function withdrawOwnClaim(): Promise<void> {
  const account = await currentAccount();
  if (!account) return;
  const claim = await getOwnClaim(account.id);
  if (claim) await withdrawClaim(account.id, claim.id);
  revalidatePath('/account/host');
}

export async function enterClaimCode(_prev: HostState, data: FormData): Promise<HostState> {
  const account = await currentAccount();
  if (!account) return { error: 'Sign in first.' };
  const res = await redeemClaimCode(account, str(data, 'code'));
  if (!res.ok) {
    revalidatePath('/account/host');
    return { error: res.message };
  }
  revalidatePath('/account/host');
  revalidatePath('/admin/claims');
  redirect('/account/host?welcome=1');
}

export async function savePage(_prev: HostState, data: FormData): Promise<HostState> {
  const account = await currentAccount();
  if (!account) return { error: 'Sign in first.' };
  const org = await getManagedOrganizer(account.id);
  if (!org) return { error: 'This account doesn’t manage an organization yet.' };

  const about = str(data, 'about') || null;
  if (about && about.length > 500) return { error: 'Keep “About” under 500 characters.' };

  const contactEmail = normaliseEmail(str(data, 'contact_email'));
  const emailIssue = emailProblem(contactEmail);
  if (emailIssue) return { error: `Email: ${emailIssue.toLowerCase()}` };

  let contactPhone: string | null = null;
  const phoneRaw = str(data, 'contact_phone');
  if (phoneRaw) {
    const parsed = normalisePhone(phoneRaw);
    if (!parsed.ok) return { error: `Phone: ${parsed.error.toLowerCase()}` };
    contactPhone = parsed.e164;
  }

  const state = str(data, 'state').toUpperCase() || null;
  if (state && !/^[A-Z]{2}$/.test(state)) return { error: 'State is a two-letter code, like MO.' };

  const website = cleanUrl(str(data, 'website_url'));
  const instagram = cleanUrl(str(data, 'instagram_url'));
  const facebook = cleanUrl(str(data, 'facebook_url'));
  const tiktok = cleanUrl(str(data, 'tiktok_url'));
  if (website === false || instagram === false || facebook === false || tiktok === false) {
    return { error: 'One of the links doesn’t look right.' };
  }

  await savePageSettings(org.id, account.id, {
    about,
    city: str(data, 'city').slice(0, 80) || null,
    state,
    contactEmail,
    contactPhone,
    showEmail: data.get('show_email') === 'on',
    showPhone: data.get('show_phone') === 'on',
    websiteUrl: website,
    instagramUrl: instagram,
    facebookUrl: facebook,
    tiktokUrl: tiktok,
  });
  revalidatePath('/account/host');
  revalidatePath(`/organizers/${org.slug}`);
  return { notice: 'Saved. Your public page is up to date.' };
}

export async function addVenue(place: PlaceInput): Promise<{ ok: boolean; message: string }> {
  const account = await currentAccount();
  if (!account) return { ok: false, message: 'Sign in first.' };
  const org = await getManagedOrganizer(account.id);
  if (!org) return { ok: false, message: 'This account doesn’t manage an organization yet.' };
  const res = await addOrganizerVenueFromPlace(org.id, place);
  revalidatePath('/account/host');
  revalidatePath(`/organizers/${org.slug}`);
  return res;
}

export async function makeHomeVenue(venueId: string): Promise<void> {
  const account = await currentAccount();
  if (!account || !/^[0-9a-f-]{36}$/i.test(venueId)) return;
  const org = await getManagedOrganizer(account.id);
  if (!org) return;
  await setOrganizerHomeVenue(org.id, venueId);
  revalidatePath('/account/host');
  revalidatePath(`/organizers/${org.slug}`);
}

export async function dropVenue(venueId: string): Promise<void> {
  const account = await currentAccount();
  if (!account || !/^[0-9a-f-]{36}$/i.test(venueId)) return;
  const org = await getManagedOrganizer(account.id);
  if (!org) return;
  await removeOrganizerVenue(org.id, venueId);
  revalidatePath('/account/host');
  revalidatePath(`/organizers/${org.slug}`);
}
