'use client';

import { useState } from 'react';
import { formatTimeText, parseTimeText } from '@/lib/time-text';

/**
 * A plain text box for a time — no clock pop-up (Tom, 1 Dec).
 *
 * Type "8am", "8:30 pm" or "0830"; leaving the box tidies it to "8:30 AM".
 * The form state and the hidden input carry 24-hour "HH:MM", exactly what
 * the old `type="time"` box sent, so the paste reader, the flyer reader and
 * the server need no change.
 *
 * Something that is not a time stays as typed, says so, and is sent as-is
 * so the server refuses the save. Dropping it to blank would quietly lose
 * a time Tom meant to enter.
 */
export function TimeText({
  name,
  value,
  onChange,
  placeholder = 'e.g. 8:30 AM',
}: {
  name: string;
  /** "HH:MM", '' for none. */
  value: string;
  onChange: (hhmm: string) => void;
  placeholder?: string;
}) {
  // What is in the box while someone is typing. null = show `value` tidied,
  // which also keeps the box in step when the paste reader fills the form.
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? value : parseTimeText(draft);
  const bad = parsed === null;

  return (
    <>
      <input
        type="text"
        inputMode="text"
        autoComplete="off"
        value={draft ?? formatTimeText(value)}
        placeholder={placeholder}
        onChange={(e) => {
          setDraft(e.target.value);
          const p = parseTimeText(e.target.value);
          if (p !== null) onChange(p);
        }}
        onBlur={() => {
          if (!bad) setDraft(null);
        }}
        aria-invalid={bad || undefined}
        className="field"
      />
      <input type="hidden" name={name} value={bad ? (draft ?? '') : (parsed ?? '')} />
      {bad && (
        <span className="t-mono mt-1 block text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">
          Not a time — try 8am, 8:30 pm or 0830
        </span>
      )}
    </>
  );
}
