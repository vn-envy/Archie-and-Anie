# How the northern lights *glow*: script and sources

**Why now.** Two coronal mass ejections left the Sun early on 6 October 2026, about four hours apart, after an M1.4
flare above Active Region 4549 (The Weather Network, 7 October). One of them hit Earth on 10 October: NOAA's Space
Weather Prediction Center confirmed G3 (strong) storm levels from about 17:58 UTC that day (RusTourismNews, 11
October), the aurora was seen across Britain on 9 and 10 October (Travel and Tour World, 12 October), and forecasts of
more aurora for the northern US states were still in the news on 13 October (Geo TV). Before the storm, the forecast
was in the news across North America and the UK on 8 October: BBC Sky at Night Magazine (which gives the launch as 6
October, 06:10 UTC), Hola! USA ("as many as 22 U.S. states") and Narcity ("almost everywhere in Canada"). The newest
coverage is from 11-13 October, inside the 7 days before the post date (17 October). Aurora photos are shared widely
whenever a storm is forecast; the platforms' own trend lists (X, TikTok, Reddit) were not reachable by search on 16
October, so the trend rests on the news coverage above. The mechanism is settled science, the event has no victims,
and nothing here names a person, a brand or a place as a subject.

**Post date and palettes.** The upside-down-car explainer is the 2026-10-16 post (mono-light / colour-light), so this
one is dated 2026-10-17. Its captions name the aurora's colours, so `topic.json` says `palette.needsColour`: both cuts
are made in colour, and the only colour palette not used the day before is colour-dark (`node tools/pick-palettes.mjs
northern-lights --date 2026-10-17`): both cuts are colour-dark, a night sky. The mono day this week moves to the next
days.

One world, two cuts:

- **Long cut** (`long.ts`, 16:9, 4:58.8, colour-dark): the SLOWER cut. Six chapters with chapter cards, 11 story beats, a recap
  of three lines that reopens each part (the Sun, Earth's field, the sky), the final hold and the end card.
- **Short cut** (`short.ts`, 9:16, 2:19.2, colour-dark): ten beats with their shorter captions and no chapter cards, and a brief
  closing hold that stays on the last picture (`holdId: 'hold-short'`). It fits X's 2:20 as it is (`xDrop: ['cross']`
  makes an X trim only if a later edit pushes it over).

The kit times every beat from its words with each cut's pace profile (`kit/src/pacing.ts`); `node tools/timeline.mjs
northern-lights` prints the times. The long cut adds one second of reading hold to every story beat (`extra`).

## The world

| Level | What | Scale |
|---|---|---|
| L0 | The Sun-Earth line, drawn as a section through the noon-midnight plane: the Sun, the storm cloud, the solar wind, Earth's magnetic field (a dipole, compressed on the day side, stretched into a tail on the night side) and the magnetopause | 1 unit = 1 Earth radius (6 371 km). Earth and its field are to scale with each other; the Sun is NOT TO SCALE (a scale break on the Sun-Earth line says so: the real gap is 150 million km) |
| L1 | The same Earth up close: the north polar cap, the auroral oval, field lines rising out of it | the same units |
| L2 | A 300 km tile of northern land under the oval and the sky above it: lakes, clouds at 3-9 km, the curtain from about 95 to 440 km, near-vertical field lines, electrons raining down | 1 unit = 1 km, true proportions |
| L3 | One oxygen atom, a SCHEMATIC in a magnifier bubble: a nucleus, two inner shells, the outer electron on its ground orbit and two higher levels (the one green light comes from, and the one red light comes from) | not to scale; labelled SCHEMATIC. The levels are drawn as orbits so a 14-year-old can follow the drop; physically they are energy states (1S, 1D, 3P) of the same 2p⁴ configuration [T1], which is why the bubble says SCHEMATIC |

Roles: the Sun, the cloud, the solar wind and the electrons are `power`; magnetic field lines are `structure` (the
dashed field vocabulary with a chevron in the field's direction: out of the south, into the north); Earth is `ground`;
the light is `signal`, drawn in the palette's `go` tone for oxygen green, `hot` for oxygen red and the signal colour for
nitrogen. The captions name those colours, so the topic is made in colour palettes only (`palette.needsColour`); in a
mono or accent palette the three emissions would still stay apart by form (solid green rays, dashed red rays, a thick
fringe line), but the words "green" and "red" would describe grey.

The globe draws the magnetic pole on the spin axis (simplified, see below), so its latitudes are magnetic latitudes:
the labels say so (`~65–75° MAGNETIC LAT.`, `STORM: ~55° MAGNETIC LAT.`).

## Long cut, chapter by chapter

### 1 · Light in the sky

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `sky` | The northern lights are not in the clouds. They are thin air glowing high above them, from 100 km up. | L2: the curtain over the tile, a cloud bank at 3-9 km (label `CLOUDS`), the altitude ruler with ticks every 100 km and the dimension `100 km` up to the curtain's lower edge | [N1] (aurora 80-500 km up); [U1] (green from 100 km); [J1] (troposphere 6-9 km high at high latitudes, almost all weather there) |

### 2 · A storm on the Sun

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `cme` | The Sun always blows a wind of charged gas. A storm hurls out billions of tonnes more, with its own magnetic field. | L0 (surfaced out of the sky tile): the Sun (NOT TO SCALE; the caption's leader lands on its limb), the solar wind's streamlines (label `SOLAR WIND`, at rest strength), the cloud leaving its Earth-facing limb and widening as it travels, its own field drawn as a dashed loop inside it; label `CORONAL MASS EJECTION` | [U1] ("this constant solar wind"); [N2] ("billions of tons", "embedded magnetic field") |
| `cross` | The cloud crosses 150 million km of space. The fastest reach Earth in about 15 hours; slower ones take days. | the cloud travels along the broken Sun-Earth line to Earth's magnetosphere (the caption's leader lands on the scale break); notes `150 million km` on the break and `250–3 000 km/s` | [S1] (150 million km); [N2] (250 to near 3 000 km/s; the fastest arrive in 15-18 hours, slower ones in several days). Check: 150 000 000 km / 3 000 km/s = 50 000 s = 13.9 h; / 250 km/s = 600 000 s = 6.9 days |

### 3 · Earth's shield

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `shield` | Earth's magnetic field is a shield. About 60 000 km out, it meets the gas and turns most of it aside. | L0 closer: the solar wind's streamlines bend round the magnetopause, the cloud presses the nose in; label `MAGNETIC FIELD`, dimension `~60 000 km` from Earth's centre to the nose (its label on a knockout of the page colour, so no line runs through the number); tag `CLOUD NOT TO SCALE` (it stays through `link`) | [M1] (the dayside reaches 6-10 Earth radii); 10 × 6 371 km = 63 710 km, rounded down to "about 60 000 km" (the stand-off moves with the solar wind's pressure; it is drawn at 10, pressed to 8.6, about 55 000 km, while the cloud pushes). Shape: [SH]. The cloud is drawn about 5 Earth radii across; a real one near Earth is millions of km across [S1], hence the tag. [U1]: the magnetosphere deflects the solar wind "around Earth" |
| `link` | But when the cloud's own field points south, against Earth's, the two fields join, and energy pours in. | the cloud's field arrow points south, Earth's own field at the nose points north (two arrows); the outermost dayside field line opens (`FIELDS JOIN`) and energy streams in just inside the magnetopause, over both poles toward the tail; `CLOUD NOT TO SCALE` stays up. After the caption the cloud fades where it stands, outside the magnetopause (it is turned aside, never drawn over Earth) | [N3] ("southward directed solar wind magnetic field (opposite the direction of Earth's field)" is "effective for transferring energy from the solar wind into Earth's magnetosphere"); [N2] (south-directed field favours stronger storms) |
| `tail` | The energy stretches the field's night-side tail even longer. When it snaps back, it fires electrons toward the poles. | L0 night side: the tail (drawn in every L0 beat) stretches out to about 40 Earth radii (`MAGNETOTAIL`); `SNAPS BACK` appears, and 1.2 s later the tail snaps back toward Earth (the beat's declared action: read first, then watch) and electrons ride the field lines to both polar caps | [N1] (electrons are "energized through acceleration processes in the downwind tail (night side) of the magnetosphere"); [M1] (the tail "can measure hundreds of Earth radii"); [TH] ("the magnetotail, stretches out like a rubber band"; "when the stretched magnetotail finally snaps back"; "electrons in near-Earth space stream rapidly down magnetic field lines towards Earth's poles") |

### 4 · The auroral oval

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `oval` | The electrons pour down the field lines into a ring around each magnetic pole: the auroral oval. | L1 (a dive into the same Earth): the oval as a green band round the magnetic pole, about 75° magnetic latitude at noon and 65° at midnight; field lines rise out of it in 3-D with electrons riding down (the caption's leader lands on them: in 9:16 on the central one, just above the pole); `AURORAL OVAL`, `~65–75° MAGNETIC LAT.` | [N1] ("two ovals approximately centered at the magnetic poles"); [B1] (auroral ovals "centered at the two geomagnetic poles"; "its equatorial limit generally descends to about 75° to 65° geomagnetic latitude"; about 10° thick); [U1] (particles "move down strong magnetic field lines at the North and South Poles") |
| `storm` | A stronger storm pushes the ring toward the equator, so the lights reach places that rarely see them. | the oval moves 10° toward the equator (the caption's leader lands on its west rim in 16:9 and on its far rim in 9:16, where the ring slides out to); `STORM: ~55° MAGNETIC LAT.` | [N1] ("the aurora extends equatorward"); [N4] (G2: "aurora has been seen as low as New York and Idaho (typically 55° geomagnetic lat.)"). Magnetic, not geographic: New York and Idaho lie at about 42-49° N geographic |

### 5 · Why the air glows

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `atom` | A hit lifts an oxygen atom's electron to a higher level. Within a second it drops down a level, giving off green light. | L2 (a dive from the oval's midnight side into the tile) with a bubble on the curtain at 150 km: an electron arrives, the atom's outer electron jumps to the top level (`LIFTED`), about a second later it drops to the middle level and a green wave packet leaves (`GREEN · 557.7 nm`); the hit repeats every 4.2 s while the caption is read | [N1] (collisions transfer energy, later released as light); [T1] (557.7 nm green; the upper level's lifetime "of order about a second"); [U1] |
| `red` | Red light takes over a minute to come. Low down, a collision steals the energy first, so red glows only up high. | two bubbles: high (380 km, alone, `TIME-LAPSE ×15` on its upper-right rim in 16:9 and above it in 9:16, clear of the zoom cone; a dial whose hand turns once a minute): the electron waits on the middle level, then drops to the ground orbit and a longer red wave leaves (`RED · 630 nm`); low (150 km, the green beat's bubble, crowded with nitrogen molecules): one strikes the atom first and the energy leaves as heat (`BUMPED: NO LIGHT`) | [T1] (630.0 nm red; the middle level's lifetime "more than a minute"; red "much higher in the atmosphere, where the inter-collision time is longer"); [U1] (red above about 300 km) |
| `nitro` | Nitrogen glows too: a thin fringe of blue and purple along the curtain's lowest edge, near 100 km. | L2 closer on the curtain's lower edge: the fringe lit (the caption's leader lands on it); `NITROGEN` | [U1] ("nitrogen glows blue and reddish-purple"); [W1] (secondary: blue and violet mostly below 120 km) |

### 6 · Recap (each line reopens its part)

| Beat | Caption | On screen |
|---|---|---|
| `r-sun` | A storm on the Sun sends a cloud of charged gas toward Earth. | L0 (surfaced out of the sky): the cloud leaves the Sun again |
| `r-field` | Earth's field takes in its energy, then fires electrons toward the poles. | L0 night side: the tail stretches and snaps again, electrons to the poles |
| `r-glow` | There they make the air glow: green lower down, red up high. | L2 (a dive back into the sky): the whole curtain lit |

The final hold is the sky tile with everything at rest strength; then the end card ("Archie & Anie", "Coming soon").

## Short cut

Ten beats, in order, with their `short` captions (`world.ts`): `sky` (the hook: the headline over the glowing curtain
from 0.25 s, the first caption at 4 s; the tile sits higher on the phone so the clouds and `CLOUDS` are above the
platforms' caption zone), `cme` ("A storm on the Sun hurls out billions of tonnes of charged gas, with its own magnetic
field."; without `SOLAR WIND`), `cross` ("It takes 15 hours to several days to cross 150 million km."; without the
`150 million km` note: the caption carries it), `shield` and `link` (the camera puts Earth at x 780, clear of the
platforms' button column, and lets the cloud run off the left edge), `tail` (without `SNAPS BACK`: the snap plays 1.6 s
after `MAGNETOTAIL`), `oval` (with `AURORAL OVAL` only), `storm`, `atom`, `red` (the two bubbles inside x 900, the
`TIME-LAPSE ×15` tag above the high bubble, the caption's leader on the high part of the curtain), and a short closing
hold. The chapter labels in the header: Light in the sky, From the Sun, Earth's shield, The oval, The glow. No new
claims: every short caption is a tightening of its long row above. The nitrogen fringe is in the picture but not
explained (it is the long cut's depth).

## Numbers and how they were rounded

| Number | Value used | How |
|---|---|---|
| Aurora height | "from 100 km up" (long), "100 km and more" (short) | NOAA: 80-500 km [N1]; UCAR: green from 100 km [U1]. The curtain is drawn from 95 to 440 km |
| Cloud mass | "billions of tonnes" | NOAA: "billions of tons" [N2] (short tons and tonnes are within 10 %, the order of magnitude is the claim) |
| Sun-Earth distance | 150 million km | NASA [S1] |
| Cloud speed | 250-3 000 km/s | NOAA: "slower than 250" to "near 3000 km/s" [N2] |
| Travel time | "about 15 hours" to "days" | NOAA: the fastest "in as little as 15-18 hours", slower "several days" [N2] |
| Magnetopause stand-off | "about 60 000 km" | NASA: 6-10 Earth radii [M1]; 10 × 6 371 = 63 710 km, rounded down |
| Oval latitude | ~65-75° magnetic latitude | BIRA-IASB: equatorial limit "about 75° to 65° geomagnetic latitude" [B1]; drawn at 75° (noon) to 65° (midnight), ±2.6° wide. (NOAA's "between about 60 and 75 degrees" [N1] is where it is best seen, and does not say magnetic or geographic, so it is not used for the label) |
| Storm reach | ~55° magnetic latitude | NOAA G2 "typically 55° geomagnetic lat." [N4]; the oval is moved 10° toward the equator |
| Green line | 557.7 nm, "within a second" | [T1]: the upper level lives "of order about a second" |
| Red line | 630 nm, "over a minute" | [T1]: "more than a minute". The high bubble's TIME-LAPSE ×15 shows about two minutes from the hit to the red light (the time varies; it is a decay, not a timer) |
| Green and red heights | green lower, red higher | UCAR: green 100-300 km, red above 300 km [U1]; drawn green up to 300 km, red 300-440 km |
| Troposphere (clouds) | clouds drawn at 3-9 km | NOAA JetStream: about 9 km at 50° N, 6 km at the poles [J1] |

## Misconceptions it corrects

- The lights are not reflections, clouds or "sunlight at the pole": they are the upper air itself emitting light.
- The particles do not stream straight from the Sun into the sky: Earth's field turns most of the solar wind aside; the
  energy gets in where the fields join, is stored in the tail and the electrons are accelerated there (night side).
- Green and red are not two different gases: both are oxygen; the colour depends on which level the electron falls
  from, and red needs thin air to survive.

## Left out on purpose

- The 11° tilt between the magnetic and the geographic poles (the dipole is drawn along the spin axis: simplified; no
  continents are drawn, so no geography is implied).
- Protons and the diffuse aurora (NOAA: protons cause only faint, diffuse aurora [N1]).
- The exact electron energies, the acceleration mechanisms above the aurora and Alfvén waves (still researched).
- Effects on power grids and radio (they are real at higher storm levels, but this explainer is about the light).
- Dates and places of this month's sightings (forecasts, not records; the video stays evergreen).

## Sources

- **[N1]** NOAA Space Weather Prediction Center, Aurora (tutorial page): the aurora is electrons colliding with the
  upper atmosphere; energised in the night-side tail; two ovals centred on the magnetic poles; best seen between about
  60 and 75 degrees; 80-500 km above the surface; the aurora extends equatorward in storms.
- **[N2]** NOAA Space Weather Prediction Center, Coronal Mass Ejections: "billions of tons"; slower than 250 km/s to
  near 3 000 km/s; the fastest reach Earth in 15-18 hours, slower ones in several days; an embedded magnetic field;
  stronger storms when that field points south.
- **[N3]** NOAA Space Weather Prediction Center, Geomagnetic Storms: a southward solar wind field, opposite Earth's, is
  effective for transferring energy into the magnetosphere.
- **[N4]** NOAA Space Weather Prediction Center, NOAA Space Weather Scales: G2 (moderate, Kp 6), aurora as low as about
  55° geomagnetic latitude.
- **[B1]** Royal Belgian Institute for Space Aeronomy (BIRA-IASB), "Auroral ovals around the two geomagnetic poles":
  "Auroral activity occurs in oval-shaped regions centered at the two geomagnetic poles"; the oval is "generally about
  10° latitude" thick; "its equatorial limit generally descends to about 75° to 65° geomagnetic latitude depending on
  magnetic activity".
- **[M1]** NASA Science, Magnetosphere and Ionosphere (Heliophysics focus area): the dayside extends 6-10 Earth radii;
  the tail can measure hundreds of Earth radii.
- **[TH]** NASA, "NASA's THEMIS Sees Auroras Move to the Rhythm of Earth's Magnetic Field" (12 September 2016): the
  magnetotail stretches like a rubber band and snaps back; electrons stream down field lines toward the poles.
- **[S1]** NASA Science, Sun: Facts: about 150 million km from Earth.
- **[U1]** UCAR Center for Science Education, Auroras: particles move down field lines at the poles; green from oxygen
  at 100-300 km, red from oxygen above 300 km; nitrogen glows blue and reddish-purple; "Earth's magnetosphere acts like
  a shield that protects us from most of this constant solar wind, deflecting it around Earth".
- **[T1]** J. B. Tatum, Stellar Atmospheres (University of Victoria; LibreTexts), 7.25 "Some forbidden lines worth
  knowing": the green 557.7 nm line, the red 630.0 / 636.3 nm lines; the upper level of the green line lives "of order
  about a second", that of the red lines "more than a minute"; red appears "much higher in the atmosphere, where the
  inter-collision time is longer".
- **[J1]** NOAA JetStream, Layers of the Atmosphere: the troposphere is about 9 km high at 50° and 6 km at the poles;
  almost all weather occurs there; the thermosphere spans about 85-600 km.
- **[SH]** J.-H. Shue et al. (1997), "A new functional form to study the solar wind control of the magnetopause size and
  shape", JGR 102(A5): the magnetopause outline r = r0 (2 / (1 + cos θ))^α, drawn with r0 = 10 and α = 0.58.
- **[W1]** WebExhibits, Causes of Color: the aurora (secondary): 557.7 nm green at 120-180 km, blue and violet mostly
  below 120 km.
- Trend (news, newest first): Geo TV, "Geomagnetic storm Aurora visibility Northern US: Forecast, states, viewing tips"
  (13 Oct 2026); Travel and Tour World, "Gourock and Scarborough Emerge Alongside Other UK Destinations as Northern
  Lights Paint Britain's Skies Pink and Green" (12 Oct 2026); RusTourismNews, "Northern Lights Alert After Strong
  Geomagnetic Storm" (11 Oct 2026); BBC Sky at Night Magazine, "Northern Lights now - geomagnetic storms increase chances
  of aurora displays tonight and into the weekend" (8 Oct 2026); Hola! USA, "Northern lights tonight" (8 Oct 2026);
  Narcity, "The northern lights are forecast almost everywhere in Canada tonight" (8 Oct 2026); The Weather Network,
  "Space weather could spark auroras over Canada Thursday night" (7 Oct 2026, 7:29 PM).

## The fact-check round (16 October)

Two reviews of the first cuts; what changed:

- **The hook** said "The northern lights start as a storm on the Sun." NOAA [N1] says the aurora can be seen at polar
  latitudes on more than half the nights of a year: storms make the brightest and farthest-reaching displays, not every
  aurora. The hook now says "The brightest northern lights start with a storm on the Sun", the YouTube title is "How a
  solar storm makes the northern lights glow", and the long cut's `cme` caption opens with the wind that never stops
  [U1] before the storm adds more.
- **Latitudes** are labelled as magnetic latitudes (`STORM: ~55° MAGNETIC LAT.` from [N4]; the oval `~65–75° MAGNETIC
  LAT.` from [B1]): a bare "55°" read as geographic is about 10° too far north for North America.
- **Scale:** `CLOUD NOT TO SCALE` stays up through `shield` and `link`, where the cloud sits beside Earth's to-scale
  field and its 60 000 km dimension.
- Smaller: the tail "even longer" (it always exists); the green drop is "down a level" (1S → 1D, not back to the ground
  orbit); the short says "several days" (NOAA) and names the cloud's own field; the cloud never crosses Earth; the
  `150 million km` note is in lower case like every unit.
- Found on the re-make (the merged kit's stricter QA and a look at every beat): the `SCHEMATIC` and `TIME-LAPSE ×15`
  chips moved off their bubbles' zoom cones; the 9:16 oval and storm captions pointed at a spot hidden under their own
  plates (now the central field line above the pole, and the far rim of the moved ring; QA `leader-length` now fails a
  leader that starts under its plate); `MAGNETIC FIELD` lands on the outermost tail field line.
- The layout and pacing points (9:16 Earth under the button column, the CLOUDS leader, the red beat's bubbles, the
  dimension label crossed by lines, SNAPS BACK during the snap, leaders that ended in empty space, stray leader dots,
  dive outlines over the header, the off-centre end card, the long 9:16 tail) were fixed in the topic and, where they
  were general, in the kit and its QA (`leader-reaches-text`, `leader-length`, `subject-in-ui`).
