import { redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/auth';
import { confirmEmail, eventDeclined, eventLive, passwordReset } from '@/lib/emails';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Email preview', robots: { index: false, follow: false } };

/**
 * Every player-facing email as it will arrive, with sample details
 * (Tom, 7 Dec 2026). Nothing is sent from this page. Change the wording in
 * src/lib/emails.ts and the look in src/lib/email-layout.ts.
 */
export default async function EmailPreviewPage() {
  if (!(await isSignedIn())) redirect('/admin');
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.joincompete.com';
  const sample = `${site}/verify-email?token=SAMPLE-ONLY`;

  const emails = [
    { who: 'New sign-up', mail: confirmEmail({ link: sample, welcome: true }) },
    { who: 'Password reset', mail: passwordReset(`${site}/reset-password?token=SAMPLE-ONLY`) },
    { who: 'Submitted event approved', mail: eventLive({ firstName: 'Skylar', eventName: 'Sleigh, Set, Spike!', link: `${site}/events/sample` }) },
    {
      who: 'Submitted event declined',
      mail: eventDeclined({
        firstName: 'Skylar', eventName: 'Sleigh, Set, Spike!',
        note: 'The date has already passed. If it runs again next year, send the new date.',
        submitLink: `${site}/submit`,
      }),
    },
  ];

  return (
    <div className="wrap py-10">
      <p className="t-kicker text-[color:var(--surf-ink)]">Staff</p>
      <h1 className="t-display mt-2 text-3xl">Emails</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--muted)]">
        What players and organizers receive, with sample details. Nothing is sent from this page.
        The logo only shows once this version is live, because mail apps load it from joincompete.com.
      </p>
      <div className="mt-8 grid gap-10">
        {emails.map(({ who, mail }) => (
          <section key={who}>
            <p className="t-kicker text-[color:var(--muted)]">{who}</p>
            <p className="t-head mt-1">Subject: {mail.subject}</p>
            <iframe
              title={who}
              srcDoc={mail.html}
              sandbox=""
              className="mt-3 h-[640px] w-full max-w-[640px] rounded-xl border-2 border-[color:var(--line)]"
            />
          </section>
        ))}
      </div>
    </div>
  );
}
