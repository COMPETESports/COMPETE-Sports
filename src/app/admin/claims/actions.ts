'use server';

import { revalidatePath } from 'next/cache';
import { isSignedIn } from '@/lib/auth';
import {
  CHECKLIST,
  decideClaim,
  removeManager,
  setTrusted,
  type ClaimDecision,
} from '@/lib/organizer-pages';
import { formatClaimCode } from '@/lib/claim-code';

export type DecideState =
  | { ok: true; message: string; code?: string }
  | { ok: false; message: string }
  | null;

/** Tom's decision on one claim. Staff only, checked here. */
export async function decide(_prev: DecideState, data: FormData): Promise<DecideState> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const claimId = String(data.get('claim_id') ?? '');
  const raw = String(data.get('decision') ?? '');
  const decision: ClaimDecision | null =
    raw === 'approve' || raw === 'needs_info' || raw === 'deny' ? raw : null;
  if (!decision || !/^[0-9a-f-]{36}$/i.test(claimId)) return { ok: false, message: 'Something was missing.' };

  const checklist = Object.fromEntries(CHECKLIST.map((c) => [c.key, data.get(c.key) === 'on']));
  const callNotes = String(data.get('call_notes') ?? '').slice(0, 4000);
  const message = String(data.get('message') ?? '').trim().slice(0, 1000) || null;
  if (decision !== 'approve' && !message) {
    return { ok: false, message: 'Write a line for them saying why — it shows on their claim page.' };
  }
  const organizerRaw = String(data.get('organizer_id') ?? '');
  const organizerId = /^[0-9a-f-]{36}$/i.test(organizerRaw) ? organizerRaw : null;

  const res = await decideClaim({ claimId, decision, callNotes, checklist, message, organizerId });
  revalidatePath('/admin/claims');
  revalidatePath(`/admin/claims/${claimId}`);
  if (!res.ok) return res;
  if (res.code) {
    return {
      ok: true,
      code: formatClaimCode(res.code),
      message: 'Approved. Text this code to them now — it is shown only once.',
    };
  }
  return { ok: true, message: decision === 'deny' ? 'Denied. They see your note on their claim page.' : 'Marked “needs more info”.' };
}

export async function trust(organizerId: string, on: boolean, note: string): Promise<void> {
  if (!(await isSignedIn()) || !/^[0-9a-f-]{36}$/i.test(organizerId)) return;
  await setTrusted(organizerId, on, note.trim().slice(0, 500) || null);
  revalidatePath(`/admin/organizers/${organizerId}`);
}

export async function unmanage(organizerId: string, reason: string): Promise<void> {
  if (!(await isSignedIn()) || !/^[0-9a-f-]{36}$/i.test(organizerId)) return;
  await removeManager(organizerId, reason.trim().slice(0, 500));
  revalidatePath(`/admin/organizers/${organizerId}`);
}
