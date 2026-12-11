'use server';

import { revalidatePath } from 'next/cache';
import { sql } from './db';
import { isSignedIn } from './auth';
import { ACTIVITY_KINDS, summaryPrompt, type Activity, type ActivityKind, type Task } from './crm-format';
import { ORGANIZER_STATUS_LABEL } from './organizer-fields';

/**
 * The Pipeline tab's CRM records (042, Tom 11 Dec 2026). Each touch point
 * and each next action is its own row, written the moment it is saved --
 * independent of the profile's Save bar, the way Salesforce, HubSpot and
 * Pipedrive log activity.
 */

export interface CrmRecord {
  ready: boolean; // false until 042 has run
  activities: Activity[];
  tasks: Task[];
  summary: string | null;
  summary_at: string | null;
  summary_source: 'ai' | 'staff' | null;
}

const EMPTY: CrmRecord = { ready: false, activities: [], tasks: [], summary: null, summary_at: null, summary_source: null };

export async function loadCrm(organizerId: string): Promise<CrmRecord> {
  if (!(await isSignedIn())) return EMPTY;
  try {
    const activities = await sql<Activity[]>`
      select a.id, a.kind, a.occurred_at::text as occurred_at, a.body, a.outcome, c.name as contact_name
        from organizer_activities a
        left join organizer_contacts c on c.id = a.contact_id
       where a.organizer_id = ${organizerId}
       order by a.occurred_at desc, a.created_at desc`;
    const tasks = await sql<Task[]>`
      select id, title, due_on::text as due_on, to_char(due_time, 'HH24:MI') as due_time, done_at::text as done_at
        from organizer_tasks
       where organizer_id = ${organizerId}
       order by (done_at is not null), due_on asc nulls last, done_at desc, created_at`;
    const [s] = await sql<{ summary: string | null; summary_at: string | null; summary_source: 'ai' | 'staff' | null }[]>`
      select summary, summary_at::text as summary_at, summary_source
        from organizer_private where organizer_id = ${organizerId}`;
    return {
      ready: true,
      activities: activities.map((a) => ({ ...a, occurred_at: new Date(a.occurred_at).toISOString() })),
      tasks: [...tasks],
      summary: s?.summary ?? null,
      summary_at: s?.summary_at ? new Date(s.summary_at).toISOString() : null,
      summary_source: s?.summary_source ?? null,
    };
  } catch {
    return EMPTY; // 042 not run yet
  }
}

type Result = { ok: boolean; message: string };
const str = (d: FormData, k: string) => String(d.get(k) ?? '').trim();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isTime = (s: string) => /^\d{2}:\d{2}$/.test(s);
const done = (id: string) => { revalidatePath(`/admin/organizers/${id}`); revalidatePath('/admin/organizers'); };

export async function logActivity(organizerId: string, _prev: Result | null, form: FormData): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const kind = str(form, 'kind') as ActivityKind;
  const body = str(form, 'body');
  const outcome = str(form, 'outcome').slice(0, 120) || null;
  const date = str(form, 'date');
  const time = str(form, 'time') || '12:00';
  const contact = str(form, 'contact_id') || null;
  if (!ACTIVITY_KINDS.includes(kind)) return { ok: false, message: 'Pick what kind of touch point it was.' };
  if (!body) return { ok: false, message: 'Write what happened.' };
  if (body.length > 4000) return { ok: false, message: 'That note is over 4,000 characters.' };
  if (!isDate(date) || !isTime(time)) return { ok: false, message: 'Check the date and time.' };
  await sql`
    insert into organizer_activities (organizer_id, kind, occurred_at, body, outcome, contact_id)
    values (${organizerId}, ${kind}, (${date}::date + ${time}::time) at time zone 'America/Chicago',
            ${body}, ${outcome}, ${contact})`;
  done(organizerId);
  return { ok: true, message: 'Saved.' };
}

export async function deleteActivity(organizerId: string, id: string): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  await sql`delete from organizer_activities where id = ${id} and organizer_id = ${organizerId}`;
  done(organizerId);
  return { ok: true, message: 'Deleted.' };
}

export async function addTask(organizerId: string, _prev: Result | null, form: FormData): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const title = str(form, 'title');
  const due = str(form, 'due_on');
  const time = str(form, 'due_time');
  if (!title) return { ok: false, message: 'What is the next action?' };
  if (title.length > 200) return { ok: false, message: 'Keep it under 200 characters.' };
  if (due && !isDate(due)) return { ok: false, message: 'Check the date.' };
  if (time && (!isTime(time) || !due)) return { ok: false, message: 'A time needs a date.' };
  await sql`
    insert into organizer_tasks (organizer_id, title, due_on, due_time)
    values (${organizerId}, ${title}, ${due || null}, ${time || null})`;
  done(organizerId);
  return { ok: true, message: 'Added.' };
}

/**
 * Done means done, not deleted: it stays in the list struck through, and a
 * note saying so goes on the timeline, so the history reads complete.
 */
export async function completeTask(organizerId: string, id: string): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const [t] = await sql<{ title: string }[]>`
    update organizer_tasks set done_at = now()
     where id = ${id} and organizer_id = ${organizerId} and done_at is null
    returning title`;
  if (t) {
    await sql`insert into organizer_activities (organizer_id, kind, body)
              values (${organizerId}, 'note', ${`Done: ${t.title}`})`;
  }
  done(organizerId);
  return { ok: true, message: 'Marked done.' };
}

export async function reopenTask(organizerId: string, id: string): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  await sql`update organizer_tasks set done_at = null where id = ${id} and organizer_id = ${organizerId}`;
  done(organizerId);
  return { ok: true, message: 'Reopened.' };
}

export async function deleteTask(organizerId: string, id: string): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  await sql`delete from organizer_tasks where id = ${id} and organizer_id = ${organizerId}`;
  done(organizerId);
  return { ok: true, message: 'Deleted.' };
}

export async function saveSummary(organizerId: string, text: string): Promise<Result> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const t = text.trim().slice(0, 4000);
  await sql`update organizer_private
               set summary = ${t || null}, summary_at = ${t ? sql`now()` : null},
                   summary_source = ${t ? 'staff' : null}
             where organizer_id = ${organizerId}`;
  done(organizerId);
  return { ok: true, message: 'Summary saved.' };
}

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-5-5';

/**
 * Claude reads this organizer's touch points and drafts the summary. It is
 * saved straight away (marked "drafted by Claude") and can be edited.
 */
export async function draftSummary(organizerId: string): Promise<Result & { summary?: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, message: 'No ANTHROPIC_API_KEY is set, so drafting is off. Write the summary by hand.' };

  const crm = await loadCrm(organizerId);
  if (!crm.ready) return { ok: false, message: 'Run migration 042 first.' };
  if (crm.activities.length === 0) return { ok: false, message: 'Log a touch point first — there is nothing to summarize yet.' };

  const [o] = await sql<{ name: string; status: string | null; confidence_score: number | null; notes: string | null }[]>`
    select o.name, x.status, x.confidence_score, x.notes
      from organizers o left join organizer_private x on x.organizer_id = o.id
     where o.id = ${organizerId}`;
  if (!o) return { ok: false, message: 'Organizer not found.' };

  const prompt = summaryPrompt({
    organizer: o.name,
    stage: ORGANIZER_STATUS_LABEL[o.status ?? 'prospect'] ?? o.status ?? 'Prospect',
    confidence: o.confidence_score == null ? null : String(o.confidence_score),
    background: o.notes,
    activities: crm.activities,
    openTasks: crm.tasks.filter((t) => !t.done_at),
  });

  let text = '';
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 600, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) {
      if (res.status === 401) return { ok: false, message: 'The API key was rejected.' };
      if (res.status === 429) return { ok: false, message: 'Rate limited. Try again in a moment.' };
      return { ok: false, message: `Drafting failed (HTTP ${res.status}).` };
    }
    const body = (await res.json()) as { content?: { type: string; text?: string }[] };
    text = (body.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim();
  } catch (err) {
    return { ok: false, message: `Could not reach the API: ${err instanceof Error ? err.message : 'unknown error'}` };
  }
  if (!text) return { ok: false, message: 'The draft came back empty. Try again.' };

  await sql`update organizer_private set summary = ${text}, summary_at = now(), summary_source = 'ai'
             where organizer_id = ${organizerId}`;
  done(organizerId);
  return { ok: true, message: 'Drafted from the touch points.', summary: text };
}
