# Indic voiceovers: spike results (Part 1 measurements, Part 2 packets)

*16 Oct 2026. Machine measurements on `bulbul:v3` and `bulbul:v4-flash` for hi-IN, bn-IN and te-IN over REST, plus the blind-review packets for Part 2. Design: [indic-voiceovers-2026-10-16.md](indic-voiceovers-2026-10-16.md), sections 2–4 and "What the spike covers". Scripts and text results: `scripts/voice-spike/` (no audio, no secrets). Spend ≈ ₹70 by our own count, before any GST.*

---

## 1. Summary

- **Everything worked first time.** 378 logged calls, 0 errors, 0 rate-limit responses at our spacing (one call every 2.2 s).
- **Same request, different audio, every time.** Identical requests never returned identical audio, even at temperature 0.01. Clip length varied by 6–35%. The design's rule holds: the stored clip is the source of truth, and timing comes from it.
- **Three docs claims are wrong in our favour.** `pitch` and `loudness` take effect on v3 and v4 Flash (the docs say v2 only). `dict_id` works on v4 Flash as well as v3 (the limits table says v3 only). All checked by measurement; the dictionary result was also confirmed by speech-to-text.
- **Sarvam-Translate is not usable caption by caption.** In all three languages it turned "fans" into "admirers" and "2 g" into "2 grams". **Mayura (colloquial)** keeps the terms, but 61–63% of its letters are Latin, so it reads like English with Indic grammar, and it made meaning errors too. The glossary-policy translation (mine) kept every term and number; native reviewers still have to rate all three.
- **Pronunciation faults to fix with the dictionary:** "g" is dropped in Telugu on both models; v4 Flash garbles "Skirts" in Hindi and Bengali; one v4 Hindi take said "turns" for "tonne".
- **Not observed:** the out-of-credit response. We never ran out (see section 4).

---

## 2. Licence and data settings (as reported, not seen by me)

- **The founder reports** that Sarvam gave a clean, written licence for our usage on **16 Oct 2026**, and that all the Sarvam owner tasks in section 9 of the design are done. I have not seen the written answer.
- **Please keep Sarvam's written answer in the company records**, with the date and the sender, next to the retention and training screenshots.
- **Before 6 Jan, check that the letter covers each point go/no-go gate 1 needs** (design section 6):
  - §4.1, §10.2 (including per-sentence clips in the editor preview, and output made from signup credits) and §10.5(d) B2B2C use;
  - §10.5(a), the non-compete, for a customer-facing Narrate feature;
  - **Bulbul v4 Flash** by name, since the licensing table names only v3;
  - which document wins, the EULA or the Terms.

  If any point is missing, gate 1 stays open for that point. Marketing use was already allowed under the licensing table.
- **Reported settings:** workspace retention is 0 days and model training is off. The design's beta gate still needs the DPA and Sarvam's written answer on the training default.

---

## 3. Part 1 measurements

All TTS calls used pace 0.9 (except the parameter checks, which used the default 1.0), temperature 0.6 unless stated, 48 kHz WAV, with model, speaker and language always sent. The v4 Flash personas were `ishita_hi_edtech`, `roopa_bn_conversational` and `tarun_te_narration`. The v3 voices were the ones in the brief.

### 3.1 Format and `audios`

- **180 of 180 clips:** 48,000 Hz, mono, 16-bit PCM (WAV format 1). The `data` chunk size in the header matched the bytes on disk every time.
- **`audios` always had exactly 1 entry** (one text in, one WAV out), on both models.
- `speech_sample_rate` 22050 was honoured on both models.

### 3.2 Silence at each end, and measured versus audible length

Silence is measured in 10 ms frames, below the louder of −50 dBFS or the loudest frame − 40 dB.

| Voice | Lead silence, median / max (s) | Tail silence, median / max (s) | Longest pause inside a clip, max (s) |
|---|---|---|---|
| hi v3 shubh | 0.03 / 0.19 | 0.13 / 0.34 | 0.61 |
| hi v3 priya | 0.28 / 0.55 | 0.28 / 0.45 | 0.80 |
| hi v4 ishita_hi_edtech | 0.01 / 0.03 | 0.06 / 0.21 | 0.93 |
| bn v3 rehan | 0.23 / 0.91 | 0.19 / 0.42 | 0.86 |
| bn v3 roopa | 0.23 / 0.64 | 0.22 / 0.66 | 0.58 |
| bn v4 roopa_bn_conversational | 0.01 / 0.04 | 0.07 / 0.11 | 0.61 |
| te v3 shubh | 0.16 / 0.55 | 0.23 / 0.50 | 0.57 |
| te v3 neha | 0.25 / 0.68 | 0.24 / 0.43 | 0.69 |
| te v4 tarun_te_narration | 0.01 / 0.04 | 0.05 / 0.10 | 0.70 |

- **Measured length (samples ÷ rate) includes 0.1–0.6 s of silence on v3**, varying from clip to clip. So the design's trim step matters: untrimmed v3 clips would put up to about 1.3 s of extra silence into a beat.
- **v4 Flash leaves almost no lead-in.** In 10 of its 60 clips, speech energy starts in the first 10 ms, and 1 clip (te, line 18) still has energy in its last 10 ms. Most of those lines begin with a Latin-script word (Skirts, Fans, Fan cars, Suction). Speech-to-text heard every first word, so nothing audible is cut off, but our own lead-in pad is required, and the planned tail-energy QA check will catch abrupt ends.
- No clip had a pause over 1 s inside it. Peaks reach 0 dBFS (at most 1 full-scale sample in 9 clips), so normalising before the mix, as the design says, is needed.

### 3.3 Same request, same audio?

**No.** Three identical requests per language and model, with nothing changed:

| Language | Model | Temperature | Identical audio | Lengths (s) | Spread |
|---|---|---|---|---|---|
| hi | v3 | 0.6 | no | 4.63, 6.25, 4.73 | 35% |
| hi | v4 Flash | 0.6 | no | 7.01, 7.97, 7.10 | 14% (one take had 1.9 s of trailing silence) |
| bn | v3 | 0.6 | no | 5.48, 6.44, 5.96 | 18% |
| bn | v4 Flash | 0.6 | no | 7.02, 7.46, 6.93 | 8% |
| te | v3 | 0.6 | no | 6.24, 6.05, 5.21 | 20% |
| te | v4 Flash | 0.6 | no | 7.64, 7.54, 7.18 | 6% |
| hi | v3 | 0.01 | no | 4.73, 5.02 | 6% |
| hi | v4 Flash | 0.01 | no | 7.19, 6.57 | 9% |

Speech-to-text of the two most different v3 Hindi takes gave the same words, so the length difference is delivery speed, not added or dropped words. One take read "थामे" as "थाने", and one v4 take said "टर्न्स" ("turns") for "tonne". **So a re-synthesis is a different clip, sometimes with different mistakes.** It can only be reviewed and timed after it is made.

### 3.4 REST latency

Successful calls, wall-clock from this container (via the session's proxy), sentences of 50–120 code points:

| Model | n | p50 | p95 | max |
|---|---|---|---|---|
| bulbul:v3 | 147 | 3.92 s | 5.32 s | 6.78 s |
| bulbul:v4-flash | 87 | 3.78 s | 4.96 s | 5.45 s |
| mayura:v1 | 60 | 1.71 s | 1.94 s | 2.78 s |
| sarvam-translate:v1 | 60 | 1.65 s | 1.81 s | 1.85 s |

That is about 48 ms per code point (median) for TTS. v4 Flash is no faster than v3 in practice. For the kit, the rate limit (v3: 30 a minute on Starter), not latency, sets the speed: a long cut of about 20 sentences takes about 1.5 minutes of calls per language.

### 3.5 Characters per second, per voice (pace 0.9)

Code points ÷ audible seconds, over all 20 lines:

| Voice | Code points / audible s | Per minute | Per-clip range |
|---|---|---|---|
| hi v3 shubh | 15.4 | about 920 | 12.7–17.9 |
| hi v3 priya | 11.6 | about 700 | 9.6–13.4 |
| hi v4 ishita_hi_edtech | 11.3 | about 680 | 8.7–13.6 |
| bn v3 rehan | 12.4 | about 740 | 9.1–15.8 |
| bn v3 roopa | 12.6 | about 750 | 10.9–15.9 |
| bn v4 roopa_bn_conversational | 10.9 | about 660 | 9.1–12.5 |
| te v3 shubh | 14.8 | about 890 | 11.7–17.5 |
| te v3 neha | 10.6 | about 640 | 8.4–12.6 |
| te v4 tarun_te_narration | 10.9 | about 650 | 10.0–12.9 |

- **A narrated minute is about 640–920 code points at pace 0.9**, which sits inside the design's 700–1,100 estimate but at its low end. One credit (1,000 characters) is therefore about 1.1–1.6 minutes of speech. The "about one narrated minute" copy is safe for customers; the cost per minute is lower than the design's.
- **Voices differ by up to 45%** (Telugu shubh against neha). The product's "this step will pass the 20 s cap" warning must use the chosen voice's rate, not one number per language.

### 3.6 Do English terms and numbers survive translation?

20 captions per language, translated one at a time (as the kit will). Mayura in `modern-colloquial` mode; Sarvam-Translate supports `formal` only. "Strict" means the term stays in Latin script, as our glossary policy says. "Lenient" also accepts a correct native-script form. 35 glossary uses and 15 numbers per language.

| Language | Engine | Strict | Lenient | Numbers | Latin letters | English words outside the glossary |
|---|---|---|---|---|---|---|
| hi | Claude (glossary policy) | 35/35 | 35/35 | 15/15 | 26% | 2 |
| hi | Mayura colloquial | 35/35 | 35/35 | 15/15 | 61% | 73 |
| hi | Sarvam-Translate | 2/35 | 30/35 | 15/15 | 0% | 0 |
| bn | Claude | 35/35 | 35/35 | 15/15 | 26% | 1 |
| bn | Mayura colloquial | 35/35 | 35/35 | 15/15 | 63% | 84 |
| bn | Sarvam-Translate | 2/35 | 30/35 | 15/15 | 0% | 0 |
| te | Claude | 35/35 | 35/35 | 15/15 | 24% | 1 |
| te | Mayura colloquial | 35/35 | 35/35 | 15/15 | 61% | 79 |
| te | Sarvam-Translate | 2/35 | 27/35 | 15/15 | 0% | 0 |

What the numbers hide, from reading the output:

- **Sarvam-Translate science errors, in all three languages:** "fans" → "admirers" (प्रशंसक, ভক্তরা, అభిమానులు); "2 g" → "2 grams". Also: Telugu "skirts" → petticoats (లంగాలు) and "fans" → viewers in line 8; "jets" → jet planes (Telugu) and gunfire (Hindi गोलीबारी, Bengali গুলি); "flight time" → aeroplane time (Telugu); "full thrust" → full speed; line 17's "one drove upside down" → "a woman drove it upside down" (Hindi and Telugu); "kN" → "के.एन."/"కెఎన్".
- **Mayura colloquial errors:** it is code-mixed far past the policy ("air suck करते हैं", "four times", "Squeezed gas, no flame." left in English). Meaning errors include Hindi line 7 ("2-tonne car चलती है", the car runs), Telugu line 7 (the car "comes down"), and line 17 in all three, where a person drives rather than a fan car.
- **The design's glossary post-check would pass Mayura at 35/35 despite those errors.** A term check cannot catch meaning errors. The reviewer stays essential, and if we want native-script text, the post-check also needs a limit on English words outside the glossary.
- **My translation was written to the policy, and I picked the scoring rule**, so its 35/35 is expected, not proof of quality. It is unreviewed. The blind ratings decide.
- **Indic length is 1.04–1.27× the English** (Mayura 1.04–1.14, Sarvam-Translate 1.10–1.21, mine 1.18–1.27, because numbers are written as words). The design assumed 0.94–1.12×.

### 3.7 Opus round trip

- **Decoded Opus (64 kb/s) has exactly the WAV's sample count in 180 of 180 clips** (ffmpeg/libopus, which removes the pre-skip on decode).
- **But the Ogg container's reported duration (ffprobe) is 6.5 ms longer every time:** the 312-sample pre-skip at 48 kHz. Durations must come from decoded samples, never from container metadata. 6.5 ms is under the 33 ms frame gate, but it would add up if summed across beats.
- Size: 520 KB per minute, matching the design's estimate of about 0.5 MB a minute.

### 3.8 Parameter checks

Hindi test sentence; each parameter sent on its own; no call rejected.

| Parameter | v4 Flash | v3 | Evidence |
|---|---|---|---|
| `pitch` ±0.5 | **accepted and applied** | **accepted and applied** | Median f0, 3 takes each: v4 baseline 217–254 Hz, +0.5: 271–281, −0.5: 203–213. v3 baseline 112–119 Hz, +0.5: 142–157, −0.5: 93–100. |
| `loudness` 2.5 | **accepted and applied** | **accepted and applied** | RMS +6 to +7 dB on v4 (−15 → −8 to −9 dBFS), +4 to +5 dB on v3 |
| `enable_preprocessing` true | accepted, no error | accepted, no error | Effect not measurable from one sentence; the docs say it is always on for v3 and v4 |
| `temperature` 0.01 | accepted | accepted | Does not make output repeatable (3.3) |
| `dict_id` | **works** | **works** | A dictionary mapping "ZQX" to "one two … ten" made the clip 3.5 → 8.6 s (v4) and 3.1 → 4.9 s (v3). Speech-to-text heard the numbers in both "on" clips and "zed queue ex" in both "off" clips. The dictionary was deleted afterwards. |

The docs say pitch and loudness are "bulbul:v2 only", and the dictionary limits table says "bulbul:v3 only". Both are wrong today. Do not rely on undocumented behaviour that may change: keep pitch and loudness at their defaults, and loudness-normalise in our mix.

### 3.9 Pronunciation, from speech-to-text spot checks (18 clips)

- **Telugu "2 g" is read as "రెండు" with the g dropped**, on both v3 shubh and v4 tarun. That changes the science ("up to two" what?). Dictionary entry needed, for example g → జీ.
- **v4 Flash "Skirts":** Hindi "स्कर्स", Bengali "স্কটস"; Telugu v4 "స్కార్టులు". v3 said "स्कर्ट्स"/"স্কার্টস"/"స్కర్ట్స్" correctly.
- **"tonne" → "टर्न्स" ("turns")** in one v4 Hindi take.
- Fans, Fan cars, jets, landing, Tesla, suction and the spoken numbers came back correct in every clip checked.

### 3.10 Billing check

I cannot see the Sarvam dashboard. Characters sent, successful calls only (full per-call log: `scripts/voice-spike/results/calls.jsonl`):

| Model | Calls | Code points | Graphemes | UTF-8 bytes | Our estimate |
|---|---|---|---|---|---|
| bulbul:v3 | 147 | 12,413 | 8,608 | 29,537 | ₹37.24 |
| bulbul:v4-flash | 87 | 7,042 | 4,898 | 16,794 | ₹14.08 |
| mayura:v1 | 60 | 4,422 | 4,422 | 4,422 | ₹8.84 |
| sarvam-translate:v1 | 60 | 4,422 | 4,422 | 4,422 | ₹8.84 |
| saaras:v3 (speech-to-text, 22 clips) | 22 | — | — | — | about ₹1.10 |
| **Total** | | | | | **≈ ₹70.1 before GST** |

**Founder, please compare these with the dashboard's usage page.** How to read it:
- If the dashboard's TTS characters match the code points: billing is by code point, as the design assumes.
- If they match the graphemes (0.69× code points): we over-estimate, which is safe.
- If they match the UTF-8 bytes (2.4× code points): the design's trip wire fires ("billing by bytes → re-price before the beta").

Translation characters are English input, so all three counts are the same there.

### 3.11 Out-of-credit and errors

- **No out-of-credit response was seen**, because the balance never ran out at ≈ ₹70. The 402-versus-429 `insufficient_quota_error` question (open risk 3) is still unanswered by measurement. The client stops on either and never retries (`sarvam.py`).
- **0 non-200 responses in 378 calls**, so no `error.code` was observed at all.

---

## 4. Spend and rate limits

- **≈ ₹70.1 by our count, against the ₹200 cap** and the design's ₹85–115 spike estimate. Part 2's synthesis (₹51) is included, so Part 2 needs no new calls unless a different translation wins and gets re-voiced (about ₹14 per language).
- If the account had only the ₹100 signup credit, about ₹30 should remain. If the dashboard shows a different balance, the billing basis or GST differs from our assumption: record which.
- **Rate limits:** v3 is 30 a minute on Starter; v4 Flash is not listed, so it used the same 2.2 s spacing. Translation ran at 1.15 s spacing (60 a minute). No 429s.

---

## 5. Part 2 packets (sent to the founder)

- **One zip per language:** 60 MP3 clips (192 kb/s from the 48 kHz WAVs), `rating-sheet.csv` and `HOW-TO-RATE.txt`.
  - **Part T (translations):** each line's three translations (Claude, Mayura colloquial, Sarvam-Translate) under fresh random letters. Rated for naturalness and translation accuracy, 1–5.
  - **Part V (voices):** each line spoken by two v3 voices and one v4 Flash persona, under fresh random letters per line. Rated for naturalness and pronunciation of technical terms, 1–5.
- **Synthesised text:** the glossary-policy translation (mine), because it was the only one that met the policy and had no science errors on my read. The choice is provisional. If another engine wins, re-voice the winner (about ₹14 per language).
- **Blindness is partial for translations.** The synthesised text matches one of the three T options, and Mayura's English-heavy style is recognisable. So raters do part T first, before listening.
- **Answer key:** `scripts/voice-spike/results/blind-key.b64`, base64 so that no one reads it by accident. The founder is the Hindi rater, so do not decode it before the Hindi sheet is done. Decode with `base64 -d`.

---

## 6. Recommended defaults (pending the blind ratings)

| Setting | Default | Why |
|---|---|---|
| Model | **bulbul:v3** for the kit; v4 Flash stays the challenger until ratings | v3 is the model the licensing table names, it said "Skirts" correctly, and it is the only model with a narrator across languages. v4 Flash saves ₹1 per 1,000 characters (about ₹0.35 per short) and was not faster. |
| Voices | **Decide from Part V.** Machine data only: shubh is the fastest reader (15 cps); priya, neha and the v4 personas read at 11 cps. | Naturalness needs ears. If one narrator across all three languages matters, test `shubh` in Bengali too (about ₹5). |
| Pace | **0.9** | All measurements here are at 0.9; at that pace every voice is under 1,000 code points a minute. |
| Temperature | **0.6** (the default), sent explicitly | 0.01 did not make takes repeatable, so there is no reason to move off the default. |
| Pitch, loudness | **Not sent** | They work, but are undocumented for v3 and v4; loudness belongs in our mix (−15 LUFS target). |
| Sample rate and format | **48 kHz WAV**, stored as Opus 64 kb/s | As designed; durations from decoded samples. |
| Pronunciation dictionary | **Use it on v3 from K1**, one per language, starting with: g (spoken form per language), Skirts, tonne, kN → kilonewton | `dict_id` is proven to work on both models. |
| Translation engine | **Pending Part T.** Provisional: Claude with the glossary in the prompt. **Do not use Sarvam-Translate caption by caption.** | Science errors in 3.6. Mayura is a candidate only if reviewers accept heavy code-mixing and its meaning errors are rare. |
| Lead-in and tail | **Always add our own lead-in and tail pad** after trimming | v4 Flash often starts speech at sample 0; v3's own silence varies 0–0.9 s. |

---

## 7. Where the measurements contradict the design

1. **Section 2, "v4 Flash's own docs contradict each other on pitch, loudness, preprocessing":** settled. Both models accept all three, and pitch and loudness measurably apply on v3 too, although the docs say v2 only.
2. **Section 2, dictionary "bulbul:v3 only" versus the API reference:** the API reference is right. `dict_id` works on v4 Flash and v3.
3. **Section 4, Indic length 0.94–1.12× English:** measured 1.04–1.27×, with Telugu longest (1.14–1.27×). At the worst ratio (1.27), synthesis cost per cut rises about 13% (long cut on v3: ₹6.99 → about ₹7.93; monthly cadence about ₹252 → about ₹273). That is still small.
4. **Section 4, "1,000 Indic characters per narrated minute":** measured 640–920 at pace 0.9. Cost per narrated minute is about 8–36% lower than the design's figure, and the step-length cap needs a per-voice rate (3.5).
5. **Section 3, kit item 3, the glossary post-check as the main translation guard:** it gives Mayura 35/35 despite its meaning errors (it does flag Sarvam-Translate's lost terms). It is necessary but not sufficient. Add a check on English words outside the glossary, and keep the reviewer as the real gate.
6. **Section 2, "Translation: pick by blind native review", Sarvam-Translate as a candidate:** in caption-by-caption use it makes science errors any reviewer would fail. It can stay in the bake-off for completeness, but it should not be the default even if it rates well on fluency.
7. **Section 3, kit item 8, cache key and reproducibility:** confirmed, not contradicted. Identical requests give different audio (6–35% length spread), so any re-synthesis must be re-reviewed and re-timed.
8. **Section 3, kit item 7, durations:** confirmed with one addition: use decoded samples, not the Opus container's duration, which over-reports by 6.5 ms per clip.
9. **Open risk 3 (out-of-credit response):** still open; not observed.
10. **Section 2, "Until Sarvam answers in writing, publish only clips made from paid top-up credits":** this rule can be dropped only if the written licence (section 2 above) explicitly covers signup credits.

---

## 8. How to re-run

```
export SARVAM_API_KEY=...   # as an environment secret; never in a file
cd scripts/voice-spike
OUT=<scratch dir>
python3 part1.py $OUT        # parameter checks, dictionary, determinism
python3 part1b.py $OUT       # repeat pitch/loudness, speech-to-text on the dictionary clips
python3 translate.py $OUT    # Mayura colloquial + Sarvam-Translate, caption by caption
python3 check_glossary.py $OUT
python3 synth.py $OUT        # 3 voices x 20 lines x 3 languages, pace 0.9
python3 analyze.py $OUT
python3 packets.py $OUT <random seed>
```

Needs Python 3 with `numpy`, `requests` and `regex`, and ffmpeg with libopus and libmp3lame. Audio stays in `$OUT`, outside the repo. (This branch's root `.gitignore` has no audio rule; the ban the design cites is on the kit branch.) The client logs every call and stops on out-of-credit. It refuses to go past ₹180 of estimated spend.
