# How a car can hang *upside down*: script and sources

> **Founder-directed exception.** DAILY.md section 1.3 rejects brands, products, real people and still-unfolding
> news. The founder explicitly chose this topic for Archie & Anie's first post, so it is a founder-directed exception
> (recorded in `topic.json` as `trend` and `exception`). We mitigate by naming Tesla only as reference (captions that
> attribute a claim, the title, the description; never the persistent header), showing no brand assets, footage,
> tracings or people, attributing every claim with a status chip, and teaching mechanisms that stand on independent
> physics. **Freshness:** the event is one day old; right before posting, re-check tesla.com/roadster and the
> livestream replay, and update the captions or hold the post if Tesla publishes specs or a credible report says a
> segment was staged. A short trademark consult before launch is advisable (not legal advice).

**Why now:** Tesla's livestreamed Roadster re-reveal, Thursday 15 Oct 2026 (about 8:01 pm CDT, 01:01 UTC 16 Oct), at
SpaceX's McGregor test site near Waco, Texas, before a live audience (T1, T2, N1, N5, N6, N13). A prototype climbed a
hook-shaped curved wall, held upside down, then made seconds-long cold-gas thruster hops (N3, N5, N8, N9, N19).

**Editor's brief:** `tesla-research/brief.md` (16 Oct 2026). Every caption below is the brief's section 5 text,
verbatim; source ids are the brief's section 8 (listed at the end, and in `topic.json` `sourcesAll` with URLs).

## The world (one world, two cuts)

Drawn from written descriptions and our own design only; nothing traced from Tesla frames, clips or the attendee
video (`geo.ts` holds the geometry, `world.ts` the beats, `copy.ts` every word).

- **Stage (L1):** a night test-site slab (ground role) with a plain pad; a second plain pad for the hop lane. No
  stands, no people, no Tesla or SpaceX structures or marks.
- **The hook wall (structure role):** 4 m wide; a 10 m-radius rise from the ground to vertical (the same 10 m as the
  `loop` beat), then a 7 m-radius curl over into an overhanging lip at 210 deg: 17 m tall (no height on screen,
  "several storeys" is an estimate). The rise is a solid block with a section face; the overhang is drawn **cut
  away** over its near 3.2 m with a ghost outline, so the car under it can be seen (an isometric view from above
  cannot see the underside of a ceiling).
- **The hero:** a generic two-door roadster, 4.3 x 2.0 x 1.15 m (our choice): a low wedge, a rounded cabin with glass,
  four wheels, no badges, no light signature, no copied body lines, no Tesla red, palette roles only. **Empty seats**
  (no robot, no dummy). Ghosted body (dashed) wherever the insides matter.
- **Underfloor:** floor plate, side/front/rear skirts hanging to a gap (exaggerated), a row of rear fans (blades
  rebuilt from their angle every frame; the count is unlabelled, the ILLUSTRATION tag covers it).
- **Tanks:** carbon-wrapped capsules (power role, wrap bands in the detail token) in the sills, behind the seats and in
  the nose. **Thrusters:** four rear main nozzles and corner nozzles (down, up, sides); placement illustrative.
- **Hop row:** five plain boxes of varied height, the tallest 3.9 m; no vehicle silhouettes.
- **Wing stand:** a generic inverted wing on a post (the `wings` beat).
- **Levels:** L1 the site; L2 the same coordinates close on the parked car, body ghosted (dive from L1 for `fans`);
  bubbles: the true-shape section across the car (`pressure`, `small`), the skirt gap (`skirts`), the nozzle
  (`coldgas`, schematic).

**Drawing vocabulary** (one form per invisible thing, so mono palettes keep every distinction):

| Phenomenon | Drawing |
|---|---|
| Air pulled from under the floor, through the fans and out | stream comets (air, live) along the underfloor paths |
| Leak air under the skirts | short fast comets pointing inward under the skirt |
| Pressure difference | particle density: a dense jittered grid outside, four dots in the slot under the floor |
| Fan spin, the car's roll | fan blades turning; `arcArrow` about the long axis |
| **Weight W** | solid arrow, straight down, labelled WEIGHT (ground role) |
| **Suction** | tick-row of five short arrows toward the surface, to scale (2 W) (air) |
| **Normal force** | hollow-head arrow perpendicular to the surface, at the tyres (structure) |
| **Grip** | dashed arrow along the surface at the tyre contacts, labelled GRIP (structure) |
| **Thrust** | double-shaft arrow opposite the plume, labelled THRUST (power) |
| Gas jets | a pulse at the nozzle and a cone of dots that spread apart as they speed up (air) |
| Landing mist | pale soft puffs, labelled MIST (HOW IT COULD WORK) |
| Gas running out | a draining bar labelled GAS (power) |
| Claim status | mono chips: TESLA SAYS · REPORTED · HOW IT COULD WORK · NOT DISCLOSED · ASSUMED |

All forces share one scale: 1 W = 1.7 m on the world (the `thrust` beat draws both arrows at 0.62 of it, so
4 W and 1 W keep their ratio inside the frame).

**Assumptions** (always on screen as ASSUMED): car mass 2 t (weight W = 19.6 kN), sealed floor 4 m², tyre grip
coefficient about 1.

## Long cut (16:9, `long.ts`): 7 chapters, 17 story beats, 5-line recap, notice, hold, end card

The kit at 0dbd833 (this branch) times it at **5:08 (308.1 s)**, inside the brief's 4:45-5:10. If a slower pace profile pushes it past
5:10, drop `plan`, then `loop` (then `small`); if it comes out under 4:45, add the spare beats `history`, `land`,
`refill` in that order (all three are in `world.ts`).

**Under the paced kit** (wip/explainer-kit at 9bd22e0: the long cut reads at 10 chars/s with 1.5 s between labels)
this full cut times at **7:25**, and the brief's drop order (plan, loop, small) only brings it to about 6:30.
`long-paced.ts` (not bundled) holds a measured selection that fits: 11 story beats in the same 7 chapters, the recap
lines `r-fans`, `r-seconds`, `r-claims`, then the notice: **5:10.0** at 9bd22e0, static QA green in both cuts and the
long-slower check passed. Dropped beyond the brief's order: `skirts`, `roll`, `burn`, recap lines `r-wings` and
`r-gas` (no words change, so no new claims). Keeping `r-wings` costs 3.5-9 s (5:13.5 with chapters 5-6 merged, 5:18.9
with all 7). This is an editorial call for the editor and the builder.

### Ch 1 · What Tesla showed

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `demo` | On 15 October 2026, Tesla showed a prototype car hanging upside down from a curved wall. | Wide night site. The car climbs the hook wall from the pad, past vertical, and holds upside down under the cut-away overhang. Tags `ILLUSTRATION · NOT TO SCALE`, `NO ONE ON BOARD` (label on the empty cabin). | REPORTED | N1, N2, N3, N5, N19 |
| `hop` | Then thrusters pushed it off the wall, rolled it upright, hovered it briefly and set it down. | It drives off the lip, inverted; side jets fire as it rolls upright; four downward jets hold a hover; it lands in mist. Label `MIST (HOW IT COULD WORK)`. | REPORTED | N3, N5, N19 |
| `plan` | Two tricks, two systems: fans to grip the wall, squeezed-gas thrusters to hop. | Ghost body; labels `SUCTION FANS` (fans lit), `GAS TANKS + THRUSTERS` (tanks and nozzles lit). | TESLA SAYS | T3, T6, N5, N2 |

### Ch 2 · Why speed isn't enough

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `loop` | Speed can hold a car on a loop: about 36 km/h atop a 10 m one. But this car stopped. | A ghost 10 m loop continues the wall's rise; a ghost car runs it in real time (energy conserved, 36 km/h at the top) with a velocity arrow and a pull-to-centre arrow. Plate `36 km/h · 10 m LOOP`. Then the hero, still upside down on the overhang: tag `STOPPED`. | REPORTED (the stop) | C1; N3, N5, N8, N9 |
| `wings` | Wings press a car down only while it moves. An F1 car needs about 200 km/h to match its weight. | The wing stand: no air, no arrow (`PARKED: 0`); the air speeds up to 100 km/h (downforce a quarter of the reference line; tag `AIR SLOWED ×10`) and 200 km/h (the arrows reach it: `200 km/h ≈ ITS WEIGHT`). Downforce is a tick-row growing with the square of the speed. The parked car waits at the edge for the dive. | (none) | R5, R13, R14 |

### Ch 3 · The suction trick

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `fans` | Tesla calls it a 'multi-mode suction system': fans pull air out from under the car. | Dive into L2: the parked car, body ghosted, empty seats; comets stream from under the skirts, rearward under the floor, up through the spinning fans and out of the back. | TESLA SAYS | N5, N2, N11 |
| `pressure` | The air outside now presses harder than the thinner air underneath, pinning the car on. | Bubble: the true-shape section across the car (`SECTION · NOT TO SCALE`): dense dots outside, sparse dots in the slot under the floor; pressure arrows into the car from outside, shorter ones from the thin air beneath. | HOW IT COULD WORK | standard physics; R4 |
| `small` | It takes little: about 5% less pressure under a 4 m² floor holds a 2-tonne car. | The same bubble (one continuous drawing): plates `1 ATM` (outside), `ABOUT 5% LESS` (under the floor); the floor lit on the car, plate `4 m² · 2 t (ASSUMED)`. | HOW IT COULD WORK | C1 |
| `skirts` | Skirts seal the edges, so the fans only replace air that leaks in. A tighter seal needs less power. | Bubble on the skirt's lower edge: leak comets stream in under it; dim `GAP (EXAGGERATED)`; the gap opens from the first plate to the second: `5 mm · 1 × POWER`, `20 mm · ABOUT 4 ×`. | HOW IT COULD WORK | P1, C1 |

### Ch 4 · How much grip

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `twog` | Tesla's vehicle engineering VP said it can 'pull up to 2 Gs': suction of twice the car's weight. | The car drives up to the vertical part. Suction tick-row (2 W) pressing it into the wall, weight W straight down along the wall, dashed grip arrows up at the tyres. | TESLA SAYS | N7, N8, N3 |
| `ceiling` | Upside down, gravity cancels half of that, so the tyres press on about as hard as on a road. | The car on the overhang. To scale: suction 2 W up, weight 1 W down, normal force at the tyres (hollow heads); plate `2 W − 1 W = 1 W ON THE TYRES`. | HOW IT COULD WORK | C1 |

### Ch 5 · The thrusters

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `coldgas` | To leave the wall it fires cold-gas thrusters: squeezed gas rushing out of nozzles, no flame. | Ghost body: carbon-wrapped tanks in the voids, label `COPV TANKS · ABOUT 600 L`. Nozzle bubble (`NOZZLE · SCHEMATIC`): tank, valve, narrowing throat, widening bell; gas dots slow and close in the tank, faster and further apart through the nozzle. | TESLA SAYS | T3, T6, N2, R1 |
| `thrust` | Tesla quoted over 80 kN of thrust: about four times the weight of a 2-tonne car. | Rear plumes; `THRUST 4 W` (double shaft) against `WEIGHT 1 W`, one scale; plate `2 t (ASSUMED)`. | TESLA SAYS | N6, N10, R2 |
| `roll` | Thrusters around the edge push in opposite directions to roll the car upright in mid-air. | The car leaves the lip; corner jets fire in opposite pairs (a couple) and an arc arrow turns about the long axis; it rolls upright, hovers and lands. | TESLA SAYS + HOW IT COULD WORK | T6, N7, N15, R1 |

### Ch 6 · Why only seconds

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `burn` | Cold gas is a weak fuel. At 80 kN, more than 100 kg of gas rushes out every second. | The car at the hop lane, rear plumes streaming; plate `ABOUT 115-160 kg/s (ESTIMATE)`. | HOW IT COULD WORK | R1, R3, R6, C1 |
| `seconds` | 600 litres holds roughly 180 to 300 kg of gas: about 1 to 3 seconds at full thrust. | The hop over the five boxes in real time (a 2.25 s flight, one flip), the `GAS` bar draining only while jets fire; plates `PRESSURE NOT DISCLOSED` and `300-700 bar ASSUMED` (the brief's one plate, stacked in two lines so it fits a phone); mist at the landing. | HOW IT COULD WORK | R7, C1 |
| `unknowns` | Tesla hasn't published the car's weight, tank pressure, flight time or refill time. | Ghost body; four plates on the parts concerned: `MASS: NOT DISCLOSED` (body), `TANK PRESSURE: NOT DISCLOSED` (tanks), `FLIGHT TIME: NOT DISCLOSED` (nozzles), `REFILL TIME: NOT DISCLOSED` (the nose tank). | NOT DISCLOSED | N2; research notes |

### Ch 7 · Recap (the establishing framing, one part reopened per line), then the notice

| Beat | Caption | Reopened | Sources |
|---|---|---|---|
| `r-fans` | Fans pull air from under the car. The air outside pins it to the wall. | suction tick-row on the inverted car | N5; physics |
| `r-wings` | Wings need speed. Fans work standing still. | the car's fans lit, suction live | R5, P2 |
| `r-gas` | Squeezed gas rushing out of nozzles pushes the car. No flame. | rear jets | R1, T6 |
| `r-seconds` | Cold gas runs out in seconds: hops, not flights. | ghost body, tanks lit | C1 |
| `r-claims` | Every number here is Tesla's claim until someone independent tests it. | the car lit | brief 7.6 |
| `notice` | Independent explainer. Not affiliated with, sponsored or endorsed by Tesla, Inc. | wide | brief 7.1 |

Then the captionless `hold` (the car under the overhang) and the end card **"Archie & Anie. Coming soon."**

### Spare beats (defined in `world.ts`, in no cut yet)

| Beat | Caption | Chip | Sources |
|---|---|---|---|
| `history` | Fan cars aren't new: racers used them in 1970 and 1978. In 2025, one drove upside down. | (history) | R11, R12, R9 |
| `land` | Just before touchdown, the jets fire downward again to soften the landing. | REPORTED | N5, N19 |
| `even` | Every pipe from the tanks is reportedly the same length, or uneven gas flow would twist the car. | REPORTED | N4 |
| `hover` | Hovering a 2-tonne car takes about 30 kg of gas a second, so a hover lasts seconds too. | HOW IT COULD WORK | C1 |
| `refill` | Tesla says the tanks refill with air. Squeezing it back in costs tens of kWh, by our estimate. | TESLA SAYS + HOW IT COULD WORK | N2, N5, C1 |

## Short cut (9:16, `short.ts`): the brief's selection, tighter text, no new claims

Timed at **2:01 (121.3 s)** by the kit at 0dbd833 (target 2:00-2:20, so one file also fits X). `xDrop: ['small']`
(add `'hop'` if the X trim is still over 2:20). Chapters: `Upside down` (demo, hop), `Grip` (wings, fans, small,
twog), `Hop` (coldgas, seconds), `Honest` (unknowns, notice).

| # | Beat | `short` text |
|---|---|---|
| hook | (title card, from 0.25 s) | It hung upside down. Here's the physics. *(see the note below)* |
| 1 | `demo` | Tesla showed a prototype hanging upside down from a curved wall. No one was inside. |
| 2 | `hop` | Then thrusters pushed it off, rolled it upright and set it down. |
| 3 | `wings` | Wings only push down at speed. Parked, they make nothing. |
| 4 | `fans` | Tesla says fans suck the air out from under the car. |
| 5 | `small` | About 5% less pressure under the floor holds a 2-tonne car. |
| 6 | `twog` | Tesla claims up to 2 g of suction. Upside down, that still leaves road-like grip. |
| 7 | `coldgas` | To hop, it fires cold-gas thrusters: squeezed gas, no flame. |
| 8 | `seconds` | At Tesla's quoted 80 kN, the gas runs out in seconds. Hops, not flights. |
| 9 | `unknowns` | Tesla hasn't published weight, pressure or flight time. Every number is a claim. (plates: mass, tank pressure, flight time) |
| 10 | `notice` | Independent explainer. Not affiliated with Tesla. |
| end | | Archie & Anie. Coming soon. |

**Labels the short leaves out** (its captions already say them, and fewer labels keep it tighter than the long cut,
which the paced kit checks): `NO ONE ON BOARD` (demo), `MIST` (hop), `PARKED: 0` (wings), `1 ATM` (small), the two
pressure plates (seconds) and `REFILL TIME` (unknowns). Measured at 9bd22e0: **2:13.9**, static QA green.

**Hook note:** the kit's title card shows the world's title (`How a car can hang upside down`) and a per-cut
eyebrow; it has no per-cut headline. The short cut sets `eyebrow: "HERE'S THE PHYSICS"` (the full hook line does not
fit the eyebrow's width on a phone). If the fixed kit gains a per-cut hook or title, set it to
`It hung upside down. Here's the physics.` in `short.ts`.

## Numbers and how they were derived (C1, our calculations)

- **Suction needed:** W = 2,000 kg x 9.81 m/s² = 19.6 kN; 19.6 kN / 4 m² = **4.9 kPa**; 4.9 / 101.3 kPa = 4.8%,
  "about 5% less pressure". 2 W needs 9.8 kPa, about 10%.
- **The loop:** at the top of a loop of radius r, speed alone holds the car when v²/r ≥ g:
  v = sqrt(9.81 x 10) = 9.9 m/s = **36 km/h**. (The ghost car in `loop` is drawn with energy conserved: 10 m/s at the
  top, sqrt(10² + 2 x 9.81 x 20) = 22 m/s at the bottom.)
- **On the vertical part:** grip = mu x suction ≥ W; with mu about 1, suction must at least equal the weight; 2 W
  gives margin (R15).
- **Upside down:** tyres carry suction − weight = 2 W − 1 W = **1 W**, the same as on a road; at 1 W of suction there
  is zero grip.
- **Wings:** downforce grows with speed squared (R5): at 100 km/h a quarter of the 200 km/h value; an F1 car needs about
  200 km/h for downforce to equal its weight (R13, R14).
- **Skirt gap and power:** fan power grows with the gap: a 20 mm gap needs about 4 times the power of a 5 mm gap
  (about 73 kW against 18 kW at 1 W); leak air enters at about 90 m/s (P1 for skirts; C1 for the numbers).
- **Thrust to weight:** 80 kN / 19.6 kN = **4.1**, "about four times" (R2); fits Tesla's "4–5x the force the tires can"
  (T4).
- **Gas flow:** 80 kN / (9.81 x 71 s) = **115 kg/s**; at a sea-level specific impulse of 50-71 s the range is about
  115-160 kg/s (R1, R3, R6).
- **Gas on board:** 0.6 m³ x 302-498 kg/m³ (nitrogen at 293 K, 300-700 bar, NIST R7) = **181-299 kg**, "roughly 180 to
  300 kg"; at 115-160 kg/s that is **about 1-3 s** at full thrust. Pressure is NOT DISCLOSED; 300-700 bar is ASSUMED.
- **Hover (spare):** 19.6 kN / (9.81 x 67 s) ≈ **30 kg/s**.
- **Refill (spare):** squeezing about 250 kg of gas back to tank pressure takes at least about 35-40 kWh even with an
  ideal compressor (C1); 700-bar carbon-fibre tanks are production technology (R8).

## Honest motion and tags on screen

- The climb, the loop, the leave-roll-hover-land and the hop are illustrations (`ILLUSTRATION · NOT TO SCALE` in the
  opening beat); the loop ghost and the hop flight run in real time by our physics; Tesla gave no flight times.
- The wing's air comets move 10 times slower than the air, tagged `AIR SLOWED ×10` (`wingAir` in `world.ts`); the
  plates give the air speed.
- The skirt gap and the slot under the floor are exaggerated (`GAP (EXAGGERATED)`, `SECTION · NOT TO SCALE`).

## Misconceptions corrected

- **"It stuck to a vertical wall"** → it drove up a curved wall that goes vertical, then overhangs; there was no flat
  wall that it drove along (`demo`, the world).
- **"It can fly" / sustained flight** → seconds-long thruster hops and a brief hover; "fly" appears only in attributed
  quotes, never in our words (`hop`, `seconds`, recap 4).
- **"Launched"** → Tesla showed, demonstrated, unveiled a **prototype**; production is "2028" (Musk).
- **"Wings could do it"** → wing downforce needs speed and is zero when parked; fan suction does not (`wings`, recap 2).
- **Someone drove it** → no one was aboard; we show an empty seat.

## Left out on purpose (the brief's do-not-use list, section 7)

The 4,700 kg downforce figure; "68 feet", the 3.2 g landing and the 3 s kickflip; 250 kg of gas and 5,500 psi as
facts; 1.26 g tyre grip as a Tesla figure; a "170-degree pitch"; the claim that sub-second 0-60 *requires* thrusters;
the speakers of "Flying cars are real" and the Tony Hawk line; "If safety is your number one goal..." (a podcast, not
the event); "technically autonomous" as a Musk quote; Optimus vs "Starman"; remote-operated vs programmed; pure
nitrogen vs air (we say "compressed gas" / "squeezed gas"); "not magnets" as an independent finding; the McMurtry
"five seconds"; the Autonocion "pre-recorded" claim; the scam-video story; "half the mass" as a vehicle mass. Also
left out: the rear wing (T5, separate from the wall trick), the trims, prices and 0-60 times, the presenters' names
(description only), and any judgement that the demo was fake or proven.

## Delivery copy (from `topic.json` `post`)

- **YouTube title (59):** How Tesla's Roadster hung upside down and hopped, explained (alt: Upside down on a wall: how
  Tesla's Roadster demo worked). Never "FLYING car", "sticks to WALLS", "Official", "Tesla x Archie & Anie".
- **Hook:** It hung upside down. Here's the physics.
- **Lines:** Tesla showed a prototype that hung upside down on a curved wall, then hopped on cold-gas thrusters. / Fans
  thin the air under the floor; the air outside pins the car on. / Squeezed gas pushes it off, but only for seconds.
- **Disclaimer** (description, pinned comment, every 9:16 caption): Independent explainer by Archie & Anie. Not
  affiliated with, sponsored or endorsed by Tesla, Inc. Illustrations are simplified and not to scale.
  *(tools/post.mjs does not print `post.disclaimer` yet: add it to post.md by hand.)*
- **Hashtags:** #Tesla #Physics #Engineering #HowItWorks (X: 1-2).
- **Sources line** (the brief's, by publisher; `topic.json` `sources` carries each with its work so tools/post.mjs
  prints publisher and title): Tesla posts on X (15-16 Oct 2026); Reuters; TechCrunch; MotorTrend; Engadget; Euronews;
  New Atlas; NASA Glenn Research Center; NIST Chemistry WebBook; Tesla patent US 12,377,920 B1.
- **Thumbnail:** our generic car hanging from the overhang with the row of suction tick-arrows; text `NO WINGS. FANS.`;
  no logo, no real frame, no clouds or flight imagery.
- **Platform:** TikTok content-disclosure on; no AI label needed; filter Tesla/Musk crypto-giveaway comment scams;
  never @-tag Tesla or Musk.

## Sources (brief section 8; URLs in `topic.json` `sourcesAll`)

- **Tesla, primary** (read via a mirror; never use their footage): T1 Tesla on X, event announcement (14 Oct); T2
  livestream post (15 Oct); T3 thrusters, "vehicle instead of a vacuum", COPVs (16 Oct 01:22 UTC); T4 "tire grip",
  "4–5x" (01:24); T5 the rear wing (01:26); T6 configurations and specs, cold-gas thrusters, "So...yes, it can fly"
  (01:28); T7 "Real life, baby"; T8 "Do a kickflip!"; T9 Tesla's YouTube clips The Ramp and The Kickflip.
- **Patents:** P1 US 12,377,920 B1 (multi-mode powered aerodynamics, skirts; 5 Aug 2025); P2 US 12,746,987 B1 Electric
  Fan Car (29 Sep 2026, via Electrek and SlashGear).
- **News:** N1 Reuters (via Investing.com); N2 TechCrunch; N3 MotorTrend (Loh, on site, via AOL); N4 MotorTrend
  (Markus, via AOL); N5 Engadget live blog; N6 SlashGear live blog; N7 Euronews; N8 New Atlas; N9 CNN; N10 Jalopnik;
  N11 Electrek (Lambert); N12 Electrek (Dow); N13 Electrek (postponement, announcement); N14 Shacknews; N15 The Drive;
  N16 Not a Tesla App; N17 Teslarati; N18 Fox Business; N19 the attendee phone video (evidence only).
- **Physics and precedent:** R1 Wikipedia, Cold gas thruster; R2 NASA Glenn, thrust-to-weight; R3 NASA Glenn, specific
  impulse; R4 NASA Glenn, rocket thrust summary; R5 NASA Glenn, the lift equation; R6 NASA SmallSat SOA, in-space
  propulsion; R7 NIST Chemistry WebBook, nitrogen isotherm at 293 K; R8 Toyota Mirai 70 MPa tanks; R9 McMurtry,
  upside-down driving; R10 McMurtry Speirling PURE; R11 Petroleum Museum, Chaparral 2J; R12 Motor Sport Magazine,
  Brabham BT46B; R13 University of Leicester, "Ceiling It"; R14 PlanetF1; R15 HyperPhysics, tyre friction.
- **C1** our calculations (`tesla-research/physics_calc.py`, `calc.py`, `verifier-tools/vcalc.py`).
