import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centralParts, dueLabel, summaryPrompt, taskCalendarLink, whenLabel } from '../src/lib/crm-format';

test('touch points show Central date and time', () => {
  // 18:14 UTC on 11 Dec = 12:14 PM Central
  assert.equal(whenLabel('2026-12-11T18:14:00Z'), 'Fri, Dec 11, 2026 · 12:14 PM');
  assert.deepEqual(centralParts(new Date('2026-12-11T05:30:00Z')), { date: '2026-12-10', time: '23:30' });
});

test('due labels flag late and today', () => {
  assert.deepEqual(dueLabel({ due_on: '2026-12-18', due_time: null }, '2026-12-11'), { text: 'Fri, Dec 18', late: false, today: false });
  assert.deepEqual(dueLabel({ due_on: '2026-12-10', due_time: '14:00' }, '2026-12-11'), { text: 'Thu, Dec 10 · 2:00 PM', late: true, today: false });
  assert.equal(dueLabel({ due_on: null, due_time: null }).text, 'No date');
});

test('calendar link: all-day without a time, 30 minutes with one', () => {
  const allDay = new URL(taskCalendarLink({ title: 'Schedule a meeting with Asa', due_on: '2026-12-18', due_time: null }, 'SSOVA', 'https://x/admin/organizers/1')!);
  assert.equal(allDay.searchParams.get('dates'), '20261218/20261219');
  assert.equal(allDay.searchParams.get('text'), 'SSOVA — Schedule a meeting with Asa');
  const timed = new URL(taskCalendarLink({ title: 'Call', due_on: '2026-12-18', due_time: '14:45' }, 'SSOVA', 'u')!);
  assert.equal(timed.searchParams.get('dates'), '20261218T144500/20261218T151500');
  assert.equal(timed.searchParams.get('ctz'), 'America/Chicago');
  assert.equal(taskCalendarLink({ title: 'x', due_on: null, due_time: null }, 'o', 'u'), null);
});

test('summary prompt lists touch points oldest first and forbids guessing', () => {
  const p = summaryPrompt({
    organizer: 'SSOVA', stage: 'Contacted', confidence: null, background: null, openTasks: [],
    activities: [
      { id: '2', kind: 'call', occurred_at: '2026-12-11T18:00:00Z', body: 'Asa likes it', outcome: null, contact_name: 'Asa' },
      { id: '1', kind: 'text', occurred_at: '2026-12-09T18:00:00Z', body: 'Sent the link', outcome: null, contact_name: null },
    ],
  });
  assert.ok(p.indexOf('Sent the link') < p.indexOf('Asa likes it'));
  assert.match(p, /Not discussed yet/);
});
