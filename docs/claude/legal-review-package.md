# COMPETE — privacy policy and terms of use, for legal review

Prepared 12 October 2026 for COMPETE SPORTS LLC.

Both documents are live at joincompete.com/privacy and /terms. Neither has
been reviewed by a lawyer. They were drafted to match what the software
actually does rather than from a template, which is their main strength and
is also why a review should start with the factual claims rather than the
boilerplate.

**This review was prepared by an AI assistant, not a lawyer, and is not
legal advice.** It is intended to save reviewing time by flagging where the
documents and the software may diverge, and where standard clauses are
absent.

---

## Part 1 — Context the reviewer will need

**The entity.** COMPETE SPORTS LLC, a Missouri limited liability company.
Missouri law is specified as governing. Sole operator: Tom Heimrich.

**What the business does.** COMPETE is a discovery platform for adult
recreational sports — currently volleyball, with pickleball planned. It
aggregates listings for tournaments, leagues and open play so players can
find events near them. It is live but has not been publicly promoted.

**What it does not do, and this is the load-bearing fact:** COMPETE does not
take registrations, does not process payments, does not run, staff,
officiate, insure or supervise any event, and is not a party to any
agreement between a player and an organizer. It links out to whatever
registration system the organizer already uses. No money changes hands on
the platform at all, in either direction.

**Revenue, current and planned.** Nothing is charged today. The intended
model is annual listing fees paid by event organizers ($10–$20 tiers).
Players are never charged. Registration processing and transaction fees are
contemplated for a later phase and would materially change the risk profile
— the reviewer may want to flag which clauses would need revisiting then.

**Who holds accounts.** Players, aged 13 and over. Account holders may
record a ZIP code, travel radius, age range, gender, mobile number, and the
sports, surfaces, formats and skill divisions they play. All optional.
Organizers will eventually hold accounts to submit listings; that feature is
built but not yet enabled.

**Data footprint.** Approximately 555 events, 310 organizations, 165 venues.
Fewer than ten user accounts, all test accounts. The platform has not
launched to the public, so there is no real user data at risk today — which
makes this the right moment to correct anything.

**Relevant technical facts the documents rely on:**

- Passwords are stored as scrypt one-way hashes.
- Sessions are opaque tokens; the stored value is a SHA-256 hash and
  sessions are individually revocable.
- Date of birth is never collected. Age is stored as a bracket only.
- A database constraint — not merely a policy — prevents any profile marked
  under 18 from holding a phone number, and removing a number revokes every
  live SMS consent.
- SMS consent is recorded in an append-only table with the verbatim
  disclosure text shown, timestamp and IP. A database trigger refuses
  deletes and refuses edits other than writing a delivery receipt.
- Age-bracket changes are logged append-only and reviewed in a staff queue.
- Row Level Security is enabled with no policies (default deny) on every
  table holding personal data.
- Geocoding is performed from a US postal table bundled into the
  application. No external geocoding service is called, and no user location
  data leaves the platform.
- Google Places is used server-side only, to look up publicly listed
  business contact details for organizer outreach. It never receives user
  data.

---

## Part 2 — Review notes

### A. Statements in the published text that appear to be factually wrong

These matter more than missing boilerplate, because an inaccurate privacy
disclosure is itself a problem.

**A1. "Two cookies and no more" is incorrect.** Privacy §9 states COMPETE
sets exactly two cookies. The application sets four:

| Cookie | Purpose | Disclosed? |
|---|---|---|
| `compete_session` | Keeps a signed-in user signed in | Yes |
| `compete_home_zip` | Remembers the last ZIP searched | Yes |
| `compete_oauth_state` | CSRF protection during Google sign-in | **No** |
| `compete_admin` | Staff administration session | **No** |

The two undisclosed cookies are both strictly functional and neither is used
for advertising, so the substance of the disclosure holds. But the sentence
as written is a false statement of fact in a privacy policy. Recommend
rewriting to describe categories rather than asserting a count.

**A2. The service-provider list over-discloses.** Privacy §6 lists "our
mapping and geocoding provider" among parties who receive data on COMPETE's
behalf. There is no such provider for user data — geocoding runs from a
bundled postal table and makes no network call. The Google Places
relationship exists but concerns business listings for outreach, not user
information. As written the policy asserts a data-sharing relationship that
does not exist.

### B. Clauses that appear to be absent

**B1. DMCA safe harbour.** Terms §5 contemplates organizers submitting
flyer artwork and photographs, and warns them not to send material they do
not own. There is no takedown procedure and no designated agent registered
with the US Copyright Office. Safe harbour under 17 U.S.C. §512 is not
available without a registered agent. Given the platform hosts third-party
submissions, this looks like the most significant gap.

**B2. Contract capacity of minors.** Terms §1 permits accounts from age 13.
Minors generally cannot form binding contracts, and there is no
parent/guardian consent mechanism or acknowledgement. The 13+ floor was
chosen to stay outside COPPA, which it does; the capacity question is
separate and unaddressed. The reviewer may also wish to consider whether a
16+ or 18+ floor would better fit a platform whose listings are all adult
events.

**B3. Dispute resolution.** No arbitration clause and no class-action
waiver. Disputes are directed to Missouri state or federal courts. This is a
commercial decision rather than an omission, but it should be a deliberate
one.

**B4. Standard clauses.** No severability, entire-agreement, assignment,
force-majeure, or survival provisions.

**B5. Server log retention.** Privacy §1 discloses that the hosting provider
keeps server logs including IP addresses, with no retention period stated.
Section 7 gives periods for everything else.

**B6. State privacy law mechanics.** Privacy §8 grants access, correction,
deletion, restriction and non-discrimination rights to all users regardless
of residence, which is more generous than required. Missing are the
procedural pieces those statutes specify: how identity is verified before a
request is honoured, whether authorised agents may submit requests, and an
appeal route for a refused request. There is also no separately formatted
"Notice at Collection" of the kind the CPRA contemplates, though the
substance appears in §1.

**B7. Users outside the United States.** The service is US-only in practice
but reachable globally. Neither document states a territorial scope or
addresses international transfers.

**B8. SMS programme terms placement.** The full SMS disclosure — consent,
STOP/HELP keywords, message frequency, carrier charges, no third-party
sharing of mobile data — appears in the privacy policy only. Carriers and
messaging aggregators commonly expect these discoverable from the terms of
service as well, and may require it at campaign registration.

### C. Points worth preserving

Flagged so a reviewer working from a template does not remove them.

- **Terms §4** disclaims any role in operating events, in specific terms,
  and states plainly that an event appearing on COMPETE is not permission to
  enter it. This is the clause the business most depends on.
- **Privacy §2** commits to never collecting date of birth, home address,
  payment details, government ID or health information. These are
  commitments the software currently honours.
- **Privacy §5** describes the consent record — exact wording shown, time,
  IP — which is unusually specific and is backed by an append-only table.
- The under-18 phone prohibition is enforced by a database constraint, so
  the policy statement is verifiable rather than aspirational.

### D. Questions for the reviewer

1. Does the no-payments, no-registrations posture meaningfully reduce
   exposure, and which clauses would need revisiting if COMPETE later
   processes entries and fees?
2. Is the liability cap — greater of fees paid or $100 — defensible for a
   service that is free, where "fees paid" is zero for every user?
3. Is Missouri the right governing law and venue for a platform whose users
   are nationwide?
4. COMPETE holds roughly 541 email addresses collected through a player
   survey, and intends outreach to them. CAN-SPAM is an opt-out regime, so
   this is likely lawful, but the privacy policy addresses account holders
   and is silent on people who only ever responded to a survey. Does that
   need covering?
5. Is anything required before organizers begin submitting their own
   listings, beyond the DMCA agent at B1?

### E. Added 7 December 2026 — what outlives a deleted account

Organizer pages went live on 7 December: an organizer can ask to manage
their organization's page, COMPETE calls them, and a one-time code
unlocks it. That added records that deliberately outlive the account,
and the privacy policy does not yet say so. §7 currently reads: *"When
you delete it, we remove your profile, your preferences and your event
lists. Two things outlive the account."* — consent records and aggregate
counts.

**What the software now keeps after an account is deleted or closed:**

1. **Claim records.** The name, role, email and mobile number a person
   typed when asking to manage an organization's page, the decision and
   its date. Kept with the organization as its history of who ran the
   page. The link to the account is cleared.
2. **Organization contacts.** When a claim is approved, the person is
   added to that organization's private contact list (never shown
   publicly). It belongs to the organization's record, not the account.
3. **A staff note of the deletion itself**, including the email address
   the account used, so COMPETE can show it honoured the request.
4. **Accounts with text-consent or age records** are no longer kept
   whole. The profile, saved events, preferences and sign-in are erased,
   live text consent is ended on the record, and the email address is
   released so the person can sign up again. What remains is an account
   number marked "Closed account" holding the consent and age-change
   records (phone number, wording shown, time, IP address).

**Drafted replacement for §7 — for the reviewer, not yet published:**

> Your account data stays until you delete your account. When you delete
> it, we remove your profile, your preferences, your event lists and your
> sign-in, and your email address is free to use again.
>
> A few things outlive the account. Records of text-message consent are
> kept for four years after your last message, because that is what
> demonstrates we had permission to contact you. If you asked to manage an
> organization's page on COMPETE, the details you gave with that request —
> your name, your role with the organization, and the email and phone
> number you gave for it — stay with that organization's record, along
> with whether the request was approved, because they show who has run the
> page. They are never shown publicly. We also keep a short internal note
> that the account was deleted, and when, so we can show the request was
> honoured. Aggregate, de-identified counts — how many events are listed
> in a state, how many accounts a sport has — are kept indefinitely and
> cannot be traced back to you.

**Questions for the reviewer:**

- Is keeping claim details after deletion justified as the
  organization's business record (who acted for it), and does it need a
  retention limit, as the consent records have?
- Is the staff deletion note, with the email address, acceptable, or
  should it keep only a one-way hash of the address?
- Does the organizer-page claim form need its own short notice at the
  point of collection ("we keep these details with the organization's
  record")?

---

## Part 3 — Current text

Reproduced in full so the documents can be read without visiting the site.
Both carry an effective date of **September 26, 2026**.

---

### PRIVACY POLICY

**What we collect, and what we don't**

COMPETE SPORTS LLC runs COMPETE at joincompete.com. This policy describes
what we collect, why we collect it, who sees it, and how to get it back or
get rid of it.

The short version: almost everything is optional, we do not ask for your
date of birth, we do not sell your phone number, and you can delete your
account whenever you like.

**1. What we collect**

To create an account we need your name, your email address and a password,
which is stored only as a one-way hash — we cannot read it, and neither can
anyone who obtains our database. If you sign in with Google, we receive your
Google account identifier, email address and name instead of a password.

You choose whether to give us your home ZIP code, how far you are willing to
travel, an age range, a gender, a mobile phone number, and the sports,
surfaces, formats and divisions you play. Every one of these is optional and
the site works without them. The ZIP code is the only one that changes what
you see: it is how we show events near you.

As you use the site we record the events you save, mark yourself registered
for, or mark as attended, so those lists are there when you return. Our
hosting provider keeps standard server logs, including IP addresses, for
security and troubleshooting.

If you list events as an organizer, we collect your organization name,
contact email, contact phone, website and a description. This information is
public by design — it is how players reach you.

**2. What we never collect**

We do not ask for or store your date of birth. Age is recorded as a range
and nothing finer, which means there is no birth date here to lose.

We do not collect your home address, your payment card details, a government
identification number, or health information.

We do not run advertising trackers, we do not sell personal information, and
we do not share your phone number with anyone for their own marketing.

**3. Age — 13 and up**

COMPETE accounts are for people aged 13 and over. We do not knowingly
collect personal information from children under 13. If we learn that we
have, we delete the account and its data.

If you tell us you are under 18, we will not store a phone number on your
account and we will not send you text messages. That is enforced by the
software, not just by policy.

COMPETE lists adult recreational events. Whether a player under 18 may enter
a particular event is decided by that event's organizer, not by us. If you
are a parent or guardian and want your child's account and data deleted,
email hello@joincompete.com and we will do it.

**4. Why we use it**

To show you events near you and in the sports you play; to keep your saved,
upcoming and past event lists; to send you the messages you asked for; to
answer you when you contact us; to keep the site working and to stop abuse;
and to understand, in aggregate, which sports and regions to build out next.

We do not make decisions about you automatically in any way that has a legal
effect.

**5. Text messages**

A phone number is optional. If you give us one, you choose separately
whether to receive (a) messages about events you have saved or registered
for, and (b) alerts when a new event matches your saved filters. Neither is
a condition of having an account or using any part of the site.

When you agree, we record the exact wording you were shown, the date and
time, and your IP address. That record exists so we can prove what you
agreed to — including to you, if you ever ask.

Reply STOP to any message to stop all of them, SNOOZE to pause them for a
while, or HELP for help. You can also change either setting on your profile
at any time. Message and data rates may apply, and message frequency varies.

We share your number with the messaging provider that delivers the texts,
and with nobody else. Mobile information will not be shared with third
parties for their own marketing purposes.

**6. Who else sees it**

Service providers that run parts of the site on our behalf: our hosting and
database providers, our mapping and geocoding provider, our email sender,
and our text-message provider. They may only use what we send them to
provide that service to us.

Event organizers do not receive your personal information from us. When you
register for an event you do that on the organizer's own site, under their
privacy policy — COMPETE sends you there and does not take your entry.

Nobody else, except where the law requires it, where we need to protect
someone's safety or our rights, or if the business is sold — in which case
this policy continues to apply to information collected before the sale
until you are told otherwise.

**7. How long we keep it**

Your account data stays until you delete your account. When you delete it,
we remove your profile, your preferences and your event lists.

Two things outlive the account. Records of text-message consent are kept for
four years after your last message, because that is what demonstrates we had
permission to contact you. Aggregate, de-identified counts — how many events
are listed in a state, how many accounts a sport has — are kept indefinitely
and cannot be traced back to you.

**8. Your choices and rights**

You can see and change everything on your profile at any time, and you can
delete your account from your account page or by emailing
hello@joincompete.com. We will confirm within 30 days.

Depending on where you live, you may also have the right to a copy of your
information, to correct it, to ask us to delete it, to limit how we use it,
and not to be discriminated against for exercising those rights. Residents
of California, Colorado, Connecticut, Virginia and other states with
comprehensive privacy laws have these rights by statute; we extend them to
everyone, because maintaining two standards would be sillier than
maintaining one. Email hello@joincompete.com and say what you want.

We do not sell personal information and we do not share it for
cross-context behavioural advertising, so there is nothing to opt out of on
that front.

**9. Cookies**

COMPETE sets two cookies and no more. One keeps you signed in. The other
remembers the ZIP code you last searched, so the site can show local events
before you have an account. Neither is used for advertising, and we do not
embed third-party tracking scripts.

**10. Security**

Everything travels over HTTPS. Passwords are stored as salted one-way
hashes. Sign-in sessions can be revoked. Personal data sits in a database
with row-level security enabled and no public read access.

No system is perfectly secure, and we will not pretend otherwise. If a
breach affects you, we will tell you.

**11. Changes**

If we change this policy in a way that matters, we will update the effective
date at the top and, for account holders, say so by email or on the site
before it takes effect.

**12. Contact**

Email hello@joincompete.com. A real person reads it.

---

### TERMS OF USE

These terms are the agreement between you and COMPETE SPORTS LLC for your
use of COMPETE at joincompete.com. Using the site means you accept them.

The one thing worth reading twice is section 4: COMPETE tells you where
events are. It does not run them.

**1. Who can use COMPETE**

You must be at least 13 years old to create an account. If you are under 18,
you may hold an account, but we will not store a phone number for you and
will not send you text messages.

You are responsible for what happens under your account, so keep your
password to yourself. Tell us at hello@joincompete.com if you think someone
else has it.

One account per person. Do not create an account for someone else without
their say-so, and do not use a name designed to impersonate another player
or organizer.

**2. What COMPETE is**

COMPETE is a discovery platform for adult recreational sports. It collects
event listings — tournaments, leagues, open play — in one searchable place
so you can find events near you, and it links you to the organizer to enter.

Using the site to browse, search and save events is free. If we introduce
paid features later, anything you already have stays available on the terms
you got it under, and we will tell you clearly before anything costs money.

**3. Event information**

Listings come from organizers, from public event pages and from our own
staff entering what organizers publish. We work to keep them accurate and we
correct mistakes when we find them.

Dates move, venues change and events get cancelled, sometimes hours
beforehand. Always confirm the details with the organizer before you drive
anywhere. Where a listing and the organizer disagree, the organizer is
right.

If you spot something wrong in a listing, email hello@joincompete.com — that
is genuinely useful to us.

**4. COMPETE does not run the events**

Every event on COMPETE is run by an independent organizer. COMPETE SPORTS
LLC does not host, operate, staff, officiate, insure or supervise any event,
does not take entries or payments for them, and is not a party to your
agreement with the organizer.

Eligibility to play is the organizer's decision. Age limits, skill
divisions, waivers, insurance requirements and registration rules are all
set by them, and they vary. This matters most if you are under 18: many
organizers require players to be 18 or over, and an event appearing on
COMPETE is not permission to enter it. Ask the organizer first.

Playing sport carries a risk of injury. That risk is between you and the
organizer, and COMPETE showing you an event does not make us responsible for
what happens at it.

**5. If you list events**

You may only submit events you actually run or are authorised to promote,
and the information you give us must be accurate — dates, location, fees,
format and how to register.

By submitting a listing you give us permission to display, format and
promote it on COMPETE and in our own communications about the site. You keep
ownership of everything you send us. Do not send us anything you do not have
the rights to, including flyer artwork and photographs you did not make or
license.

We may edit listings for clarity and consistency, and we may decline or
remove a listing — including for inaccuracy, for being a youth or age-group
event rather than an adult one, or for any other reason. We will tell you
why if you ask.

**6. Things not to do**

Do not scrape, crawl or bulk-copy the listings; do not resell or
redistribute our database; do not try to break, overload or get around the
security of the site; do not upload anything unlawful, deceptive, hateful or
harassing; and do not use COMPETE to contact players for anything other than
the event they are interested in.

We may suspend or close an account that does any of this.

**7. What belongs to us**

The COMPETE name, look, text and software are ours. You may link to any page
and share listings with other players — that is the point of the site — but
copying the design or the database wholesale is not.

**8. No warranties**

COMPETE is provided as it is. We do not promise the site will always be
available, that every listing is complete or accurate, or that it will suit
your particular purpose. To the extent the law allows, we disclaim implied
warranties of merchantability, fitness for a particular purpose and
non-infringement.

**9. Limits on liability**

To the extent the law allows, COMPETE SPORTS LLC is not liable for indirect,
incidental, special or consequential losses, or for lost profits, lost data,
or injury sustained at an event. Our total liability to you for any claim
relating to COMPETE is limited to the greater of the amount you paid us in
the twelve months before the claim, or one hundred US dollars.

Nothing here limits liability that cannot lawfully be limited.

**10. Indemnity**

If a claim is brought against us because of an event you listed, or because
of something you posted or did on COMPETE, you agree to cover our reasonable
costs of dealing with it.

**11. Ending it**

Close your account whenever you like, from your account page or by emailing
hello@joincompete.com. We may suspend or close an account that breaks these
terms, and we may stop offering the site — with notice if circumstances
allow.

**12. Changes to these terms**

We may update these terms. If a change matters, we will update the effective
date and tell account holders before it takes effect. Continuing to use the
site afterwards means you accept the new version.

**13. Governing law**

These terms are governed by the laws of the State of Missouri, without
regard to its conflict-of-laws rules. Disputes go to the state or federal
courts located in Missouri, and both of us consent to those courts.

**14. Contact**

Email hello@joincompete.com.
