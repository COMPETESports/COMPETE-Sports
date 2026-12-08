'use client';

import { useState, useTransition } from 'react';
import { resendVerification } from '@/app/account/actions';

/**
 * Shown until the address is confirmed.
 *
 * Says plainly what an unconfirmed address blocks, rather than nagging
 * (reworded with Tom, 7 Dec 2026): password reset, listing an event, and
 * claiming an organization's page. The old line about matching events to
 * an organizer by email went when that auto-match was removed (7 Dec).
 */
export function VerifyBanner({ email }: { email: string }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="panel tone-warn p-5">
      <p className="t-head text-base">Confirm your email</p>
      <p className="mt-2 text-sm leading-relaxed">
        COMPETE sent a link to <strong>{email}</strong>. Click it to confirm your
        email. Until you do, we can&apos;t reset your password if you forget it,
        and you can&apos;t list an event or claim your organization&apos;s page.
      </p>

      {message ? (
        <p className="mt-3 text-sm font-semibold">{message}</p>
      ) : (
        <button
          type="button"
          className="btn-ghost mt-4 !px-3 !py-1.5 text-[10px]"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const result = await resendVerification();
              setMessage(result?.error ?? result?.notice ?? 'Sent.');
            })
          }
        >
          {pending ? 'Sending…' : 'Send it again'}
        </button>
      )}
    </div>
  );
}
