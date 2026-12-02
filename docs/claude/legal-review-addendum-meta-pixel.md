# Addendum to the legal review package — the Meta Pixel

Raised 15 October 2026, after the review package of 12 October was sent.

**Prepared by an AI assistant, not a lawyer. Not legal advice.**

---

## The decision

COMPETE intends to install the Meta Pixel — Meta's tracking script — on
joincompete.com. The purpose is to build a retargeting audience and, later,
lookalike audiences for paid advertising on Facebook and Instagram. There is
a contact at Meta advising informally.

Advertising spend is not planned until spring 2027. The pixel is wanted
*early* precisely because it accrues an audience over months before any money
is spent.

## Why this is not a one-clause change

The published privacy policy makes **three separate statements that the pixel
would contradict**, not one:

| Section | Current text | Status with a pixel installed |
|---|---|---|
| §2 What we never collect | "We do not run advertising trackers" | False |
| §8 Your choices and rights | "we do not sell personal information and we do not share it for cross-context behavioural advertising, so there is nothing to opt out of on that front" | False, and it withdraws a stated right |
| §9 Cookies | "COMPETE sets two cookies and no more… we do not embed third-party tracking scripts" | False on both counts |

§6 (Who else sees it) would also need Meta added to the service-provider list.

Note that §9 was *already* inaccurate for a different reason — see A1 in the
main package, where four cookies are set rather than two. The pixel compounds
an existing problem rather than creating a fresh one.

## The substantive question, not the drafting one

§8 is the one that matters. "Cross-context behavioural advertising" is CPRA
language, and the Meta Pixel is a textbook instance of it. The current policy
does not merely stay silent — it affirmatively tells users there is nothing
to opt out of.

Reversing that appears to engage machinery the site does not currently have:

1. A **"Do Not Sell or Share My Personal Information"** opt-out link, which
   California requires to be conspicuous when sharing for cross-context
   behavioural advertising occurs.
2. A mechanism that **honours that opt-out** — meaning the pixel must not
   fire for users who exercise it, which is an engineering requirement, not
   a policy one.
3. Recognition of **Global Privacy Control** signals, which several states
   treat as a valid opt-out request.
4. A decision on whether a **cookie consent banner** is wanted. US law
   generally does not require opt-in consent the way the EU does, but the
   site is reachable from anywhere and currently states a territorial scope
   nowhere (see B7 in the main package).

## Questions for the reviewer

1. Given COMPETE has effectively no live users today, is installing the pixel
   *before* launch materially different from installing it after? The volume
   of affected people is near zero now and grows from here.
2. What is the minimum compliant implementation — policy revisions alone, or
   policy plus an opt-out mechanism plus GPC handling?
3. Does the answer change if the pixel is configured to fire only on public
   event-browsing pages and never on account, profile or sign-in pages?
4. Is a consent banner advisable regardless, given the site is globally
   reachable and has no stated territorial scope?

## Recommended sequence

Because the lawyer already holds the main package, this should be folded into
the same review rather than raised afterwards as a change to an approved
document.

**The pixel does not go on the site until the revised policy goes live in the
same deployment.** Installing it first — even for a day, even with no traffic
— means the site is running a tracking script while telling visitors in three
places that it does not.
