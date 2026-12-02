# COMPETE Phase 2 — accounts and profiles: build status

Last updated: 26 September 2026

Companion to `claude/phase-1-build-status.md`. Phase 1 is unchanged and
still passing.

## What exists

Accounts, player and organizer profiles, saved/upcoming/past event lists, a
published privacy policy and terms, and TCPA-compliant capture of SMS
consent. Built against a real PostgreSQL database with the 156-row Airtable
export loaded.

36 end-to-end tests and 13 parser unit tests, all passing.

Delivered as `compete-sports.zip` in the conversation of 26 Sept 2026.

## Decisions Tom made, and what was built from them

| Decision | Built |
|---|---|
| Accounts 13+ | Explicit confirmation at sign-up; under-13 refused |
| No dates of birth | Self-declared age bracket only — Under 18 / 18–24 / 25–34 / 35–44 / 45–54 / 55+ |
| Minors may hold accounts | Yes, and they can never have a phone number or receive a text — enforced by database CHECK constraints, not policy |
| Gender optional | Male / female / prefer not to say |
| Phone optional but recommended | Adults only, with both consent boxes unticked by default |
| SMS alerts for matching new tournaments | Consent captured now; nothing sends yet |
| STOP and SNOOZE | STOP/HELP/START are carrier-mandated; SNOOZE is COMPETE's own, 2 weeks to 6 months |
| One login, two hats | Athlete and Organizer are flags on one account, toggled by a tab |
| Organizer name can be a person's name | Placeholder says so — "John Doe Tournaments" |
| Privacy/terms: option 3 | Drafted and published at `/privacy` and `/terms`, awaiting lawyer review |
| History and upcoming lists | Saved / Coming up / History, with events moving to History on their own the day after they end |
| `plan` column, no gating | Present and unused, ready for the future paywall |

**Events stay adult-only.** That was kept separate from who may hold an
account, and the CHECK constraint from Phase 1 is untouched. The site now
says plainly that whether an under-18 player may enter any given event is
the organizer's decision, not COMPETE's.

## TCPA, in one paragraph

Marketing texts without prior express written consent carry $500 per message
($1,500 if wilful) and a private right of action. Consent cannot be added
retroactively, so a number collected without a record can never be marketed
to. Every consent decision now stores the exact disclosure text shown, its
version, the timestamp, the IP and the user agent; the table is append-only,
so revoking writes a row rather than deleting one. Changing a phone number
starts permission again from nothing.

## Security review

The auth, profile and consent code was reviewed by a separate pass that had
not written it. It found six real holes — Google account pre-hijacking,
organizer identity theft by typing a public email, a minor's consent record
surviving the no-texting-minors rule, consent carrying over to a new phone
number, a password reset that left old sessions alive, and an open redirect
on sign-in. All fixed, each with a regression test. Details in
`docs/phase-2-accounts.md` §8.

## What Tom needs to do

1. **Have a lawyer read `/privacy` and `/terms`**, and replace the LLC's
   registered name and governing state in `src/lib/legal.ts`. The two things
   a template would not have handled are the SMS consent language and the
   under-18 position — exactly the two worth paying for.
2. **Create `hello@joincompete.com`.** The site points at it throughout.
3. **Google Cloud project** for Google sign-in (DEPLOY.md step 7a). It needs
   a published privacy policy URL, which now exists.
4. **Resend account** for password-reset emails (DEPLOY.md step 7b).
5. **Run `supabase/003_accounts.sql`** on the live database, after 001 and
   002.

Items 3, 4 and 5 are the only ones that block anything; 1 and 2 are launch
gates rather than build gates.

## Still outstanding from Phase 1

2027 season data. Only 23 of 118 approved events are still in the future,
which remains the biggest obstacle to a launch worth promoting.
