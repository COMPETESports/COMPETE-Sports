/**
 * Organizer notes as a list (Tom, 9 Dec 2026): each statement on its own
 * line, so a block copied from a flyer or a listing reads as points rather
 * than one paragraph.
 *
 * Line breaks the organizer typed are kept. Within a line it splits after a
 * sentence end (. ! ?) followed by a space and a capital, digit, quote or
 * "$" -- but not after a common abbreviation ("St.", "Rd.", "vs.") or a
 * single initial ("J. Smith"), which would cut a statement in half. Bullet
 * marks the source already had ("•", "- ") are dropped; the list adds its own.
 */
const ABBREVIATIONS = new Set([
  'st', 'rd', 'ave', 'blvd', 'dr', 'ln', 'ct', 'hwy', 'mt', 'ft',
  'mr', 'mrs', 'ms', 'jr', 'sr', 'vs', 'no', 'approx', 'etc', 'inc', 'co',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'mon', 'tue', 'tues', 'wed', 'thu', 'thur', 'thurs', 'fri', 'sat', 'sun',
  'a.m', 'p.m', 'u.s', 'e.g', 'i.e',
]);

export function noteLines(text: string | null | undefined): string[] {
  if (!text) return [];
  const out: string[] = [];
  for (const raw of text.split(/\r?\n|\s+[•·]\s+(?=[A-Z0-9$"'(])|^\s*[•]\s*/)) {
    const line = raw.replace(/^\s*(?:[•*\-–]\s+)/, '').trim();
    if (!line) continue;
    let start = 0;
    const re = /[.!?]["')\]]?\s+(?=["'(]?[A-Z0-9$])/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const before = line.slice(start, m.index);
      const word = before.match(/(\S+)$/)?.[1] ?? '';
      if (m[0][0] === '.' && (ABBREVIATIONS.has(word.toLowerCase()) || /^[A-Z]$/.test(word))) continue;
      out.push(line.slice(start, m.index + m[0].trimEnd().length).trim());
      start = m.index + m[0].length;
    }
    const rest = line.slice(start).trim();
    if (rest) out.push(rest);
  }
  return out;
}
