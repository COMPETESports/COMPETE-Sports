# Business operations — expenses, accounts, and the terms behind them

Started 4 Nov 2026. Two jobs: a running record of what COMPETE costs, and
plain-English definitions of the business and legal vocabulary that comes
up while running it.

Kept separate from `claude/dictionary.md` on purpose — that one is the
technical build vocabulary you read while coding. This one is what you
read while running the company. Say the word and they get merged.

**Claude is not a lawyer or an accountant.** Everything here is general
information to make the conversation with a real one shorter and cheaper,
not a substitute for having it.

---

## The terms

### Limited Liability Company (LLC)

A business structure that makes the company a **separate legal person**
from you. COMPETE SPORTS LLC can own things, owe money and be sued — and
in principle, when it is sued, what is at risk is what the company owns,
not your house or your savings.

That separation is the entire point of the structure. It is also the
thing you can lose.

### Piercing the corporate veil

The "veil" is the legal wall between you and the company. **Piercing the
veil** is when a court decides that wall was never really there, and lets
a creditor or a plaintiff come after your personal assets anyway.

Courts do not do this casually. They do it when the evidence shows the
company was never genuinely operated as a separate thing — that it was
you, wearing a hat.

The factors courts weigh, roughly in order of how often they decide it:

1. **Commingling of funds** — the big one. See below.
2. **Undercapitalisation** — the company was never given enough money to
   plausibly meet its obligations.
3. **Failure to observe formalities** — no operating agreement, no
   records, no separation between the owner's decisions and the
   company's.
4. **Using the company to commit fraud** or dodge an existing debt.

### Commingling of funds

Mixing business money and personal money so the two cannot be told apart.

Paying COMPETE's Google Cloud bill on your personal credit card is
commingling. So is paying your own groceries from a business account.

It is the most common reason veils get pierced, because it is the
cleanest possible evidence: if *you* cannot show where the company's
money ends and yours begins, a court will struggle to either — and the
argument writes itself. *"He never treated it as a separate business, so
why should the court?"*

The fix is not complicated. A separate bank account, a card attached to
it, and business expenses going through it.

### Operating agreement

The document that says how the LLC runs: who owns it and in what
proportion, who can make decisions and sign things, how money comes out,
what happens if an owner leaves, dies or wants to sell, and how the
company would be wound up.

**Missouri requires LLCs to have one.** Most states only recommend it;
Missouri's statute says the members shall adopt one. So this is not
optional housekeeping here, it is compliance.

**It matters even with one owner — arguably most of all.** A
single-member LLC is the easiest kind for a court to look at and say
"that was just him." The operating agreement is the main written evidence
that it is not: item 3 on the list above is *failure to observe
formalities*, and the first formality anyone looks for is this document.

Three practical reasons beyond the legal one:

- **Banks ask for it.** Many want to see it alongside the EIN when
  opening a business account.
- **It overrides the state's defaults.** Without one, Missouri's default
  LLC rules apply to anything it does not cover — rules written for the
  average company, not yours.
- **It is what a second owner would amend.** If COMPETE ever takes on a
  partner, an investor or a co-founder, the conversation starts from this
  document. Writing it alone, now, is far easier than negotiating it
  later.

**It is not filed with the state.** It lives in your records, signed and
dated. Templates exist and are a reasonable starting point for a
single-member LLC; the lawyer reviewing the privacy policy and terms can
look at it in the same engagement for very little extra.

### EIN — Employer Identification Number

A tax ID number for the business, issued by the IRS. Needed to open a
business bank account. **Free**, applied for directly on irs.gov, takes
about ten minutes. Services that charge for this are charging you for a
form you can file yourself.

### Owner contribution / capital contribution

Money you put into the business from personal funds. Recorded as a
contribution rather than income — the company did not earn it, you
supplied it.

### Expense reimbursement

The business paying you back for a business cost you covered personally.
Recorded with a date, an amount and what it was for.

### Accountable plan

A documented policy under which a business reimburses an owner or
employee for business expenses, with receipts, so the reimbursement is
not treated as taxable income to the person receiving it. Worth asking an
accountant to set up once there are regular reimbursements.

---

## Can past expenses go through the business?

Short answer: **mostly yes, and the deduction was never the problem.**

A legitimate business expense is generally deductible based on what it
*was for*, not which card paid for it. Google Workspace for
hello@joincompete.com is a business expense whether it hit a personal
card or a business one.

What the personal card costs you is not the deduction. It is:

- **Veil protection** — the commingling evidence above.
- **Records** — twelve months from now, reconstructing which charges on a
  personal statement were business is miserable, and you will miss some.

The usual mechanism is to **reimburse yourself**: once the business
account exists, one transfer out to you, with a memo naming what it
covers, backed by the receipts. Clean paper trail, a dated record, and
the expenses live in the business where they belong.

**Confirm the mechanics with an accountant** — how far back to go and how
to record it depends on your tax year and how the LLC is treated for tax
purposes. This is a fifteen-minute question for a professional, not a
research project for you.

---

## Current expenses

Figures marked **?** need confirming from the actual bill — they are
rough, and a wrong number in a budget is worse than a blank.

| What | For | Current cost | Card |
|---|---|---|---|
| Google Cloud | Maps, Places — venue lookup and CRM research | On $300 trial credit, **expires ~early Jan** | Personal |
| Anthropic API | Flyer reading on the submission form | ~$0.01 per flyer · a few $ a year at current volume | Personal |
| Google Workspace | tommy@ and hello@joincompete.com | ~$7–14/user/month **?** | Personal |
| Squarespace | joincompete.com registration | ~$20–25/year **?** | Personal |
| Vercel | Hosting the site | $0 — free tier | n/a |
| Supabase | The database | $0 — free tier | n/a |
| Figma | Wireframes | $0 — free tier **?** | n/a |

**Running total today is small — likely under $30/month.** That is worth
saying out loud: the thing to fix is the *structure*, not the spend.

---

## Coming, and worth budgeting for

| What | When | Rough cost | Notes |
|---|---|---|---|
| **Business bank account** | This week | $0–15/month | Many have no fee above a minimum balance |
| **Operating agreement** | Within 2 weeks | $0–400 | Required in Missouri. Template, or fold it into the lawyer engagement below |
| **Lawyer — privacy policy & terms review** | ASAP | $0–1,500 | A law school clinic may do it free; see `claude/legal-counsel-search.md` |
| **Google Cloud, after the credit** | ~early Jan | Usage-based | Maps has its own monthly free allowance — read the real number off the billing page |
| **Missouri LLC annual registration** | Yearly | Small **?** | Check the filing month so it is never missed |
| **Supabase Pro** | When the free tier is outgrown | ~$25/month **?** | Triggered by database size or traffic |
| **Vercel Pro** | When traffic grows | ~$20/month **?** | Free tier goes a long way |
| **SMS platform** | When alerts go live | Per message | The consent machinery is built; nothing sends yet. **This is the one that scales with users** |
| **Accounting software** | With the bank account | ~$15–30/month **?** | Worth it the moment there are two accounts to reconcile |

---

## Not yet on anyone's list

Things that will arrive and are easy not to think about:

- **General liability insurance** — becomes a real question the moment
  COMPETE is involved in events rather than only listing them
- **Trademark** on the COMPETE name, if the brand becomes worth defending
- **Domain renewals** beyond joincompete.com, if more are bought
- **Paid advertising** — Meta or Google, once there is something to send
  traffic to
- **Contractor or employee costs** — the stated long-term goal
- **Payment processing fees** — when registration comes in-house, this
  becomes a percentage of every transaction rather than a flat cost

---

## To do

Ordered. The first three unlock the rest.

- [ ] **Get an EIN** — free, irs.gov, ~10 minutes *(in progress 9 Nov)*
- [ ] **Open a business checking account** — needs the EIN, and the bank
      may ask for the operating agreement
- [ ] **Adopt an operating agreement** — **due by 23 Nov.** Required in
      Missouri, and the main written evidence that the LLC is a separate
      thing. Template is fine to start; have the lawyer glance at it in
      the same engagement as the terms review
- [ ] Get a debit card on the account; business credit card once there is
      history
- [ ] Move Google Cloud billing to the business card
- [ ] Move Google Workspace billing
- [ ] Move Squarespace billing
- [ ] Move Anthropic API billing
- [ ] Reimburse yourself for what has already been spent personally, with
      receipts and a memo
- [ ] Ask an accountant how far back to reimburse and how to record it
- [ ] Set a Google Cloud budget alert before the trial credit expires
- [ ] Note the Missouri LLC annual registration month somewhere it will
      be seen
