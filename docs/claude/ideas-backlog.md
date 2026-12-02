# Ideas backlog

Captured so they are not lost. Nothing here is scheduled or decided. When one
gets picked up it moves into the build list on the progress page and, if it
closes a question, into `decisions-locked.md`.

---

## Voice-driven AI chatbox — two uses

Raised by Tom, 15 October 2026. One mechanism, two places it pays off.

### 1. Event submission by voice

An organizer submitting an event speaks the details instead of filling in a
long form. The chatbox turns speech into a **draft event**, then asks follow-up
questions for whatever is still missing — working down the outstanding fields
rather than presenting all of them at once.

Why this is more than convenience: event submission is the hardest form on
COMPETE, because brackets need asking about *repeatedly*. Women's triples at
Open/A/BB, then "what else?", then men's triples, and so on until the
organizer says none. A conversation handles that shape naturally. A web form
has to fake it with "add another" buttons that people abandon.

It also fits a real situation Tom described: being on the phone with an
organizer and filling the form in on their behalf. Speaking it while they talk
is faster than typing while they talk.

**Constraint that carries over:** the never-invent rule. Whatever a voice
draft produces, it may not fill a field the organizer did not state. Unstated
stays null, exactly as with the text parser and the 2022 import.

*Tom referenced an attached document with an example of a host prompting a new
event. It did not come through on the message — needs re-attaching before this
gets designed.*

### 2. Voice notes into the CRM

The same chatbox wired to the CRM, so a touchpoint can be dictated instead of
typed. Speak what happened on the call; it writes the interaction record.

This is the higher-value of the two in the short term, because it is used by
one person — Tom — dozens of times a week, with no onboarding problem and no
stranger's data at stake. It also removes the main friction in logging
touchpoints at all: a call that ends with typing is a call whose notes often
do not get written.

### Sequencing note

Both depend on the event submission form existing first (build list item 4).
Voice is an input method layered over it, not a replacement for it.

---

## CRM map

Already on the build list (item 3), recorded here because Tom raised it again
on 15 October as the first thing he looked for after opening the CRM.

Pins for every prospect and partner, coloured by how long since contact, with
a panel that opens beside the map rather than navigating away. Angry Dragons
in Atlanta, Nashville Beach in Joelton — visible as territory rather than as
table rows.

The data is already there: 1,310 prospects carry city and state, and the
venues table carries coordinates. Nothing new has to be collected.
