import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, renderEmail } from '../src/lib/email-layout';
import { confirmEmail } from '../src/lib/emails';

test('anything a person typed is escaped in the designed email', () => {
  const { html } = renderEmail({
    preview: 'p', heading: 'Hi <b>', paragraphs: ['Tom & "Bob" <script>x</script>'],
    reason: 'r',
  });
  assert.ok(!html.includes('<script>x'));
  assert.ok(html.includes('Tom &amp; &quot;Bob&quot; &lt;script&gt;'));
  assert.ok(html.includes('Hi &lt;b&gt;'));
  assert.equal(escapeHtml(`'`), '&#39;');
});

test('the plain-text copy carries the same words and the full link', () => {
  const link = 'https://www.joincompete.com/verify-email?token=abc_123';
  const mail = confirmEmail({ link, welcome: true });
  assert.equal(mail.subject, 'Confirm your COMPETE email');
  assert.ok(mail.text.includes('Welcome to COMPETE'));
  assert.ok(mail.text.includes(link));
  // The link is in the button and written out under it.
  assert.equal(mail.html.split(link).length - 1, 3);
  assert.ok(mail.html.includes('/brand/email-logo.png'));
});
