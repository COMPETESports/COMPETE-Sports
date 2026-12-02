# COMPETE design system — neon on black

Established 2 Oct 2026 from Tom's direction and two reference images.
Replaces an earlier warm/ecru treatment that missed the mark.

Everything lives in `src/app/globals.css`. No component file carries a
colour, so the whole look is one file.

---

## The site is dark, and that is not a style preference

`#ff7a1a` on cream is just orange. The same colour on near-black is a sign
in a window at night. The previous skin tried to keep a light ground and the
neons had nowhere to glow — that is the main reason it missed.

The counter-argument to going dark was readability on a database with forty
fields per card. That is answered by discipline rather than by a light
ground: **neon decorates, off-white carries body text.** A neon may be a
heading, a number, a chip, a border or a glow. It is never a paragraph.

---

## Colour is semantic — the strongest idea here

Surface is the filter players use most, so **each surface owns a hue and
keeps it everywhere it appears** — chip, filter row, map, event card.

| Surface | Hue | Token | Bright | Soft |
|---|---|---|---|---|
| Beach | neon orange | `--beach` | `#ff7a1a` | `#ffa75c` |
| Grass | neon green | `--grass` | `#3ef08a` | `#86ffbc` |
| Indoor | neon blue | `--indoor` | `#22c8ff` | `#86e3ff` |
| Turf | neon purple | `--turf` | `#b14aff` | `#d29bff` |

Purple doubles as the accent / complementary hue.

The payoff: **a results page can be read without being read.** Scanning the
browse page, orange and green separate beach from grass before any text is
processed.

**Never reassign these.** A fifth surface needs a fifth hue, not a borrowed
one. The map ramp deliberately uses violet rather than one of the three
primaries for exactly this reason — see below.

### Grounds and text
| Token | Hex | Use |
|---|---|---|
| `--void` | `#0b0711` | Page |
| `--surface` | `#15101f` | Cards, panels |
| `--raised` | `#1f1830` | Hover, elevated |
| `--ink` | `#f7f2ea` | Body text |
| `--muted` | `#b9aec6` | Secondary |
| `--faint` | `#8a7f99` | Meta |
| `--line` / `--line-strong` | `#2e2640` / `#473b63` | Borders |

The grounds carry a violet cast rather than being neutral black, which is
what lets neon read as neon rather than as flat colour.

### Measured, not eyeballed
Every pairing cleared on the first pass:

| | Ratio | | Ratio |
|---|---|---|---|
| ink on void | 17.9 | orange on surface | 7.2 |
| ink on surface | 16.7 | green on surface | 12.5 |
| muted on void | 9.4 | blue on surface | 9.6 |
| faint on surface | 5.0 | purple on surface | 4.7 |
| void on orange | 7.7 | void on green | 13.3 |
| void on blue | 10.2 | void on purple | 5.0 |

---

## Type — rounded throughout

| Role | Face | Why |
|---|---|---|
| Display / logo | **Titan One** | The bubble face. Fat, bouncy, rounded — the lettering in the reference. |
| Headings, kickers, buttons | **Fredoka** (variable) | Same family of shapes, enough restraint to work at 18px. |
| Body | **Nunito** (variable) | Rounded terminals and genuinely legible at 14px, which is where this site lives. |

**No monospace.** A mono would be the one square thing on the page, so
`.t-mono` is now Nunito with tabular figures — class name kept so components
did not churn.

### Fonts are self-hosted, via Fontsource

Not pulled from Google at runtime. Three reasons, in order of how much they
matter:

1. **It works.** Google Fonts is unreachable from the build/preview
   environment, so the `@import` fell back to system faces silently — which
   means every design screenshot reviewed before this point was showing
   fallbacks, not the specified type. A self-hosted font cannot fail
   quietly like that.
2. No third-party request on load: faster first paint, and no visitor IP
   handed to another company on every page view.
3. The font files ship with the deploy, so the site renders the same in
   2029 as it does today.

Imported in `layout.tsx` (`@fontsource/titan-one`,
`@fontsource-variable/fredoka`, `@fontsource-variable/nunito`).

---

## The wordmark

The circle-with-a-letter badge that used to sit beside "COMPETE" is the most
generic mark on the internet, and next to lettering this distinctive it only
diluted it. **Removed — the wordmark is the logo.**

Extrusion is built from stacked `text-shadow` planes (`.t-logo` for the
wordmark, `.t-3d` for headlines), so it scales, reflows and costs no image.

Offsets scale with the breakpoint, and the headline drops from four planes
to three at phone width: Titan One has tall caps, and a deep extrusion from
one line lands on the ascenders of the next. Two mobile renders showed
exactly that before it was fixed.

---

## Removed: the hard colour ribbon

Tom: *"remove the standard colored ribboning border… the contrast in colors
is too stark."*

Three things were doing this and all three are gone:

- the six-colour `rule-rainbow` under the header and hero — now a soft neon
  fade that resolves into the background;
- the diagonal `pat-jams` stripe above Featured events;
- the scalloped section seam.

The perspective chevrons also needed a mask: without it the gradient was
clipped mid-stripe at the bottom edge, which put a hard multi-colour band
right back across the seam — the same ribbon, reappearing by accident.

Sections now separate with a low glow and a hairline.

---

## Texture

COMPETE has no photography — every flyer in the source data was a dead link
— so the loudness is carried by pattern drawn in CSS. **Nothing makes a
network request, so nothing can 404.**

| Class | What it is |
|---|---|
| `.pat-chevron` | Perspective chevrons in the surface hues; the skew supplies the vanishing point |
| `.pat-rays` | Sunburst arcs |
| `.pat-dots` | Halftone |
| `.t-3d` / `.t-logo` | Layered extrusion |
| `.glow-beach` / `.glow-indoor` | Neon bloom, used only on the hue that owns the thing it is attached to |
| `--grain` | `feTurbulence` data URI at 6% — on black it stops large flats banding on cheap panels |

---

## Map ramp

Event count is a magnitude, so: one hue, stepped by lightness, brightening
as events pile up. On black, "more = brighter" is the intuition people
already have.

**Violet, deliberately not one of the three primaries.** Beach orange, grass
green and indoor blue each carry a fixed meaning everywhere else; borrowing
one here would say "these states are indoor events."

| Bucket | Fill |
|---|---|
| 11 or more | `#d7a8ff` |
| 6–10 | `#a86bff` |
| 3–5 | `#7b48c4` |
| 1–2 | `#4a3575` |
| Community here, nothing scheduled | `#c0702a` |
| No events listed | `#171226` |

Checked: monotone lightness with gaps of 0.075 / 0.132 / 0.236, 9.7:1 at the
bright end against the panel, and — the one that failed a first draft at
1.45:1 — the dimmest bucket separable from "nothing listed" at 1.79:1.

Dormant stays a different hue on purpose: "nothing has ever been listed
here" and "there is a scene here, but nothing is on the calendar" are
different answers to the question a player is asking.

---

## Accessibility

- `prefers-reduced-motion` drops transitions and the card lift.
- `prefers-contrast: more` removes grain and all glow, and dims the
  chevrons. **The semantic hues stay** — they carry meaning, not decoration.
- Focus ring is `--beach` at 3px with a 2px offset.

---

## Verified

38 Playwright e2e and 13 unit tests pass. Zero horizontal overflow at 390px
and 1280px. Fonts confirmed loaded in-browser by name rather than assumed.
