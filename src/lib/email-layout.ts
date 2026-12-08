/**
 * The one look every player-facing COMPETE email shares (Tom, 7 Dec 2026:
 * "that email confirmation is ugly and boring").
 *
 * Why it is built like this -- email is not the web:
 *  - **Tables and inline styles**, because Gmail and Outlook drop most
 *    <style> rules and ignore modern layout.
 *  - **The logo is a picture** (/brand/email-logo.png). Web fonts and
 *    text-shadow don't survive most mail apps, so Titan One can't be text.
 *  - **Body text uses fonts already on the reader's phone** (Helvetica,
 *    Arial). Nunito and Fredoka would only show in Apple Mail, and loading
 *    them would tell a font server who opened the email.
 *  - **A plain-text copy goes with every email.** Some readers and spam
 *    filters prefer it, and it is what shows if images are off.
 *  - **The link is also written out** under the button, for mail apps that
 *    block buttons and for anyone who wants to see where it goes.
 *
 * Pure: no I/O, so it is unit-tested (tests/email-layout.test.ts).
 */

export interface EmailContent {
  /** The grey line many inboxes show after the subject. */
  preview: string;
  heading: string;
  /** Plain sentences. Escaped here; never pass HTML in. */
  paragraphs: string[];
  button?: { label: string; url: string };
  /** Paragraphs after the button, e.g. how long a link lasts. */
  after?: string[];
  /** Signed off by a person, e.g. "Tom, COMPETE". */
  signOff?: string;
  /** Why they got this email. Shown small at the bottom. */
  reason: string;
}

const C = {
  page: '#0b0711',
  card: '#15101f',
  line: '#2e2640',
  ink: '#f7f2ea',
  body: '#d9d1e3',
  muted: '#b9aec6',
  faint: '#8a7f99',
  beach: '#ff7a1a',
  indoor: '#22c8ff',
};

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com').replace(/\/$/, '');
}

export function renderEmail(c: EmailContent): { html: string; text: string } {
  const site = siteUrl();
  const p = (s: string) =>
    `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.body};">${escapeHtml(s)}</p>`;

  const button = c.button
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;">
        <tr><td align="center" bgcolor="${C.beach}" style="border-radius:999px;">
          <a href="${escapeHtml(c.button.url)}" target="_blank"
             style="display:inline-block;padding:14px 30px;font-family:${SANS};font-size:15px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${C.page};text-decoration:none;border-radius:999px;">
            ${escapeHtml(c.button.label)}
          </a>
        </td></tr>
      </table>
      <p style="margin:0 0 20px;font-family:${SANS};font-size:13px;line-height:1.5;color:${C.faint};">
        Button not working? Paste this into your browser:<br>
        <a href="${escapeHtml(c.button.url)}" style="color:${C.indoor};word-break:break-all;">${escapeHtml(c.button.url)}</a>
      </p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>${escapeHtml(c.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(c.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
      <tr><td align="left" style="padding:0 8px 20px;">
        <a href="${site}" target="_blank" style="text-decoration:none;">
          <img src="${site}/brand/email-logo.png" width="240" height="60" alt="COMPETE"
               style="display:block;border:0;width:240px;height:60px;font-family:${SANS};font-size:28px;font-weight:900;color:${C.ink};">
        </a>
      </td></tr>
      <tr><td bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:16px;padding:32px 28px;">
        <h1 style="margin:0 0 18px;font-family:${SANS};font-size:24px;line-height:1.25;font-weight:800;color:${C.ink};">${escapeHtml(c.heading)}</h1>
        ${c.paragraphs.map(p).join('\n        ')}
        ${button}
        ${(c.after ?? []).map(p).join('\n        ')}
        ${c.signOff ? `<p style="margin:8px 0 0;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.muted};">${escapeHtml(c.signOff)}</p>` : ''}
      </td></tr>
      <tr><td style="padding:20px 8px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.faint};">
        ${escapeHtml(c.reason)}<br>
        COMPETE · Adult recreational sports, one place to find them ·
        <a href="${site}" style="color:${C.faint};">joincompete.com</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    c.heading,
    '',
    ...c.paragraphs.flatMap((s) => [s, '']),
    ...(c.button ? [`${c.button.label}: ${c.button.url}`, ''] : []),
    ...(c.after ?? []).flatMap((s) => [s, '']),
    ...(c.signOff ? [c.signOff, ''] : []),
    '--',
    c.reason,
    `COMPETE · ${site.replace(/^https?:\/\//, '')}`,
    '',
  ].join('\n');

  return { html, text };
}
