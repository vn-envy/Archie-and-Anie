# How Voyager makes power from *heat*: script and sources

Why now: NASA's Voyager 1 reaches one light-day from Earth (about 25.9 billion km) on 18 November 2026, nearly 50
years after its 1977 launch, the first spacecraft ever to do so [S1]. NASA JPL's announcement (ScienceDaily, 3 Nov
2026) and NASA's November Night Sky Notes ("Light-Day Away", 30 Oct 2026) carried it this week, with its dwindling power
(about 4 watts lost a year) and the instruments switched off to save it [S1] [S2]. No social trend list or view counts
were verified. The video explains the power supply's generic mechanism, the radioisotope thermoelectric generator;
it names no person, company or product.

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · A light-day away | `hook` | On 18 November, Voyager 1 will be one light-day from Earth, about 25.9 billion km away. It still runs on heat. | The spacecraft: DISH, GENERATORS; its radio signal leaving the dish | [S1] [S10] |
| | `delay` | A radio command now takes about a full day to reach it, and its reply takes another day to come back. | The dish lit, the signal: ≈ 1 DAY EACH WAY | [S1] |
| 2 · Its own heat | `far` | Out there, sunlight is about 30,000 times fainter than at Earth: far too weak to run on solar panels. | A tiny far Sun: THE SUN | [S1] [S7] (arithmetic below) |
| | `fuel` | So it carries three generators on a boom, each packed with plutonium-238, which stays hot on its own. | Closing in on the nearest generator, cut through: ONE GENERATOR, CUT THROUGH; PLUTONIUM-238 (the fuel core lit) | [S6] [S8] [S5] |
| | `decay` | Its atoms decay, firing alpha particles. Stopped by the material around them, their energy becomes heat. | Heat flowing out of the core; MAGNIFIED (A PLUTONIUM-238 ATOM): an alpha particle fired out, the atoms round it shaken: ALPHA PARTICLE, HEAT | [S9] [S5] |
| 3 · Heat to current | `junction` | Around the hot core sit thermocouples: pairs of different materials, each with a hot end and a cold end. | The thermocouple ring lit: THERMOCOUPLES; COOLER CASE | [S4] [S3] |
| | `seebeck` | Keep one end hot and the other cold, and a voltage appears, so a current flows, with no moving parts. | MAGNIFIED (ONE THERMOCOUPLE): heat in at the hot end, charges round the loop: HOT END, COLD ENDS | [S4] [S3] |
| | `fins` | Fins on the outer case shed the leftover heat into space, which keeps the cold ends cool. | Heat radiated off the fins: FIN | [S4] [S8] [S11] |
| | `many` | Hundreds of thermocouples are wired together, so their small voltages add up to useful power. | Current along the boom to the bus: CURRENT | [S4]; the MHW-RTG's 312 couples (below) |
| 4 · Running down | `decline` | As the plutonium decays it gives off less heat, and its thermocouples wear, so each Voyager loses about 4 watts a year. | The core's glow fading: ≈ 4 W LESS EACH YEAR | [S1] [S2] [S11] |
| | `shutdown` | To keep going, engineers switch off what the spacecraft can spare, including some science instruments. | Back to the spacecraft; the instrument platform greying: SWITCHED OFF | [S1] [S2] |
| Recap | `r-heat` | Decaying plutonium-238 keeps the generator’s core hot for decades, with no moving parts. | The core lit, heat flowing | [S5] [S3] |
| | `r-couple` | Thermocouples turn the temperature difference between the hot core and the cooler fins into current. | The thermocouples lit, heat off the fins, current | [S4] |
| | `r-decline` | As the heat fades, Voyager loses about 4 watts a year, so engineers save every watt they can. | The spacecraft, its signal | [S1] [S2] |

## Short cut

The hook; its own heat (`far`, `fuel` without the cut-through tag, `decay`); heat to current (`junction`, `seebeck`,
`fins`); running down (`decline`), each with its tighter `short` caption. No claim that is not in the long cut.

## Numbers and how they were rounded

- 18 November; about 25.9 billion km; a full day each way: "On November 18, Voyager 1 will reach a distance of one
  light-day from Earth"; "16.09 billion miles (25.89 billion kilometers)"; "commands transmitted from Earth will require
  a full day to reach Voyager 1. Any response sent back will take another 24 hours" [S1].
- About 30,000 times fainter: sunlight falls as 1/d², with d in Earth-Sun distances [S7]. 25.89 billion km / 149.6
  million km = 173; 173 x 173 = 29,930, rounded to about 30,000.
- Three generators on a boom: "Each of NASA's Voyager probes are equipped with three radioisotope thermoelectric generators" [S6]; "The RTGs are mounted in tandem (end-to-end) on a deployable boom" [S8].
- About 4 watts a year: "each probe experiencing a decline of approximately 4 watts annually" [S1]; "both probes lose
  about 4 watts of power each year" [S2].
- Hundreds of thermocouples: the MMRTG has 768 [S4]; each of Voyager's MHW-RTGs has 312 silicon-germanium couples
  (Wikipedia, MHW-RTG, citing Furlong and Wahlquist, DOE, Nuclear News 1999; the primary could not be downloaded). The
  video says only "hundreds".
- 49 years: Voyager 1 launched "on Sept. 5, 1977" and reaching one light-day "will have taken 49 years, two months, and
  11 days" [S10].

## What it corrects

- It is not a reactor and nothing burns: the heat comes from the natural decay of plutonium-238 [S3] [S5].
- Nothing moves: thermocouples turn a temperature difference straight into a voltage [S3] [S4].

## Left out on purpose

- The radio link and the Deep Space Network's dishes; the spacecraft's instruments by name; launch power figures;
  the generators' safety design and the fuel's ceramic form; how much of the decline is the fuel and how much the
  thermocouples (both play a part [S11]).

## Sources

- **[S1]** ScienceDaily, from NASA's Jet Propulsion Laboratory: NASA's Voyager 1 is about to reach a historic
  one-light-day milestone (3 Nov 2026): "On November 18, Voyager 1 will reach a distance of one light-day from Earth";
  "16.09 billion miles (25.89 billion kilometers)"; commands "will require a full day to reach Voyager 1. Any response
  sent back will take another 24 hours"; "Both Voyager spacecraft generate electricity using radioisotope
  thermoelectric generators. These systems produce electrical power from the heat released as plutonium undergoes
  radioactive decay"; "each probe experiencing a decline of approximately 4 watts annually"; "NASA has progressively
  shut down equipment that is no longer essential"; "When the spacecraft launched in 1977".
- **[S2]** NASA Science, Voyager blog: NASA Engineers Help Prolong Voyager 2's Science Mission (4 Aug 2026): "both probes
  lose about 4 watts of power each year"; "the dwindling power supply has forced the mission to turn off two science
  instruments on each of the Voyager spacecraft"; engineers conserve energy "by shutting off non-essential devices".
- **[S3]** NASA Science, Cassini's Radioisotope Thermoelectric Generators: RTGs use "heat from the natural radioactive
  decay of plutonium-238, in the form of plutonium oxide"; the temperature difference between the hot fuel and the cold
  of space is applied across "special solid-state metallic junctions called thermocouples", which "generates an
  electrical current using no moving parts"; they are not fission reactors.
- **[S4]** NASA, Multi-Mission Radioisotope Thermoelectric Generator (MMRTG) fact sheet: RTGs consist of "a heat source
  that contains the radioisotope fuel (mostly plutonium-238), and solid-state thermocouples that convert the
  plutonium's decay heat energy to electricity"; Seebeck "observed that an electric voltage is produced when two
  dissimilar, electrically conductive materials are joined in a closed circuit and the two junctions are kept at
  different temperatures"; the thermocouples "use heat from the natural decay of the radioisotope fuel to heat the
  hot-side junction of the thermocouple, and the cold of space to produce a low temperature at the cold-side junction";
  768 thermocouples; radiator fins (fin-root temperature 157 °C); Voyager 1 and 2 "operating on RPS power since their
  launches in 1977".
- **[S5]** NASA Science, About Plutonium-238: "plutonium-238, which has a half-life of 88 years"; "a special material that
  emits steady heat due to its natural radioactive decay"; alpha particles "can be shielded by material as thin as a
  piece of paper".
- **[S6]** NASA Science, Voyager's Radioisotope Thermoelectric Generator (RTG): "Each of NASA's Voyager probes are
  equipped with three radioisotope thermoelectric generators"; "The RTGs provide power for the spacecraft by converting
  the heat generated by the decay of plutonium-238 into electricity".
- **[S7]** NASA Jet Propulsion Laboratory, Education: Calculating Solar Power in Space: sunlight becomes less intense the
  farther a spacecraft is from the Sun, falling with the square of the distance (1/d², d in Earth-Sun distances).
- **[S8]** NASA Science, Voyager: The Spacecraft: "The RTGs are mounted in tandem (end-to-end) on a deployable boom"; each
  RTG's heat source sits in "a heat rejecting cylindrical container"; "power loads on the spacecraft must be turned off".
- **[S9]** NASA Science, Plutonium-238 fact sheet (Radioisotope Power Systems): "Pu-238 decays by alpha emission,
  generating heat as the alpha particles interact with surrounding material"; "This process, occuring constantly within a
  sample of plutonium, heats the material".
- **[S10]** NASA Science, Voyager 1: What Is a Light-Day?: launched "on Sept. 5, 1977"; one light-day on 18 November 2026,
  which "will have taken 49 years, two months, and 11 days"; a light-day is 25,902,068,356 km.
- **[S11]** NASA Planetary Data System, Voyager 1 host catalog: the RTGs "converted 7000 watts of heat into 475 watts of
  electrical power" at launch; output fell "because of decay of the plutonium dioxide fissionable material and
  degradation of the silicon-germanium thermocouples".
