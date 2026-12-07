'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/accounts';
import { setFollow } from '@/lib/organizer-pages';

/**
 * Follow or unfollow an organizer (Tom, 7 Dec: "a must have"). Signed out,
 * the button still shows and sends the person to sign in and back -- a
 * control that only appears with an account cannot advertise why to make one.
 */
export async function toggleFollow(organizerId: string, follow: boolean, slug: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(organizerId) || !/^[a-z0-9-]+$/.test(slug)) return;
  const account = await currentAccount();
  if (!account) redirect(`/signin?next=/organizers/${slug}`);
  await setFollow(account.id, organizerId, follow);
  revalidatePath(`/organizers/${slug}`);
}
