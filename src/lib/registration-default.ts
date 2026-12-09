/**
 * The registration deadline to assume when an organizer publishes none
 * (Tom, 8 Dec 2026): for an event on a Saturday or Sunday, the Thursday
 * before. Organizers usually take late sign-ups to fill spots, so this is
 * a safe "register by", not the moment the door shuts.
 *
 * Null for a weekday start: there is no rule for those, so nothing is
 * filled in. Pure, so it is unit-tested (tests/registration-default.test.ts).
 */
export function thursdayBefore(startsOn: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return null;
  // Noon UTC: no time zone can push the date into the day before or after.
  const d = new Date(`${startsOn}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  const day = d.getUTCDay(); // 0 Sunday, 6 Saturday
  const back = day === 6 ? 2 : day === 0 ? 3 : null;
  if (back === null) return null;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}
