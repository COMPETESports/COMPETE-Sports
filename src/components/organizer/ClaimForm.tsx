'use client';

import { useActionState, useEffect, useState } from 'react';
import { requestClaim, searchClaimable, type HostState } from '@/app/account/host/actions';
import type { ClaimableOrganizer } from '@/lib/organizer-pages';

/**
 * Step 1 of a claim: find the organization, say who you are. Sends a
 * request only -- nothing public changes, and nothing from the CRM is
 * shown here. Tom calls before anything else happens.
 */
export function ClaimForm({ initial, accountEmail }: { initial: ClaimableOrganizer | null; accountEmail: string }) {
  const [state, action, pending] = useActionState<HostState, FormData>(requestClaim, null);
  const [picked, setPicked] = useState<ClaimableOrganizer | null>(initial);
  const [notListed, setNotListed] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<ClaimableOrganizer[]>([]);

  useEffect(() => {
    if (picked || notListed || q.trim().length < 3) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => {
      void searchClaimable(q).then(setHits);
    }, 250);
    return () => clearTimeout(t);
  }, [q, picked, notListed]);

  if (state?.notice) {
    return (
      <div className="panel tone-good p-5">
        <p className="t-head text-lg">Request sent</p>
        <p className="mt-2 text-sm">{state.notice}</p>
      </div>
    );
  }

  return (
    <form action={action} className="panel grid gap-5 p-6">
      <div>
        <p className="t-kicker text-[color:var(--grass)]">Step 1 · Tell us who you are</p>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          A real person at COMPETE checks every claim. We call you, then text you a claim code.
          Nothing on the page changes until you enter it.
        </p>
      </div>

      <div>
        <p className="label">Your organization</p>
        {picked ? (
          <div className="rounded-xl border-2 border-[color:var(--grass)] p-3">
            <input type="hidden" name="organizer_id" value={picked.id} />
            <p className="t-head">{picked.name}</p>
            <p className="text-xs text-[color:var(--muted)]">
              {[picked.city && `${picked.city}, ${picked.state}`, `${picked.events} events listed`].filter(Boolean).join(' · ')}
            </p>
            {picked.managed && (
              <p className="mt-1 text-xs text-[color:var(--beach-soft)]">
                Someone already manages this page. You can still ask — we&apos;ll look into it and tell them.
              </p>
            )}
            <button type="button" className="mt-2 text-xs underline" onClick={() => { setPicked(null); setQ(''); }}>
              Not this one
            </button>
          </div>
        ) : notListed ? (
          <>
            <input name="organization_name" className="field" placeholder="Organization name" maxLength={120} required />
            <button type="button" className="mt-2 text-xs underline" onClick={() => setNotListed(false)}>
              Search COMPETE instead
            </button>
          </>
        ) : (
          <>
            <input
              className="field"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Start typing your organization’s name"
              aria-label="Search for your organization"
            />
            {hits.length > 0 && (
              <ul className="mt-2 grid gap-1.5">
                {hits.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(h)}
                      className="w-full rounded-xl border-2 border-[color:var(--line)] px-3 py-2 text-left hover:border-[color:var(--line-strong)]"
                    >
                      <span className="t-head block text-sm">{h.name}</span>
                      <span className="block text-xs text-[color:var(--muted)]">
                        {[h.city && `${h.city}, ${h.state}`, `${h.events} events`, h.managed && 'already managed']
                          .filter(Boolean).join(' · ')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="mt-2 text-xs underline" onClick={() => setNotListed(true)}>
              Not on COMPETE yet? Start a new page
            </button>
          </>
        )}
      </div>

      <label className="grid">
        <span className="label">Your full name</span>
        <input name="full_name" className="field" autoComplete="name" maxLength={120} required />
      </label>
      <label className="grid">
        <span className="label">Your role with the organization</span>
        <select name="role" className="field" required defaultValue="">
          <option value="" disabled>Pick one</option>
          <option value="owner">Owner / director</option>
          <option value="director">Tournament director</option>
          <option value="staff">Staff</option>
        </select>
      </label>
      <label className="grid">
        <span className="label">Email</span>
        <input name="email" type="email" className="field" autoComplete="email" maxLength={254}
          defaultValue={accountEmail} required />
        <span className="mt-1 text-xs text-[color:var(--faint)]">The address we should reach you at about this organization. Not shown on the site unless you choose to later.</span>
      </label>
      <label className="grid">
        <span className="label">Cell phone</span>
        <input name="phone" type="tel" inputMode="tel" className="field" autoComplete="tel" required />
        <span className="mt-1 text-xs text-[color:var(--faint)]">We call this number and text your claim code to it. Never shown on the site.</span>
      </label>
      <label className="grid">
        <span className="label">A link that shows you run it</span>
        <input name="proof_url" className="field" placeholder="Your website, Facebook page, or a flyer with your name" required />
        <span className="mt-1 text-xs text-[color:var(--faint)]">We call a number we find there, not only the one you typed.</span>
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="adult" className="mt-1" required />
        <span>I&apos;m 18 or older and I run or work for this organization.</span>
      </label>

      {state?.error && <p role="alert" className="text-sm text-[color:var(--coral-ink)]">{state.error}</p>}

      <div>
        <button type="submit" className="btn-primary" disabled={pending || (!picked && !notListed)}>
          {pending ? 'Sending…' : 'Send claim request'}
        </button>
        <p className="mt-2 text-xs text-[color:var(--faint)]">
          By sending you agree to get calls and texts from COMPETE about this claim. Reply STOP to opt out of texts.
        </p>
      </div>
    </form>
  );
}
