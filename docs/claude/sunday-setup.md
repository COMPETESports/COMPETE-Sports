# Sunday setup — two keys, about 45 minutes

**Do this before Monday.** Both of Monday and Tuesday's builds are blocked
until these exist. Doing them Sunday means Monday morning starts with
building instead of waiting on a billing screen.

Nothing here touches the COMPETE code or database. You are creating two
keys and pasting them into one file.

- **Part A** — Claude API key, for reading flyer images · ~20 min
- **Part B** — Google Maps key, for venue address lookup · ~30 min
- **Part C** — put them where the app looks · ~5 min

---

## Part A · Claude API key

**What this is for:** Monday's flyer reader sends a flyer image to Claude
and gets back the event details. That needs an API key, which is separate
from your Claude subscription — different product, separate billing.

### Steps

1. Go to **platform.claude.com** and sign in with the same account you use
   for Claude.
2. You may be asked to create an **organization** the first time. Name it
   `COMPETE Sports`.
3. Go to **Settings → Billing** and add a payment method, then buy the
   smallest credit amount offered. See the cost table below before you
   worry — this is genuinely a few dollars.
4. Go to **platform.claude.com/settings/keys**
5. Click **Create key**
6. Name it `compete-flyer-reader`
7. Set **Linked account** to yourself. Leave expiration at the default.
8. Click create.

### Important

**The key is shown once.** It starts with `sk-ant-`. Copy it immediately
and put it somewhere safe — a password manager, not a note. If you lose
it, you cannot look it up; you create a new one and delete the old.

### What it will actually cost

Each flyer is one image plus a short instruction, and comes back as a
small block of structured text. Real numbers, from Anthropic's published
pricing:

| Model | Per flyer | 100 flyers | 500 flyers |
|---|---|---|---|
| Haiku 5.5 | ~$0.0005 | ~$0.05 | ~$0.25 |
| Sonnet 5.5 | ~$0.01 | ~$1 | ~$5 |

**Recommendation: Sonnet 5.5.** A flyer is a hard read — stylised type,
text over photographs, dates written six different ways — and accuracy is
the entire point of this tool. At a cent per flyer the cheaper model saves
you about four dollars across your whole 2027 season. Not a trade worth
making.

Buy the minimum credit. You will not get through it this year.

---

## Part B · Google Maps key

**What this is for:** Tuesday's venue lookup. Type an address and get real
suggestions, with coordinates that put a pin on the building rather than
somewhere in the ZIP code.

### Important: this is a NEW key, not your existing one

You already have a Google key that the CRM uses for Places lookups. **Do
not reuse it.** That one is a *server* key, locked down so it can only be
called by our server. This new one runs in the visitor's browser, where
anyone can read it, so it needs a completely different kind of lock — it
has to be restricted to your domains instead. Two jobs, two keys.

### Steps

1. Go to **console.cloud.google.com** and sign in.
2. **Select the project you already use** for the CRM Places key, using the
   project dropdown at the top. Do not create a new one.
3. Confirm **billing is enabled** on that project — look for Billing in the
   left menu. It should already be on, since your CRM key works.
4. Go to **APIs & Services → Library** and enable both of these if they are
   not already on:
   - **Maps JavaScript API**
   - **Places API** (if you see both "Places API" and "Places API (New)",
     enable the New one)
5. Go to **APIs & Services → Credentials**
6. Click **Create credentials → API key**
7. Click **Edit** on the new key and name it `compete-browser-maps`

### Then lock it down — do not skip this

Because this key is readable by anyone who visits the site, the
restrictions are the only thing stopping someone else running up your bill.

**Application restrictions** → choose **Websites**, and add:

```
http://localhost:3000/*
https://compete-sports-ashen.vercel.app/*
https://joincompete.com/*
https://www.joincompete.com/*
```

**API restrictions** → choose **Restrict key**, and select only:

- Maps JavaScript API
- Places API

Save. Copy the key.

### On Google's pricing

Google changed how Maps and Places are billed, and there is normally a
monthly free allowance that a project your size stays well inside. **Check
the current allowance on your billing page rather than taking a number
from me** — I would rather you see the real figure. Worth setting a budget
alert while you are in there.

---

## Part C · Put the keys where the app looks

1. Open **Terminal** (Cmd+Space, type `terminal`, Enter)
2. Type this and press Enter — it opens the settings file in TextEdit:

   ```
   open -e ~/Desktop/COMPETE-Sports/.env.local
   ```

3. Add these two lines at the bottom, pasting your real keys after the `=`:

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   NEXT_PUBLIC_GOOGLE_MAPS_KEY=AIza...
   ```

4. Save with **Cmd+S** and close.

**What those names mean.** `ANTHROPIC_API_KEY` has no prefix, so it stays
on the server where nobody can read it. `NEXT_PUBLIC_` tells Next.js to
send that value to the browser — which is necessary for a map that runs in
the browser, and exactly why that key needed the website restrictions in
Part B.

`.env.local` lives only on your Mac and is excluded from GitHub, so these
keys are not published anywhere.

---

## When you are done

Send me a message saying both keys are in. Do **not** paste the keys into
the chat — I do not need to see them, and the app reads them from the file
itself.

Then Monday starts at step one of the build.

---

## Checklist

- [ ] Claude API key created and saved in a password manager
- [ ] Claude billing set up with minimum credit
- [ ] Maps JavaScript API enabled
- [ ] Places API enabled
- [ ] New browser key created — **not** the existing server key
- [ ] Website restrictions added, all four URLs
- [ ] API restrictions set to those two APIs only
- [ ] Both lines added to `.env.local` and saved
