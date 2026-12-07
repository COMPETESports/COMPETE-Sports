'use client';

import { useActionState } from 'react';
import { enterClaimCode, type HostState } from '@/app/account/host/actions';

/** Step 3: the code Tom texted after the call. */
export function CodeForm() {
  const [state, action, pending] = useActionState<HostState, FormData>(enterClaimCode, null);
  return (
    <form action={action} className="grid gap-3">
      <label className="grid max-w-xs">
        <span className="label">Claim code</span>
        <input
          name="code"
          className="field t-head text-center text-2xl tracking-[0.3em] uppercase"
          placeholder="K7M Q4R"
          maxLength={9}
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          required
        />
      </label>
      {state?.error && <p role="alert" className="text-sm text-[color:var(--coral-ink)]">{state.error}</p>}
      <div>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? 'Checking…' : 'Unlock my page'}
        </button>
      </div>
      <p className="text-xs text-[color:var(--faint)]">
        Codes never use 0, O, 1, I or L. After 5 wrong tries the code locks and we&apos;ll call again.
      </p>
    </form>
  );
}
