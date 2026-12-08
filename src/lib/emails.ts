import { renderEmail } from './email-layout';

/**
 * Every email a player or organizer receives, in one place, so the wording
 * can be read and changed together (Tom, 7 Dec 2026). Each returns the
 * subject, the designed version and the plain-text copy.
 *
 * Staff alerts (compliance) stay plain text on purpose: they go to Tom,
 * and a bare message is quickest to read.
 */

export interface BuiltEmail {
  subject: string;
  html: string;
  text: string;
}

export function confirmEmail(opts: { link: string; welcome: boolean }): BuiltEmail {
  return {
    subject: 'Confirm your COMPETE email',
    ...renderEmail({
      preview: 'One tap to confirm, then you can reset your password and list events.',
      heading: opts.welcome ? 'Welcome to COMPETE' : 'Confirm your email',
      paragraphs: [
        'Confirm this address and you’re all set. It’s how we send password resets, and it lets you list an event or claim your organization’s page.',
      ],
      button: { label: 'Confirm my email', url: opts.link },
      after: ['The link works for 48 hours.'],
      reason: opts.welcome
        ? 'You’re getting this because this address was used to sign up for COMPETE. If that wasn’t you, ignore it and nothing happens.'
        : 'You asked for a new confirmation link. If that wasn’t you, ignore it and nothing happens.',
    }),
  };
}

/** Staff resend from Admin → Players. */
export function confirmEmailFromStaff(link: string): BuiltEmail {
  return {
    subject: 'Confirm your COMPETE email',
    ...renderEmail({
      preview: 'One tap to confirm your COMPETE email.',
      heading: 'Confirm your email',
      paragraphs: [
        'Confirm this address so we can send you event details and password resets.',
      ],
      button: { label: 'Confirm my email', url: link },
      after: ['The link works for 48 hours.'],
      reason: 'COMPETE staff sent you this link. If you didn’t ask for it, ignore it and nothing happens.',
    }),
  };
}

export function passwordReset(link: string): BuiltEmail {
  return {
    subject: 'Reset your COMPETE password',
    ...renderEmail({
      preview: 'Choose a new password. The link works once and lasts an hour.',
      heading: 'Reset your password',
      paragraphs: ['Someone asked to reset the password for this COMPETE account. If it was you, choose a new one here.'],
      button: { label: 'Choose a new password', url: link },
      after: ['The link works once and expires in an hour.'],
      reason: 'If you didn’t ask for this, nothing has changed. Ignore this email and your password stays the same.',
    }),
  };
}

export function eventLive(opts: { firstName: string | null; eventName: string; link: string }): BuiltEmail {
  return {
    subject: `Your event is live on COMPETE: ${opts.eventName}`,
    ...renderEmail({
      preview: `${opts.eventName} is approved and live.`,
      heading: 'Your event is live',
      paragraphs: [
        opts.firstName ? `Hi ${opts.firstName},` : 'Hi,',
        `Thanks for adding ${opts.eventName}. It’s approved and players can find it now.`,
      ],
      button: { label: 'See your event', url: opts.link },
      after: ['Keep them coming.'],
      signOff: 'Tom, COMPETE',
      reason: 'You’re getting this because you submitted this event on COMPETE.',
    }),
  };
}

export function eventDeclined(opts: {
  firstName: string | null;
  eventName: string;
  note: string;
  submitLink: string;
}): BuiltEmail {
  return {
    subject: `About the event you submitted: ${opts.eventName}`,
    ...renderEmail({
      preview: `We didn’t publish ${opts.eventName} this time.`,
      heading: 'About your event',
      paragraphs: [
        opts.firstName ? `Hi ${opts.firstName},` : 'Hi,',
        `Thanks for submitting ${opts.eventName}. We didn’t publish it this time:`,
        opts.note,
        'If that’s fixable, you’re welcome to submit it again.',
      ],
      button: { label: 'Submit an event', url: opts.submitLink },
      signOff: 'Tom, COMPETE',
      reason: 'You’re getting this because you submitted this event on COMPETE.',
    }),
  };
}
