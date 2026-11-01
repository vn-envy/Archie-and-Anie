# How Earth's tilt shortens the *days*: script and sources

Why now: daylight saving time ends in most of the US at 2 a.m. on Sunday 1 November 2026, when clocks "fall back" an
hour [T1] [S4] (Europe's clocks went back on 25 October). The clock change is the week's seasonal talking point; the video
explains the astronomy under it: the days have been shrinking since the June solstice because of Earth's axial tilt, and
the clock change only moves the daylight around [S4]. It takes no side on whether clocks should keep changing. The
platforms' own trend lists were not checked. Searched 1 November 2026; post date 1 November 2026.

The world (SCHEMATIC, NOT TO SCALE): Earth as a globe, the Sun far off to the left (its light arrives as parallel rays).
The axis is always drawn tilted 23.44 degrees from upright; in this Earth-Sun view it turns once a year, leaning
toward the Sun in June and away in December (the part of the tilt toward the Sun sets the length of the day). The night half is shaded; a circle of
latitude splits into a solid day arc and a dashed night arc, and a place rides it once per day; a 24-hour bar shows the
daylight. Magnifiers open the orbit (the axis keeps pointing the same way; June on the right, December on the left) and a
high and a low Sun's light on the ground.

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · Clocks fall back | `hook` | Most US clocks fall back an hour on 1 November, but northern days have been shrinking since June, because of Earth's tilt. | The globe in sunlight, a place riding its circle: SUNLIGHT, AXIS | [T1] [S4] [S1] |
| | `clocks` | Turning the clocks back doesn't change the daylight: it just moves an hour of it from the evening to the morning. | The 24-hour bar: the same daylight slides an hour earlier on the clock: DAYLIGHT | [S4] |
| 2 · A tilted Earth | `tilt` | Earth spins on an axis tilted about 23.5 degrees, and the axis keeps pointing the same way in space all year. | The axis of 1 November and its angle from upright: ≈ 23.5° | [S2] [S1] |
| | `orbit` | So for half of each orbit the north end leans toward the Sun, and for the other half it leans away. | MAGNIFIED (EARTH'S ORBIT): Earth going round the Sun, its axis always the same way: JUNE, DECEMBER | [S1] [S2] |
| 3 · Day and night | `half` | The Sun lights about half of Earth at a time. As Earth spins, most places ride through the day, then the night. | The lit half and the shaded half, a place riding through both: DAY, NIGHT | [S3] |
| | `circle` | A place's day lasts as long as its circle of latitude spends on the sunlit side. | The 40° N circle: its day arc solid, its night arc dashed: 40° N | [S3] |
| 4 · Leaning away | `june` | In June the north leans toward the Sun, so most of each northern circle is sunlit: at 40 degrees north, about 15 hours. | The globe turns to its June lean; the 24-hour bar: ≈ 15 h | [S3] [S2] |
| | `december` | Six months later the north leans away, and most of that circle is in shadow: the day shrinks to about 9 hours 20 minutes. | The axis tips to lean away; the bar shrinks: ≈ 9 h 20 min | [S3] [S2] |
| | `equator` | The equator's circle is always cut in half, so it gets about 12 hours of daylight all year round. | The lean swings through the seasons; the equator stays split in half: ≈ 12 h | [S3] [S2] |
| 5 · Why winter is cold | `slant` | A low winter Sun also strikes at a slant, spreading the same sunlight over more ground, so each patch warms less. | MAGNIFIED (SUNLIGHT ON THE GROUND): the same beam straight down and at a slant: HIGH SUN, LOW SUN | [S6] [S5] |
| | `distance` | It isn't distance: Earth is actually closest to the Sun in early January, during northern winter. | MAGNIFIED (EARTH'S ORBIT): the January position: CLOSEST | [S2] [S1] |
| | `south` | South of the equator it's the reverse: there, the days are getting longer right now. | The 40° S circle, mostly sunlit: 40° S | [S1] [S3] |
| Recap | `r-tilt` | The tilted axis keeps pointing the same way, so each hemisphere takes its turn leaning toward the Sun. | The orbit again | [S1] |
| | `r-day` | Lean away from the Sun, and your circle of latitude spends less of each turn in sunlight. | Leaning away again; the bar short | [S3] |
| | `r-clock` | The clocks only move the daylight around; the tilt is what takes it away. | The bar sliding an hour | [S4] |

## Short cut

The beats `hook`, `tilt`, `orbit`, `circle`, `june`, `december`, `slant`, `south` (2:02, under X's 2:20, so no X trim),
each with its `short` caption: the same words, or shortened (`tilt`: "and it keeps pointing ..."; `june`: "at 40° north";
`december`: "about 9 hours 20 minutes of day"). `clocks`, `half`, `equator`, `distance` and the recap are long only. No
claim in the short is not in the long.

## Numbers and how they were rounded

- About 23.5 degrees: "the Earth is tilted on its axis by 23.5°" [S2] (23.44° today; the drawing uses 23.44).
- Day lengths, from NOAA's sunrise/sunset hour angle [S3]: ha = arccos{cos(90.833°)/(cos(lat) cos(decl)) − tan(lat)
  tan(decl)}, daylight = 2 ha / 15 hours (90.833° allows for refraction and the Sun's disc).
  - 40° N in June (decl +23.44°): cos 90.833° = −0.01454; cos 40° cos 23.44° = 0.7028; −0.0207 − 0.8391 × 0.4335 =
    −0.3844; ha = 112.6°; daylight = 15.0 h: "about 15 hours".
  - 40° N in December (decl −23.44°): −0.0207 + 0.3637 = 0.3430; ha = 69.9°; 9.32 h = 9 h 19 min: "about 9 hours 20
    minutes".
  - The equator (lat 0): ha = arccos(−0.01454 / cos decl) = 90.8-90.9°: 12.1 h all year: "about 12 hours" (the NWS gives
    "about 12 hours and six and one-half minutes at the equator" at an equinox [S2]).
- Closest in early January: "During the first week in January, the Earth is about 1.6 million miles closer to the sun" [S2].
- The south: on 1 November the Sun's declination is about −14° (NOAA's declination series [S3]), between the September
  equinox and the December solstice, so southern days are lengthening (40° S: about 13 h 47 min today and rising) [S1].

## What it corrects

- Seasons are not caused by distance: Earth is closest to the Sun in early January [S1] [S2].
- The clock change does not take daylight away; it moves an hour of it from the evening to the morning [S4].
- The tilt doesn't flip: the axis points the same way all year; which half leans toward the Sun changes as Earth goes
  round [S1] [S2].

## Left out on purpose

- Whether the clock change should continue (the politics), the places that don't change their clocks (most of Arizona,
  Hawaii and the territories: hence "most US clocks"), time zones, and any health claims about the clock change.
- Why the earliest sunset comes before the shortest day (the equation of time), the Arctic's midnight sun, precession, and
  the exact solstice and equinox times.

## Sources

- **[S1]** NASA Space Place, What Causes the Seasons?: "Earth's tilted axis causes the seasons"; "As Earth orbits the Sun,
  its tilted axis always points in the same direction"; "Earth's distance from the Sun is not the cause of the seasons";
  the hemispheres "experience opposite timing for the seasons".
- **[S2]** National Weather Service (Cleveland office), The Seasons, the Equinox, and the Solstices: "tilted on its axis
  by 23.5°"; "The tilt's orientation with respect to space does not change during the year"; "During the first week in
  January, the Earth is about 1.6 million miles closer to the sun"; equinox day length "about 12 hours and six and
  one-half minutes at the equator".
- **[S3]** NOAA Global Monitoring Laboratory, General Solar Position Calculations: the declination series and the
  sunrise/sunset hour angle with the zenith "set to 90.833° (the approximate correction for atmospheric refraction at
  sunrise and sunset, and the size of the solar disk)".
- **[S4]** NIST, Daylight Saving Time Rules: DST "ends at 2:00 a.m. on the first Sunday of November"; "The transition
  from DST to ST effectively moves one hour of daylight from the evening to the morning."
- **[S5]** NASA Goddard (ISTP pages, Stern), The Angle of the Sun's Rays: summer rays "heat the land much more than those
  of the winter sun, which hit at a shallow angle".
- **[S6]** My NASA Data (NASA Langley), Awenasa Goes to Camp! Lesson Plan: "At higher latitudes, the angle of solar
  radiation is smaller, causing energy to be spread over a larger area of the surface and cooler temperatures."
- **[T1]** ABC7 Los Angeles (30 Oct 2026): "daylight saving time is scheduled to end on Nov. 1, 2026 at 2:00 a.m. local
  time" (trend).
