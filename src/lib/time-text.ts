/**
 * Typed times for the event form (Tom, 1 Dec).
 *
 * The browser's `type="time"` box brought a clock pop-up Tom did not like,
 * and it is slow to fill from a flyer that says "8am check-in". These two
 * functions let a plain text box accept the way people actually write a
 * time, and show it back tidied.
 *
 * The database and the server still deal only in 24-hour "HH:MM". The
 * text box is a display; the value saved is always `parseTimeText`'s
 * output, so nothing downstream changed.
 */

/**
 * "8am", "8 AM", "8:30 pm", "8.30p.m.", "0830", "1930", "noon" → "HH:MM".
 * '' for an empty box. null when it cannot be read as a time.
 *
 * Without am/pm, the number is read on the 24-hour clock: "0830" and "8:30"
 * are morning, "1930" is evening. That is a guess only for "7:00"-style
 * input, and the box shows "7:00 AM" the moment you leave it, so a wrong
 * guess is visible straight away rather than saved silently.
 */
export function parseTimeText(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/[\s.]/g, '');
  if (s === '') return '';
  if (s === 'noon') return '12:00';
  if (s === 'midnight') return '00:00';

  const m = s.match(/^(\d{1,2})(?::?(\d{2}))?(a|am|p|pm)?$/);
  if (!m) return null;

  let hour = Number(m[1]);
  const minute = m[2] === undefined ? 0 : Number(m[2]);
  const suffix = m[3];
  if (minute > 59) return null;

  if (suffix) {
    if (hour < 1 || hour > 12) return null;
    const pm = suffix.startsWith('p');
    if (hour === 12) hour = pm ? 12 : 0;
    else if (pm) hour += 12;
  } else if (hour > 23) {
    return null;
  }

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** "08:30" → "8:30 AM", "19:00" → "7:00 PM", '' → ''. Seconds ignored. */
export function formatTimeText(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})/.exec(hhmm);
  if (!m) return '';
  const h = Number(m[1]);
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}
