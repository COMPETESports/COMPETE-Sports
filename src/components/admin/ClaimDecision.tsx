'use client';

import { useActionState, useState } from 'react';
import { decide, type DecideState } from '@/app/admin/claims/actions';
import { OrganizerPicker, type OrganizerOption } from './OrganizerPicker';

interface Check { key: string; label: string }

/**
 * Tom's checklist, call notes and decision on one claim. The independent
 * call box must be ticked to approve -- it is the one step that stops
 * someone claiming a page with a number they typed themselves.
 */
export function ClaimDecision({
  claimId,
  checklist,
  initial,
  needsOrganizer,
  organizers,
  organizationName,
}: {
  claimId: string;
  checklist: readonly Check[];
  initial: Record<string, boolean>;
  needsOrganizer: boolean;
  organizers: OrganizerOption[];
  organizationName: string;
}) {
  const [state, action, pending] = useActionState<DecideState, FormData>(decide, null);
  const [ticks, setTicks] = useState<Record<string, boolean>>(initial);
  const [picked, setPicked] = useState<OrganizerOption | null>(null);

  if (state?.ok && state.code) {
    return (
      <div className="panel tone-good grid gap-2 p-6">
        <p className="t-head">{state.message}</p>
        <p className="t-display text-4xl tracking-[0.25em]">{state.code}</p>
        <p className="text-sm">
          Suggested text: “COMPETE here — your claim code for {organizationName} is {state.code}. Enter it at
          joincompete.com/account/host within 7 days.”
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="claim_id" value={claimId} />

      <fieldset className="panel grid gap-2 p-5">
        <legend className="t-head px-1">Verification checklist</legend>
        {checklist.map((c) => (
          <label key={c.key} className="flex items-start gap-3 text-sm">
            <input type="checkbox" name={c.key} className="mt-1" checked={!!ticks[c.key]}
              onChange={(e) => setTicks((t) => ({ ...t, [c.key]: e.target.checked }))} />
            <span>{c.label}</span>
          </label>
        ))}
      </fieldset>

      {needsOrganizer && (
        <div className="panel grid gap-2 p-5">
          <p className="t-head">Which organization is this?</p>
          <p className="text-xs text-[color:var(--muted)]">
            They asked for a new page for “{organizationName}”. Pick the record to attach — create it first on
            Organizers → + New organization if it isn&apos;t there.
          </p>
          <OrganizerPicker organizers={organizers} current={picked?.name ?? ''} onPick={setPicked} />
          <input type="hidden" name="organizer_id" value={picked?.id ?? ''} />
          {picked && <p className="text-sm">Attaching to <strong>{picked.name}</strong>.</p>}
        </div>
      )}

      <label className="grid">
        <span className="label">Call notes</span>
        <textarea name="call_notes" rows={4} className="field-area"
          placeholder="Who you called, on which number and where you found it, what they confirmed." />
        <span className="mt-1 text-xs text-[color:var(--faint)]">
          Saved to the organization&apos;s CRM notes with today&apos;s date and the claimant&apos;s name, whatever you decide.
        </span>
      </label>

      <label className="grid">
        <span className="label">Note to them (needed for “more info” or deny)</span>
        <textarea name="message" rows={2} className="field-area" placeholder="Shown on their claim page." />
      </label>

      {state && !state.ok && <p role="alert" className="text-sm text-[color:var(--coral-ink)]">{state.message}</p>}
      {state?.ok && <p role="status" className="text-sm text-[color:var(--grass)]">{state.message}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="submit" name="decision" value="approve"
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          disabled={pending || !ticks.called_independent}>
          Approve &amp; issue code
        </button>
        <button type="submit" name="decision" value="needs_info" className="btn-ghost" disabled={pending}>
          Need more info
        </button>
        <button type="submit" name="decision" value="deny" className="btn-ghost" disabled={pending}>
          Deny
        </button>
      </div>
      {!ticks.called_independent && (
        <p className="text-xs text-[color:var(--faint)]">Approve unlocks once the independent call is ticked.</p>
      )}
    </form>
  );
}
