# How a car can hang *upside down*: script and sources

> **Founder-directed exception.** DAILY.md section 1.3 rejects brands, products, real people and still-unfolding
> news. The founder explicitly chose this topic for Archie & Anie's first post, so it is a founder-directed exception
> (recorded in `topic.json` as `trend` and `exception`). We mitigate by naming Tesla only as reference (captions that
> attribute a claim, the title, the description; never the persistent header), showing no brand assets, footage,
> tracings or people, attributing every claim with a status chip, and teaching mechanisms that stand on independent
> physics. **Freshness:** the event is one day old; right before posting, re-check tesla.com/roadster and the
> livestream replay, and update the captions or hold the post if Tesla publishes specs or a credible report says a
> segment was staged (the builder's re-check of 16 Oct is below, under "Freshness re-check"; Tesla's deleted 'Encore'
> post must not be cited, and a report that a segment was staged or rendered means re-checking the hop and kickflip
> lines: "Polish round note", below). A short trademark
> consult before launch is advisable (not legal advice).
>
> **Founder-decided length (16 Oct 2026).** The long cut runs **about 6:30** (6:00-7:00 allowed for this topic only),
> recorded in `topic.json` `windows` (who, when, why); the kit's duration QA reads it from there and the house window
> (4:40-5:20) is not loosened for any other topic. The brief's full cut runs 7:25 under the paced kit; it drops only
> the three lightest beats in the brief's drop order (`plan`, `loop`, `small`) and keeps the skirt seal, the roll
> upright, the burn time and all five recap lines. The 5:10 selection (`long-paced.ts`) was declined and is removed.
> It lands at **6:51.7** (6:49.8 after the first fact-check, 6:50.8 after the second, +0.9 s in the third), inside
> the window but about 21 s over "about 6:30": dropping the three beats gives 6:30, the
> recap's five reopened parts add their camera moves, and the fact-check's corrections added reading time (longer
> chips and plates, the slowed roll and its seen-from-behind bubble, and 1.5 s more on the fans and the pressure
> section, which keep the long cut at least 1.15 times slower than the short per caption character, as the kit
> requires); the notice and the hold now stay on the last picture and the hold is 3.5 s, which took back 5.7 s.
> Getting nearer 6:30 would mean dropping a kept beat or a recap line, or loosening the kit's camera and reading
> rules.

**Why now:** Tesla's livestreamed Roadster re-reveal, Thursday 15 Oct 2026 (about 8:01 pm CDT, 01:01 UTC 16 Oct), at
SpaceX's McGregor test site near Waco, Texas, before a live audience (T1, T2, N1, N5, N6, N13). A prototype climbed a
hook-shaped curved wall, held upside down, then made seconds-long cold-gas thruster hops (N3, N5, N8, N9, N19).

**Editor's brief:** `tesla-research/brief.md` (16 Oct 2026). Every caption below is the brief's section 5 text,
verbatim, except where the fact-check round of 16 Oct changed it because a source contradicts it or the line claimed
more than its sources (each change is listed under **Changes after the fact-check**, below); source ids are the
brief's section 8 (listed at the end, and in `topic.json` `sourcesAll` with URLs).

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
  four wheels, no badges, no light signature, no copied body lines, no Tesla red, palette roles only. **An empty
  driver's seat** (no robot, no dummy; the passenger seat's place holds a tank, as reported). Ghosted body (dashed)
  wherever the insides matter.
- **Underfloor:** floor plate, side/front/rear skirts hanging to a gap (exaggerated), four rear fans (MotorTrend
  reports four, below the rear bumper; the patent P1 names two central and two outboard; blades rebuilt from their
  angle every frame; the count is unlabelled, the ILLUSTRATION tag covers it).
- **Tanks:** two carbon-wrapped tanks (power role, wrap bands in the detail token), as the presenters described them
  on stage, "there's two of them in the car... a total of 600 liters" (N20), and placed as reported: a squat, almost
  spherical tank behind the seats where the luggage would go (the Thrust version's 200 L, MotorTrend N3) and one twice
  as large in place of the passenger seat (400 L: MotorTrend N3, Top Gear N21, Moravy via InsideEVs N23). Sizes are
  illustrative (the ILLUSTRATION tag) and stay inside the body; the 600 L on screen is Tesla's total. *(Changed in the
  third round: the earlier four capsules in the sills, behind the seats and in the nose did not match "two of them".)*
  **Thrusters**, ten, as Tesla stated (N20; N2) and in the layout MotorTrend reports for the Rocket trim (N3, N4; N10
  "one in each corner to push the car upward"): four rear main nozzles, four pointing down behind the wheels (lift)
  and two at the nose pointing sideways (yaw, never fired here). The roll, as *how it could work*: the lift jets of
  one side fire alone (differential lift: an off-centre push turns the car about its long axis), then the other side's
  stop the turn. The second fact-check removed the four up nozzles the first round had added (no outlet reports them).
  Placement is illustrative.
- **Hop row:** five plain boxes of varied height, the tallest 3.9 m; no vehicle silhouettes.
- **Wing stand:** a generic inverted wing on a post (the `wings` beat).
- **Levels:** L1 the site; L2 the same coordinates close on the parked car, body ghosted (dive from L1 for `fans`);
  bubbles: the true-shape section across the car (`pressure`, `small`), the skirt gap (`skirts`), the nozzle
  (`coldgas`, schematic), the roll seen from behind (`roll`, schematic).

**Drawing vocabulary** (one form per invisible thing, so mono palettes keep every distinction):

| Phenomenon | Drawing |
|---|---|
| Air pulled from under the floor, through the fans and out | stream comets (air, live) along the underfloor paths |
| Leak air under the skirts | short fast comets pointing inward under the skirt |
| Pressure difference | particle density: a dense jittered grid outside, four dots in the slot under the floor |
| Fan spin, the car's roll | fan blades turning; `arcArrow` about the long axis |
| The roll (differential lift) | the lift jets of one side fire alone: an off-centre push that turns the car about its long axis (the other side's lift jets then stop the turn); in the `roll` beat also a bubble `SEEN FROM BEHIND · SLOWED ×3`: the car's section turning about its long axis, the firing side's push (a double-shaft arrow, the thrust's drawing) beside it and a clockwise arc, then the other side's push stopping it, then both lift pushes up for the hover |
| **Weight W** | solid arrow, straight down, labelled WEIGHT (ground role) |
| **Suction** | tick-row of five short arrows toward the surface, to scale (2 W) (air) |
| **Normal force** | hollow-head arrow perpendicular to the surface, at the tyres (structure) |
| **Grip** | dashed arrow along the surface at the tyre contacts, labelled GRIP (structure) |
| **Thrust** | double-shaft arrow opposite the plume, labelled THRUST (power) |
| Gas jets | a pulse at the nozzle and a cone of dots that spread apart as they speed up (air) |
| Landing mist | pale soft puffs, labelled MIST (HOW IT COULD WORK) |
| Gas running out | a draining bar labelled GAS (power) |
| Claim status | mono chips: TESLA SAYS · REPORTED · HOW IT COULD WORK · NOT DISCLOSED · ASSUMED |

All forces share one scale: 1 W = 1.7 m on the world (the `thrust` beat and its recap draw both arrows at 0.45 of
it, so 4 W and 1 W keep their ratio inside the frame and the weight arrow's head ends inside the body, clear of the
near front wheel; at 0.62 it sat on that wheel's rim).

**Assumptions** (always on screen as ASSUMED): car mass 2 t (weight W = 19.6 kN), sealed floor 4 m², tyre grip
coefficient about 1.

## Long cut (16:9, `long.ts`): 7 chapters, 14 story beats, a 5-line recap that reopens each part, notice, hold, end card

Timed by the paced kit (profile `long`: 10 characters a second, labels 1.5 s apart, 2-3.2 s camera moves) at
**6:51.7 (411.7 s)**, inside the founder's 6:00-7:00 for this topic (`topic.json` `windows`). The brief's full cut
(17 story beats) runs 7:25; dropping `plan`, `loop` and `small` (the brief's drop order) brings it to 6:30, the
recap's five reopened parts (each its own shot, the camera easing 2.0-3.2 s to it) add 12.5 s, and the first
fact-check's corrections add about 7.5 s of reading and the roll bubble 1.3 s (the notice and the 3.5 s hold, which
stay on the last picture, gave back 5.7 s). The second fact-check left it about a second longer (+1.0 s): the wings chip
(+1.7 s of reading load), the version-labelled unknowns plates (+3.4 s), the thrust's move to the landed car (+1.2 s),
the hop's later landing and MIST label (+0.35 s) and the roll's longer hold (+0.2 s), against the seconds beat's single
plate and shorter line (-3.2 s), the burn beat's and the `r-gas` recap's shorter camera moves (-1.2 s, -0.7 s) and the
shorter tanks label (-0.7 s). The third added 0.9 s: "FOR NOW" on the refill plate (+0.8 s of reading load) and the
seconds line's what-if wording (+0.1 s). Chapters: 0:00, 0:44, 1:12, 2:16, 3:00, 4:05, 5:17. `long.ts` gives `fans` 1 s and `pressure` 0.5 s more reading hold: the longer
corrected captions had brought the long cut to 1.147 times the short's seconds per caption character, under the kit's
1.15 (`long-slower`); it is now 1.150 (0.1573 against 0.1368 s: the short's hop gained 0.4 s of rest in the third
round, which is as much as the ratio allows).
Captions, chips and sources are the brief's except the corrections marked *changed*; the three dropped beats stay in
`world.ts` (`small` is in the short cut) and are marked *not in the long cut* in the tables. The `wings` beat now follows the landing, so the car waits parked by the wing
stand (no drive down the wall).

### Ch 1 · What Tesla showed

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `demo` | On 15 October 2026, Tesla showed a prototype car hanging upside down from a curved wall. | Wide night site. The car climbs the hook wall from the pad, past vertical, and holds upside down under the cut-away overhang. Tags `ILLUSTRATION · NOT TO SCALE`, `NO ONE ON BOARD` (label on the empty cabin). | REPORTED | N1, N2, N3, N5, N19 |
| `hop` | Then it left the wall upside down; thrusters rolled it upright, hovered it briefly and set it down. *(changed: the brief's "thrusters pushed it off the wall" is not in the sources)* | A second after the chip it drives off the lip, inverted, no jet firing (the caption's leader, on the car at the lip, withdraws into its plate as the car leaves); in mid-air the lift jets of one side fire alone as it rolls upright, then the other side's stop the turn; four downward jets hold a hover; it lands in mist. Label `MIST (HOW IT COULD WORK)`, after the landing. | REPORTED | N3, N5, N6, N19 |
| `plan` *(not in the long cut: the brief's first drop)* | Two tricks, two systems: fans to grip the wall, squeezed-gas thrusters to hop. | Ghost body; labels `SUCTION FANS` (fans lit), `GAS TANKS + THRUSTERS` (tanks and nozzles lit). | TESLA SAYS | T3, T6, N5, N2 |

### Ch 2 · Why speed isn't enough

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `loop` *(not in the long cut: the brief's second drop)* | Speed can hold a car on a loop: about 36 km/h atop a 10 m one. But this car stopped. | A ghost 10 m loop continues the wall's rise; a ghost car runs it in real time (energy conserved, 36 km/h at the top) with a velocity arrow and a pull-to-centre arrow. Plate `36 km/h · 10 m LOOP`. Then the hero, still upside down on the overhang: tag `STOPPED`. | REPORTED (the stop) | C1; N3, N5, N8, N9 |
| `wings` | Wings press a car down only while it moves. An F1 car needs about 200 km/h to match its weight. | The wing stand: no air, no arrow (`PARKED: 0`); the air speeds up to 100 km/h (downforce a quarter of the reference line; tag `AIR SLOWED ×10`) and 200 km/h (the arrows reach it: `200 km/h ≈ ITS WEIGHT`; the short cut, whose caption does not name F1, shows `F1 CAR: 200 km/h ≈ ITS WEIGHT`). Downforce is a tick-row growing with the square of the speed. The parked car waits at the edge for the dive. | HOW IT COULD WORK, after the plates *(added in the second fact-check: every physics part is labelled; the F1 figure is PlanetF1's, now also in the sources line)* | R5, R13, R14 |

### Ch 3 · The suction trick

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `fans` | Tesla calls it a 'multi-mode suction system': fans pull air out from under the car. | Dive into L2: the parked car, body ghosted, empty seats; comets stream from under the skirts, rearward under the floor, up through the spinning fans and out of the back. | TESLA SAYS | N5, N2, N11 |
| `pressure` | The air outside now presses harder than the thinner air underneath, pinning the car on. | Bubble: the true-shape section across the car (`SECTION · NOT TO SCALE`): dense dots outside, sparse dots in the slot under the floor; pressure arrows into the car from outside, shorter ones from the thin air beneath. | HOW IT COULD WORK | standard physics; R4 |
| `small` *(short cut only: the brief's third drop from the long cut)* | It takes little: about 5% less pressure under a 4 m² floor holds a 2-tonne car. | The same bubble (one continuous drawing): plates `1 ATM` (outside), `ABOUT 5% LESS` (under the floor); the floor lit on the car, plate `4 m² · 2 t (ASSUMED)`. | HOW IT COULD WORK | C1 |
| `skirts` | Skirts seal the edges, so the fans only replace air that leaks in. A tighter seal needs less power. | Bubble on the skirt's lower edge: leak comets stream in under it; dim `GAP (EXAGGERATED)`; the gap opens from the first plate to the second: `5 mm · 1 × POWER`, `20 mm · ABOUT 4 ×`. | HOW IT COULD WORK | P1, C1 |

### Ch 4 · How much grip

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `twog` | Tesla's vehicle engineering VP said it can 'pull up to 2 Gs': suction of twice the car's weight. | The car drives up to the vertical part. Suction tick-row (2 W) pressing it into the wall, weight W straight down along the wall, dashed grip arrows up at the tyres. `SUCTION 2 W` above the row, `WEIGHT` below the weight arrow's tip, clear of every arrowhead. | TESLA SAYS (the short cut, whose caption adds our inference, shows TESLA SAYS + HOW IT COULD WORK) | N7, N8, N3 |
| `ceiling` | Upside down, gravity cancels half of that, so the tyres press on about as hard as on a road. | The car on the overhang. To scale: suction 2 W up, weight 1 W down, the tyres' push at each axle (hollow heads, 0.5 W each, 1 W in all); plate `2 W − 1 W = 1 W ON THE TYRES`; the caption's leader on the car. | HOW IT COULD WORK | C1 |

### Ch 5 · The thrusters

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `coldgas` | To hop and roll, it fires cold-gas thrusters: squeezed gas rushing out of nozzles, no flame. *(changed: "To leave the wall" claimed the thrusters pushed it off)* | Ghost body: the two carbon-wrapped tanks (behind the seats; in place of the passenger seat), label `GAS TANKS · 600 L` on the larger one (the short: `TANKS · 600 L`, right of the zoom cone; Tesla's own "a total of 600 liters", N20). Nozzle bubble (`NOZZLE · HOW IT COULD WORK`: Tesla never described its nozzles; in 16:9 its chip sits at the rim's upper right, clear of the zoom cone's lines): tank, valve, narrowing throat, widening bell; gas dots slow and close in the tank, faster and further apart through the nozzle. The zoom cone is drawn under the plates. | TESLA SAYS | T3, T6, N2, N20, R1 |
| `roll` | Thrusters on one side fire to roll it upright in mid-air; the other side stops the roll. *(changed twice: the first round's "push in opposite directions" needed up nozzles no outlet reports)* | First a bubble opens beside the overhang, `SEEN FROM BEHIND · SLOWED ×3`: the car's section, upside down, its two lift nozzles marked. Then the caption and its chip; a second later the car leaves the lip and the roll plays at a third of its speed, in the scene and in the bubble together: the lift jets of one side fire alone (in the bubble their push beside that side and a clockwise arc), then the other side's stop the turn; upright, both lift jets hover it (both pushes up); the slowing ends, the bubble fades out as one piece and the car lands. The caption's leader withdraws as the car leaves the lip. | TESLA SAYS + HOW IT COULD WORK | T6, N7, N15, R1; layout N3, N4, N10, N20 |
| `thrust` | Tesla quoted over 80 kN of thrust: about four times the weight of a 2-tonne car. | *(moved after the roll and onto the landed car, on the ground: on the overhang its plume and the arrow toward the lip read as "the thrusters pushed it off")* The body ghosts; rear plumes back toward the wall; `THRUST 4 W` (double shaft) forward from the nose against `WEIGHT 1 W` down from the centre of mass, one scale (0.45 of the site's, so the weight arrow's head ends inside the body, clear of the near front wheel); plate `2 t (ASSUMED)` under the WEIGHT label. | TESLA SAYS + HOW IT COULD WORK (80 kN is Tesla's; four times a 2-tonne car is our arithmetic) | N6, N10, R2, T4 |

### Ch 6 · Why only seconds

| Beat | Caption | On screen | Chip | Sources |
|---|---|---|---|---|
| `burn` | Cold gas is a weak propellant. At 80 kN, more than 100 kg of gas rushes out every second. *(changed: nothing burns, so not "fuel")* | The car at the hop lane, rear plumes streaming; plate `ROUGHLY 110-160 kg/s (ESTIMATE)`. | HOW IT COULD WORK | R1, R3, R6, C1 |
| `seconds` | Tesla says about 250 kg of gas. At a full 80 kN, it would last only about 2 seconds. *(changed three times: the first round computed 300 kg at the tanks' 10,000 psi rating, a capacity ("up to"), which contradicted Tesla's own on-stage "about 250 kilos of air", N20; the third made it a what-if at full thrust, so the 200 L model's reported five seconds of boost, far below full thrust, does not read as a contradiction)* | First the chip, then the `GAS` bar; a label gap later the hop over the five boxes in real time (a 2.25 s hop, one flip), the bar draining only while jets fire, nearly empty at the landing, nothing else arriving; the caption's leader withdraws as the car pulls away; mist at the landing, inside the safe margin. | TESLA SAYS + HOW IT COULD WORK | N20, N2, N6, C1 |
| `unknowns` | Tesla hasn't said how long a hop lasts. Weight, pressure and refill time come from reports. *(changed twice: N3 gave a target weight and the tanks' rating; then N21-N23 showed the weight is the base model's and gave the 200 L model's refill)* | Ghost body; a list of plates under the car, no leaders (the weight and refill plates are about other versions, so nothing on the stunt car is tied to them); the nozzles light for the first, the tanks for the third: `HOP TIME: NOT DISCLOSED`, `BASE MODEL: 1,700 kg TARGET (REPORTED)`, `TANKS: UP TO 10,000 psi (REPORTED)`, `200 L MODEL: ABOUT 5 s OF BOOST, 2-6 h REFILL FOR NOW (REPORTED)` (the last also answers "five seconds of boost" in the news: that is the 200 L model at far less than full thrust; FOR NOW is Moravy's "currently", with a 30-minute goal). | (none: each plate carries its own status) | N3, N21, N22, N23; N2, T3 |

### Ch 7 · Recap (each line reopens its part where it happened), then the notice

| Beat | Caption | Reopened (its own shot) | Sources |
|---|---|---|---|
| `r-fans` | Fans pull air from under the car. The air outside pins it to the wall. | the car under the overhang, body ghosted: air streaming out from under the floor through the lit fans, the suction row (2 W) up to the surface | N5; physics |
| `r-wings` | Wings need speed. Fans work standing still. | the wing stand at rest (no air, no downforce, the dashed weight line) beside the parked car, whose fans run and press it down (2 W) | R5, P2 |
| `r-gas` | Squeezed gas rushing out of nozzles pushes the car. No flame. | the landed car on the ground, where the thrust beat drew it: tanks and nozzles lit in the ghosted body, gas streaming out of the rear nozzles, the THRUST arrow (4 W, same scale) | R1, T6 |
| `r-seconds` | Cold gas runs out in seconds: hops, not flights. | the hop over the row again, the `GAS` bar draining only while the jets fire, nearly empty at the landing (the leader withdraws as the car pulls away); mist at the landing | C1 |
| `r-claims` | Tesla's numbers here are claims until someone independent tests them. *(changed: "every number here" called our estimates and assumptions Tesla's)* | the demo itself: the car held under the overhang, lit, its fans' air still running (rest strength), a slow push; the leader on the car | brief 7.6 |
| `notice` | Independent explainer. Not affiliated with, sponsored or endorsed by Tesla, Inc. | the same picture (no glide back: `holdCam`), the push carrying on, the air still running; tag `ILLUSTRATION · NOT TO SCALE` (the brief 7.1 disclaimer's last sentence) | brief 7.1 |

Then the captionless `hold` (3.5 s on the same picture, its air running) and the end card **"Archie & Anie. Coming
soon."** (The first render failed QA's frozen-picture check in `r-claims` and `notice`, which had nothing moving for
7-8 s; the running air and the push fixed it.)

### Spare beats (defined in `world.ts`, in no cut yet)

| Beat | Caption | Chip | Sources |
|---|---|---|---|
| `history` | Fan cars aren't new: racers used them in 1970 and 1978. In 2025, one drove upside down. | (history) | R11, R12, R9 |
| `land` | Just before touchdown, the jets fire downward again to soften the landing. | REPORTED | N5, N19 |
| `even` | Every pipe from the tanks is reportedly the same length, or uneven gas flow would twist the car. | REPORTED | N4 |
| `hover` | Hovering a 2-tonne car takes about 30 kg of gas a second, so a hover lasts seconds too. | HOW IT COULD WORK | C1 |
| `refill` | Tesla says the tanks refill with air. Squeezing it back in costs tens of kWh, by our estimate. | TESLA SAYS + HOW IT COULD WORK | N2, N5, C1 |

## Short cut (9:16, `short.ts`): the brief's selection, tighter text, no new claims

Timed by the paced kit (profile `short`) at **2:18.9** (2:16.8 after the first fact-check; the second added the hop's
second of hold, the wings chip and the version-labelled plates; the third 0.4 s more rest after the hop's landing):
inside the brief's 2:00-2:20, so
one file also fits X's 2:20 (QA `x-limit` passes) and no X trim is needed (`xDrop: ['small']` stays ready; add `'hop'` if an X trim is ever still over 2:20). Chapters: `Upside down` (demo, hop), `Grip` (wings, fans, small,
twog), `Hop` (coldgas, seconds), `Honest` (unknowns, notice).

| # | Beat | `short` text |
|---|---|---|
| hook | (title card, from 0.25 s) | It hung upside down. Here's the physics. |
| 1 | `demo` | Tesla showed a prototype hanging upside down from a curved wall. No one was inside. |
| 2 | `hop` | Then it left the wall; thrusters rolled it upright and set it down. *(changed, as the long; the car leaves a second after its chip, and the beat holds 1.4 s more, so it lands inside it and rests about 1.1 s before the camera moves on)* |
| 3 | `wings` | Wings only push down at speed. Parked, they make nothing. (chip HOW IT COULD WORK under the caption band) |
| 4 | `fans` | Tesla says fans suck the air out from under the car. |
| 5 | `small` | About 5% less pressure under the floor holds a 2-tonne car. (the chip and `4 m² · 2 t (ASSUMED)` between the caption band and the bubble, off the zoom cone; the bubble's `SECTION · NOT TO SCALE` at its upper right, where no cone line meets the rim) |
| 6 | `twog` | Tesla claims up to 2 g of suction. Upside down, that still leaves road-like grip. (chip TESLA SAYS + HOW IT COULD WORK: the second sentence is our inference) |
| 7 | `coldgas` | To hop, it fires cold-gas thrusters: squeezed gas, no flame. (`TANKS · 600 L` right of the zoom cone) |
| 8 | `seconds` | At Tesla's quoted 80 kN, the gas runs out in seconds. Hops, not flights. (chip TESLA SAYS + HOW IT COULD WORK) |
| 9 | `unknowns` | Tesla hasn't said how long a hop lasts. Tesla's numbers are claims. *(changed)* (a list of plates: hop time not disclosed, the base model's reported target weight, the tanks' reported rating) |
| 10 | `notice` | Independent explainer. Not affiliated with Tesla. |
| end | | Archie & Anie. Coming soon. |

**Labels the short leaves out** (its captions already say them, and fewer labels keep it tighter than the long cut,
which the paced kit checks): `NO ONE ON BOARD` (demo), `MIST` (hop), `PARKED: 0` (wings), `1 ATM` (small),
`SUCTION 2 W` (twog), the 200 L model's plate (unknowns) and the notice's not-to-scale tag (the
opening's ILLUSTRATION tag and every vertical caption carry it). The short opens on the car already hanging (its
first frame is often the cover), and its notice and hold stay on its last picture, the car parked after its hop.

**The hook:** the brief's line, verbatim, is the short cut's title card: `headline: "It hung upside down. Here's the
*physics.*"` in `short.ts` (the kit's per-cut headline, added for this topic; the examples are unchanged). It is on
screen from 0.25 s over the world running at full strength, held for its full reading time (4.6 s at the short
cut's pace, because it leaves the screen), then it fades while the world's title `How a car can hang upside down`
fades into the header, where it stays. That holding time puts the first caption at 7.9 s rather than the runbook's
"about 4 s", the price of reading the hook in full; there is text to read from 0.25 s.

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
  (T4). The reported 1,700 kg target (N3) is the lightest, base model's (N21, N22): at that mass 80 kN / 16.7 kN =
  4.8. The 2 t stays our ASSUMED mass: the stunt car's mass is not disclosed, and it carried about 250 kg of gas
  besides (N20).
- **Gas flow:** 80 kN / (9.81 x 71 s) = **115 kg/s**; at a sea-level specific impulse of 50-71 s, 115-163 kg/s:
  "roughly 110-160 kg/s" (R1, R3, R6).
- **Gas on board:** Tesla's presenters, on stage: "there's two of them in the car. They are a total of 600 liters.
  There's about 250 kilos of air" (Hagerty, N20; Not a Tesla App, N16, the same). At 113-163 kg/s that is 250 / 163 =
  1.5 s to 250 / 113 = 2.2 s at a full 80 kN: **"about 2 seconds"**, said as a what-if ("it would last"): it is the
  gas spent at full thrust, not a hop's length. The 10,000 psi MotorTrend reports is the
  tanks' rating ("up to", N3), not the fill: 600 L of nitrogen at 690 bar would hold about 297 kg (NIST R7: 494.9
  kg/m³), so Tesla's 250 kg implies about 417 kg/m³, roughly 500 bar. (EVXL reports a "Thruster · 5,500 PSI" readout,
  about 380 bar, in a Tesla photo, N24: 600 L at 380 bar would be about 213 kg; not used.) The first fact-check's
  "about 300 kg at 10,000 psi, 2 to 3 seconds" computed at the rating and contradicted Tesla's own figure.
- **The 200 L model's boost:** Moravy, in Top Gear's video (InsideEVs, N23): "roughly five seconds of boost" before a
  refill; Top Gear: "emptied in just six seconds" (N21). At the full 80 kN, five seconds would take about 80 kN x 5 s /
  (9.81 x 71 s) = 574 kg of gas, more than twice the 600 L car's 250 kg: the boost runs at far less than full thrust
  (80 kN is a peak). On screen it is the 200 L model's plate (REPORTED), after our full-thrust what-if.
- **Hover (spare):** 19.6 kN / (9.81 x 67 s) ≈ **30 kg/s**.
- **Refill (spare):** squeezing about 250 kg of gas back to tank pressure takes at least about 35-40 kWh even with an
  ideal compressor (C1); 700-bar carbon-fibre tanks are production technology (R8).

## Honest motion and tags on screen

- The climb, the loop, the leave-roll-hover-land and the hop are illustrations (`ILLUSTRATION · NOT TO SCALE` in the
  opening beat); the loop ghost and the kickflip hop run in real time by our physics; Tesla gave no hop times for the
  600 L car (the 200 L model's boost is reported: unknowns).
- The wing's air comets move 10 times slower than the air, tagged `AIR SLOWED ×10` (`wingAir` in `world.ts`); the
  plates give the air speed.
- The `roll` beat replays the leave with its roll and the start of the hover at a third of real speed (`WARP` in
  `world.ts`; the jets' gas runs on the slowed clock too). Its bubble's chip, up before the caption, says
  `SEEN FROM BEHIND · SLOWED ×3`, and the bubble fades out as the slowing ends, so all it shows is slowed (the first
  round's separate `SLOWED ×3` tag arrived 1.4 s into the roll). The `hop` beat shows it at real speed.
- The `GAS` gauge in `seconds` and `r-seconds` drains only while jets fire and is nearly empty (8%) at the landing: the
  hop spends the gas; it is a drawing of "runs out in seconds", not a measured fill.
- A caption's leader withdraws into its plate when the car leaves the spot it points at (`hop`, `roll`, `seconds`,
  `r-seconds`), so no leader points at an empty lip or lane; the plate stays where it is.
- The skirt gap and the slot under the floor are exaggerated (`GAP (EXAGGERATED)`, `SECTION · NOT TO SCALE`).
- Every drawing of an invisible thing that carries meaning registers as a mark with the colour it is drawn on (the
  darker tone of the wall or the slab, the bubble's surface, the tank): force arrows, the suction rows, the
  underfloor and leak comets, the section and nozzle dots, the gas jets, the mist outline and the gauge. Every force
  arrow's head is a keep-clear box (`K.keepClear`), so no label may cover it, and the car's movement is declared as
  the beat's action (`K.action`), so no label arrives while it moves. The kit's
  mark-contrast QA (3:1, WCAG 1.4.11) checks them on every rendered frame. Across all eight palettes the lowest is the
  THRUST arrow at 3.09:1 (colour-light); the only failure found, the landing mist's outline at 0.85 opacity (2.7:1 on
  the slab in colour-light), is fixed by drawing the cloud at full strength.

## Misconceptions corrected

- **"It stuck to a vertical wall"** → it drove up a curved wall that goes vertical, then overhangs; there was no flat
  wall that it drove along (`demo`, the world).
- **"It can fly" / sustained flight** → seconds-long thruster hops and a brief hover; "fly" appears only in attributed
  quotes, never in our words (`hop`, `seconds`, recap 4).
- **"Launched"** → Tesla showed, demonstrated, unveiled a **prototype**; production is "2028" (Musk).
- **"Wings could do it"** → wing downforce needs speed and is zero when parked; fan suction does not (`wings`, recap 2).
- **Someone drove it** → no one was aboard; we show an empty seat.

## Left out on purpose (the brief's do-not-use list, section 7)

The 4,700 kg downforce figure; "68 feet", the 3.2 g landing and the 3 s kickflip; 5,500 psi as a fact (250 kg of
gas, on the brief's list, is now quoted verbatim from the presenters on stage by Hagerty, N20: it is on screen as
TESLA SAYS, never as our fact); 1.26 g tyre grip as a Tesla figure; a "170-degree pitch"; the claim that sub-second 0-60 *requires* thrusters;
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
  thin the air under the floor; the air outside pins the car on. / Squeezed gas lets it hop, but only for seconds.
- **Disclaimer** (`post.disclaimer`; tools/post.mjs now prints it in the YouTube description, the suggested pinned
  comment and every 9:16 caption; the X post carries `post.disclaimerShort`, "Independent explainer. Not affiliated
  with Tesla, Inc.", to stay within 280 characters): Independent explainer by Archie & Anie. Not affiliated with,
  sponsored or endorsed by Tesla, Inc. Illustrations are simplified and not to scale.
- **Pinned comment (suggested, `post.pinned`):** the disclaimer, plus "Every figure about the car is labelled on
  screen: Tesla says, reported, how it could work (our estimate), assumed or not disclosed. Sources are in the
  description."
- **Hashtags:** #Tesla #Physics #Engineering #HowItWorks; X uses `post.hashtagsX` (#Physics #HowItWorks).
- **Sources line** (`post.sourcesLine`, the brief's, by publisher; post.mjs prints it as written; `topic.json`
  `sources` keeps each with its work and URL): Tesla posts on X (15-16 Oct 2026); Reuters; TechCrunch; MotorTrend;
  Hagerty; Top Gear; InsideEVs; Engadget; Euronews; New Atlas; PlanetF1; NASA Glenn Research Center; NIST Chemistry
  WebBook; Tesla patent US 12,377,920 B1.
- **Thumbnail:** our generic car hanging from the overhang with the row of suction tick-arrows; text `NO WINGS. FANS.`;
  no logo, no real frame, no clouds or flight imagery.
- **Platform:** TikTok content-disclosure on; no AI label needed; filter Tesla/Musk crypto-giveaway comment scams;
  never @-tag Tesla or Musk.

## Freshness re-check (brief 7.9), 16 Oct 2026, before the first render (corrected after the fact-check)

- **tesla.com/roadster:** still returns HTTP 403 to our tools (as in the research); nothing new could be read there.
- **Tesla's posts** (T2 livestream post, T3, T4, T6, re-read through the same mirror): unchanged; the replay is the X
  broadcast linked from T2, which we cannot play.
- **Corrected in the fact-check round:** the first re-check said no mass or tank pressure had been given. That was
  wrong: MotorTrend's on-site report (N3, Edward Loh, current text) says "According to Franz, the target weight is
  1,700 kilograms or 3,748 pounds", that the COPV holds "nitrogen gas at a very high pressure (up to 10,000 psi)",
  and "Tesla claims the space behind the seats, when not occupied by a carbon fiber tank holding 10,000 psi of
  pressurized gas..." (the research's saved copy already had the 10,000 psi line). Both figures are now on screen as
  REPORTED (`seconds`, `unknowns`); hop time and refill time stayed NOT DISCLOSED (refill corrected in the second
  round, below). The same report gives four rear
  fans, "aero fences" that drop from the undercarriage (skirts, per Tesla) and the Rocket's ten nozzles (four rear,
  four down behind the wheels, two sideways at the nose for yaw); the drawing follows that layout (see The world).
- **New coverage since the brief:** **Motor1** (not one of the brief's sources; Brian Potter, contributor, 16 Oct 2026,
  08:08 UTC, "Tesla Flips The Roadster Upside Down In Crazy Flying Demo") calls it "a tethered flip that still
  leaves major claims unproven" in its subheading. Its own body does not describe a tether: it says the car "detached,
  rotated in the air and set itself down using built-in thrusters", calls the claims "company claims from a single
  staged event" (a staged show, not a faked one), and dates the event "Wednesday night" (it was Thursday). No other
  outlet we found reports a tether, and search summaries that say "tethered and remotely staged" are not supported by
  the article text. An Autonocion opinion piece repeats its "pre-recorded, possibly CGI" claim (already on the brief's
  do-not-use list).
- **Decision (first re-check):** no caption changes for the tether item. Every demo caption already carries a
  REPORTED chip, and none of our mechanisms depends on how the run was secured. **Watch item for the founder before posting:** if a credible outlet confirms
  that the ramp run was held by a tether or crane, the `hop` and `roll` beats (and the post line "then hopped on
  cold-gas thrusters") need a qualifier or the post should be held, per brief 7.9.

### Second re-check (16 Oct 2026, afternoon, the second fact-check round)

- **Hagerty** (N20; Andrew Newton, published 03:57 UTC, updated 14:20 UTC) quotes the presenters on stage: "carbon
  overlay pressure vessels... there's two of them in the car. They are a total of 600 liters. There's about 250 kilos
  of air and we have 10 nozzles to do all that work". Not a Tesla App (N16) reports the same 250 kg in 600 L. The
  `seconds` beat now rests on that figure (TESLA SAYS); the tanks' 10,000 psi (MotorTrend, "up to") is a rating, shown
  only in `unknowns`.
- **EVXL** (N24; Haye Kesteloo, 16 Oct) reports a "Thruster · 5,500 PSI" readout in a Tesla interior photo (spotted by
  Paul Tan): not used on screen (a screen readout, not a stated figure). EVXL's "filling all 600 liters takes six to
  seven hours, Hagerty says" is not in Hagerty's article: not used.
- **InsideEVs** (N23; Andrei Nedelea, 09:09 UTC): "In Top Gear's walkaround video, Tesla's vice president of vehicle
  engineering, Lars Moravy, said filling the Thrust version's tank from an external high-pressure nitrogen supply
  currently takes two to six hours. The plan is to bring that down to 30 minutes", and "the Roadster Thrust delivers
  roughly five seconds of boost before needing a refill". Top Gear (N21): "that tank is emptied in just six seconds".
  Refill time is no longer undisclosed: on screen as `200 L MODEL: ABOUT 5 s OF BOOST, 2-6 h REFILL (REPORTED)`.
- **The 1,700 kg target** (MotorTrend, "According to Franz") is the lightest version's: Top Gear "The lightest - the
  basic Roadster - will likely be under 1,700kg" (N21), InsideEVs "the lightest one tipping the scales at around
  3,700 pounds (1,700 kilograms)" (N22), Moravy "just under 1,700 kilograms... with final numbers still to come"
  (via EVXL). The car that hung and hopped is the 600 L version, whose mass is not disclosed: the plate reads
  `BASE MODEL: 1,700 kg TARGET (REPORTED)` and is not tied to the stunt car.
- **Unchanged:** tesla.com/roadster still 403; Tesla's posts T3, T4, T6 unchanged; the replay cannot be played. Motor1
  still has "tethered flip" only in its subheading; no outlet confirms a tether or crane, so the watch item stands.
  Hagerty writes the Roadster "(autonomously) drove upside down"; Glitchwire's "remote-operated" is unsupported; our
  copy takes no position on either.
- **Decision (second re-check):** the `seconds` and `unknowns` captions and plates changed as above; post copy notes
  updated; Hagerty, Top Gear, InsideEVs and PlanetF1 join the sources line.

### Polish round note (16 Oct 2026, after 19:00 UTC)

- **Tesla deleted its 'Encore' post** (x.com/Tesla/status/2111165538177302770: the 18:41 UTC clip that the third
  round's facts review read as a lift-off, a flip, a hover and a landing in mist) some time after 19:00 UTC on 16 Oct.
  **It must not be cited** anywhere: not in a caption, the sources, the post copy or a reply to a comment. It never
  was: it is not in `sources` or `sourcesAll`, and no caption, plate or number rests on it, so nothing on screen
  changes.
- **Soft watch item for the founder before posting:** if a report says a segment was staged or rendered, re-check the
  hop and kickflip lines (`hop`, `seconds`, `r-seconds`, and the post line "then hopped on cold-gas thrusters"). It
  sits beside the tether watch item above: a re-check, not a hold, unless the report is credible and specific
  (brief 7.9).

## Changes after the fact-check (16 Oct 2026, two reviews: facts and visuals)

Blocking (all fixed):

- **The roll was drawn as a yaw couple.** Sideways jets at the four corners make a torque about the car's up axis, not
  its long axis. Now the lift jets on one side and the up jets on the other fire together (a couple about the long
  axis), then the opposite pair stops the roll, in `hop`, `roll`, the kickflip (`seconds`, `r-seconds`) and both cuts.
  The sideways nose jets (yaw, MotorTrend) never fire.
- **"Not disclosed" for mass and tank pressure** was contradicted by N3: now `WEIGHT: 1,700 kg TARGET (REPORTED)` and
  `TANKS: UP TO 10,000 psi (REPORTED)`; `seconds` computes at the reported pressure ("At 10,000 psi, 600 litres holds
  about 300 kg of gas: roughly 2 to 3 seconds at full thrust"; 1.8-2.6 s at 113-163 kg/s); the
  unknowns caption, both cuts, the freshness record and `topic.json` say what is reported and what is not disclosed.
- **The recap's claims line** called our estimates Tesla's: "Tesla's numbers here are claims until someone independent
  tests them." The short: "Tesla's numbers are claims."
- **The short's `twog`** credited our inference to Tesla: chip TESLA SAYS + HOW IT COULD WORK.
- **"Thrusters pushed it off the wall"** is in no source (it drove off the lip; the thrusters righted it): `hop` (both
  cuts) and `coldgas` reworded.
- **The short's wings plate** read as our car's weight: `F1 CAR: 200 km/h ≈ ITS WEIGHT`.
- **The roll played for 1.25 s while the caption needed 9 s to read:** the car now leaves only after the caption and
  its chip are up, and the roll plays at a third of its speed (tagged `SLOWED ×3` while it is), with bolder jets and a
  larger arc arrow. At the wide shot the car is small, so a bubble `SEEN FROM BEHIND` opens first and plays the same
  roll end-on, in step with the scene: the section turning about the long axis, each firing jet with its push on
  opposite sides in opposite directions (the couple), then the stopping pair, then the hover.
- **Two plates popped in during the hop** (`seconds`): the reported-pressure plate and the gauge now come first, and the
  hop starts a label gap after the last of them.
- **The WEIGHT plate hid the fifth suction arrowhead** (`twog`, both cuts): WEIGHT now sits below the weight arrow's
  tip; in 16:9 SUCTION sits above the row; in 9:16 the chip is under the caption band and the caption's leader comes
  down on the car's left flank.
- **9:16 `unknowns` leaders struck through the plates above them:** on the phone the plates are a list under the car,
  each part lit as its plate appears; in 16:9 the column is ordered by the parts' height on screen.
- **"HOW IT WORKS · 03"** on the first post: the world has no episode number now (the eyebrow reads HOW IT WORKS).

Non-blocking, done: TESLA SAYS + HOW IT COULD WORK on `thrust`; "weak propellant"; `ROUGHLY 110-160 kg/s`; the pinned
comment now says every figure *about the car* is labelled; the nozzle bubble's chip reads `NOZZLE · HOW IT COULD WORK`;
the ceiling's tyre arrows are 0.5 W each (1 W in all); four fans and the reported nozzle layout; the caption leaders
of `ceiling`, `r-fans`, `seconds`, `r-seconds`, `r-claims` and `notice` end on the car; the `thrust` beat's `2 t
(ASSUMED)` plate moved off the car, fans and plume to sit under WEIGHT; the short opens on the car already hanging;
the notice and hold stay on the last picture (`holdCam`) and the hold is 3.5 s; the notice carries `ILLUSTRATION · NOT
TO SCALE` in the long cut; YouTube chapters round up to the next second ("How much grip" starts at 2:13.4, so 2:14, not 2:13); `post.md` keeps the X file
note and the never-use words in a block marked NEVER PASTE; the post line "Squeezed gas pushes it off" is now
"Squeezed gas lets it hop"; the posting notes add the reported figures and the robot-in-the-seat comments.

Kept as they are, with the reason: `flight` appears only as "hops, not flights" (the brief's recap line, a negation)
and the plates now say HOP TIME; the chapter "Why speed isn't enough" (the brief's title; the wings caption carries
it); "No one was inside" (no person was; the empty seat is the brief's rule 7.4, and the posting notes cover the
robot comments); the recap shots' force drawings carry no chips (they repeat drawings labelled earlier); the skirts
chip stays HOW IT COULD WORK (the gap and power figures are ours, though MotorTrend now reports Tesla's "aero fences").
The Motor1 tether watch item stands: still no outlet confirms a tether.

Also fixed in the second pass: the short's `F1 CAR` plate now sits clear of the parked car's roof (the 9:16 stack of
wing plates is a little higher); in the long cut the section bubble's `SECTION · NOT TO SCALE` chip moved from the
top of the rim to its lower right, where the new label-on-mark check found it hiding the growing pressure arrows'
heads for a third of a second (`pressure`).

The kit got the checks that would have caught these (see Build record).

### The second fact-check round (16 Oct 2026, afternoon: the same two reviews again)

Blocking (all fixed):

- **`seconds` contradicted Tesla's own gas figure** and treated the tanks' rating as the fill: now "Tesla says about
  250 kg of gas. At the full 80 kN, that lasts only about 2 seconds." (250 / 113-163 kg/s = 1.5-2.2 s), chip TESLA
  SAYS + HOW IT COULD WORK; the `UP TO 10,000 psi ≈ 690 bar` plate is gone from the beat (the rating stays in
  `unknowns`), so the hop starts sooner after the gauge.
- **`REFILL TIME: NOT DISCLOSED` was out of date:** `200 L MODEL: ABOUT 5 s OF BOOST, 2-6 h REFILL (REPORTED)`; the
  caption: "Tesla hasn't said how long a hop lasts. Weight, pressure and refill time come from reports."
- **The 1,700 kg target was on the stunt car:** `BASE MODEL: 1,700 kg TARGET (REPORTED)`, in a list of plates with no
  leaders (16:9 too), nothing on the car lit for it.
- **The hop played before its caption could be read** (both cuts; it predates the first round): the car now leaves a
  second after the REPORTED chip (long 32.1-37.7 s, inside the same beat; the MIST label follows the landing); the
  short's hop beat holds 1 s more so the landing stays inside it.
- **`SLOWED ×3` arrived 1.4 s into the slowed roll** (a first-round regression), and the chip 0.8 s before it: the tag
  is now part of the bubble's chip (`SEEN FROM BEHIND · SLOWED ×3`, up before the caption), the roll starts a full
  second after its chip, the slowing covers the start of the hover and the bubble closes as it ends.
- **Zoom-cone lines struck through plates on 9:16** (`small`: "2/t"; `coldgas`: through the tanks' plate): the kit
  now draws a bubble's cone under the scene's plates (`cone: 'apart'` + `bubbleCone`), registers the cone's tangents
  as leaders so QA's leader-crosses-text check covers them, and the plates moved off the cones (`small`: the chip and
  the 2 t plate between the caption band and the bubble; `coldgas`: `TANKS · 600 L` right of the cone; the long
  `skirts` power plates above the cone, which the new check also found).

Regressions of the first round, fixed: the 250 kg contradiction, the stunt-car weight plate, the stale refill plate
(all above), the late SLOWED tag (above), and the **four up nozzles** no outlet reports (14 drawn against Tesla's
stated 10): removed; the roll is now differential lift on the reported layout (the lift jets of one side fire alone,
the other side's stop the turn), caption "Thrusters on one side fire to roll it upright in mid-air; the other side
stops the roll." The `ceiling` beat's tyre arrows start at the far side's contact patches, so the rear one's hollow
head no longer nests on the WEIGHT arrowhead.

Non-blocking, done: QA's item-during-action check now covers claim chips and tags (reveal-phase items exempt); the
`thrust` beat and the `r-gas` recap moved onto the landed car on the ground (chapter 5 is now coldgas, roll, thrust),
so no plume or arrow suggests the thrusters pushed it off the wall; the landing of the hop in `seconds` and
`r-seconds` is inside the safe margin (the hop shot frames 2.4 m more on the left); the `burn` estimate plate sits
beside the plume, off the car's roof and the caption's leader; `GAP (EXAGGERATED)` has a hairline to the gap it names;
the `wings` beat carries HOW IT COULD WORK and PlanetF1 is in the sources line; the 200 L model's "about five seconds
of boost" is on screen, so the news figure and our full-thrust estimate do not collide unexplained; script.md's stale
lines (the delivery copy, the pinned comment, "flight" in our notes, the freshness record) are current.

Kept as they are, with the reason: the caption leaders of `hop`, `seconds` and `r-seconds` stay on where the move
starts (the caption plate's height follows its anchor, so a leader that tracked the car would move the plate); four
tank capsules (Tesla's "every usable void... is packed with COPVs", T3; the ILLUSTRATION tag), with the presenters'
"two of them" recorded under The world; "hops, not flights" (a negation, the brief's recap line); the short's "At
Tesla's quoted 80 kN" without "over" (conservative: more thrust, a shorter burn).

### The third fact-check round (16 Oct 2026, evening: the same two reviews again)

Both reviews: READY, nothing blocking. The visual review found two cosmetic regressions of the second round; both are
fixed, with the reasonable non-blocking items of both reviews:

- **Regression: a stray arc after the roll bubble closed** (one frame at 3:41.0): a bubble with no zoom cone undraws
  its rim toward the top and left a fragment there after the fill had gone. The roll bubble now fades out as one piece
  (rim, fill, drawing and chip together) over 0.6 s.
- **Regression: the WEIGHT 1 W arrowhead sat on the near front wheel's rim** (`thrust`, on the landed car): the pair
  is drawn at 0.45 of the site's scale (it was 0.62), so the head ends inside the body, clear of the wheel; the 4:1
  ratio to THRUST 4 W is kept, and the frame is unchanged (`r-gas` matches).
- **About 2 s against about 5 s** (facts): "Tesla says about 250 kg of gas. At a full 80 kN, it would last only about
  2 seconds." A what-if at full thrust ("a full 80 kN": Tesla said "over 80 kN"), so the 200 L model's reported five
  seconds of boost, gas spent far below full thrust, does not read as a contradiction; the posting notes carry the
  answer for comments.
- **The refill plate keeps Moravy's "currently":** `200 L MODEL: ABOUT 5 s OF BOOST, 2-6 h REFILL FOR NOW (REPORTED)`.
- **Two tanks, as reported** (facts, carried over): the ghost body now draws the two tanks the presenters described,
  a squat one behind the seats and a larger one in place of the passenger seat (MotorTrend, Top Gear, Moravy via
  InsideEVs); the driver's seat stays, empty. The 600 L leader ends on the larger tank.
- **Leaders that pointed at an empty spot after the car left** (visuals, carried over: `hop`, `seconds`, `r-seconds`
  in the long cut; `hop`, `seconds` in the short; the two stills that showed it): the kit's caption takes `lead`
  (1 to 0), and the leader withdraws into its plate as the car leaves the anchor; the plate stays put. `roll` does the
  same. A straight leader cannot reach the landing spots (they are off the plates' rows and columns), so it does not
  re-attach.
- **The gas gauge against the caption** (visuals): it now drains to about 8% at the landing in both cuts (it stopped
  at 45-60%).
- **The nozzle tag under the zoom cone's line** (visuals, long `coldgas`): `NOZZLE · HOW IT COULD WORK` moved to the
  rim's upper right, clear of both tangents. QA's leader-crosses-text now holds a bubble's cone off its own chip too,
  and that found the 9:16 `SECTION · NOT TO SCALE` chip astride both cone lines at the bubble's bottom (`small`): it
  moved to the rim's upper right, above the pressure arrows and right of the caption's leader. The same check moved
  the satellite-comms example's ZOOM chip (never published).
- **The short's hop landing got about 0.7 s of rest** (visuals): the beat holds 0.4 s more (the reviewer asked about
  0.5 s; more would take the long cut under 1.15 times the short's seconds per character). The short is 2:18.9, still
  under X's 2:20.
- **Sheet chapter labels** (visuals): the contact sheets label each chapter tile with its chapters.txt time (the
  chapter's start rounded up), not the thumbnail's moment.
- **script.md's stale hop row** (facts): it no longer mentions up jets.

Kept, with the reason: `BASE MODEL` on the 1,700 kg plate (Top Gear's "the basic Roadster" supports it; "LIGHTEST
VERSION" does not fit the 9:16 plate inside the safe area); the long demo's climb while its caption types (the
caption names the end state, held until 0:24.8; finishing the climb first would add about 4 s to the long cut or hide
the climb under the title card's veil); the wings beat's HOW IT COULD WORK (general physics; PlanetF1 is in the
sources line); the long cut at 6:51.7, 21 s over "about 6:30" and inside 6:00-7:00 (this round added 0.9 s of reading
for the two copy fixes).

### The polish round (16 Oct 2026, night: the 9:16 short only)

The founder asked to speed this video up: three leftovers of the third round's visual review, in the short only (the
long cut is final and unchanged, frame for frame), no new claims and no caption changes:

- **The section chip under the caption's end dot** (`small`, regression of the third round): the
  `SECTION · NOT TO SCALE` chip sat 2 px under the dot where the caption's leader meets the bubble, so the leader read
  as running into it. The chip turns clockwise on the rim (-1.05 to -0.95 rad): its top edge is 25 px below the dot's
  centre (17 px below the dot), its bottom just above the top pressure arrows' tails. That band, 72 px between the dot
  and the arrows, is all a 52 px chip on that rim has: the 449 px chip cannot sit beside the leader inside the 9:16
  safe area, and anywhere else on the rim it covers the arrows, the car's section or a cone line. New kit QA check
  `port-clear`: a caption leader's end dots stay 16 px clear of every chip and tag (it fails the old layout at 2 px).
- **The car blinking out at the hop-to-wings hand-off** (9:16 only; the long cut has a chapter card there): the
  landed car and the parked car stand on the same spot facing opposite ways, and the pose change faded the car out
  and in, leaving the landing mist alone on the slab for about half a second. The short's `wings` now cross-dissolves
  between the two poses during the camera move (each drawn as one flat picture, so the car never leaves the screen),
  and the landing mist fades out with the landed pose (`world.ts` `planOf`, `dissolve`).
- **The nozzle tag straddling the bubble's left rim** (9:16 `coldgas`): `NOZZLE · HOW IT COULD WORK` is wider than
  the bubble, so it fits neither inside it nor on its rim cleanly. It now sits outside, above the bubble's upper left
  (the 9:16 chips' left column), and the caption's leader meets the rim at its upper right instead of the top, 48 px
  right of the tag; the caption plate stays where it was.
- **Paperwork only:** Tesla's deleted 'Encore' post and the soft staged-or-rendered watch item (see "Polish round
  note" under the freshness re-check, and `topic.json` `exception`).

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
  N16 Not a Tesla App; N17 Teslarati; N18 Fox Business; N19 the attendee phone video (evidence only). Added in the
  second fact-check: N20 Hagerty (Newton: the presenters on stage, two COPVs, 600 L, about 250 kg of air, 10 nozzles);
  N21 Top Gear (the basic Roadster under 1,700 kg; the Thrust's tank emptied in about six seconds); N22 InsideEVs
  (Dnistran: the lightest version about 1,700 kg); N23 InsideEVs (Nedelea: Moravy in Top Gear's video, about five
  seconds of boost, a two-to-six-hour refill for now); N24 EVXL (the 5,500 PSI readout; not used on screen).
- **Physics and precedent:** R1 Wikipedia, Cold gas thruster; R2 NASA Glenn, thrust-to-weight; R3 NASA Glenn, specific
  impulse; R4 NASA Glenn, rocket thrust summary; R5 NASA Glenn, the lift equation; R6 NASA SmallSat SOA, in-space
  propulsion; R7 NIST Chemistry WebBook, nitrogen isotherm at 293 K; R8 Toyota Mirai 70 MPa tanks; R9 McMurtry,
  upside-down driving; R10 McMurtry Speirling PURE; R11 Petroleum Museum, Chaparral 2J; R12 Motor Sport Magazine,
  Brabham BT46B; R13 University of Leicester, "Ceiling It"; R14 PlanetF1; R15 HyperPhysics, tyre friction.
- **C1** our calculations (`tesla-research/physics_calc.py`, `calc.py`, `verifier-tools/vcalc.py`).

## Build record (16 Oct 2026)

- Kit: wip/explainer-kit merged (paced profiles, reading load from fully typed, item scheduling, big moves, the bed
  without drone, palette meaning, recaps that reopen parts). Topic adapted: recaps reopened, marks registered for our
  own drawings, layouts moved off moving parts (the hop, the thrust arrow), the `wings` beat parks the car.
- Kit additions made for this topic in the first build (examples unchanged then, checked byte for byte): a topic window read from
  `topic.json` `windows` (QA, page, selftest, run record, ledger); a per-cut title-card `headline` (the hook);
  optional `post` fields printed by tools/post.mjs (`disclaimer`, `disclaimerShort`, `pinned`, `sourcesLine`,
  `hashtagsX`, `youtubeTitleAlt`, `notes`).
- Palettes from the picker: long cut **mono-light**, short cut **colour-light** (mono on one cut, colour on the other).
- make (first build): QA GREEN on the second run (the first failed only the frozen-picture check in `r-claims` and
  `notice`). Long 6:46.1, -14.3 LUFS; short 2:19.3, -14.4 LUFS; long cut 1.17x slower per caption character.
- **Fact-check round (16 Oct, after two reviews):** every blocking item of both reviews fixed and most non-blocking
  ones (see "Changes after the fact-check"). Kit work made on this branch for it (it belongs on wip/explainer-kit):
  three new QA checks on every frame (`leader-crosses-text`, `label-on-mark` through `K.keepClear`,
  `item-during-action` through `K.action`), `holdCam` for closing beats, YouTube chapters rounded up, and a NEVER
  PASTE notes block at the end of `post.md`; the satellite-comms example's three plates that the new leader check
  failed were moved. `selftest --quick --all` passes.
- make (fact-check round): the first run failed one check, `label-on-mark` in `pressure` (the section chip over the
  growing arrows' heads for 12 frames); fixed, re-made: **QA GREEN, READY**. Long **6:49.8** (409.8 s; chapters 0:00,
  0:43, 1:10, 2:14, 2:58, 4:02, 5:15), -14.2 LUFS, true peak -1.8 dBTP; short **2:16.8**, -14.4 LUFS, -3.0 dBTP, fits
  X's 2:20 as it is; the long cut 1.16x slower per caption character than the short (needs 1.15).

- **Second fact-check round (16 Oct, afternoon, after the same two reviews):** every blocking item and regression
  fixed, and most non-blocking items (see "The second fact-check round"). Kit work on this branch (it belongs on
  wip/explainer-kit): a bubble's zoom cone can be drawn under the scene's plates (`cone: 'apart'` + `bubbleCone`) and
  its tangents register as `cone:<chip>` leaders, so `leader-crosses-text` keeps every label, plate and chip off them
  (the caption and the payload, drawn above every layer, are exempt); `item-during-action` now covers claim chips and
  tags (reveal-phase items exempt). The new cone check also failed two plates in the satellite-comms example (the
  long cut's TRAVELLING-WAVE TUBE, the short's 11.7 GHz sum), which moved. `selftest --quick --all` passes.
- make (second round): the first run failed one check, `item-during-action` on one frame (the hop's car moving
  exactly 1.0 s after its REPORTED chip); the hop and the slowed roll now start 1.1 s after their chips (`ACT_AFTER`),
  re-made: **QA GREEN, READY**. Long **6:50.8** (410.8 s; chapters 0:00, 0:44, 1:12, 2:16, 3:00, 4:05, 5:16), -14.2
  LUFS, true peak -3.1 dBTP; short **2:18.5**, -14.3 LUFS, -3.2 dBTP, fits X's 2:20 as it is (no X trim); the long
  cut 1.15x slower per caption character than the short (0.157 against 0.136 s, needs 1.15). Palettes unchanged
  (long mono-light, short colour-light).

- **Third fact-check round (16 Oct, evening; both reviews READY):** the two cosmetic regressions and the reasonable
  non-blocking items fixed (see "The third fact-check round"). Kit work on this branch (it belongs on
  wip/explainer-kit): a caption's leader can withdraw into its plate (`cap.lead`, 1 to 0) when its subject leaves the
  anchor; QA's `leader-crosses-text` holds a bubble's zoom cone off the bubble's own rim chip too (it found the 9:16
  section chip astride the cone, which moved, and the satellite-comms example's ZOOM chip, which moved); the contact
  sheets label chapter tiles with the chapters.txt time. `selftest --quick --all` passes, tsc is clean.
- make (third round): **QA GREEN, READY** on the first run (1156 s). Long **6:51.7** (411.7 s; chapters 0:00, 0:44,
  1:12, 2:16, 3:00, 4:05, 5:17), -14.2 LUFS, true peak -3.0 dBTP; short **2:18.9**, -14.3 LUFS, -3.2 dBTP, fits X's
  2:20 as it is (no X trim); the long cut 1.150x slower per caption character than the short (0.1573 against 0.1368
  s, needs 1.15). Palettes unchanged (long mono-light, short colour-light).

- **Polish round (16 Oct, night; the 9:16 short only, see "The polish round"):** kit work on this branch (it belongs on
  wip/explainer-kit): QA's `port-clear` check (a caption leader's end dots 16 px clear of every chip and tag; the
  examples' static QA passes it). Proof the long cut is unchanged: its timeline.json is byte-identical (sha256
  8321072...46f2f), and window.frameSVG(t) of all 12,352 long frames hashes the same from the page that rendered the
  delivered cut (page sha1 dbafea7...) and from the new page; the short's changed frames are exactly 0:30.0-0:35.3
  (the hand-off and the mist), 0:56.4-1:07.8 (`small`) and 1:24.6-1:34.5 (`coldgas`). Re-made with
  `make.mjs --only short`; run.json then got the long cut's record back from the third round's make, and post.md
  was regenerated from it. **QA GREEN** on both cuts (the long cut's static, frames and file checks re-run on its
  untouched frames.json and MP4). Short **2:18.9** (138.93 s, unchanged: its timeline is byte-identical), -14.3 LUFS,
  -3.3 dBTP; the long cut 1.15x slower per caption character, as before. chapters.txt and post.md unchanged; the
  ledger entry stands (no length changed). tsc is clean.
