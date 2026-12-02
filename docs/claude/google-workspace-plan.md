# Google Workspace integration — the plan

Written 9 Nov 2026, after Tom asked for Calendar and Gmail in the CRM.
Setup questions answered by Tom the same day — see §7.
**Deliberately scheduled for the coming months, not this week.** The
reasoning for that is in §6, and it is the most important part of this
document.

---

## 1 · What Tom actually asked for

> "This CRM will need the ability to integrate with my Google Workspace,
> specifically my Google Calendar and email to track email communication
> with organizers and follow through on follow ups and meetings."

Two separate jobs, with very different costs:

| | What it does | Effort |
|---|---|---|
| **Calendar** | A next-action date becomes a real calendar event. Meetings booked with organizers show on the organizer's record. | ~3 h |
| **Gmail** | Email to and from an organizer is logged automatically against their record, so the call history fills itself. | ~4–5 h |
| **OAuth plumbing** | Sign in once with Google, store and refresh the token securely. Prerequisite for both. | ~2–3 h |

Eight to eleven hours of building, plus Tom's setup time in Google Cloud.

---

## 2 · A distinction worth being clear about

Claude can already read Tom's Google Drive in a chat session. **That has
nothing to do with this.** That is Claude's access, in a conversation.

This is the COMPETE application holding its own credentials and talking
to Google on its own, while Tom is not in a chat. Separate Google Cloud
project, separate consent screen, separate tokens stored in COMPETE's
own database. Nothing built here comes free from the chat connector.

---

## 3 · The setup — and the money this saves

Gmail read access (`gmail.readonly`) is what Google calls a **restricted
scope**. For a publicly distributed app, restricted scopes trigger a
third-party security assessment — CASA — which costs real money every
year and takes weeks.

**That does not apply here, and Tom confirmed why on 9 Nov.** COMPETE's
Workspace is a Business account on the custom domain **joincompete.com**
(`tommy@joincompete.com`). A Google Cloud app on a custom-domain
Workspace can be registered with user type **Internal**, meaning only
accounts in that domain can ever use it. Internal apps skip the
verification process and the security assessment entirely.

Internal also avoids a second trap: apps left in **Testing** status
issue refresh tokens that expire after seven days, which would mean
re-authenticating every week forever. Internal does not have that limit.

> ⚠️ **Still verify before building.** This is written from knowledge
> current to roughly mid-2026 and Google changes these policies. The
> first task of the build session is to confirm on Google's own
> documentation that Internal user type still skips verification and
> still avoids the seven-day refresh token expiry. If either has
> changed, the Gmail half needs rethinking before a line of code is
> written.

Scopes needed:

- `https://www.googleapis.com/auth/calendar.events` — create and read
  events. Sensitive, not restricted.
- `https://www.googleapis.com/auth/gmail.readonly` — read only. COMPETE
  never needs to send as Tom, and asking for send access would widen the
  blast radius for no gain.

---

## 4 · The hard part is not the API

Calendar is mechanical. Gmail is not, and the difficulty is matching.

An email arrives. Which organizer is it about? The obvious answer —
match the sender's address against the contacts on file — fails often:

- An organization has several people, and the one who emails is rarely
  the one in the CRM.
- People email from a personal address and sign as the organization.
- A shared inbox (`info@`, `volleyball@`) belongs to the org, not a person.
- Generic domains. Two different organizers at gmail.com share nothing.

**The rule this should follow:** match confidently or not at all. A
confident match is an exact address on a contact record, or a domain
that matches the organization's website domain and is not a public mail
provider. Everything else goes to an "unmatched" queue Tom assigns by
hand in one click, and each assignment teaches the matcher that address.

Attaching a stranger's email to an organizer's record is worse than
attaching nothing. The whole point of this CRM is that what it says is
true.

---

## 5 · Phases

**Phase 1 — OAuth foundation (2–3 h).** Google Cloud project, Internal
consent screen, connect/disconnect in the admin. Tokens encrypted at
rest, never in `NEXT_PUBLIC_` anything. Built per-user from the start —
see §7.4. Nothing user-visible yet beyond "Google: connected."

**Phase 2 — Calendar out (3 h).** Saving a next-action date creates a
calendar event; changing the date moves it; clearing it deletes it. The
organizer's name and a link back to their COMPETE profile go in the
event. **Which calendar it writes to is a stored setting, not a
hardcoded "primary"** — see §7.2. This is the half that serves "follow
through on follow-ups."

**Phase 3 — Gmail in (4–5 h).** Poll for recent mail, match by §4's
rule, write confident matches into the existing interaction log so they
appear in the same history as calls. An unmatched queue for the rest.
**Last 30 days only on first connect** — §7.3.

**Phase 4 — Calendar in, if wanted (2 h).** Meetings on Tom's calendar
whose attendees match an organizer get logged too.

Phases 1 and 2 are worth doing on their own. Phase 3 only makes sense
once there is real email traffic with organizers to match against.

---

## 6 · Why not now

Three reasons, in order of weight.

**1. It is internal tooling, and the internal tooling is already good.**
After 9 Nov, COMPETE has one organizer table, a working CRM, a vision
model that reads flyers, Google Places venue accuracy, and a profile
screen built for calling. What it does not have is a player-facing
product. **A player still cannot see a league on the site.** Thirteen
2027 events are unentered. That is the side a partner looks at when Tom
says "your schedule is already on it."

**2. Phase 3 should be designed against real data.** The matching rules
in §4 are a considered guess. Built now, they get tuned against
imaginary email. Built after a month of actual outreach, they get tuned
against the real mess — which shared inboxes, which personal addresses,
which domains.

**3. There is a 20-minute version of most of the calendar value.** An
"Add to Google Calendar" link generated from the next-action date. No
OAuth, no Google Cloud project, no tokens. One-way and manual, but it
covers "don't let me forget the follow-up," which is the actual fear.
Scheduled for Wed 11 Nov; see `claude/work-split.md`.

---

## 7 · Decisions — answered 9 Nov

### 7.1 · Custom domain — ✅ confirmed
Business Workspace on **joincompete.com**, `tommy@joincompete.com`.
Internal user type is available. This is what makes §3 work and is the
single biggest cost saving in this document.

### 7.2 · Which calendar — several, so make it a setting
Tom: *"Likely two or three calendars within the Google Workspace,
starting with tommy@joincompete.com then hello@joincompete.com and so
on."*

**Build consequence:** never write to `primary`. Each connection stores
a target calendar id, and the admin shows a picker listing the calendars
that account can write to. That is a small amount of extra work in Phase
2 and avoids a rebuild.

> ⚠️ **Check before planning around it: is `hello@joincompete.com` a
> real Workspace user, or an alias on Tom's account?** An alias has no
> calendar or mailbox of its own, so "the hello@ calendar" would not
> exist. The usual better pattern is **secondary calendars owned by
> `tommy@` and shared with whoever needs them** — no second seat to pay
> for, and they survive a person leaving. Worth settling in Google admin
> before Phase 2 rather than during it.

### 7.3 · Gmail history on first connect — 30 days
Tom: *"30 days will be sufficient initially and you can ask this again
when we start this project."* Revisit at the start of Phase 3. Going
further back is a bigger import and a bigger privacy surface, and is
easier to decide once the matcher has been seen working.

### 7.4 · Multiple people later — per-user tokens from day one
Tom asked for a recommendation. This is it.

**Do now, in Phase 1:** store credentials in a table keyed by the staff
user — one row per person — holding which Google account it is, the
encrypted refresh token, the scopes granted and the target calendar id.
Record on anything COMPETE creates in Google *which connection created
it*.

**The trap to avoid** is a single global "the Google token" row. It is
the obvious shortcut for a company of one, and unpicking it later means
a migration plus rewriting every call site. Doing it per-user costs
roughly twenty extra minutes now.

**Do not build domain-wide delegation yet.** That is the enterprise
pattern where a service account acts as the organization rather than as
a person, with no per-user tokens at all. It is the right end state if
COMPETE ever needs to read several people's mail — and it is real
complexity for a team of one. If staff never arrive, it is wasted work.

**The signal to switch:** the first time a second person needs to see or
create a follow-up. At that point, move the writes to a shared COMPETE
calendar so follow-ups do not vanish when someone leaves — a Google
admin change plus a config field, not a rebuild. Only consider a service
account when the requirement is reading *other people's* mailboxes,
which is a bigger privacy decision that deserves its own conversation.

---

## 8 · What would make this urgent sooner

If outreach volume gets to the point where Tom is losing track of who he
emailed — more than a handful of live conversations at once — Phase 3
stops being a nicety. Watch the "In play" count on `/admin/organizers`.
Below about fifteen, memory and the manual call log are genuinely
sufficient. Above it, they are not.
