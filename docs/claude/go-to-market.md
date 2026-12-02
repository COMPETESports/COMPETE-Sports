# Go to market — channels, sequencing, and what gates what

Status as of 17 October 2026. This doc covers how COMPETE reaches people.
Build status lives in the phase docs; this is the demand side.

---

## The constraint everything else answers to

**18 approved events. The last one is 19 December 2026. Nothing in 2027.**

Spring and summer are when adult volleyball actually happens, and that is
exactly where the database is empty. Every channel decision below is downstream
of this one fact, because:

- A player who visits, searches their city and finds nothing does not come
  back. You get one first impression per person, and spending money or
  goodwill to buy that impression before there is inventory destroys it.
- Organizers are the paying customer, and the pitch to them is "players are
  already looking here." That pitch is only true once events exist.

So the order is: **inventory → audience → spend.** Not the reverse.

---

## Channel 1 — Facebook and Instagram communities (ACTIVE)

A Facebook business profile exists as of mid-October. The plan is to join
volleyball and pickleball groups nationwide and ask who hosts events locally.

**This is the right channel for right now.** It is free, it is where the
fragmentation actually lives, and the people answering are the people whose
events need listing.

### Ask for corrections, not for lists

The instinct is to ask an open question — *"who hosts leagues and tournaments
most frequently in your area?"* That works, but it underperforms badly against
a better version, because people correct far more readily than they generate.

The stronger move uses the asset already built. COMPETE holds 1,310
researched organizations across 47 states. So post the partial list:

> I'm building a free directory of every adult volleyball tournament in
> Michigan. Here's who I've found so far in the Detroit area — [8 names].
> Who am I missing?

That gets replies from people who would have scrolled past an open question.
It also signals the work is already real rather than extractive.

### Rules for this channel

- **Give before asking.** Read the group's rules, post the list as a resource,
  never lead with a link to sign up.
- **Every name goes into the CRM the same day**, with the source recorded.
  A name in a comment thread you meant to come back to is a name lost.
- **Never post organizer contact details**, even ones found publicly. The
  no-public-contact rule is absolute and it applies in groups too.

---

## Channel 2 — Paid Meta advertising

There is a friend at Meta working in digital advertising. That is a real
asset. Spending money is not the way to use it yet.

### Spend waits until spring 2027

1. **No inventory.** Ads buy traffic; traffic to an empty site is worse than
   no traffic, because it burns the first impression permanently.
2. **Wrong audience shape.** Organizers are the customer, and there are
   maybe a few thousand of them nationwide who matter. You reach those by
   name, one at a time — which is what the CRM is for. Consumer interest
   targeting is a blunt instrument for a list that precise.
3. **Nothing to measure against.** With no baseline traffic and no signup
   funnel data, spend produces a number nobody can interpret.

### The Meta Pixel — approved, installing now

Decided 17 October. The pixel goes on ahead of any spend, because it accrues
a retargeting audience for months before the first dollar. An empty pixel on
launch day is six months wasted.

**The privacy policy was rewritten the same day** rather than treated as a
blocker. Three statements had to go: §2 "we do not run advertising trackers",
§8 "we do not share it for cross-context behavioural advertising, so there is
nothing to opt out of", and §9 "we do not embed third-party tracking scripts".
All three now describe the pixel accurately, §8 carries an email opt-out, and
the effective date moved to 17 October. The pre-existing "two cookies and no
more" error (it was always four) got corrected in the same pass.

Full reasoning, and the open questions for the lawyer, in
`legal-review-addendum-meta-pixel.md`.

**Implementation constraints:** the pixel fires only on public event-browsing
pages — never on sign-in, account or profile — and Meta is never sent a name,
email address or phone number.

### Google Tag Manager — deferred, revisit at three tags

Recommended by the Meta contact. It is the standard playbook in that world and
the advice is sound in general. It is wrong for COMPETE today.

GTM is a container: one script on the site, then tags added and removed from a
web dashboard without a developer. The problem it solves is *marketers blocked
on engineering*. COMPETE has one tag and a developer available, so the problem
does not exist yet.

What it would cost now: a second third-party script, more page weight, another
privacy disclosure, and a route for tracking tags to reach the site without
code review — on a site that makes specific legal commitments about tracking.

**Revisit when there are three or more tags**, or when someone non-technical
is running marketing. Migrating a single pixel into GTM later is a small job,
so nothing is lost by waiting. Parked alongside the paid-advertising work:
**spring 2027, after 2027 inventory exists.**

### Free things to do with the Meta contact now

- **Ask him three questions**, not for a campaign: how do local marketplaces
  structure a city-by-city launch? what does realistic cost-per-click look
  like for sports-interest targeting in a single metro? how do Custom
  Audiences get built from an email list? That last one is where the CRM and
  the ad account eventually meet.
- **Keep him warm.** Spring 2027, with real events in the database, is when
  this becomes a conversation about money.

---

## Channel 3 — Direct outreach email

joincompete.com is owned, registered through **Squarespace**. Mailbox setup
began 17 October.

### Order of operations

1. **Mailbox on the domain.** Google Workspace, signed up *through* Squarespace
   so the MX and SPF records are configured automatically — that is the step
   most likely to go wrong by hand.
2. **DKIM and DMARC** added manually as TXT records in the Squarespace DNS
   panel. Neither is set automatically by either route.
3. **Warm the domain.** A brand-new domain that sends 200 cold emails on day
   one gets its reputation wrecked. Ramp: ten to twenty a day for two weeks,
   with real replies, before any volume.
4. **CAN-SPAM compliance** — a physical mailing address and a working
   unsubscribe in every commercial message. The LLC address in
   `src/lib/legal.ts` covers the first.
5. **Then** wire sending into the CRM, which already logs touchpoints.

**Squarespace DNS lives at** account.squarespace.com/domains → click the
domain → **DNS** in the side panel. Changes can take 24–48 hours.

### Honest note on sequencing

At 1,310 prospects the instinct is to automate. But the first thirty emails
should not be automated — they should be written by hand, from a real inbox,
to the St. Louis and regional organizers whose events are wanted most. Those
thirty teach what the message should say. Automating before that just sends a
bad message faster.

The CRM's job today is to say *who to write to* and record *that it happened*.
That part already works.

---

## Legal status

Terms of Use and Privacy Policy were drafted 14 October. The privacy policy
was revised 17 October for the Meta Pixel. **Neither document has been
lawyer-reviewed.** Morgan has — or is about to receive — both
`legal-review-package.md` and `legal-review-addendum-meta-pixel.md`.

Note for Morgan: Part 3 of the review package reproduces the *pre-17-October*
privacy text. The live version differs in §2, §6, §8 and §9.

Public launch waits on that review and on 2027 inventory.

---

## Summary table

| Channel | State | Gated on |
|---|---|---|
| Facebook / IG communities | Active now | Nothing — do it |
| Meta Pixel install | Installing | Nothing; policy rewritten 17 Oct |
| Google Tag Manager | Deferred | Three or more tags; spring 2027 |
| Paid Meta ads | Spring 2027 | 2027 inventory |
| Hand-written outreach email | Do now | Mailbox on the domain |
| Automated outreach from CRM | After first ~30 | DKIM, DMARC, warming |
| Public launch | Pending | 2027 inventory + lawyer review |
