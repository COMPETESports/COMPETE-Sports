'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import {
  ACTIVITY_ICON, ACTIVITY_KINDS, ACTIVITY_LABEL, centralParts, dueLabel, taskCalendarLink, whenLabel,
  type Activity, type Task,
} from '@/lib/crm-format';
import {
  addTask, completeTask, deleteActivity, deleteTask, draftSummary, logActivity, reopenTask, saveSummary,
} from '@/lib/crm-activity';

const kicker = 't-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[color:var(--faint)]';

/* ==================================================================== */
/* Left column: log a touch point, then the timeline                     */
/* ==================================================================== */

/**
 * Each touch point is its own record with the date and time it happened
 * (Tom, 11 Dec 2026), newest first -- the activity feed of a real CRM
 * rather than one notes box that every save overwrites.
 */
export function CrmTimeline({
  organizerId, activities, contacts,
}: {
  organizerId: string;
  activities: Activity[];
  contacts: { id: string; name: string; is_primary: boolean }[];
}) {
  const [state, action, pending] = useActionState(logActivity.bind(null, organizerId), null);
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<string>('call');
  // Filled in after mount: the server's clock and the browser's can differ
  // by a minute, which would not hydrate.
  const [now, setNow] = useState({ date: '', time: '' });
  useEffect(() => { setNow(centralParts()); }, []);

  useEffect(() => {
    if (state?.ok) { form.current?.reset(); setKind('call'); setNow(centralParts()); }
  }, [state]);

  const primary = contacts.find((c) => c.is_primary);

  return (
    <div className="grid gap-5">
      <form ref={form} action={action} className="panel grid gap-3 p-5">
        <h2 className="t-head text-base">Log a touch point</h2>

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="What kind">
          {ACTIVITY_KINDS.map((k) => (
            <label key={k}
              className="cursor-pointer rounded-full border px-3 py-1 text-xs"
              style={kind === k
                ? { borderColor: 'var(--surf-ink)', color: 'var(--ink)', background: 'var(--surf-pale)' }
                : { borderColor: 'var(--line)', color: 'var(--muted)' }}>
              <input type="radio" name="kind" value={k} checked={kind === k}
                onChange={() => setKind(k)} className="sr-only" />
              {ACTIVITY_ICON[k]} {ACTIVITY_LABEL[k]}
            </label>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-[150px_120px_1fr]">
          <label className="grid gap-1">
            <span className={kicker}>Date</span>
            <input name="date" type="date" required defaultValue={now.date} key={`d${now.date}${now.time}`} className="field" />
          </label>
          <label className="grid gap-1">
            <span className={kicker}>Time</span>
            <input name="time" type="time" required defaultValue={now.time} key={`t${now.date}${now.time}`} className="field" />
          </label>
          <label className="grid gap-1">
            <span className={kicker}>With</span>
            <select name="contact_id" defaultValue={primary?.id ?? ''} className="field">
              <option value="">—</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>

        <label className="grid gap-1">
          <span className={kicker}>Outcome <span className="normal-case tracking-normal">(optional, one line)</span></span>
          <input name="outcome" maxLength={120} className="field"
            placeholder="Left voicemail · Interested · Wants to see the page first" />
        </label>

        <label className="grid gap-1">
          <span className={kicker}>What happened</span>
          <textarea name="body" rows={3} required maxLength={4000} className="field-area font-[inherit]"
            placeholder="Texted Asa the link to their COMPETE page to review." />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? 'Saving…' : 'Save touch point'}
          </button>
          {state && (
            <span role={state.ok ? 'status' : 'alert'} className="text-xs"
              style={{ color: state.ok ? 'var(--grass)' : 'var(--coral-ink)' }}>
              {state.message}
            </span>
          )}
        </div>
      </form>

      <section aria-label="Activity">
        <h2 className="t-head mb-3 text-base">
          Activity <span className="t-mono text-xs text-[color:var(--faint)]">{activities.length}</span>
        </h2>
        {activities.length === 0 ? (
          <p className="panel p-4 text-sm text-[color:var(--muted)]">
            No touch points yet. Each one you save appears here with its date and time.
          </p>
        ) : (
          <ol className="relative grid gap-3 border-l border-[color:var(--line)] pl-5">
            {activities.map((a) => <ActivityItem key={a.id} a={a} organizerId={organizerId} />)}
          </ol>
        )}
      </section>
    </div>
  );
}

function ActivityItem({ a, organizerId }: { a: Activity; organizerId: string }) {
  const [pending, start] = useTransition();
  return (
    <li className="panel relative p-4" style={{ opacity: pending ? 0.5 : 1 }}>
      <span aria-hidden className="absolute -left-[31px] top-4 grid h-5 w-5 place-items-center rounded-full bg-[color:var(--raised,#1f1830)] text-[11px]">
        {ACTIVITY_ICON[a.kind]}
      </span>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="t-head text-sm">
          {ACTIVITY_LABEL[a.kind]}{a.contact_name ? ` with ${a.contact_name}` : ''}
        </span>
        <span className="text-xs text-[color:var(--faint)]">{whenLabel(a.occurred_at)}</span>
        <button type="button" disabled={pending} aria-label="Delete this touch point"
          onClick={() => { if (confirm('Delete this touch point? This cannot be undone.')) start(async () => { await deleteActivity(organizerId, a.id); }); }}
          className="ml-auto text-xs text-[color:var(--faint)] hover:text-[color:var(--coral-ink)]">×</button>
      </div>
      {a.outcome && (
        <p className="mt-1 text-xs font-semibold text-[color:var(--surf-ink)]">{a.outcome}</p>
      )}
      <p className="mt-1.5 whitespace-pre-wrap text-sm">{a.body}</p>
    </li>
  );
}

/* ==================================================================== */
/* Right column: summary, then next actions                              */
/* ==================================================================== */

export function CrmSide({
  organizerId, organizerName, phone, tasks, summary, summaryAt, summarySource, activityCount,
}: {
  organizerId: string;
  organizerName: string;
  phone: string | null;
  tasks: Task[];
  summary: string | null;
  summaryAt: string | null;
  summarySource: 'ai' | 'staff' | null;
  activityCount: number;
}) {
  return (
    <div className="grid gap-5">
      <Summary organizerId={organizerId} summary={summary} at={summaryAt} source={summarySource} activityCount={activityCount} />
      <NextActions organizerId={organizerId} organizerName={organizerName} phone={phone} tasks={tasks} />
    </div>
  );
}

/**
 * Where we stand, in a paragraph. Claude drafts it from the touch points
 * on request; staff can rewrite it. It says which, and when, so an old
 * summary is never mistaken for a current one.
 */
function Summary({
  organizerId, summary, at, source, activityCount,
}: { organizerId: string; summary: string | null; at: string | null; source: 'ai' | 'staff' | null; activityCount: number }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(summary ?? '');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { setText(summary ?? ''); }, [summary]);

  return (
    <section className="panel p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="t-head text-base">Summary</h2>
        {!editing && (
          <button type="button" className="text-xs text-[color:var(--surf-ink)] underline underline-offset-2"
            onClick={() => setEditing(true)}>Edit</button>
        )}
      </div>

      {editing ? (
        <div className="mt-2 grid gap-2">
          <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="field-area font-[inherit] text-sm" />
          <div className="flex gap-2">
            <button type="button" disabled={pending} className="btn-primary !py-1.5 !text-xs"
              onClick={() => start(async () => { const r = await saveSummary(organizerId, text); setMsg({ ok: r.ok, text: r.message }); if (r.ok) setEditing(false); })}>
              Save summary
            </button>
            <button type="button" className="btn-ghost !py-1.5 !text-xs" onClick={() => { setText(summary ?? ''); setEditing(false); }}>Cancel</button>
          </div>
        </div>
      ) : summary ? (
        <>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{summary}</p>
          {at && (
            <p className="mt-2 text-[11px] text-[color:var(--faint)]">
              {source === 'ai' ? 'Drafted by Claude from the touch points' : 'Written by staff'} · {whenLabel(at)}
            </p>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Where we stand with them, their interest in listing on COMPETE and in partnering.
        </p>
      )}

      {!editing && (
        <button type="button" disabled={pending || activityCount === 0}
          className="btn-ghost mt-3 !py-1.5 !text-xs disabled:opacity-40"
          title={activityCount === 0 ? 'Log a touch point first' : undefined}
          onClick={() => start(async () => { setMsg(null); const r = await draftSummary(organizerId); setMsg({ ok: r.ok, text: r.message }); })}>
          {pending ? 'Drafting…' : summary ? '✨ Redraft from touch points' : '✨ Draft from touch points'}
        </button>
      )}
      {msg && (
        <p role={msg.ok ? 'status' : 'alert'} className="mt-2 text-xs" style={{ color: msg.ok ? 'var(--grass)' : 'var(--coral-ink)' }}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

/**
 * Next actions, each on its own with a due date, an optional time and a
 * one-click Google Calendar event. The earliest open one is what the
 * Organizers list sorts by (mirrored by the 042 trigger).
 */
function NextActions({
  organizerId, organizerName, phone, tasks,
}: { organizerId: string; organizerName: string; phone: string | null; tasks: Task[] }) {
  const [state, action, pending] = useActionState(addTask.bind(null, organizerId), null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) form.current?.reset(); }, [state]);
  const open = tasks.filter((t) => !t.done_at);
  const closed = tasks.filter((t) => t.done_at);
  // Same on server and browser, so the link hydrates cleanly.
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com';
  const profileUrl = `${site}/admin/organizers/${organizerId}`;

  return (
    <section className="panel p-5">
      <h2 className="t-head text-base">Next actions</h2>

      {open.length === 0 ? (
        <p className="mt-2 text-sm text-[color:var(--muted)]">Nothing scheduled.</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {open.map((t) => (
            <TaskRow key={t.id} t={t} organizerId={organizerId}
              href={taskCalendarLink(t, organizerName, profileUrl, phone)} />
          ))}
        </ul>
      )}

      <form ref={form} action={action} className="mt-4 grid gap-2 border-t border-[color:var(--line)] pt-4">
        <label className="grid gap-1">
          <span className={kicker}>New next action</span>
          <input name="title" maxLength={200} required className="field" placeholder="Schedule a meeting with Asa" />
        </label>
        <div className="grid grid-cols-[1fr_110px] gap-2">
          <label className="grid gap-1">
            <span className={kicker}>Due</span>
            <input name="due_on" type="date" className="field" />
          </label>
          <label className="grid gap-1">
            <span className={kicker}>Time</span>
            <input name="due_time" type="time" className="field" />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={pending} className="btn-primary !py-1.5 !text-xs">
            {pending ? 'Adding…' : 'Add next action'}
          </button>
          {state && !state.ok && <span role="alert" className="text-xs text-[color:var(--coral-ink)]">{state.message}</span>}
        </div>
      </form>

      {closed.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-xs text-[color:var(--faint)]">Done ({closed.length})</summary>
          <ul className="mt-2 grid gap-1.5">
            {closed.map((t) => <TaskRow key={t.id} t={t} organizerId={organizerId} href={null} />)}
          </ul>
        </details>
      )}
    </section>
  );
}

function TaskRow({ t, organizerId, href }: { t: Task; organizerId: string; href: string | null }) {
  const [pending, start] = useTransition();
  const due = dueLabel(t);
  const isDone = !!t.done_at;
  return (
    <li className="flex items-start gap-2.5 text-sm" style={{ opacity: pending ? 0.5 : 1 }}>
      <input type="checkbox" checked={isDone} disabled={pending} aria-label={isDone ? 'Reopen' : 'Mark done'}
        onChange={() => start(async () => { await (isDone ? reopenTask : completeTask)(organizerId, t.id); })}
        className="mt-1 h-4 w-4 flex-none" />
      <div className="min-w-0 flex-1">
        <p className={isDone ? 'text-[color:var(--faint)] line-through' : ''}>{t.title}</p>
        <p className="text-[11px]" style={{ color: isDone ? 'var(--faint)' : due.late ? 'var(--coral-ink)' : due.today ? 'var(--grass)' : 'var(--muted)' }}>
          {isDone ? `Done ${whenLabel(t.done_at!)}` : `${due.late ? 'Overdue · ' : due.today ? 'Today · ' : ''}${due.text}`}
        </p>
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="mt-1 inline-block text-[11px] text-[color:var(--surf-ink)] underline underline-offset-2">
            📅 Add to Google Calendar
          </a>
        )}
      </div>
      <button type="button" disabled={pending} aria-label="Delete this next action"
        onClick={() => { if (confirm('Delete this next action?')) start(async () => { await deleteTask(organizerId, t.id); }); }}
        className="text-xs text-[color:var(--faint)] hover:text-[color:var(--coral-ink)]">×</button>
    </li>
  );
}
