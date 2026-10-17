# How spacecraft reach *Mars*: script and sources

Why now: a Mars-moon sample-return mission is set to launch on 19 October 2026
(20 October in Japan), the day after this post. ESA ran "Mars moon lander set to launch on 19 October" on 13 October
2026 and NASA ran "NASA to Help Unlock Mysteries of Mars' Moons in Upcoming Mission" on 15-16 October 2026 [T1, T2].
The video explains the general mechanism, a minimum-energy (Hohmann) transfer and its launch window, and names no
mission, agency or company. It is the textbook principle, not that mission's exact path (its cruise is about a year
[T1], longer than the ideal 259 days).

One world, two cuts:

- **Long cut** (`long.ts`, 16:9, about 4:40): six chapters with chapter cards, 10 story beats, a recap of three lines
  that reopens each part (the launch side, the line-up, the arrival side), the final hold and the end card.
- **Short cut** (`short.ts`, 9:16, about 2:10): nine beats with their `short` captions, no chapter cards. It is under
  X's 2:20, so no X trim is made: the same file goes on X.

## The world

The inner Solar System seen from above the plane of Earth's orbit. Orbits are circles to scale (1 world unit = 0.01
AU: Earth's orbit radius 100, Mars's 152.4). The Sun, the planets and the spacecraft are drawn far larger than they
are: the tag PLANETS NOT TO SCALE stays up in every beat. Time runs as a time-lapse keyed to the beats (tagged
TIME-LAPSE where it runs fast). The planets go anticlockwise as seen from the north, as they do. The transfer ellipse,
the 44° lead, the 259-day trip and the 780-day line-up are computed from the numbers below, not drawn by hand. Two
magnifier bubbles are SCHEMATIC (a generic spacecraft, no real design): the departure burn and the braking burn.

| Quantity | Value | Source |
|---|---|---|
| Earth: orbit radius, period, mean orbital speed | 1 AU (149.6 million km), 365.256 days, 29.78 km/s | [F2] |
| Mars: orbit radius, period, mean orbital speed | 1.524 AU (227.956 million km), 686.98 days, 24.08 km/s | [F1] |
| Mars synodic period | 779.94 days (= 25.6 months) | [F1]; [G1] "about 25.6 months", "once in about 26 months" |
| Transfer ellipse | perihelion at Earth's orbit, aphelion at Mars's orbit | [J1] |
| Trip time (half the ellipse) | 0.70873 years = 258.9 days, "about 259 days" | [G1] (0.70873 × 365.25 = 258.9); check: a = (1 + 1.524) / 2 = 1.262 AU, period 1.262^1.5 = 1.4177 years, half = 0.7089 years |
| Mars's lead at launch | 180° − 360° × 258.9 / 686.98 = 180° − 135.7° = 44.3°, "about 44°" | derived from [G1], [F1]; [G1] gives the matching arrival figure (Earth 75.14° past Mars) |
| Speed added at Earth | 29.78 × √(2 × 1.524 / 2.524) = 32.73 km/s at perihelion; 32.73 − 29.78 = 2.95 km/s, "about 3 km/s" | vis-viva from [F1], [F2]; [G1]: "a reverse thrust of 2.966 km/s" for the same change on the return |
| Speed at Mars's orbit | 32.73 × 1 / 1.524 = 21.48 km/s, "21.5 km/s" (angular momentum: v × r is the same at both ends); Mars 24.08, "24.1 km/s" | derived; [F1] |

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · Aim ahead | `site` | To reach Mars, a spacecraft does not aim at Mars. It aims at where Mars will be, months later. | the whole system, planets drifting; EARTH, MARS | [J1] ("throwing a dart at a moving target … lead the aim point") |
| 2 · Already moving | `orbit` | Even on the launch pad, it is already circling the Sun with Earth, at about 30 km/s. | arc arrow along Earth's orbit; `29.8 km/s`; hand-off `1 LAP = 1 YEAR` | [J1] ("already in solar orbit"); [F2] 29.78 km/s |
| | `planets` | Earth takes a year to circle the Sun. Mars, about 1.5 times as far out, is slower: it takes 687 days. | TIME-LAPSE (about 12 days a second); `365 DAYS`, `687 DAYS` | [F2], [F1] (1.524 AU; 686.98 days) |
| 3 · The oval | `oval` | The path that needs the least fuel is an oval, touching Earth's orbit at one end and Mars's at the other. | the transfer ellipse draws on; CLOSEST TO THE SUN, FARTHEST FROM THE SUN | [J1] (minimum propellant; perihelion at Earth's orbit, aphelion at Mars's: a Hohmann transfer orbit) |
| 4 · Timing | `lead` | Mars moves on while the spacecraft travels. So at launch, Mars must already be about 44° ahead of Earth. | Sun-Earth and Sun-Mars lines and the angle; `44°` | derived (table) from [G1], [F1]; [J1] ("arrive at the Martian orbit when Mars will be there") |
| | `window` | Earth gains on Mars and laps it, so that line-up comes round only about every 26 months: the launch window. | TIME-LAPSE through one synodic period (780 days) back to the same line-up; `EVERY ~780 DAYS` | [G1] ("once in about 26 months"); [F1] 779.94 days; [J1] says "about every 25 months" (the same 25.6 months, rounded down) |
| 5 · The trip | `burn` | A burn along Earth's direction of travel adds about 3 km/s to its speed around the Sun, stretching its orbit into the oval. | bubble (SCHEMATIC): the spacecraft, its flame, a thrust arrow forward; ENGINE BURN; `+ about 3 km/s` | [J1] ("the acceleration is tangential to the existing orbit"); table (2.95 km/s; [G1] 2.966) |
| | `coast` | Then the engine stops. For about 259 days it simply coasts halfway round the oval, steered almost entirely by the Sun's pull. | TIME-LAPSE: the spacecraft rides the ellipse (Kepler's equation); `ABOUT 259 DAYS` | [J1] ("it simply coasts the rest of the way"; small thruster adjustments a few times a year, hence "almost entirely"); [G1] 0.70873 years |
| | `arrive` | Out at Mars's orbit it is moving slower than Mars, so Mars catches up with it from behind. | speed arrows to scale: `SPACECRAFT 21.5 km/s`, `MARS 24.1 km/s`; Mars closes the last days | table; [F1] |
| | `capture` | A braking burn then slows it relative to Mars, so Mars's gravity can hold it in orbit. | bubble (SCHEMATIC): Mars, a captured orbit, thrust against the motion; BRAKING BURN | [J1] ("must then decelerate relative to Mars using an orbit insertion rocket burn") |
| 6 · Recap | `r-oval` | A burn at Earth stretches the orbit into an oval that reaches out to Mars's orbit. | launch side, the oval and its two ends | [J1] |
| | `r-time` | Launch when Mars is about 44° ahead: a line-up that returns about every 26 months. | the angle lines | table; [G1] |
| | `r-trip` | Then about 259 days of coasting, and a braking burn at Mars. | arrival side, the whole path | [G1]; [J1] |

## Short cut

`site` | `orbit` | `oval` | `lead` → `window` | `burn` → `coast` → `arrive` → `capture`, with the `short` captions:

1. To reach Mars, you don't aim at Mars. You aim at where Mars will be, months later.
2. On the launch pad, it is already circling the Sun with Earth, at about 30 km/s.
3. The least-fuel path is an oval, touching Earth's orbit at one end and Mars's at the other.
4. Mars moves on during the trip. So at launch, Mars must already be about 44° ahead of Earth.
5. Earth laps Mars, so that line-up returns only about every 26 months: the launch window.
6. A burn forward along Earth's path adds about 3 km/s to its speed around the Sun, stretching its orbit.
7. Then the engine stops. For about 259 days it just coasts halfway round the oval.
8. Out there it moves slower than Mars, so Mars catches up from behind.
9. A braking burn slows it relative to Mars, and Mars's gravity holds it in orbit.

Hook: the title "How spacecraft reach Mars" from 0.25 s, then the first caption (aim where Mars will be).

## Misconceptions it corrects

- A rocket does not point at Mars and fly straight there: it changes its orbit around the Sun and coasts.
- The spacecraft does not slow down "because the engine is off"; it slows as it climbs away from the Sun, which is
  why Mars (faster) catches up with it.
- You cannot launch any time: the line-up comes round about every 26 months.

## Left out on purpose

- Escaping Earth's own gravity and the parking orbit (the 3 km/s is the change in speed around the Sun, which the
  caption says).
- Mid-course corrections, faster-than-Hohmann paths, aerobraking and landing; the exact path of any real mission.
- Mars's orbit is a little eccentric (0.0935 [F1]); the orbits are drawn as circles, as in [J1] and [G1].

## Sources

- **[J1]** NASA Science, *Basics of Space Flight*, Chapter 4: Trajectories: https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/
- **[G1]** NASA Goddard, D. P. Stern, *From Stargazers to Starships*: Flight to Mars, the Return Trip: https://pwg.gsfc.nasa.gov/stargaze/Smars3.htm
- **[F1]** NASA NSSDCA, *Mars Fact Sheet*: https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
- **[F2]** NASA NSSDCA, *Earth Fact Sheet*: https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html
- **[T1]** ESA, *Mars moon lander set to launch on 19 October* (13 Oct 2026; trend only): https://www.esa.int/Science_Exploration/Space_Science/Mars_moon_lander_set_to_launch_on_19_October
- **[T2]** NASA Science, *NASA to Help Unlock Mysteries of Mars' Moons in Upcoming Mission* (trend only): https://science.nasa.gov/directorates/smd/planetary-science-division/nasa-to-help-unlock-mysteries-of-mars-moons-in-upcoming-mission/
