'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setEventsStatus } from '@/lib/admin';

/**
 * Bulk status change on Admin → Events (Tom, 10 Dec 2026). Each row has a
 * plain checkbox with data-bulk; this bar counts the ticked ones, and
 * applies a status to all of them in one call. Kept to the DOM rather than
 * lifting the whole table into a client component, so the table stays a
 * server component.
 */
const SELECTOR = 'input[type="checkbox"][data-bulk]';

function ticked(): string[] {
  return [...document.querySelectorAll<HTMLInputElement>(SELECTOR)].filter((b) => b.checked).map((b) => b.value);
}

export function BulkStatusBar() {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState('approved');
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    const update = () => setCount(ticked().length);
    document.addEventListener('change', update);
    update();
    return () => document.removeEventListener('change', update);
  }, []);

  const apply = () => {
    const ids = ticked();
    if (!ids.length) return;
    if (!window.confirm(`Change ${ids.length} ${ids.length === 1 ? 'event' : 'events'} to ${status}?`)) return;
    startTransition(async () => {
      const res = await setEventsStatus(ids, status);
      setMessage(res.message);
      if (res.ok) {
        document.querySelectorAll<HTMLInputElement>(`${SELECTOR}, input[data-bulk-all]`).forEach((b) => (b.checked = false));
        setCount(0);
        router.refresh();
      }
    });
  };

  return (
    <div
      className={`sticky top-16 z-10 mt-5 flex flex-wrap items-center gap-3 border-2 px-4 py-3 ${
        count ? 'border-[color:var(--surf-ink)] bg-[color:var(--raised)]' : 'border-[color:var(--line)] bg-[color:var(--surface)]'
      }`}
    >
      <span className="t-mono text-xs uppercase tracking-wider text-[color:var(--ink)]">
        {count ? `${count} selected` : 'Tick events to change several at once'}
      </span>
      <label className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
        Set status to
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="field !w-auto !py-1 text-sm"
          aria-label="New status for the ticked events"
        >
          {['approved', 'draft', 'pending', 'declined', 'cancelled', 'archived'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={apply} disabled={!count || pending} className="btn-ghost text-xs disabled:opacity-40">
        {pending ? 'Saving…' : 'Apply'}
      </button>
      {message && <span className="t-mono text-[11px] text-[color:var(--surf-ink)]">{message}</span>}
    </div>
  );
}

/** Header checkbox: ticks or clears every row on this page. */
export function BulkSelectAll() {
  return (
    <input
      type="checkbox"
      data-bulk-all
      aria-label="Select every event in this list"
      className="h-4 w-4 accent-[color:var(--surf-ink)]"
      onChange={(e) => {
        const on = e.target.checked;
        document.querySelectorAll<HTMLInputElement>(SELECTOR).forEach((b) => (b.checked = on));
        // The bar counts on 'change'; setting .checked fires none, so tell it.
        document.dispatchEvent(new Event('change'));
      }}
    />
  );
}
