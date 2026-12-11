/**
 * The Pipeline tab as a CRM (042, Tom 11 Dec 2026): touch points saved one
 * by one with date and time, next actions with a calendar link, and a
 * summary of where we stand. Pure helpers, so they can be tested.
 */

export const ACTIVITY_KINDS = ['call', 'email', 'text', 'meeting', 'in_person', 'social', 'note'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const ACTIVITY_LABEL: Record<ActivityKind, string> = {
  call: 'Call',
  email: 'Email',
  text: 'Text',
  meeting: 'Video call',
  in_person: 'In person',
  social: 'Social DM',
  note: 'Note',
};

export const ACTIVITY_ICON: Record<ActivityKind, string> = {
  call: '📞', email: '✉️', text: '💬', meeting: '🎥', in_person: '🤝', social: '📱', note: '📝',
};

export interface Activity {
  id: string;
  kind: ActivityKind;
  occurred_at: string; // ISO
  body: string;
  outcome: string | null;
  contact_name: string | null;
}

export interface Task {
  id: string;
  title: string;
  due_on: string | null; // YYYY-MM-DD
  due_time: string | null; // HH:MM
  done_at: string | null; // ISO
}

const TZ = 'America/Chicago';

/** "Fri, Dec 11, 2026 · 12:14 PM" in Central, the site's clock. */
export function whenLabel(iso: string): string {
  const d = new Date(iso);
  const day = d.toLocaleDateString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  return `${day} · ${time}`;
}

/** Central wall-clock date and time for a form's default ("2026-12-11", "12:14"). */
export function centralParts(d = new Date()): { date: string; time: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** "Due Fri, Dec 18" / "Due Fri, Dec 18 · 2:00 PM", and whether it is late. */
export function dueLabel(t: Pick<Task, 'due_on' | 'due_time'>, today = centralParts().date): { text: string; late: boolean; today: boolean } {
  if (!t.due_on) return { text: 'No date', late: false, today: false };
  const d = new Date(`${t.due_on}T12:00:00Z`);
  let text = d.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
  if (t.due_time) {
    const [h, m] = t.due_time.split(':').map(Number);
    text += ` · ${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  }
  return { text, late: t.due_on < today, today: t.due_on === today };
}

const compact = (s: string) => s.replace(/[-:]/g, '');
function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * A Google Calendar "add event" link for a next action: all-day when it
 * has no time, otherwise 30 minutes at that Central time.
 */
export function taskCalendarLink(t: Pick<Task, 'title' | 'due_on' | 'due_time'>, organizer: string, profileUrl: string, phone?: string | null): string | null {
  if (!t.due_on || !/^\d{4}-\d{2}-\d{2}$/.test(t.due_on)) return null;
  let dates: string;
  if (t.due_time && /^\d{2}:\d{2}/.test(t.due_time)) {
    const [h, m] = t.due_time.split(':').map(Number);
    const endMin = h * 60 + m + 30;
    const end = `${String(Math.floor(endMin / 60) % 24).padStart(2, '0')}${String(endMin % 60).padStart(2, '0')}00`;
    dates = `${compact(t.due_on)}T${compact(t.due_time.slice(0, 5))}00/${compact(t.due_on)}T${end}`;
  } else {
    dates = `${compact(t.due_on)}/${compact(addDays(t.due_on, 1))}`;
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${organizer} — ${t.title}`,
    dates,
    details: [`Next action: ${t.title}`, phone ? `Phone: ${phone}` : null, `Organizer in COMPETE: ${profileUrl}`]
      .filter(Boolean).join('\n'),
  });
  if (t.due_time) params.set('ctz', TZ);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * What Claude is asked when staff press "Draft summary". Only the record is
 * given, and it is told to say so when the notes don't show something --
 * a summary that guesses at interest is worse than none.
 */
export function summaryPrompt(input: {
  organizer: string;
  stage: string;
  confidence: string | null;
  background: string | null;
  activities: Activity[];
  openTasks: Task[];
}): string {
  const lines = [...input.activities]
    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
    .map((a) => `- ${whenLabel(a.occurred_at)} · ${ACTIVITY_LABEL[a.kind]}${a.contact_name ? ` with ${a.contact_name}` : ''}${a.outcome ? ` · ${a.outcome}` : ''}\n  ${a.body.replace(/\s+/g, ' ')}`);
  return [
    `You are helping the founder of COMPETE, a free website where adult volleyball players discover tournaments and leagues, keep track of a relationship with one event organizer.`,
    `Organizer: ${input.organizer}`,
    `Pipeline stage: ${input.stage}${input.confidence ? ` · confidence ${input.confidence} of 5` : ''}`,
    input.background ? `Background notes:\n${input.background}` : null,
    `Touch points, oldest first:\n${lines.length ? lines.join('\n') : '(none logged yet)'}`,
    input.openTasks.length ? `Open next actions:\n${input.openTasks.map((t) => `- ${t.title}${t.due_on ? ` (due ${dueLabel(t).text})` : ''}`).join('\n')}` : null,
    `Write a short summary (at most 120 words) in plain sentences, under these four headings, each on its own line followed by one or two sentences:
Where we stand:
Interest in listing events on COMPETE:
Interest in partnering:
Next step:
Use only what the notes say. When they don't show something, write "Not discussed yet." Name people as the notes do. No markdown symbols, no bullet points.`,
  ].filter(Boolean).join('\n\n');
}
