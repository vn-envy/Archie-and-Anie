# How a space telescope *focuses*: script and sources

Why now: on 14 October 2026 NASA reported that its newest space telescope (launched 30 August) had been brought
into focus: engineers moved its secondary mirror "by about one-sixteenth of the diameter of a human hair", and its
main instrument's optics measured "an error of just 63 nanometers RMS" against a requirement of "about 90 nanometers
RMS", and the instrument's performance is "nearly 30% better than the ... team predicted" [N1]. ScienceDaily carried it on 17 October [T1]. The video
explains how a two-mirror telescope focuses, with the sizes and numbers of that telescope; it names no mission,
agency or company on screen (the telescope is named after a person).

One world, two cuts:

- **Long cut** (`long.ts`, 16:9, about 5:03): six chapters with chapter cards, 12 story beats, a recap of three lines
  that reopens each part (the mirrors, the small mirror's focus, the result), the final hold and the end card.
- **Short cut** (`short.ts`, 9:16, about 2:18): ten beats with their `short` captions. It is under X's 2:20, so no
  X trim is made: the same file goes on X.

## The world

A two-mirror space telescope in cutaway (1 unit = 1 m). The main mirror is 2.4 m across and the small (secondary)
mirror 0.58 m [N2]; their spacing, the main mirror's curve and the relay box are SCHEMATIC (tag SCHEMATIC SPACING).
Starlight is drawn as rays on their true geometric paths for these mirrors: parallel in, reflected by the curved
(paraboloid) main mirror toward one point, caught by the small mirror and sent back down through the hole in the main
mirror [N3], into a box standing for the three relay mirrors and the camera [N2]. Moving the small mirror moves the
point where the rays meet; on screen that motion is EXAGGERATED (tagged), since the real nudge was about 1/16 of a
hair [N1]. A magnifier shows the star's image on the sensor, blurred or sharp. An error meter shows the 90 nm goal
and the 63 nm measurement, to scale with each other.

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · A light bucket | `site` | A space telescope is a light bucket: a big curved mirror gathers starlight and brings it to a sharp point. | the rays draw in, reflect, meet | [N3] |
| 2 · Two mirrors | `primary` | Its main mirror is 2.4 m across. Its gentle curve reflects every incoming ray toward one point. | main mirror lit; `2.4 m ACROSS` | [N2] ("7.9 feet (2.4 meters)"); [W1] (parabolic primary) |
| | `secondary` | Before the rays meet, a small 58 cm mirror catches them and sends them back down through a hole in the main mirror. | small mirror lit; SMALL MIRROR | [N2] (581 mm); [N4] ("The primary reflects light to the secondary mirror, which then feeds it to relay optics behind the primary"); [N3] (the two-mirror design, "back through a hole in the center of the primary mirror") |
| | `fold` | Behind it, three more mirrors steer the beam into the camera. Here they are drawn as one box. | the box lit; MIRRORS + CAMERA | [N2] (aft optics: "a concave tertiary mirror and two flat mirrors" relay the light to the instrument) |
| 3 · Focus | `focus` | For a sharp picture, every ray must meet exactly on the camera's sensor. Meet a little off, and each star becomes a blur. | magnifier ON THE SENSOR: the small mirror moves off and back, the star blurs and sharpens; OUT OF FOCUS, IN FOCUS | [W1] (the rays come to a focal point at the sensor); geometry |
| | `drives` | The small mirror rides on six alignment drives and two focus drives, so it can be tilted, shifted, and raised or lowered. | `6 + 2 DRIVES` | [N2] ("positioned by six alignment drives and two focus drives") |
| | `stowed` | In space, the small mirror's two focus drives can raise or lower it, moving the point where the rays meet. | the small mirror moves (EXAGGERATED); the star sharpens; FOCUS DRIVES | [N2] ("two focus drives"); geometry |
| 4 · The final nudge | `nudge` | Then came the final nudge: the small mirror moved by about one-sixteenth of the width of a human hair. | `≈ 1/16 OF A HAIR` | [N1] |
| | `scale` | Scale the telescope up to the size of a skyscraper, and that move would be a little less than the thickness of a single coin. | the small mirror lit | [N1] ("stacking a single U.S. penny on top of the tip of the tower", at Empire State Building scale) |
| 5 · How sharp | `cold` | Both mirrors are cooled to about -7 °C and held steady there. | `ABOUT -7 °C` | [N2] ("cooled to about 19°F (-7°C)", primary and secondary) |
| | `goal` | Image quality is graded as an error measured in nanometres: billionths of a metre. The goal allowed about 90. | meter: `90 nm · GOAL` | [N1] ("The requirement for image quality was set at about 90 nanometers RMS") |
| | `result` | The measured error is just 63 nanometres, and the camera's image quality is nearly 30 % better than predicted. | the bar rises to 63; `63 nm · MEASURED` | [N1] ("the Wide Field Instrument's optics have an error of just 63 nanometers RMS"; "the Wide Field Instrument's performance is nearly 30% better than the Roman team predicted") |
| 6 · Recap | `r-mirrors` | A big curved mirror gathers the light; a small one sends it back through a hole to the camera. | the main mirror | [N2], [N3] |
| | `r-focus` | Moving the small mirror moves the point where the rays meet, until it sits on the sensor. | the small mirror | [N1], geometry |
| | `r-sharp` | With its focus tuned, the camera's measured error is just 63 nanometres. | the whole telescope | [N1] |

## Short cut

`site` | `primary` → `secondary` → `fold` | `focus` → `stowed` | `nudge` → `scale` | `goal` → `result`, with the
`short` captions (the same claims in fewer words).

## Numbers

- 2.4 m main mirror [N2]; 581 mm small mirror, "58 cm" [N2].
- About 1/16 of a human hair [N1]; the coin-on-a-skyscraper comparison is NASA's own [N1].
- 90 nm RMS goal, 63 nm RMS measured (the instrument's optics) [N1]. NASA's "nearly 30 % better" is the instrument's
  performance against the team's prediction [N1], and the caption says so; it is not a figure derived from 63 / 90.
- About -7 °C for both mirrors [N2].

## Misconceptions it corrects

- A telescope does not "zoom": it gathers light and brings it to a point; focus is where that point sits.
- Focusing a space telescope does not move the camera: here it moves the small mirror, by a tiny amount.

## Left out on purpose

- The telescope's and mission's names, its maker, and the coronagraph (still being tuned).
- How the focus was measured (NASA does not say); wavefront maths; the real optical prescription (the curve and
  spacing are schematic, as tagged).

## Sources

- **[N1]** NASA Science, *NASA Roman Team Checks Out Main Instrument, Sharpens Telescope's Focus* (14 Oct 2026): https://science.nasa.gov/blogs/roman/2026/10/14/nasa-roman-team-checks-out-main-instrument-sharpens-telescopes-focus/
- **[N2]** NASA Science, *Roman Space Telescope: The Telescope*: https://science.nasa.gov/mission/roman-space-telescope/telescope/
- **[N3]** NASA Science, *Hubble: Optics*: https://science.nasa.gov/mission/hubble/observatory/design/optics/
- **[N4]** NASA Goddard Scientific Visualization Studio, launch narrative, spacecraft overview: https://svs.gsfc.nasa.gov/vis/a010000/a015000/a015090/Launch_Flash_Talk_Spacecraft_Overview_Narrative.pdf
- **[W1]** Wikipedia, *Cassegrain reflector* (pointer): https://en.wikipedia.org/wiki/Cassegrain_reflector
- **[T1]** ScienceDaily, the focus result (17 Oct 2026; trend only): https://www.sciencedaily.com/releases/2026/10/261016070630.htm
