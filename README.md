# XPLAIN Talks

A mobile web app prototype that helps CHI attendees follow paper talks outside their own area. Built for the CHI 2027 Digital Experience Competition. It builds on XPLAIN (He & Fussell, CUI 2026, doi:10.1145/3816046.3816235).

Live demo: https://xplain-com.vercel.app (best viewed on a phone).

## What the demo does

- Replays the 10-minute CUI 2026 XPLAIN talk as a timed transcript built from the speaker notes. The demo has no audio and does not show slides.
- The term bank has 17 terms. 15 can appear as cards at the precomputed time of their first mention in the transcript. 2 background terms are never pushed and are linked from related cards. A card shows a definition, what the term does in this talk, and its source in the paper. An optional Chinese gloss is available.
- For 3 terms (Wizard-of-Oz study, counterbalanced order, reflexive thematic analysis), attendees who report the matching method in Setup, or who know the term in the quick check, see study details from the paper instead of the definition.
- Other terms are not pushed when the attendee marked them as known, knows them in the quick check, or selected an area or method that the term is tagged with. The attendee sets how often cards appear: at most one every 15 s or 30 s, or only on tap. A card that cannot be scheduled within 15 s of the term's simulated occurrence is not pushed. "Keep open" holds the current card until the attendee resumes updates; resuming shows the latest eligible card. Terms that are not pushed stay highlighted in the transcript and listed under "All terms".
- When each of four parts of the talk ends at a fixed timestamp, a pre-written summary of that part becomes available. Attendees who selected Accessibility, AI, or Design may also see a pre-written line linking that part to their area, where one has been provided. After the talk, Recap shows the overall takeaway and all four segment summaries, marks segments associated with recorded interactions, and allows copying the summary. Recap does not include the area lines.
- After the talk ends, before Q&A, lists 8 pre-written related questions. They are ranked by the terms the attendee opened or kept, the parts they asked to recap, and the areas and methods they selected. These are records of interaction, not measures of understanding.
- Lets attendees browse the CHI 2026 programme.

## What is precomputed and what runs in the browser

The demo uses pre-written, reviewed content and simulated timestamps. Content selection, card scheduling, and question ranking run in the browser. No model is called at run time. Live caption input, summaries of what was actually said, and matching that tolerates paraphrase and recognition errors are deployment work that is not implemented.

| Part | Implemented in the demo | Needed for a real talk |
|---|---|---|
| Transcript | Speaker notes replayed on simulated timestamps. No audio, no speech recognition. | Input from the room's live captions. Speech recognition on the phone is an alternative and is not implemented. |
| Cards | At build time, term variants are matched exactly against the transcript and the time of each first mention is stored (`scripts/build-demo.mjs`). The browser shows cards at those times (`src/lib/talk.ts`). | Matching and scheduling on the caption stream. This path does not need a generative model per sentence. |
| Personalization | The profile, stored only in the browser, selects which terms are pushed, the study-detail version for 3 terms, the Chinese gloss, and the area line in summaries. All versions are pre-written. | More pre-generated versions, reviewed before the conference. The demo has no server-side generation or cache. |
| Summaries | Four pre-written summaries, opened at fixed timestamps. | Summaries of what was actually said need the live transcript, a way to detect where a part ends, and a summary model. That model would run during the talk. |
| Questions | Pre-written candidates, ranked on the phone by interaction and profile. | Removing questions the speaker already answered, or generating new ones from the talk, is not implemented. |

## Known limitations

- **Caption access.** A real deployment would need access to the room's live captions. Access, permissions, and integration with a caption provider have not been verified.
- **Exact matching.** A card appears only when the speaker says the term or one of its listed variants. Paraphrases, references such as "it", and recognition errors on technical terms are missed. "All terms" lists only terms already in the term bank.
- **Fixed summaries.** The summaries follow the prepared speaker notes and fixed times. If a speaker skips, reorders, or adds material, a summary can appear too early or describe content that was not presented.
- **Part boundaries.** Without slides, the app has no signal for where one part of the talk ends. A real deployment needs a boundary method, and none has been tested on live audio.
- **Card delay.** In a real talk, delay comes from caption transmission, caption revisions, matching, and scheduling. None of these has been measured.

## Possible deployment approaches (not implemented or measured)

- Generate spoken paraphrases of each term before the conference, review them, and add them as variants. This adds no run-time cost. General phrases can produce false matches, so each variant needs review.
- Edit distance matching handles some spelling errors in captions. It does not handle paraphrase.
- Sentence embeddings compared with the term bank could catch paraphrases. Cost and latency have not been measured. They should be compared with calling a generative model per sentence, as ParseJargon does.
- One option, not a chosen design: a single process per room, rather than per attendee, could detect part boundaries from the captions, write each part's summary once, and near the end of the talk remove candidate questions that the talk already answered. Its timing and accuracy are untested.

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
