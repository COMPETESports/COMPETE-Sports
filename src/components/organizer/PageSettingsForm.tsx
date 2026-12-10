'use client';

import { useActionState } from 'react';
import { savePage, type HostState } from '@/app/account/host/actions';
import type { OrganizerHome } from '@/lib/organizer-pages';
import { displayPhone } from '@/lib/phone';

/**
 * What the public page says. Email and phone are private unless the
 * organizer ticks the box (Tom, 7 Dec) -- players can still reach them
 * through their links, and in-app messages come later.
 */
export function PageSettingsForm({ profile }: { profile: OrganizerHome['profile'] }) {
  const [state, action, pending] = useActionState<HostState, FormData>(savePage, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="grid sm:col-span-2">
        <span className="label">About your club</span>
        <textarea name="about" rows={4} maxLength={500} defaultValue={profile.about ?? ''} className="field-area"
          placeholder="Two or three lines: what you run, where, and who it's for." />
      </label>
      <label className="grid">
        <span className="label">City</span>
        <input name="city" defaultValue={profile.city ?? ''} className="field" maxLength={80} />
      </label>
      <label className="grid">
        <span className="label">State</span>
        <input name="state" defaultValue={profile.state ?? ''} className="field" maxLength={2} placeholder="MO" />
      </label>
      <label className="grid sm:col-span-2">
        <span className="label">Website</span>
        <input name="website_url" defaultValue={profile.website_url ?? ''} className="field" />
      </label>
      <label className="grid">
        <span className="label">Instagram</span>
        <input name="instagram_url" defaultValue={profile.instagram_url ?? ''} className="field" placeholder="instagram.com/yourclub" />
      </label>
      <label className="grid">
        <span className="label">Facebook</span>
        <input name="facebook_url" defaultValue={profile.facebook_url ?? ''} className="field" placeholder="facebook.com/yourclub" />
      </label>
      <label className="grid">
        <span className="label">TikTok</span>
        <input name="tiktok_url" defaultValue={profile.tiktok_url ?? ''} className="field" placeholder="tiktok.com/@yourclub" />
      </label>
      <label className="grid">
        <span className="label">Email</span>
        <input name="contact_email" type="email" defaultValue={profile.contact_email} className="field" required />
      </label>
      <label className="grid">
        <span className="label">Phone</span>
        <input name="contact_phone" type="tel" defaultValue={displayPhone(profile.contact_phone) ?? ''} className="field" />
      </label>
      <fieldset className="grid gap-2 sm:col-span-2">
        <legend className="label">Show on your public page?</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="show_email" defaultChecked={profile.show_email} /> Show my email
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="show_phone" defaultChecked={profile.show_phone} /> Show my phone
        </label>
        <p className="text-xs text-[color:var(--faint)]">Both are off unless you turn them on.</p>
      </fieldset>
      {state?.error && <p role="alert" className="text-sm text-[color:var(--coral-ink)] sm:col-span-2">{state.error}</p>}
      {state?.notice && <p role="status" className="text-sm text-[color:var(--grass)] sm:col-span-2">{state.notice}</p>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save page'}</button>
      </div>
    </form>
  );
}
