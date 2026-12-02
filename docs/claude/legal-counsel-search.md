# Legal counsel search — Privacy Policy & Terms of Use review

**Priority: P1.** This is the only launch blocker that runs on someone else's
clock, which is why it outranks work that looks more urgent. Every other P1 on
the build-progress page can be finished in an afternoon by Tom alone. This one
cannot be hurried once it starts, so it should start now.

Status as of 31 October 2026: **not started.** Morgan confirmed on 30 October
that she cannot advise on the Privacy Policy and Terms of Use. New counsel
needed.

**Update 26 Nov 2026:** Pete (Polsinelli) sent a fee schedule but no meeting
is scheduled yet. Tom is researching the other routes in parallel. The exact
websites, checked 26 Nov, are under "Where exactly" below. **Correction:** the
statewide Missouri Bar referral service does not cover St. Louis; St. Louis
referrals go through BAMSL.

---

## What is actually blocked

The Privacy Policy and Terms of Use are **written and live on the site but
unreviewed by a lawyer.**

They are drafted to match what the software actually does — which is the part
a template cannot do — but that is not the same as having been reviewed, and
they are not legal advice. The SOW lists privacy-policy and terms drafting
among its global exclusions, so this review was always Tom's to arrange.

The age-gate and the 13+ floor are the parts most likely to need a specialist
opinion. That is plausibly why Morgan passed: it is consumer privacy law, not
general business law.

Nothing on the site breaks while this is outstanding. The risk is that
joincompete.com goes public and then organizers and players hand over personal
data under terms nobody qualified has read.

**Correction, 31 Oct:** an earlier version of this page and of the build
progress page said the company name and governing state in the code were still
placeholders. That was wrong — both were filled in on 6 October. See below.

---

## Entity — settled

- **Registered name:** COMPETE SPORTS LLC
- **State:** Missouri, whose law governs the site's terms
- **In the code:** already correct. `src/lib/legal.ts` carries `LEGAL_ENTITY`
  and `GOVERNING_STATE`, both filled in on 6 October 2026, and the privacy
  policy and terms pages read from that one file so they cannot disagree.

Unrelated but worth not confusing: the **SOW** is governed by Kentucky law.
That is the contract with the contractor, not the site's terms. The two
differing is expected.

So a lawyer can be engaged immediately — nothing is waiting on Tom to decide
anything first.

---

## What to shop for

The ask is narrower than "a business lawyer." Specifically:

- **A flat-fee review of two documents** — not an open hourly engagement. Ask
  for the fee up front and in writing.
- **Comfort with consumer web privacy.** The age-gate, the 13+ floor and the
  rule that no dates of birth are stored are the parts that need a real
  opinion.
- **Licensed in Missouri**, since Missouri law governs the terms.

What *not* to buy: a document-generation service. The policies are already
written. What is missing is a qualified person reading them.

---

## Three routes, worth trying in parallel

1. **A bar association lawyer referral service.** The conventional route,
   and the fastest way to reach someone who will quote a flat fee. In
   St. Louis that is BAMSL's service, not the statewide one.

2. **Flat-fee startup counsel.** Several firms and online practices do
   fixed-price policy review for early-stage consumer apps. Expect a few
   hundred to around $1,500 for two documents at this scope.

3. **Law school entrepreneurship clinics — the route people overlook.**
   Washington University and Saint Louis University both run clinics that take
   early-stage companies, frequently at no cost. They work on semester intake
   windows. WashU's clinic also drafts governing documents, which covers the
   **operating agreement** as well. Worth applying even while pursuing routes
   1 and 2.

---

## Where exactly (checked 26 Nov 2026)

- **BAMSL Lawyer Referral and Information Service** (St. Louis) —
  https://www.bamsl.org/index.cfm?pg=clientReferrals · phone 314-621-6681.
  Ask for a business / internet-privacy lawyer and a flat review fee.
- **The Missouri Bar LawyerSearch** (search by practice area and county) —
  https://mobar.org/public/LawyerSearch.aspx. The statewide referral line
  (573-636-3635) does not take St. Louis, Kansas City or Springfield
  referrals.
- **WashU Law Entrepreneurship Clinic** — free for qualifying St. Louis-area
  entrepreneurs; online intake form —
  https://law.washu.edu/entrepreneurship-clinic-prospective-clients
- **SLU Law Entrepreneurship and Community Development (ECD) Clinic** —
  https://www.slu.edu/law/experiential-learning/legal-clinics/entrepreneurship-community-development.php
- **Mizzou Law Entrepreneurship Legal Clinic** — free, serves all of
  Missouri — https://law.missouri.edu/elc/

---

## What to send whoever is engaged

`claude/legal-review-package.md` is already written and ready to attach, along
with `claude/legal-review-addendum-meta-pixel.md` which covers the tracking
pixel decision. Send both, plus the live URLs for the two documents. Do not
make them ask for context.

---

## Caveat

The guidance above is about how to hire, not legal advice — Claude is not a
lawyer. The point of engaging counsel is to get an opinion from someone who is.
