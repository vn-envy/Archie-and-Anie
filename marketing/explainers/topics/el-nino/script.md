# How El Niño *builds* in the Pacific: script and sources

Why now: on 8 October 2026 NOAA's Climate Prediction Center kept its El Niño Advisory in force and gave "a strong-to-very
strong El Niño likely through January-March 2027 (remaining greater than an 83% chance)", with "83% for
October-December" as the chance that this event exceeds every event since 1950 [C1]; its 19 October status update
reads the September Niño-3.4 anomaly at +2.1 °C on NOAA's relative index [C1][C2]. On 15 October NASA reported that
its sea-level satellites had tracked the warm Kelvin waves of this event since January and a sea surface "as much as
1 to 1.3 feet (30 to 40 centimeters)" higher than normal in some areas [N1]. General and weather press ran "super El
Niño" explainers through 16-19 October [T1][T2]. The video explains the mechanism as settled and the event only as
"a strong one is forming" (as of October 2026). It names no agency, satellite, mission or country on screen: the world
is "the western Pacific", "the eastern Pacific" and "the coast" as geography.

One world, two cuts:

- **Long cut** (`long.ts`, 16:9, 5:19): six chapters with chapter cards, 12 story beats, a recap of three lines that
  reopens each part (the warm pool, the wave, the feedback), the final hold and the end card.
- **Short cut** (`short.ts`, 9:16, 2:31): nine of the same beats. Two carry a tighter `short` caption (`arrive`,
  `feedback`); the other seven read the long cut's caption. If it runs over X's 2:20 an X trim drops `measure`
  (`xDrop`).

The captions below are the ones in `world.ts` (the shipped text), item by item; every number on screen has its source
in the right-hand column and in "Numbers" below. They are provisional: the voice script may tighten the words, keeping
the ids, the numbers and the sources.

## The world

A slab of the equatorial Pacific as the stage (1 unit = 1 m on the tile; the length is tagged NOT TO SCALE on every
beat and the depth is exaggerated: the sea body stands for the top few hundred metres). Its near section face shows
the warm surface layer over the cold deep, separated by the THERMOCLINE line, deep in the west and shallow in the east
[J1][C3]. Above the sea: the trade winds as streams blowing east to west along the surface, warm moist air rising into
a cloud tower over the warm pool, returning east aloft and sinking over the cool east (the Walker loop) [G2]. A low
ridge at the east end is the coast, with cold water welling up beside it [P1]. A radar altimeter satellite above and a
moored buoy with a sensor string serve the measuring beat [N4][P3]. The Kelvin wave is a smooth hump in the warm layer
that slides east along the thermocline over its beat (tagged TIME-LAPSE: months in seconds) [G1][P4].

## Long cut, chapter by chapter (the shipped captions)

| Chapter | Beat | Caption (as in `world.ts`) | On screen | Sources |
|---|---|---|---|---|
| 1 · The widest ocean | `site` | At rest, the trade winds blow west along the equator, across the widest ocean on Earth. | the slab at rest, winds streaming west; labels TRADE WINDS, WEST, EAST; NOT TO SCALE | [G2] ("trade winds at the equator blow relentlessly from east to west"); [P1]. "Widest ocean" is geography, not a number: the Pacific is the largest ocean basin. |
| 2 · The warm pool | `pile` | The winds drag warm water west into a pool about 8 °C warmer, half a metre higher than the east. | WARM POOL lit; dimension item `about 0.5 m` (the west's surface against the east's sea level) | [P1] ("about 8ºC (14ºF) warmer off the coast of Asia than in the eastern Pacific"; "about 1/2 meter (1 1/2 feet) higher at Indonesia than at Ecuador"); [J1] (8 °C; 46 cm) |
| | `thermocline` | The thermocline tilts: 150 m deep in the west, 30 m in the east, so cold water wells up at the coast. | a dive onto the section face: THERMOCLINE; depth item `about 150 m` (long cut) / `about 30 m` (short cut); COLD UPWELLING at the coast | [J1] ("a deep 450-foot (150 meter) warm layer in the west"; "The shallow 90-foot (30 meter) eastern thermocline"); [C3] ("deepest in the west and slopes upward toward the surface farther east"); [P1] (upwelling at the coast) |
| | `loop` | Moist air rises over the pool into cloud towers, returns high and sinks over the cool east, closing the loop. | the Walker loop live with its comets, CLOUD TOWER | [G2] ("Rising air in the west and sinking air in the east connect the flow in one big, continuous loop"); [P1] ("Clouds and rainfall are found in rising air over the warmest water near Asia, whereas the east Pacific is relatively dry") |
| 3 · The slip | `slacken` | Then the trades slacken. A westerly burst blows in the west, and the piled warm water is no longer held back. | the trades thin; a short westerly gust over the west, WESTERLY BURST | [N1] ("brief periods when winds over the far western equatorial Pacific Ocean shift from prevailing easterlies ... to westerlies"); [C2] ("Significant weakening of the low-level easterly winds usually initiates an eastward-propagating oceanic Kelvin wave") |
| | `wave` | A Kelvin wave: a warm bulge thousands of km long slides east at a jogging pace, crossing in two to three months. | ACTION: the hump slides east along the thermocline; KELVIN WAVE; `ABOUT 2.4 m/s`; TIME-LAPSE: months in seconds | [G1] ("The thick warm layer sloshes east, pushing down the thermocline as it goes"; "thousands of miles"; "a Kelvin wave takes 2-3 months to cross the tropical Pacific"); [P4] ("propagate at a speed of 2.4 m s-1", carried as the range about 2-3 m/s) |
| | `arrive` | On arrival the eastern thermocline sinks and flattens, capping the upwelling; the sea there typically warms 1.5-2.5 °C. | ACTION: the eastern thermocline sinks and flattens, the upwelling comets fade; UPWELLING CAPPED; hand-off chip `cool → warm`; TIME-LAPSE | [N2] ("deepening the warm surface layer, lowering the thermocline, and suppressing the upwelling"); [C3] (a typical event +1.5 to +2.5 °C); [J1] ("plus or minus 3 °C and generally much less") |
| 4 · It feeds itself | `feedback` | The warm east heats its own air: the clouds shift east, the trades weaken further, more warm water slides east. | the cloud tower and loop shift east, the trades fade; THE FEEDBACK; RAIN MOVES EAST; ACTION: more warm water slides east; TIME-LAPSE | [N1] ("The warm water heats the air directly above it, making it rise"; "weakens or even reverses the trade winds ... waters to warm even more. This chain reaction signifies the start of an El Niño"); [G3] ("the warmed waters cause the winds to weaken even further, which can cause the waters to warm even more") |
| 5 · Reading it | `measure` | Warm water stands higher, this year up to 40 cm in places. A radar altimeter satellite times its echo; buoys read below. | the satellite's pulse and echo, RADAR ALTIMETER; item `up to 40 cm (2026)` against the west's sea level; the buoy's sensor string, MOORED BUOY | [N1] ("as much as 1 to 1.3 feet (30 to 40 centimeters)" higher than normal in some areas, this event); [N3] ("Because water expands as it warms, a rise in elevation of an area of the ocean indicates increasing ocean temperatures"); [N4] (timing a radar pulse off the sea); [P3] (moored buoys' subsurface temperature sensors) |
| | `planet` | The shifted rain nudges the winds that steer weather, and the whole planet usually has a warmer year. | the loop shifted east, the sea warm; tag WEATHER FAR AWAY; no place singled out | [P2] ("globally averaged temperatures which go up a few tenths of a degree C a few months following the peak warming"); [C3] (an episode typically lasts nine to twelve months: "about a year") |
| 6 · The reset | `reset` | Waves can bounce back west, the thermocline re-tilts, the trades recover: the cycle repeats every two to seven years. | a slower hump returns west, the thermocline re-tilts, the upwelling returns, winds back; TRADE WINDS RECOVER; TIME-LAPSE | [C3] ("the equatorial easterly winds become re-established ... resulting in an increase in oceanic upwelling"); [P2] ("El Niño events occur irregularly at intervals of 2-7 years"); [N1] (2-7 years). The slower returning waves are the delayed-oscillator picture (Suarez and Schopf 1988; Battisti and Hirst 1989): a mechanism statement with no number on screen. |
| | `scale` | A continent-sized mountain of warm water, moving at a jogging pace, read to the centimetre from orbit. | wide shot, the satellite lit with its pulse | [G1] ("thousands of miles": continent-sized); [P4] (2.4 m/s: a jog); [N3] ("down to fractions of an inch": to the centimetre) |
| Recap | `r-pool` | The trades pile warm water into a western pool over a deep thermocline. | the warm pool lit | as `pile`, `thermocline` |
| | `r-wave` | When they slacken, a Kelvin wave slides that warm water east. | the hump replays | as `wave`, `arrive` |
| | `r-feedback` | The warm east shifts the rain and weakens the trades: it feeds itself. | the loop shifts east, the trades fade | as `feedback` |

Chapter cards: The widest ocean · The warm pool · The slip · It feeds itself · Reading it · The reset.

## Short cut (9:16)

`site`, `pile`, `thermocline` (items `nts`, `thermo`, `de`, `upw`: the east's `about 30 m`), `slacken`, `wave`,
`arrive`, `feedback`, `measure`, `reset`; `xDrop: ['measure']`. The captions are the long cut's except these two
`short` variants:

- `arrive`: The eastern thermocline sinks and flattens, capping the upwelling: the east typically warms 1.5-2.5 °C. (sources as `arrive` above)
- `feedback`: The warm east heats its own air: clouds shift east, the trades weaken, more warm water slides east. It feeds itself. (sources as `feedback` above)

No new claims in the short: every line is a long-cut caption or a shorter form of one.

## Numbers and how they were rounded (every number on screen)

- **About 8 °C warmer** (caption `pile`): PMEL "about 8ºC (14ºF) warmer"; JetStream 8 °C [P1][J1].
- **Half a metre / `about 0.5 m`** (caption and item, `pile`): PMEL "about 1/2 meter (1 1/2 feet) higher"; JetStream
  46 cm [P1][J1].
- **150 m / 30 m, `about 150 m`, `about 30 m`** (caption and items, `thermocline`): JetStream's 150 m west and 30 m
  east [J1], a single source for the figures; the tilt itself is in every source [C3][P1].
- **Thousands of km long** (caption `wave`): Climate.gov's ENSO blog, "thousands of miles" [G1].
- **`ABOUT 2.4 m/s`, a jogging pace** (item and caption, `wave`; "jogging pace" again in `scale`): Kessler, McPhaden
  and Weickmann 1995, "2.4 m s-1" [P4], carried as "about 2.4 m/s"; "jogging pace" is our words (2.4 m/s is
  about 8.6 km/h). **Two to three months** to cross (caption `wave`): [G1].
- **1.5-2.5 °C** (captions `arrive`, long and short): NOAA CPC's typical +1.5 to +2.5 °C for an El Niño [C3]; JetStream,
  "plus or minus 3 °C and generally much less" [J1]. Not "2 °C or more": that would overstate a typical event.
- **Up to 40 cm, this year, in places / `up to 40 cm (2026)`** (caption and item, `measure`): NASA, "as much as 1 to
  1.3 feet (30 to 40 centimeters)" higher than normal in some areas, for the 2026 event [N1]. It is this event's
  figure, not the general case, so the caption says "this year" and the chip carries the year.
- **A warmer year** (caption `planet`): NOAA PMEL, globally averaged temperatures "go up a few tenths of a degree C a few months following the peak warming" [P2]; NOAA's archived FAQ, "Within any given decade, the warmest years are usually El Niño ones" [G3]; the caption gives no number and no duration.
- **Two to seven years** (caption `reset`): PMEL [P2] and NASA [N1] agree on the range.
- **To the centimetre** (caption `scale`): the altimeter reads height "down to fractions of an inch" [N3].
- **"The strongest since 1950", "83 %", "up to 40 cm", "every ten days"** appear in the post copy (`topic.json`), not in
  the video: the odds attributed to forecasters for one season (October-December) as of October 2026 [C1]; the 40 cm
  as above [N1]; "every 10 days" is the altimeter's repeat [N3].
- Left out on purpose: regional impacts and any forecast for a place; the weekly Niño-3.4 values (they change weekly);
  the +4 °C portions of the eastern Pacific [C1] (a September value, dropped with the old scale card); rankings of
  past events; the satellite's engineering (every 10 days, the 500 m thermistor cable [P3]); NOAA's change to a
  relative index in 2026 (true, but a second concept the story does not need).

## Misconceptions the video corrects

- El Niño is not a storm: it is a slow, basin-wide shift of warm water and wind that lasts about a year [N1][C3].
- The warm water does not flow across the ocean like a river: the warm layer thickens as a hump (the Kelvin wave)
  passes, pushing the thermocline down [G1].
- There is no single cause: the wind burst is a trigger inside a loop in which the ocean and the air feed each other [G3][N1].
- "Warmer than average" is a degree or two; the effect comes from the size of the Pacific [J1][C3].

## Sources

- **[C1]** NOAA Climate Prediction Center, El Niño/Southern Oscillation (ENSO) Diagnostic Discussion (8 October 2026): the Advisory, the September Niño indices, the +4.0 °C portions, the 83 % odds.
- **[C2]** NOAA Climate Prediction Center, ENSO: Recent Evolution, Current Status and Predictions (19 October 2026): the Kelvin-wave trigger, the four warm waves, the relative index.
- **[C3]** NOAA Climate Prediction Center, Frequently Asked Questions about El Niño and La Niña (2012) and The ENSO Cycle pages (2005): the thermocline's tilt and flattening, the winds re-establishing, the typical +1.5 to +2.5 °C, episodes of nine to twelve months.
- **[N1]** NASA Earth Observatory, NASA Satellites Observe Historic 2026 El Niño (15 October 2026): the westerly bursts, the 30-40 cm, the chain reaction, 2-7 years.
- **[N2]** NASA Earth Observatory, El Niño Is Underway (18 June 2026): the suppressed upwelling, water expanding as it warms.
- **[N3]** NASA Jet Propulsion Laboratory, NASA-European Sea Level Mission Homes in on El Niño (27 May 2026): every 10 days, fractions of an inch, warm water expands.
- **[N4]** NASA Sea Level Change Portal, How do satellites measure sea-level change?: timing a radar pulse off the sea.
- **[P1]** NOAA Pacific Marine Environmental Laboratory, What is El Niño?: half a metre, 8 °C, the thermocline flattening, clouds over the warm pool, upwelling at the coast.
- **[P2]** NOAA PMEL, Frequently asked questions about El Niño: 2-7 years, a few tenths of a degree globally.
- **[P3]** NOAA PMEL Global Tropical Moored Buoy Array, Moorings: the sensors and the 500 m cable.
- **[P4]** NOAA PMEL Publications, Kessler, McPhaden and Weickmann, Forcing of intraseasonal Kelvin waves in the equatorial Pacific (1995): 2.4 m/s.
- **[J1]** NOAA National Weather Service JetStream, ENSO Patterns (2023): 150 m and 30 m, 46 cm, 8 °C, "plus or minus 3 °C and generally much less".
- **[G1]** NOAA Climate.gov ENSO Blog (archived), Michelle L'Heureux, Oceanic Kelvin waves: The next polar vortex (2015): the hump, thousands of miles, 2-3 months, only eastward.
- **[G2]** NOAA Climate.gov ENSO Blog (archived), Tom Di Liberto, The Walker Circulation: ENSO's atmospheric buddy (2014): the loop.
- **[G3]** NOAA Climate.gov (archived), El Niño and La Niña: Frequently asked questions (2016): the feedback.
- **[T1]** The Weather Channel, What a historic super El Niño ahead means for your fall and winter (16 October 2026): trend coverage.
- **[T2]** Infobae, Los satélites de la NASA siguen el avance de El Niño (19 October 2026): trend coverage.
