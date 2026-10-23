# How your phone knows the *time*: script and sources

Why now: the clocks go back on Sunday 25 October 2026, the post date, across the UK, Ireland and the EU (summer time
ends at 01:00 UTC: 2 am BST becomes 1 am GMT in the UK). In the week before, UK and European outlets covered the change (Time Out London
20 Oct 2026, Countryfile 22 Oct 2026, the University of Glasgow's student news 20 Oct 2026, and Euronews 22 Oct 2026 on
why the EU's clock changes still happen; the policy question is left out of the video); Time Out London and Glasgow said
phones and computers change by themselves while older clocks need changing by hand. The platforms' own trend
lists were not checked for this topic. Searched 23 October 2026.

The world (SCHEMATIC, SLOWED; nothing is to scale): one plinth holding the chain that hands the time to a phone, as open
dioramas. A time lab (a caesium beam tube with its oven, microwave cavity and detector; six clock cubes wired to one
averaging node; a seconds counter on the wall), a time server (a rack), a phone mast that always broadcasts, and a
bedroom with the phone on a stand (a seven-segment screen drawn as shapes) and an analogue wall clock. Packets carry the
question and the reply (SLOWED: a real round trip takes milliseconds). A magnifier opens the cavity (hollow atoms that
flip to filled when they cross the microwaves) and the phone (the quartz fork, the drift gauge, the UTC count, the
offset and the screen). The display falls from 1:59 to 1:00 at the hook's and the rule's ACTION; the wall clock reads
1:59, then 2:00.

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · Back an hour | `hook` | When the clocks go back, your phone moves itself back an hour. Ordinary wall clocks do not. | The bedroom: PHONE, WALL CLOCK; the phone's screen falls from 1:59 to 1:00 (the action), the wall clock reads 2:00 | [S16] [S17] [S18] [T1] [T3] |
| 2 · Counting waves | `atom` | A caesium clock tunes microwaves until they flip the most caesium atoms. 9,192,631,770 waves make one second. | The lab; MAGNIFIED cavity: CAESIUM ATOMS (hollow, then filled), MICROWAVES between the plates | [S1] [S2] |
| | `count` | A counter adds a second every 9,192,631,770 waves. One lab's best caesium clock would not slip a second in 300 million years. | The lab's seconds counter (00:59:ss) ticking: COUNTER | [S1] [S3] [S4] |
| 3 · One world time | `ensemble` | Over 400 atomic clocks in over 80 labs are averaged into one time for the whole world: UTC. | The clock cubes' ticks run to the node; dashed lines from OTHER LABS off the plinth; UTC at the node | [S4] [S5] |
| | `server` | Labs keep live copies of UTC, and time servers pass that time on to any computer or phone that asks. | The cable from the lab to the TIME SERVER, ticks running down it | [S6] [S7] [S8] |
| 4 · Asking the time | `ask` | Your phone can ask a time server; the server stamps its time on the reply. | A hollow packet (QUESTION) from the phone via the mast to the server; a filled one back (REPLY + TIME) | [S8] [S9] [S12] |
| | `delay` | The reply is late by its trip, so the phone times the round trip and adds half of it. | A stopwatch on the slab beside the bedroom fills while the packet is away: ROUND TRIP, then half of it lit: + HALF OF IT | [S8] [S10] |
| 5 · Between checks | `quartz` | Between checks, a quartz crystal keeps the beat. Many vibrate 32,768 times a second. | MAGNIFIED phone: a tuning-fork crystal in its can, ringing (SLOWED): QUARTZ CRYSTAL | [S18q] [S19] [S20] |
| | `drift` | A cheap crystal can be off by up to about 2 seconds a day, so the phone checks again and pulls it back. | The drift gauge's needle creeps, then a check pulls it home: DRIFT | [S19] [S20] [S12] |
| 6 · The hour | `utc` | Inside, the phone counts seconds in UTC, which has no summer time. The screen adds your zone's offset. | MAGNIFIED phone: UTC COUNT 00:59, an arrow: OFFSET +1 HOUR, the screen 1:59 | [S12] [S13] |
| | `rule` | A built-in rulebook says when: at 01:00 UTC on October's last Sunday, the UK offset drops from 1 hour to 0. | The count steps to 01:00 and the screen falls to 1:00 (the action), then OFFSET 0; the lab's UTC readout now reads 01:00 | [S14] [S15] [S16] [S17] |
| | `wall` | The wall clock has no link and no rulebook, so it stays an hour ahead until someone turns it back. | The bedroom: the wall clock at 2:00, the phone at 1:00: AN HOUR AHEAD | [T1] [T3] |
| Recap | `r-atom` | Caesium atoms set the second, and hundreds of clocks are averaged into UTC. | The lab, the other labs' lines | [S1] [S4] |
| | `r-ask` | Phones can ask a server, correct for the trip, and let quartz keep time in between. | The chain, packets running | [S8] [S10] [S19] |
| | `r-hour` | It counts in UTC and adds an offset; when the rulebook changes the offset, the hour falls back. | The bedroom | [S12] [S14] |

## Short cut

The beats it keeps, in order, with their `short` captions (2:14, under X's 2:20, so no X trim): `hook` (as the long),
`atom` "A caesium clock tunes microwaves to flip caesium atoms. 9,192,631,770 waves make one second.", `ensemble` "Over
400 atomic clocks in over 80 labs are averaged into one world time: UTC.", `ask` (as the long), `delay` "The reply is
late by its trip, so the phone times the round trip and adds half.", `quartz` (as the long), `drift` "A cheap crystal
can be off by up to about 2 seconds a day, so the phone checks again and corrects it.", `utc` (as the long), `rule` "A built-in
rulebook says when: at 01:00 UTC on October's last Sunday, the UK offset drops from 1 hour to 0.", `wall` "The wall clock
has no link and no rulebook, so it stays an hour ahead until someone resets it." No claim in the short is not in the long.

## Numbers and how they were rounded

- 9,192,631,770: exact by definition (the SI second) [S1].
- 300 million years: NIST's statement of NIST-F2's accuracy ("would neither gain nor lose a second in 300 million
  years"); it was NIST's record fountain, retired in 2015, so the caption says "one lab's best" and "would" [S3].
- Over 400 clocks in over 80 labs: NIST, "more than 400 atomic clocks in more than 80 labs" [S3]; the BIPM Time
  Department's director, about 450 clocks in 85 laboratories (2023) [S4]; a BIPM presentation (2024), 420 clocks in 85
  laboratories. Most of the weight goes to hydrogen masers, not caesium clocks, so the captions say "atomic clocks".
- Adds half of the round trip: RFC 5905's offset, ((T2 - T1) + (T3 - T4)) / 2, is the same as setting the clock to the
  server's send time T3 plus half the round-trip delay (T4 - T1) - (T3 - T2); it assumes the two directions take equal
  time [S8] [S10].
- 32,768 = 2^15: halved 15 times it gives one tick a second; it became the standard for quartz watches [S18q]. "Many":
  some phones make their low-power clock from a faster crystal instead [S20].
- Up to about 2 seconds a day: ±20 ppm is the standard tolerance of a cheap tuning-fork crystal at room temperature
  [S19]: 20 × 10^-6 × 86,400 s = 1.73 s a day at most (a tolerance, not a typical drift).
- 01:00 UTC, last Sunday in October: EU Directive 2000/84/EC ("1.00 a.m., Greenwich Mean Time") and the UK's Summer
  Time Order 2002 [S15] [S16]; the time zone database's EU rule (lastSun 1:00u) [S14]; the UK Government: 25 October 2026, back
  one hour at 2am, BST to GMT [S17]. 01:59:59 BST is followed by 01:00:00 GMT; the UTC count goes from 00:59:59 to
  01:00:00.

## What it corrects

- The phone's clock does not jump back an hour inside: it counts seconds in UTC (from 1970) and only the offset it adds
  for the screen changes [S12] [S13].
- Atomic clocks do not "tick" 9 billion times a second like a pendulum: 9,192,631,770 Hz is the microwave frequency that
  flips the atom, and the clock locks to it [S1] [S2].
- No single clock shows "official" UTC: it is an average worked out afterwards; labs keep live copies within
  nanoseconds [S5] [S6] [S7].
- The UK offset goes from 1 hour to 0; most of the EU changes at the same instant but from +2 to +1, so the caption says
  "the UK offset" [S14] [S15].

## Left out on purpose

- The debate over scrapping clock changes (policy).
- Mobile-network time (NITZ): optional for networks and accurate only to minutes; current phone software prefers
  internet time by default [S11] [S12]. The mast in the picture carries the internet question and reply.
- Satellite time (GPS), leap seconds and the 2026 decision to make UTC continuous, hydrogen masers (most of the
  averaging weight), strata of servers, the difference between Unix time and UTC (leap seconds), temperature effects on
  quartz. The beam clock's quartz oscillator that the atoms steer is folded into "tunes microwaves".
- Any phone, maker, operating system, network, lab or person by name or logo.

## Sources

- **[S1]** BIPM, SI base unit: second (the definition; "9 192 631 770 periods of the radiation corresponding to the
  transition between the two hyperfine levels of the unperturbed ground state of the 133Cs atom").
- **[S2]** NIST, Time and Frequency from A to Z: C to Ce (cesium oscillator: "the detector produces a feedback signal
  that continually tunes the quartz oscillator in a way that maximizes the number of state changes").
- **[S3]** NIST, Second: The Present (NIST-F2 "would neither gain nor lose a second in 300 million years"; "more than
  400 atomic clocks in more than 80 labs ... a weighted average").
- **[S4]** ITU, Coordinated Universal Time: An overview (P. Tavella, BIPM, 2023: "UTC is based on about 450 atomic
  clocks, which are maintained in 85 national time laboratories").
- **[S5]** NIST, How is UTC(NIST) related to Coordinated Universal Time (no clock keeps official UTC; "paper" time
  scales; real-time versions within a few nanoseconds).
- **[S6]** National Physical Laboratory, Time scales ("UTC(NPL) is kept within a few nanoseconds of UTC").
- **[S7]** NIST, Time and Frequency from A to Z: Ch to Cy (a clock is an oscillator, a counter and a display).
- **[S8]** IETF, RFC 5905: Network Time Protocol Version 4 (offset and round-trip delay from T1-T4; primary servers
  synchronized to a reference clock traceable to UTC).
- **[S9]** IETF, RFC 4330: Simple Network Time Protocol Version 4 (T1 sent by the client, T2 received and T3 sent by the
  server, T4 received by the client).
- **[S10]** NIST (Novick and Lombardi), Practical Limitations of NTP Time Transfer ("the 'divide by 2' ... assumes that
  the delay from the server to the client is equal to one half of the round trip delay").
- **[S11]** 3GPP, TS 22.042, NITZ ("Each one of these elements is optional"; "The expected accuracy of the time
  information is in the order of minutes").
- **[S12]** Android Open Source Project, Time overview (network NTP and telephony NITZ origins, network first; "the
  current Unix epoch time" and "the current time zone" kept as two states; the time zone converts epoch time to local
  time).
- **[S13]** IEEE and The Open Group, POSIX: Seconds Since the Epoch (from 1970-01-01 00:00:00 UTC; every day 86,400 s).
- **[S14]** IANA, Time Zone Database (rules updated when governments change them; EU rule "Oct lastSun 1:00u", used by
  Europe/London for GMT/BST).
- **[S15]** European Parliament and Council, Directive 2000/84/EC, Article 3 ("the summer-time period shall end, in
  every Member State, at 1.00 a.m., Greenwich Mean Time, on the last Sunday in October").
- **[S16]** UK Government, The Summer Time Order 2002 (summer time ends "at one o'clock, Greenwich mean time, in the
  morning of the last Sunday in October").
- **[S17]** UK Government, When do the clocks change? (2026: 25 October; "back 1 hour at 2am on the last Sunday in October";
  BST, then GMT).
- **[S18q]** IEEE Instrumentation and Measurement Magazine (M. A. Lombardi, NIST), The Evolution of Time Measurement,
  Part 2: Quartz Clocks (32,768 Hz = 2^15, a 15-stage divider; the industry standard).
- **[S19]** Raltron, Tuning Fork Crystal Units, Series R26 datasheet (32.768 kHz, frequency tolerance ±20 ppm standard)
  and Microchip AT03155 ("their frequency accuracy is in the ±20ppm range (i.e. ±10 min/year)"); cited as sources, no
  brand on screen.
- **[S20]** Microchip, AT03155: Real-Time-Clock Calibration and Compensation (low-cost 32.768 kHz watch crystals,
  temperature and ageing).
- **[T1]** Time Out London, When do the clocks go back? 2026 (20 Oct 2026): phones, computers and modern cars change on
  their own (trend; not a fact source for numbers).
- **[T2]** Countryfile, The clocks go back this weekend (22 Oct 2026) (trend).
- **[T3]** University of Glasgow, Remember the clocks are going back (20 Oct 2026): most phones and laptops change
  automatically (trend).
