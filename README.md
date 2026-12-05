# XPLAIN Talks

A mobile web app prototype that helps CHI attendees follow paper talks outside their own area. Built for the CHI 2027 Digital Experience Competition. It builds on XPLAIN (He & Fussell, CUI 2026, doi:10.1145/3816046.3816235).

Live demo: https://xplain-com.vercel.app (best viewed on a phone).

## What the demo does

- Replays the 10-minute CUI 2026 XPLAIN talk as a timed transcript built from the speaker notes. The demo has no audio and does not show slides.
- Shows a short explanation when a term is spoken: a definition, what the term does in this talk, and its source. Every attendee sees the same explanation. The attendee's profile decides which terms appear automatically, the language of an optional gloss, and how often cards appear. Every term remains available under "All terms".
- Shows a summary of each part of the talk after that part ends.
- After the talk ends, before Q&A, lists related questions. In this demo the questions are pre-written. They are ranked by the terms the attendee opened or kept, the parts they asked to recap, and the areas and methods they selected. These are records of interaction, not measures of understanding.
- Lets attendees browse the CHI 2026 programme.

## Run locally

Requires Node 20 or later.

```bash
npm install
npm run dev
```

The generated data in `public/data/` and `public/demo/` is committed, so the app runs without rebuilding it. To rebuild, run `npm run data`. It reads the CHI 2026 programme feed from `../data/chi2026_latest_2026-12-02.json` (not included in this repository) and the demo talk from `demo-src/cui2026/`. Another feed can be given as an argument: `node scripts/build-programme.mjs path/to/feed.json chi2027`.

## Data protection

- No account, no cookies, no analytics.
- The profile is stored only in the browser's `localStorage`. "Delete my data on this device" removes it.
- The app is a static site and does not send the profile to any server. The hosting provider may still log standard request data, such as IP addresses.

## Licences

- Code: MIT (see `LICENSE`).
- Programme data in `public/data/`: © ACM CHI 2026, CC BY-NC-SA 4.0.
