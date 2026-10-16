# Indic voiceovers (Hindi, Bengali, Telugu) with Sarvam

*16 Oct 2026. Research and recommendation, checked by an adversarial fact-check (every external claim re-fetched from its primary source) and a phase-fit and engineering review, with every correction applied. Anything not confirmed is marked UNVERIFIED; "my estimate" marks the designer's own arithmetic or choices. The plan-level summary is in the build plan doc, section "Indic voiceovers: Hindi, Bengali and Telugu".*

---

## 1. Verdict

**Yes, in two steps.** Do marketing first, and add the product feature after Phase 3.

- **Marketing (the daily explainers).** Build it in lane B's free window, 5 Nov – 2 Dec.
  - The first Hindi short goes out on **Thu 26 Nov**, once the Hindi reviewer has signed one off through the shared sign-off sheet.
  - From the week of 7 Dec, a Hindi long cut, a Bengali short and a Telugu short follow weekly, each on its own day.
  - Sarvam usage costs about ₹252 a month (about $2.65). Paid native reviewers need about 12 hours a month and will cost more than that (rate UNVERIFIED).
- **Product (studio narration).** A voice beta runs in lane A from 14 Jan to about 24 Feb, after Phase 3 lands per-step narration timing. It runs next to Phase 5's education work.
  - It ships only if a go/no-go on **6 Jan** passes. That gate needs three things:
    - Sarvam's written OK for customer use, including its non-compete clause (§10.5(a)), or a switch to Google's voices;
    - counsel's answer on India's synthetic-media labelling rules;
    - an approved fixed monthly cost.
  - v1 narrates the author's editor preview and exports. Shares, embeds and HTML downloads stay silent, with captions.
  - Voice is a feature for Latte and above (recommended; see section 5).
- **Phase 6 splits** so the dates are honest. The AI Explainers beta for Affogato (6a, lane B) still exits on 24 Feb. Creator 9:16 export, Compose and private packs (6b, lane A) exit about 24 Mar.
- **Sync is per sentence, not per word.** Sarvam returns no word timings. Each sentence is made on its own and its length is measured. That measured length sets how long each beat or step stays on screen.

---

## 2. Provider choice

### Sarvam (Bulbul text-to-speech) is primary

The facts that decide it:

- **All three languages are covered.** hi-IN, bn-IN and te-IN all work on two models:
  - `bulbul:v3`: stable, and the default on REST when the model is omitted;
  - `bulbul:v4-flash`: recommended, but announced only on 13 Oct 2026.
  - The stream and WebSocket schemas give v2 as their default. We always send the model, speaker and language explicitly over REST, so this does not affect us.
- **It is cheap.** Pay-as-you-go text-to-speech is ₹3.00 per 1,000 characters on v3 and ₹2.00 on v4 Flash. That is about $0.032 and $0.021, at ₹95.06 to the dollar.
- **One narrator across all three languages is possible only on v3.** Its short-name voices, such as `shubh` or `priya`, work across languages.
  - v4 Flash has 116 Hindi voice IDs, but only 3 for Bengali (none of them a narration or edtech style) and 4 for Telugu.
  - No v4 persona covers all three: roopa is Hindi and Bengali, tarun is Hindi and Telugu.
- **The output suits an offline pipeline.**
  - REST returns base64 WAV at up to 48 kHz.
  - Each request takes up to 2,500 characters, and `language_code` is required.
  - There is no SSML.
- **There is a pronunciation dictionary.** Limits: 100 words per dictionary, 10 dictionaries per account, 1 per request. Its limits table says "bulbul:v3 only", while the API reference lists v3 and v4-flash; the spike checks this.
- **Rights.**
  - The output is assigned to us, and spending credits counts as payment.
  - Sarvam's licensing table answers "Yes" for using the audio in a paid app and "No" for reselling the voices as a standalone product.
  - That table names Bulbul v3 specifically. v4 Flash is not named, so it needs the same written answer before we publish anything made with it.
- **The gap: no text-to-speech endpoint returns timestamps.** Sarvam's speech-to-text (Saaras) gives only chunk-level timestamps: "Word-level timestamps are not supported."
- **Licence risk for the product.**
  - **§10.2** bars standalone audio. It also says the output of a Product offered "on a free or trial basis ... may be restricted to non-commercial use". That conflicts with the docs' statement that signup credits carry production rights.
  - **§10.5(a)** bars using Output "to build any product, model or service that competes with the Offerings". Sarvam sells text-to-speech and dubbing through Content Studio, so a customer-facing Narrate feature is exposed.
  - **§10.5(d)** limits business-to-business-to-consumer (B2B2C) use.
  - **The EULA** says "internal business purposes". The Terms rank product-specific terms, the EULA included, above themselves, while the EULA says the Terms control. The precedence is circular.
  - So customer-facing use needs Sarvam's written OK.
  - Our own marketing use is allowed under the licensing table. Until Sarvam answers in writing, publish only clips made from paid top-up credits. The spike uses up the ₹100 signup credit first.
- **Sarvam also competes with us in education.**
  - Its Content Studio page sells dubbing ("Dub, generate and clone voices across languages") and shows NCERT, NPTEL and IndiaAI among its partner logos.
  - A text-to-video "Coming Soon" listing reported earlier is not on that page today (UNVERIFIED).
  - Keep the provider behind a switch.

Start on v3, and test v4 Flash against it in the spike. v4 Flash is three days old, and its own docs contradict each other on pitch, loudness, preprocessing and temperature.

### Fallback: Google Cloud Text-to-Speech, Chirp 3 HD voices

- It has 30 voices in each of hi-IN, bn-IN and te-IN. Google's older WaveNet and Standard voices also exist in all three.
- It costs $30 per million characters, and the first 1 million each month are free.
- It returns no timepoints either (Chirp 3 HD ignores `<mark>`), so our per-sentence pipeline works unchanged.
- **Terms.** Google's service terms show no restriction on publishing the audio. Two clauses matter:
  - §17(a) "Competitive Use": "Customer will not, and will not allow End Users to use an AI/ML Service or Generated Output to develop a similar or competing product or service."
  - §17(b) bars substituting a Google Model, and creating or improving models similar to one.
  - My reading is that a narrated-diagram product is probably not a competing text-to-speech service. Counsel should confirm this along with the IT Rules question.
- Custom pronunciations are not available for bn-IN.

### Not chosen

- **Azure.** Of the vendors checked, it is the only one with documented word boundaries in all three languages, at $15 per million characters. But it has only 2 voices each for Bengali and Telugu, and no Bengali lexicon. Use it only if word-by-word highlighting becomes a must.
- **ElevenLabs.**
  - It costs $80 per million characters on v4 ($40 on v4 Turbo). Bengali and Telugu work on its v3, v4 and v4 Turbo models.
  - Its `/with-timestamps` endpoint returns character-level alignment, and word timings can be built from that. Whether the alignment works on v3 and v4 for Bengali and Telugu, and how accurate it is, is UNVERIFIED.
  - A Sarvam comparison reportedly rates it best on studio audio (source not re-found in this pass: UNVERIFIED).
- **Amazon Polly:** Hindi only.
- **Indic Parler-TTS** (open, Apache-2.0): it needs a GPU host and gives no timestamps.

### Translation: pick by blind native review in the spike

The candidates:

- **Sarvam Mayura (`mayura:v1`):**
  - Price: ₹2.00 per 1,000 characters, up to 1,000 characters per request.
  - Has formal, colloquial and code-mixed modes, and a speaker-gender setting.
  - No glossary parameter.
- **Claude Haiku 5.5 with the glossary in the prompt:** already our primary model. My estimate is under $0.001 a minute; how many tokens Indic text takes is UNVERIFIED.
- **Workers AI IndicTrans2 1B:** $0.342 per million tokens, MIT licence.

For the kit, the Claude session that writes the script can draft the translation itself, and a native reviewer signs it off.

---

## 3. How narration syncs to frames

**The rule is narration first.** A beat (kit) or step (product) lasts the longest of three things:

- its visual minimum;
- the caption's reading time;
- lead-in + measured narration + tail pad.

### Kit (`marketing/explainers` on `wip/explainer-kit`)

1. **Text.** Each beat gets a `say` field. In v1, `say` is the beat's caption, so the voice reads what is on screen.
   - On our two examples, English narration of the captions barely changes the timing (1.1–2.0 s of slack per hold).
   - A richer, separate script is v2.
2. **Glossary.** Each topic gets a `glossary.json`: every term with its approved Hindi, Bengali and Telugu form and its spoken form.
   - English technical terms stay in Latin script inside native-script text. Sarvam says romanised Indic text degrades quality.
   - Numbers over 4 digits get commas, and units get spoken forms.
3. **Translate caption by caption.**
   - A post-check confirms every glossary term appears. It matches on the word stem, because Bengali and Telugu attach suffixes.
   - On a miss, retry, then hand-edit.
   - A script check rejects romanised Indic text.
4. **Review before synthesis.**
   - The native reviewer signs a sheet with the English source, the translation and a back-translation.
   - The sheet is shared: the daily session writes it and reads the sign-off directly, so sign-off does not pass through the founder. Today DAILY.md step 7 delivers only to the founder.
   - Two options: a shared artifact with a database, or a Google Sheet through the Drive connector. Which one works for outside reviewers is UNVERIFIED and gets tested in K1.
   - Indic versions run **one day behind** the English pair, so review never blocks the daily delivery.
   - Daily Hindi starts only after one sign-off has gone through the sheet end to end.
5. **Split into sentences** on `.` `!` `?` and the danda `।`.
6. **One REST call per sentence.**
   - Model, speaker, language, pace, temperature, dictionary and 48 kHz WAV are fixed and always sent explicitly. On REST, an omitted model falls back to v3 (the stream and WebSocket schemas say v2), and default speakers differ by model.
   - Errors are handled by `error.code`, as in the product (product item 6). An out-of-credit error stops the run and is never retried.
7. **Measure.** Trim leading and trailing silence and record the trim. Duration = samples ÷ sample rate of the stored clip (item 8).
8. **Store clips durably.** The stored clip is the source of truth.
   - **Why:** every session starts from a fresh clone (DAILY.md step 0), `.gitignore` bans committing any sound, and the same request may not return the same audio. A clip cached only on disk would be gone at the next re-render, which would then get new durations and a different timeline.
   - **Cache key:** sha256 of model, speaker, language, pace, temperature, dictionary version, sample rate, codec and normalised text.
   - **Storage:** each trimmed clip is encoded once to Ogg Opus at 64 kb/s (my choice; about 0.5 MB a minute, roughly 1–2 MB per long cut per language). It is committed to the day's topic branch under `voice/<lang>/<hash>.opus`, with a voice manifest: text, hash, duration, trim and request_id.
   - **Use:** durations come from the decoded stored clip, and the mix uses the same clip.
   - **Repo changes:** allow `voice/` in `.gitignore`; add it to `sync.mjs`'s scope; in DAILY.md step 0, restore `voice/` with earlier days' branches; in step 8, commit it.
   - Sarvam is called only for a hash with no stored clip, and never at render time.
   - The alternative is R2 keyed by the hash, which needs an R2 credential in the daily session.
9. **Timeline** (`kit/src/timeline.ts` L257 on `wip/explainer-kit` head 364ea7d).
   - **Today:** readEnd = typedAt + readTime + extra + extraEach. It is then raised by the items' reading times and the maxCps load (L264–273).
   - **With voice:** readEnd = the later of that value and voiceAt + voiceDur + pad.
   - **Fitting fix:** `fitted()` (`kit/src/runtime.ts` L58–69) adds up to 2 s of extraEach per beat in two passes, and assumes every beat grows. A voice-bound beat would absorb that extra without growing, so cuts could fall short of the window and fail QA. So apply extraEach after the max, as a tail pad on every beat.
   - Frame = round(t × 30). With voice off, timelines must stay byte-identical.
10. **Captions.**
    - Target-language captions appear one sentence at a time, at each voice onset. There is no typewriter under speech.
    - Wherever typing remains, it cuts by grapheme with `Intl.Segmenter`. Today it cuts by UTF-16 unit, which breaks a letter in 32–49% of typed Indic prefixes (local test).
11. **Sound.**
    - Drop the per-word tick cues under speech.
    - Add voice spans to the music bed's duck curve. Today it ducks about −2 dB, and only under typing; set the voice duck by ear.
    - Normalise each clip, then mix. The kit mixes to −14 LUFS; Phase 4's gate is −15 ±1. Aim voiced cuts at −15 so one number serves both.
12. **Fonts.**
    - Commit Noto Sans Devanagari, Bengali and Telugu (SIL OFL 1.1) as woff2 subsets of 50.4, 44.4 and 35.8 KB, beside the existing fonts.
    - Indic glyphs are 15–18 px tall at a 13 px size, against 12 px for Latin, so the caption line pitch goes to about 1.6–1.7 em.
    - These scripts have no italics, so the headline's payoff word uses weight or colour.
    - Labels and quantities stay English, with SI units and international digits, in v1. IBM Plex Mono has no Indic glyphs.
13. **One render per language**, because timings differ.
    - Each language is its own video.
    - YouTube's multi-language audio tracks do not fit. They need an audio-only file about the length of the video, and our lengths differ per language.
14. **New QA checks:**
    - glyph coverage from each subset's character map, and no dotted circle (U+25CC) after shaping;
    - no two clips overlap, and each clip stays inside its beat;
    - caption onset and voice onset in the final MP4 agree within 1 frame (33 ms);
    - SRT/VTT agree within 1 frame;
    - no clipped tails (tail energy), plus a Saaras round trip diffed against the script;
    - loudness, and length windows per language. The windows are set once per language in the WINDOWS tables in `pacing.ts` and `lib.mjs`, and selftest keeps checking that the two tables match. A topic still cannot widen its window (`runtime.ts`), so a cut that runs long gets trimmed.
15. **Make-time ceiling.**
    - Write a 40-minute machine ceiling for the make step into DAILY.md; today it has no ceiling, and its measured-timings section is a placeholder.
    - Measured today: the English wind pair took 1,131 s. Pair + Hindi short is my estimate of about 25–26 min. Pair + Hindi short + Hindi long cut is about 38 min (my estimate).
    - Weekly items go on different days: Hindi long cut on Monday, Bengali short on Wednesday, Telugu short on Friday.
16. **Disclosure.**
    - Post copy says "Narration: AI voice (Sarvam Bulbul)".
    - Counsel's answer on IT Rules 3(3) (owner action 8) also decides whether the videos need an on-screen label. Adding one is a caption-layer change.

### Product (studio)

1. **v1 scope.**
   - Narration plays in the author's editor preview and in exports.
   - Shares, embeds (`/s`, `/e`) and the downloadable HTML play silent, with captions, in v1. `story-player.ts` L48 serves all three, and narration there would mean public per-sentence audio files, which may count as isolated audio under Sarvam's §10.2.
   - The editor fetches clips through signed, short-lived URLs.
   - Ask Sarvam before giving shares a voice.
2. **Text.** The author writes `say=` per step (Phase 3), in English or directly in Hindi, Bengali or Telugu.
   - **Phase 3 must land per-step, per-language timing in the project schema.** Today dwell is per node: `playerConfig` sets `dwell: p.presentation.dwell[n.id]||3.5` (`story-player.ts` L46). A tour can visit the same node twice, and each visit would need different narration and dwell.
3. **Narrate panel.** Pick language and voice. It shows the credit cost before anything runs.
4. **Translation, when the source is English.**
   - The user sees and can edit the translated text before synthesis.
   - Project glossary terms are checked.
   - The text is labelled "Machine translation: check before you teach."
5. **Worker endpoint `/api/voice`.** It runs server-side only, so the key never reaches the browser.
   - **Split** into sentences.
   - **Parallel calls:** up to 4 Sarvam calls at once (my choice). Workers allow 6 open connections per request and R2 get/put count toward them; a 7th connection waits rather than fails.
   - **Cache** in R2 under the same hash key. Clips belong to the org, and AUTH-6 account deletion and data export cover them.
6. **Errors are handled by `error.code`, not by HTTP status.** Sarvam's docs disagree:
   - the billing page says an exhausted balance returns 402;
   - the errors page maps `insufficient_quota_error` ("Credits exhausted") to 429;
   - the OpenAPI spec lists 429 "Quota Exceeded" and no 402 for `/text-to-speech` and `/translate`.

   The handling, by code:
   - **`insufficient_quota_error` on any status, or any 402:** Sarvam is out of credits. Never retry. Pause all voice automatically, refund the job and alert the owner. `VOICE_PAUSED` is a secret the Worker cannot write, so the automatic pause is a flag in the limiter Durable Object. It acts like `VOICE_PAUSED=all` until an Owner clears it after topping up.
   - **`rate_limit_exceeded_error` (429 or 503) and `internal_server_error` (500):** retry with backoff through the token bucket.
   - **`invalid_api_key_error` (403):** an auth failure. Stop and alert; no retry.
   - **`invalid_request_error` (400, 413, 422) and `unprocessable_entity_error` (422):** never retry. Refund and show the error.
   - **Any unknown code:** no retry, refund, alert.
7. **One shared limiter.** Sarvam's rate limits apply to the whole account, shared by every user. Put a Durable Object token bucket and a queue with progress in front of Sarvam. The app has no Durable Objects or Queues today, so this is new infrastructure: bindings, build, and the Miniflare test harness.
8. **Credits** are reserved and refunded like generation jobs. Cache hits cost 0.
9. **Manifest per step and language:** clip URL, duration and sentence offsets.
10. **Player.**
    - dwell[step][lang] = the larger of the current dwell and lead-in + voice + pad, capped at Phase 3's 20 s.
    - **Speed is locked to 1 on narrated projects.** Project speed scales the story clock (`story-player.ts` L467; `video-export.ts` L60, L128), and the clips are measured at 1×. While narration is on, the speed control (a Latte "customize" feature) is disabled, with the note "Narration sets the pace; change the voice pace instead."
    - Steps that would pass the cap are flagged before synthesis, using characters per second calibrated in the spike. The user then splits the step or raises the pace. A pace change re-bills.
    - The editor preview keeps voice in sync through pause, seek and loop.
11. **Captions.**
    - On a narrated step, the caption is drawn from its `say=` sentences, one sentence at a time, at each voice onset.
    - Today the caption is the description, wrapped to at most 7 lines and cut with an ellipsis (`story-player.ts` L124–134, L189). Any sentence that would be cut is blocked before synthesis and must be split.
    - Make typing and ellipsis trimming grapheme-safe (`story-player.ts` L409, L131/L133).
12. **Export.**
    - **A voice track of its own.** Build the voice track separately from the cue sprite. Today `soundtrack()` returns null when there are no cue events or the sprite fails (`story-sound.ts` L50–54), and `exportVideo` turns any audio failure into a silent MP4 (`video-export.ts` L235).
    - **Never a silent narrated MP4.** A narrated export whose audio cannot be encoded fails with a message.
    - **Scheduling.** Fetch the clips and schedule them in an OfflineAudioContext on the video clock. Duck the story cues under voice. With `STORY_SOUND=off`, a narrated MP4 carries the voice and no cues.
    - **Codec delay.**
      - Encode through WebCodecs: AAC where the engine supports it, otherwise the existing Opus fallback.
      - Measure and compensate each codec's start delay (AAC priming, Opus pre-skip), so the 1-frame gate holds.
      - AAC encoding on Firefox and Playwright WebKit is UNVERIFIED.
    - **No WebCodecs.** That path uses MediaRecorder, which records the canvas only (`video-export.ts` L206–210), so a narrated export is refused there.
    - **Captions.** Write SRT/VTT per language from the same schedule.
13. **Fonts in export.** The export draws the snapshot SVG through `<img>`, which cannot see page webfonts.
    - Fix: embed the script subset as a `data:` URI (measured to work in Chromium 141), or draw captions on the canvas.
    - Firefox and WebKit behaviour is UNVERIFIED; the 3-engine browser matrix covers it.
14. **Switches**, each with matrix rows:
    - `VOICE` (off, staff, beta, on): a flag.
    - `VOICE_PAUSED` (`all`, plus `free` only if Espresso voice is chosen): a Worker secret that deploys never write.
    - `VOICE_PROVIDER` (`sarvam` or `google`).
    - **New matrix rows:**
      - Espresso is refused (plan gate, section 5).
      - A downgraded account opens a narrated project read-only and exports it.
      - `STORY_SOUND=off` with `VOICE` on gives voice and no cues.
      - With no AudioEncoder, the narrated export is refused.
      - Shares, embeds and HTML play silent and expose no clip URL.
      - A quota error triggers the automatic pause.
      - AUTH-6 covers the clips.
      - The disclosure is present and cannot be removed.
    - In section 7 of the plan, the `STORY_SOUND=off` row means "no cue audio". Phase 0 exit 7 stays true for exports without narration.
15. **Disclosure, built to India's IT Rules by default, the same on every plan.**
    - **The rule.** MeitY's consolidated text, with the amendment inserted by G.S.R. 120(E) dated 10 Feb 2026, covers an intermediary whose computer resource can create synthetically generated information. Under Rule 3(3)(a)(ii), such content must be:
      - "prominently labelled" with a prominent visible label or, for audio, "a prominently prefixed audio disclosure";
      - embedded with permanent metadata, "to the extent technically feasible, including a unique identifier".
    - **Rule 3(3)(b)** bars the intermediary from enabling removal of either.
    - **Default design:**
      - every narrated export opens with a visible "AI narration" label (or a short prefixed spoken disclosure in that language);
      - it carries permanent MP4 metadata with a unique export ID;
      - no plan or setting removes them.
    - **Counsel decides by 6 Jan** whether we are an intermediary and whether a Bulbul voice is SGI at all. The definition covers content that appears real and "indistinguishable from a natural person or real-world event". Its proviso (b) excludes the good-faith creation of "educational or training materials" that make no false document or record. If the rules do not apply, the disclosure may relax to metadata plus an optional end card.

---

## 4. Costs, with arithmetic

**Assumptions.** Some are UNVERIFIED and get measured in the spike.

- **Prices** are Sarvam pay-as-you-go from sarvam.ai/api-pricing: v3 text-to-speech ₹3.00 per 1,000 characters, v4 Flash ₹2.00, translation ₹2.00, speech-to-text ₹0.49 a minute.
  - Sarvam's docs pricing page differs: speech-to-text ₹30 an hour (₹0.50 a minute, billed per second), Dubbing Pro ₹38 a minute, and no v4 Flash.
  - With the docs figure, totals move by under ₹0.03 per cut.
- **Exchange rate:** ₹95.06 = $1 (ECB, 15 Oct).
- **Indic length:** Indic text is 1.12× the English character count. That is the worst of my samples (Telugu); Hindi and Bengali came out at 0.94×.
- **Retakes:** in the kit, 30% of synthesis is redone.
- **Translation** bills input characters (UNVERIFIED).
- **Narration = the captions.** Measured on the examples: a long cut has about 1,600 English characters, a short about 750.
- **GST:** if Sarvam adds 18% (UNVERIFIED), every Sarvam figure below rises by 18%.

**Long cut (about 5 min), one language, v3:**
- Translate: 1,600 × ₹2.00/1,000 = ₹3.20
- Synthesise: 1,600 × 1.12 = 1,792 characters; × 1.3 for retakes = 2,330; × ₹3.00/1,000 = ₹6.99
- Speech-to-text check: about 2.2 min × ₹0.49 = ₹1.08
- **Total: ₹11.27 (about $0.12).** On v4 Flash, synthesis is ₹4.66, for a total of ₹8.94 (about $0.09).

**Short cut (2–3 min), one language, v3:**
- Translate: 750 × ₹2.00/1,000 = ₹1.50
- Synthesise: 750 × 1.12 × 1.3 = 1,092 characters × ₹3.00/1,000 = ₹3.28
- Speech-to-text check: about 1.0 min × ₹0.49 = ₹0.49
- **Total: ₹5.27 (about $0.055).** On v4 Flash: ₹4.17 (about $0.044).

**Daily pair, all three languages, v3:**
- (11.27 + 5.27) × 3 = **₹49.62 a day (about $0.52); × 30 = ₹1,488.6 a month (about $15.66).**
- With a richer separate script (about 2,700 and 1,300 English characters): about ₹84.4 a day ($0.89), or ₹2,532 a month ($26.6).
- **The recommended cadence:** a Hindi short daily, plus a Hindi long cut, a Bengali short and a Telugu short weekly. Per month: 30 × 5.27 + 4.3 × (11.27 + 5.27 + 5.27) = 158.1 + 93.8 = **₹251.9 (about $2.65).**
- **The spike costs about ₹85–115.** It depends on line length and on how many latency samples we take. The ₹100 signup credit covers most of it. If the credit runs out, the spike records the real out-of-credit response, and the owner then tops up. Nothing from the spike is published.

**Fixed monthly costs, outside the per-character figures:**
- **Native reviewers.**
  - Hindi: 15 min × 30 shorts + 30 min × 4.3 long cuts ≈ 9.7 h.
  - Bengali and Telugu together: 2 × 15 min × 4.3 ≈ 2.2 h.
  - **About 12 h a month.** The rate is UNVERIFIED. At a placeholder ₹300–800 an hour, that is ₹3,500–9,400 (about $37–99) a month, which is more than the Sarvam usage.
- **Sarvam plan fee, product only.**
  - Pro is ₹2,000 a month on sarvam.ai/api-pricing and ₹10,000 in the docs (about $21–105). Which applies is UNVERIFIED.
  - It is needed before educators, because v3 on Starter allows only 30 requests a minute.
  - The kit stays on Starter.
- At beta volume these fixed costs are larger than the characters, so they are part of the 6 Jan gate.

**Per customer minute, one language.** I assume 1,000 Indic characters per narrated minute. Estimates run 700–1,100, so measure it.
- Synthesise on v3: 1,000 × ₹3.00/1,000 = ₹3.00
- Translate from English: 1,000 ÷ 1.12 = 893 characters × ₹2.00/1,000 = ₹1.79
- **Total: ₹4.79 = $0.050.**
- **Worst case** at the meter limit: the source can be up to 1,000 ÷ 0.94 = 1,064 characters, so ₹3.00 + ₹2.13 = ₹5.13 = **$0.054**. With 18% GST, $0.064.
- **Other cases:**
  - Written directly in Hindi, with no translation: ₹3.00 = $0.032.
  - On v4 Flash: ₹2.00 + ₹1.79 = ₹3.79 = $0.040.
  - Google fallback: 1,000 × $30 per million = $0.030, before the free tier.
- **Storage:** one minute of 48 kHz mono 16-bit WAV is 5.76 MB. At $0.015 per GB-month that is about $0.00009 a month, which is negligible.
- **Against a diagram:** the plan's mean-cost gate for an AI diagram is $0.003, so a narrated minute costs about 17–18 times a diagram ($0.050–0.054).
- **Against dubbing:** Sarvam's Dubbing API costs ₹40 a minute ($0.42), about 8 times more. It also needs speech in the source video, which ours do not have.

---

## 5. Pricing and plan fit

- **Meter:** 1 credit = up to 1,000 characters of narration in one language (about one minute), rounded up per job.
  - The credit includes translation and the captions and SRT/VTT in that language.
  - Lines already narrated are free (cache hits); only new or edited lines count.
  - Until Sarvam says how it counts characters, we count Unicode code points, the larger count.
- **Copy:** "One credit = one AI diagram or about one narrated minute in one language." Update `check-pricing` and the copy guard to match.
- **Margin per credit, at the worst case of $0.054.** These are net values per credit after Dodo's fees:

  | Plan | Net value of a credit | Left after voice | Left after voice with 18% GST (UNVERIFIED) |
  |---|---|---|---|
  | Latte monthly | $0.272 | $0.218 | $0.208 |
  | Latte annual | $0.211 | $0.157 | $0.147 |
  | Affogato monthly | $0.148 | $0.094 | $0.084 |
  | Affogato annual | $0.113 | $0.059 | $0.049 |
  | EDU Latte annual | $0.105 | $0.051 | $0.041 |

  The margin is positive on every paid plan. The cost ($0.054, or $0.064 with GST) stays inside the plan's $0.08 paid cap per credit.
- **Plan gates (decide at the ~5 Dec pricing review).** Under today's gates, "credits are the only limit" cannot hold for Espresso:
  - Espresso is view-only today (`edit:false`, `lib/commerce/offer.ts` L12 on `wip/p1-pricing-menu`), and writing `say=` or editing a machine translation is editing.
  - Speed and reopening saved projects are Latte features (the "customize" and "project" intents in `lib/commerce/features.ts`).

  The options:
  - **Recommended: voice is a Latte-and-above feature.**
    - It is a feature gate, and the copy says so.
    - Among paid plans, credits are the only limit, and every paid plan gets all three languages and all voices.
    - Matrix row: on Espresso, `/api/voice` refuses with `plan_required`, and the Narrate panel shows the upgrade.
  - **Alternative (owner's call): Espresso may narrate only AI- or lesson-generated text.**
    - It works through a translation editor that is exempt from the edit gate, plus a browser leak test on 3 engines proving it opens no other edit path.
    - Espresso's 3 credits a month then cost up to $0.162 per free account, $0.004 per credit over the $0.05 free cap.
    - Add a free-voice breaker: if free voice spend passes $20 in a month, set `VOICE_PAUSED=free` until the 1st, while diagrams keep working.
    - Count Sarvam spend in risk R7's free breaker, or meter Espresso at 900 characters a credit ($0.0486).
  - **Either way, any plan can open a narrated project read-only and export it,** so a downgrade never strands paid narration. This is a read-only path past the "project" gate, with its own matrix row and browser leak test.
- **Exports stay ungated.**
  - Once narrated, every export is free and unlimited on every plan: MP4 in 16:9 and 9:16, captions per language, SRT/VTT.
  - A captions-only export needs 0 credits.
  - No plan gets an audio-only export. That is a licence limit for everyone (Sarvam Terms §10.2), not a plan gate.
- **Education discount.**
  - Keep EDU at 50% off Latte annual ($54). Its $0.105 net per credit still covers worst-case voice about 2 times (about 1.6 times with GST).
  - Verify Indian teachers by hand, with the school's UDISE code and a staff ID.
  - Coaching institutes are businesses, so they belong on Affogato, not EDU.
- **India price.** This is an optional test at the ~5 Dec pricing review: for example, Latte at ₹499 a month.
  - Dodo's Adaptive Currency page confirms INR and Localized Pricing. Dodo's pricing page confirms UPI ("Local Debit / Credit Cards and UPI payments in India 4% + 15c + international payment fees").
  - When a Localized Pricing rule matches, an FX fee (4% under $500, 3% to $1,500, 2% above) always comes out of our settlement. Model the test with it.
  - Keep the net value per credit at 1.5 times the worst-case voice cost (about ₹7.7) or more.
  - My check: Latte at ₹499 nets about ₹9–11 a credit, depending on whether GST is inside the price, so it clears ₹7.7. If Sarvam also adds 18% GST, the floor rises to about ₹9.1, which the GST-inside case only just clears.
  - Whether Indian buyers will pay that is UNVERIFIED.
- **Positioning.**
  - Use "Show how it works, in Hindi, Bengali and Telugu." Do not sell it as dubbing.
  - YouTube auto-dubs eligible English videos into all three languages by default, at no stated cost.
  - Sell what dubs do not do: a voice written for the language, animation timed to it, and captions in the same language.
- **Plan conflict.** Phase 5 exit criterion 4 bans the word "classroom". Either use "play it in your lesson, on any screen, offline", or relax the ban.

---

## 6. Phases and dated milestones

The two-lane limit holds: lane A carries product and Explain, lane B carries Explainers. The daily explainer is operations, not a lane.

| When | What | Lane | Founder time |
|---|---|---|---|
| 16–23 Oct | Owner setup (section 9, items 1–3) | none | about 1 h |
| Fri 30 Oct (may slip to Thu 5 Nov at no cost) | **Spike part 1, 1 day:** machine measurements and the billing check. No branch, no PR, no deploy. | outside the lanes | 15 min to read |
| 5–13 Nov | **K1:** `say` and `lang` fields; glossary; voice tool (Sarvam over plain fetch, `error.code` handling, durations, silence trim, durable clip store with the `.gitignore`, `sync.mjs` and DAILY.md changes); translation pass; shared sign-off sheet | B | PR reviews |
| 6–25 Nov | Owner recruits reviewers after the launch: Hindi by Wed 18 Nov, Bengali and Telugu by Wed 25 Nov | none | about 3–5 h in all (my estimate) |
| about 18–20 Nov | **Spike part 2:** blind ratings of voices and translations by the Hindi reviewer, then Bengali and Telugu as those reviewers join | — | none |
| 16–25 Nov | **K2:** narration-first timeline (extraEach after the max; per-language windows), Devanagari captions and fonts, grapheme typing, ducking, Hindi QA checks | B | PR reviews |
| **Thu 26 Nov** | **First Hindi short** (wind turbine), signed off by the Hindi reviewer through the sheet. Hindi shorts daily from Fri 27 Nov, one day behind the English pair, once that first sign-off has gone through end to end. | B | about 5 min a day to upload |
| 26 Nov – 2 Dec | **K3:** Bengali and Telugu fonts, layout, voices and QA; length windows per language; post copy and ledger per language; DAILY.md (40-minute make ceiling, weekday plan); pilot of both examples in all 3 languages | B | |
| **Wed 2 Dec** | **Kit voice exit.** From the week of 7 Dec: Hindi long cut Mon, Bengali short Wed, Telugu short Fri. | — | |
| ~5 Dec | 30-day pricing review: approve the voice meter, copy and plan gate; India price test optional | — | in the review |
| 3 Dec – 6 Jan | **Phase 3, plus about 1.5 days** (my estimate): `say=` per step (not per node) with a `lang`; per-step, per-language timing in the project schema; SRT/VTT built from a per-step schedule (start and end), not from dwell; narrated captions drawn from the `say=` sentences, with a check against the 7-line ellipsis cut | A | as planned |
| **Wed 6 Jan** | **Go/no-go for product voice** (gates below) | — | 30 min |
| 7–13 Jan | Phase 5, Education readiness, done in 1 engineering week | A | as planned |
| 14–27 Jan | **Phase 5b, voice beta part 1:** Worker endpoint with `error.code` handling; R2 cache; Durable Object limiter and queue (new bindings); credits with the SUM ledger, landing by 27 Jan before 6a needs it; Narrate panel and translation editor; plan gate and read-only open; AUTH-6 coverage. Nothing touches `story-player`, `video-export` or `project.ts`, so there is no clash with Phase 4 in lane B. `VOICE=staff`. | A | PR reviews |
| 28 Jan – about 24 Feb | **Phase 5b part 2,** after Phase 4 lands its live-text and FrameSource changes on 27 Jan: schema, player, fonts in export, export, disclosure, SRT/VTT, tests and switch matrix. At 24 days the work ends about 17 Feb; the rest is buffer. **`VOICE=beta` about 24 Feb**, all 3 languages. | A | PR reviews |
| 28 Jan – 24 Feb | **Phase 6a:** AI Explainers beta for Affogato (route, script, checks, 10-credit jobs, release order, `depict`). Exit criteria 1–5 and 8. **Date unchanged.** | B | science reviewer, beta comms |
| 25 Feb – about 24 Mar | **Phase 6b:** 9:16 series export with cover frame, the Compose panel, org-private packs with their isolation test. Exit criteria 6 and 7. | A | 5-creator test sessions |
| Phase 7 | `VOICE=on` after the beta exit, in lane A after 6b | A | |

**Exactly what moves:**
1. **Phase 3** gains about 1.5 days for per-step, per-language narration timing. If that does not fit, the work moves to Phase 5b part 2 (+1.5 days there), and the go/no-go still runs on 6 Jan.
2. **Phase 5** is planned at 1 engineering week (7–13 Jan), the low end of its 1–2 week range.
3. **A new Phase 5b, Voice beta,** runs 14 Jan – about 24 Feb in lane A. It is about 24 engineering days (range 22–26), so `VOICE=beta` is about 24 Feb, not 10 Feb.
4. **The `jobs.credits` column and the SUM-based balance move from Phase 6 into Phase 5b part 1,** delivered by 27 Jan, because voice jobs cost several credits. Phase 6a reuses them. They come first in part 1, because 6a waits on them.
5. **Phase 6 splits into 6a and 6b.**
   - **6a** (lane B, 28 Jan – 24 Feb) exits on criteria 1–5 and 8. The AI Explainers beta for Affogato holds at 24 Feb.
   - **6b** (lane A, 25 Feb – about 24 Mar) exits on criteria 6 (5 creators export a 9:16 MP4) and 7 (a private shape never appears in another org's output).
   - Phase 6 as a whole exits about 24 Mar, not 24 Feb.
   - Each exit includes the cumulative switch matrix as the plan requires. 6b adds the creator-export and private-pack rows.
6. **Lane B dates hold:** 6a on 24 Feb, and Phase 7 with GA in mid-April. 6b ends about 24 Mar, before GA.
7. **Section 7 of the plan gains the VOICE rows** (product item 14). The `STORY_SOUND=off` row now reads "no cue audio".
8. **Priority rule:** if Explainers needs lane A before 24 Feb, voice pauses. If part 2 slips past 24 Feb, `VOICE=beta` slips and 6b starts later by the same amount; 6a is unaffected.

If 6 Jan is a no-go, nothing else moves. Phase 5 keeps its 2 weeks. Phase 6 starts 28 Jan as one phase, with the ledger. The kit keeps making the Indic marketing videos. Phase 3's per-step timing still serves SRT/VTT.

**Go/no-go gates for 6 Jan.** All five must pass:
1. **Licence.** Either Sarvam's written OK for voiceovers in paying customers' exports, or a decision to use Google Chirp 3 HD in the product (+2 days). The written OK must cover:
   - §4.1, §10.2 (including editor-preview clips) and §10.5(d);
   - §10.5(a), the non-compete;
   - v4 Flash, if we use it.
2. **Synthetic-media rules.** Counsel's answer on IT Rules 3(3). If the rules apply, the label and unique ID are built as designed (product item 15). The 14 Jan build starts on that answer.
3. **Demand.** Hindi shorts' average percentage viewed in December is at least the English shorts', or at least 3 educators ask for narration.
4. **Sync.** The kit had 0 sync failures in QA through December.
5. **Fixed cost.** The fixed monthly cost is approved: the Sarvam plan fee (Pro at ₹2,000 or ₹10,000, about $21–105) and reviewer pay.

**Before `VOICE=beta` (about 24 Feb):** Sarvam's data processing agreement (DPA) is in hand, a written answer on the training default has arrived, and the retention and training screenshots are filed.

**Kit exit criteria (2 Dec):**
1. With voice off, both examples' timelines and frames are byte-identical to today.
2. Both examples pass every QA gate, the new ones included, in Hindi, Bengali and Telugu.
3. The reviewer signs off each language with 0 science errors and 0 wrong glossary terms, through the shared sheet and with no relay by the founder.
4. **The worst make day stays within the 40-minute ceiling now written into DAILY.md.** That day is the English pair + a Hindi short + the Hindi long cut, about 38 min by my estimate. If it does not fit, the Hindi long cut replaces that day's Hindi short.
5. **Re-renders are reproducible.** Re-rendering a day from a fresh clone, using only the clips stored on the topic branch, makes 0 Sarvam calls and gives byte-identical timelines.
6. **Out-of-credit stops the run.** A mocked `insufficient_quota_error` stops the run with no retry.

**Phase 5b exit criteria:**
1. **Export in 3 languages.** A 10-step story narrated in each of the 3 languages exports to MP4 in 16:9 and 9:16 on Chromium, WebKit and Firefox, wherever the engine's WebCodecs has an AudioEncoder. Voice and caption onsets, and SRT/VTT, are all within 1 frame for the codec used. On an engine without an AudioEncoder, the narrated export is refused with a message, never exported silent.
2. Exported frames use the Noto subset (pixel probe) and show 0 dotted circles.
3. Editing one step and re-narrating bills only that step's characters (matrix row).
4. 30 accounts narrating at once: no Sarvam 429 reaches a user, and every job completes or refunds.
5. **Billing.** Credits charged = 1,000-character units rounded up, per language per job. p95 cost per credit in `cost_micros` is at most $0.055 before GST, or $0.065 if Sarvam charges GST.
6. **Pause and errors.**
   - `VOICE_PAUSED=all` stops calls within seconds and survives a deploy.
   - A mocked `insufficient_quota_error`, as a 429 and as a 402, pauses all voice automatically and refunds with no retry.
   - A mocked 429 `rate_limit_exceeded_error` is retried.
   - A mocked 403 `invalid_api_key_error` stops.
7. 3 educator pilots each narrate a lesson and export it unaided.
8. With voice off, check-story, check-video and check-studio stay byte-identical.
9. **The new matrix rows in product item 14 are green.** They include:
   - the Espresso refusal;
   - read-only open and export after a downgrade;
   - `STORY_SOUND=off` with voice;
   - speed locked on narrated projects;
   - silent shares with no clip URL;
   - AUTH-6 covering clips;
   - the non-removable disclosure.

### What the spike covers (1 day, about ₹85–115)

- **Part 1 (30 Oct, machine only):**
  - **Measurements:**
    - silence at each end of a clip, and how closely measured duration matches the audible length;
    - whether the same request returns the same audio;
    - REST latency p50 and p95;
    - how many entries `audios` returns, plus channels and bit depth;
    - characters per second per voice;
    - whether English terms and placeholders survive translation;
    - the Opus round trip: whether a clip's decoded length matches the WAV's.
  - **Parameter checks:** whether v4 Flash really accepts pitch, loudness, preprocessing and `dict_id`.
  - **Billing check:** billed characters on the dashboard against our code-point count. If the signup credit runs out, record the HTTP status and `error.code` of the first failed call.
- **Part 2 (about 18–20 Nov, once reviewers join):**
  - **Voices:** 20 STEM lines per language on v3 (2 voices) and v4 Flash (the best persona), rated blind by the reviewers.
  - **Translation bake-off:** Mayura colloquial vs Sarvam-Translate vs Claude with the glossary, rated blind.
  - K1 builds the translation pass with a pluggable engine, so the winner only changes a setting.

---

## 7. Effort

| Item | Days |
|---|---|
| Spike | 1 |
| **Kit, total** | **16** |
| Kit: data model and glossary | 0.5 |
| Kit: voice tool (including `error.code` handling and the durable clip store) | 3 |
| Kit: shared sign-off sheet | 0.5 |
| Kit: narration-first timeline (extraEach after the max, per-language windows) | 2 |
| Kit: Indic captions and fonts | 2.5 |
| Kit: sound (ducking, cues, loudness) | 1.5 |
| Kit: QA checks | 2.5 |
| Kit: make, post and ledger per language; DAILY.md | 1.5 |
| Kit: pilot of both examples in 3 languages | 2 |
| **Phase 3 addition:** per-step, per-language narration timing | 1.5 |
| **Product (Phase 5b), total** | **24 (range 22–26)** |
| Product: Worker endpoint, R2 cache, `error.code` handling, credits (including the SUM ledger moved from Phase 6) | 4.5 |
| Product: Durable Object limiter and queue (new bindings, build and Miniflare harness) | 1.5 |
| Product: schema (manifest and sentence offsets; per-step timing lands in Phase 3) | 1 |
| Product: player (per-step dwell, speed lock, captions from `say=`, editor preview with signed URLs, pause/seek/loop sync) | 4 |
| Product: fonts in export | 2 |
| Product: export (separate voice track, hard failure, codec delay, disclosure label and metadata, SRT/VTT) | 3.5 |
| Product: UI (Narrate panel, translation editor, plan gate, read-only open and export) | 3 |
| Product: AUTH-6 deletion and data export cover the clips | 0.5 |
| Product: tests and switch matrix | 4 |
| Google fallback adapter, only if needed (my estimate) | 2 |

**Kit fit.** Lane B's window is 20 working days, about 17.5 after the half-speed launch week. The kit's 16 days leave about 1.5 days of slack, and K3 has none of it:
- **K1** (about 4.5 effective days) carries 4.
- **K2** (16–25 Nov, 8 days) carries 7: timeline 2, Devanagari captions and fonts 1.5, sound 1.5, Hindi QA 2.
- **K3** (26 Nov – 2 Dec, 5 days) carries 5: Bengali and Telugu captions and fonts 1, their QA 0.5, make and ledger and DAILY.md 1.5, pilot 2.

**Product fit.** Part 1 (14–27 Jan, 10 days) carries 9.5: endpoint, limiter, UI and AUTH-6. Part 2 (from 28 Jan) carries 14.5 and ends about 17 Feb, with buffer to 24 Feb.

**People time:**
- **You:**
  - about 1 h of setup by 23 Oct;
  - about 3–5 h recruiting reviewers between 6 and 25 Nov (my estimate);
  - then about 30 min a week and about 5 min a day of uploads.
  - Sign-offs go to the shared sheet, not through you, so this stays inside R12's limit of about 5 h a week on the owner checklist.
- **Each native reviewer:** about 15 min per short and about 30 min per long cut. That is about 10 h a month for Hindi and about 2 h for Bengali and Telugu together.

---

## 8. Risks and tripwires

| Risk | Mitigation | Tripwire → action |
|---|---|---|
| Technical terms mispronounced | Glossary with spoken forms; English terms in Latin script; one 100-word pronunciation dictionary per language | A wrong term in a published video → add it to the dictionary and re-voice. 3 or more reviewer fixes per video for a week → that language drops to weekly. |
| Science mistranslated | Reviewer signs before synthesis (kit); in the product, an editable translation, the "check before you teach" label and the glossary check | Any science error after publishing → take the video down and fix it. 2 in 30 days → stop that language until the translation engine is re-chosen. |
| Voice licence: §10.5(d) B2B2C; §10.5(a) non-compete; §10.2 standalone audio and free/trial output; circular EULA vs Terms precedence; v4 Flash not named in the licensing table | Written confirmation; Terms that pass Sarvam's bans on to our users; no audio-only export; no generic "type text, get audio" box; silent shares in v1; marketing clips only from paid credits; Google adapter ready | No written OK by 6 Jan → the product uses Chirp 3 HD, or no-go. Sarvam changes its terms → review within a week. |
| India's synthetic-media rules (IT Rules 3(3), G.S.R. 120(E), 10 Feb 2026) | A visible label or prefixed audio disclosure, plus permanent metadata with a unique ID, built in and not removable on any plan; counsel by 6 Jan | Counsel says the rules apply and the design falls short → fix before 14 Jan, or no-go. MeitY amends the rules → review within a week. |
| Cost spike (retakes, abuse, unknown character-counting basis) | Character meter; hash cache; prepaid Sarvam credits as a hard ceiling (an exhausted balance returns `insufficient_quota_error`, shown as HTTP 429 on Sarvam's errors page and 402 on its billing page, so we branch on `error.code` and never retry it); our own spend alerts | Kit spend over ₹500 in a day (normal is ₹5–50) → stop and investigate. p95 cost per credit over $0.06 before GST ($0.071 with GST), or product spend over $25 a day → `VOICE_PAUSED=all`. The spike shows billing by bytes → re-price before the beta. |
| Fixed costs (Sarvam plan fee, reviewer pay) outweigh usage at beta volume | Counted in the 6 Jan gate; the kit stays on Starter | Monthly fixed cost above the approved figure → take it to the next pricing review. |
| Sync drift (clip silence, AAC priming or Opus pre-skip, frame rounding, project speed) | Measured durations from stored clips; trimmed silence; speed locked on narrated projects; onset QA on the final MP4 | Any onset over 1 frame → block delivery or release. |
| A narrated export comes out silent | Voice track separate from the cue sprite; a narrated export fails loudly when audio cannot be encoded, and is refused on the MediaRecorder path; matrix rows | Any narrated MP4 without a voice track → block the release. |
| Re-renders not reproducible | Clips committed to the topic branch and treated as the source of truth | Any re-render that calls Sarvam for an existing hash → fix before the next delivery. |
| Font shaping (broken letters, fallback fonts, dotted circles) | Grapheme typing; committed subsets; `data:` URI fonts; character-map and dotted-circle QA; 3-engine browser matrix | Any dotted circle or missing glyph → block. |
| Model churn (v4 Flash is new; v3 ends on Voice Agents on 10 Nov but stays on the API) | Model and voice pinned in the cache key | Sarvam announces a v3 API deprecation → audition replacements; re-voice future content only (rights to exported audio are perpetual). |
| Rate limits are per account | Durable Object token bucket and queue; Pro plan before educators | 429 `rate_limit_exceeded_error` on more than 2% of calls in a day → upgrade the plan or widen queue spacing. |
| Reviewer bottleneck | Indic runs one day behind English; a shared sign-off sheet with no founder relay | Sign-off later than 24 h twice in a week → that language goes weekly. Review backlog over 3 PRs → pause lane B (R12). |
| Schedule (K3 has no slack; Phase 5b is 22–26 days) | K2 runs to 25 Nov; Phase 5b has buffer to 24 Feb; priority rule | K3 unfinished on 2 Dec → Hindi exits alone, and Bengali and Telugu wait for an owner decision on lane B time. Part 2 unfinished on 24 Feb → `VOICE=beta` and 6b slip by the same amount; 6a is unaffected. |
| YouTube "inauthentic content" (daily, templated, AI-voiced) | The topic never repeats; scripts vary; clear teaching value; no cloned voices | Any monetisation or reused-content notice → stop daily Indic uploads and review. |
| Sarvam becomes a competitor (Content Studio dubbing; possible text-to-video) | `VOICE_PROVIDER` switch | Sarvam launches education text-to-video, or says §10.5(a) covers Narrate → switch the product to Google, or re-evaluate. |
| Data leaves India. Sarvam's Privacy Policy allows transfer to the US (AWS, GCP, Azure) and the EU, and says training is on unless you opt out; the EULA says opt-in. "Azure Central India" hosting is UNVERIFIED. | Retention set to 0 days; training off; DPA; Sarvam listed as a sub-processor with possible onward transfer to the US and EU; no personal data in narration | Customer text sent before the privacy policy is updated, or no DPA and no written training answer by `VOICE=beta` → block the beta. |

---

## 9. Owner actions

1. **By 23 Oct: create a Sarvam account** at sarvam.ai.
   - Under Settings → Workspace → Data retention, set Model APIs to "No retention (0 days)". Retention is set per workspace and stays "indefinite" until an Owner sets it.
   - Under Settings → Organisation → General, switch model training off.
   - Screenshot both.
   - Do not top up yet (see item 4).
2. **By 23 Oct: create an API key and store it only as an environment secret named `SARVAM_API_KEY`.** Never paste it in chat, commits or issues.
   - For the daily explainer sessions: the cloud environment menu in the session title bar → Edit → Network secrets (labelled "API credentials" in older apps), otherwise as an environment variable. New sessions pick it up.
   - For staging and production Workers, before 14 Jan: `wrangler secret put SARVAM_API_KEY`.
   - Keys are per account, so all use shares one balance and one rate limit.
3. **By 23 Oct: email support@sarvam.ai with your org ID** and ask for answers by 6 Jan.
   - **Customer use and the non-compete:**
     - Is voiceover embedded in paying customers' video exports allowed under Terms §4.1 and §10.5(d)?
     - Does a narration feature in a diagram product count as a service that "competes with the Offerings" under §10.5(a)?
   - **Isolated audio (§10.2):** Would a narration-only audio file count as "standalone" under §10.2? Would per-sentence clips served to the author's editor preview?
   - **Signup credits:** Does §10.2's free or trial restriction apply to signup credits? The docs say they carry production rights.
   - **v4 Flash:** Do the licensing table's answers for Bulbul v3 also cover Bulbul v4 Flash?
   - **Precedence:** Which document wins, the EULA or the Terms? Each defers to the other.
   - **Watermark:** Does text-to-speech audio carry a watermark or metadata? Does transcoding WAV to AAC or Opus in MP4 count as tampering?
   - **Training default:** Is model training on or off by default for new organisations? The Privacy Policy says opt-out and the EULA says opt-in.
   - **Data location:** Where is API data processed? The Privacy Policy allows the US and the EU.
   - **Character counting:** How are characters counted for billing: code points, graphemes or bytes?
   - **Out-of-credit response:** Which status and `error.code` does it return: 402, as on the billing page, or 429 `insufficient_quota_error`, as on the errors page?
   - **Plan fees and rate limits:** Which are current: Pro at ₹2,000 or ₹10,000?
   - **Payment:** Is GST added? Are international cards accepted? What is the minimum top-up?
   - **Deprecation:** Is there a v3 deprecation date for the API?
   - **DPA:** Please send the data processing agreement.
4. **By 5 Nov, after spike part 1: top up a small prepaid amount.** Credits never expire but are non-refundable.
5. **From 6 Nov, after the launch: recruit one paid native-speaker reviewer per language,** ideally a science teacher.
   - Hindi by 18 Nov; Bengali and Telugu by 25 Nov.
   - Give each one direct access to the shared sign-off sheet.
6. **By 30 Oct: approve the v1 choices:**
   - narration = the caption text;
   - labels stay English;
   - voice clips are committed to topic branches as Opus;
   - Indic cuts go to YouTube only at first, with a playlist per language on the main channel. Revisit after 30 days.
7. **At the ~5 Dec review,** approve:
   - the credit meter and the copy change;
   - the voice plan gate (Latte and above is recommended);
   - optionally, the India price test with the FX fee modelled.
8. **By 6 Jan: get legal advice on India's IT Rules.** The rule is 3(3), as amended by G.S.R. 120(E) dated 10 Feb 2026 (verified today on MeitY's consolidated text). Ask:
   - whether Archie & Anie is an intermediary under the rule;
   - whether Bulbul narration in educational explainers is synthetically generated information, or falls under proviso (b) for educational materials;
   - whether exports need the visible or prefixed label and a unique ID;
   - whether our own marketing videos need an on-screen label.

   Also approve the fixed monthly cost.
9. **On 6 Jan:** make the go/no-go call and approve the phase moves in section 6, including the Phase 6 split.
10. **By 14 Jan:**
    - Update the privacy policy to list Sarvam as a sub-processor: India, with possible onward transfer to the US and the EU, per Sarvam's Privacy Policy.
    - Add Sarvam's bans to our Terms: no impersonation, no voice cloning, no training on the output, synthetic-audio labelling.
11. **Before `VOICE=beta`:** have the DPA and Sarvam's written answer on the training default in hand.
12. **Before educators use voice:** move to Sarvam Pro or higher once the plan fees are confirmed.

---

## 10. Out of scope (v1)

- **Word-by-word "karaoke" highlighting.** It would need one of:
  - Azure's word boundaries;
  - ElevenLabs' character-level alignment (UNVERIFIED for Bengali and Telugu);
  - offline alignment with Whisper or ElevenLabs Scribe v2 (word-level timestamps in 90+ languages, $0.22 an hour; accuracy in Bengali and Telugu UNVERIFIED).
- Narration in shares, embeds and HTML downloads. Decide after Sarvam answers on §10.2.
- Voice cloning (consent rules; it goes to Phase 8's demand-gated list).
- Languages beyond Hindi, Bengali and Telugu. Marathi and Tamil come next.
- Dubbing uploaded videos, lip sync and avatars.
- Audio-only or stem exports, and YouTube multi-language audio tracks.
- A generic "type text, get audio" box, and streaming or WebSocket voice in the browser.
- Narrating AI Explainer films (decide at Phase 7).
- Indic on-screen labels and numerals, and burned-in bilingual captions. SRT/VTT per language covers bilingual use for now.
- Self-hosted open models; LMS, SCORM and student accounts.

---

## 11. Open risks (not resolvable in this pass)

1. **Synthetic-media rules.** Whether Archie & Anie is an intermediary under IT Rules 3(3), and whether narrated explainers fall under the educational-materials proviso, is a legal question. The design defaults to compliance; counsel decides by 6 Jan. The Gazette itself was not fetched; the MeitY consolidated text was.
2. **Sarvam licence.** §10.5(a) non-compete, §10.2 (isolated files, free/trial output), §10.5(d), v4 Flash rights and the circular precedence all wait on Sarvam's written answer.
3. **Out-of-credit response.** Sarvam's docs contradict each other (402 vs 429 `insufficient_quota_error`). The design handles both. The spike may observe the real response.
4. **Data handling.** The training default (Privacy Policy opt-out vs EULA opt-in) and the processing location ("Azure Central India" is UNVERIFIED; the Privacy Policy allows US and EU transfer) wait on Sarvam and the DPA.
5. **Costs not yet known:** reviewer pay rate, which Pro fee applies (₹2,000 or ₹10,000), GST on Sarvam credits, and the character-counting basis.
6. **Browser audio.** AAC through WebCodecs on Firefox and Playwright WebKit, and `data:` URI fonts in their `<img>` path, are UNVERIFIED. The design falls back to Opus and refuses rather than exporting silent.
7. **Schedule.** K3 has no slack, and the Bengali and Telugu exit on 2 Dec needs both reviewers hired by 25 Nov. Phase 5b's 22–26 days end close to the 24 Feb buffer. Phase 3's 1.5-day addition is my estimate.
8. **Reviewer channel.** Whether a shared artifact or a Google Sheet works for outside reviewers from the daily cloud session is UNVERIFIED until K1 tests it.
9. **Vendor details not re-confirmed:** ElevenLabs alignment accuracy for Bengali and Telugu; Sarvam's comparison rating ElevenLabs best on studio audio; Sarvam's text-to-video "Coming Soon" listing; Sarvam's watermarking.
