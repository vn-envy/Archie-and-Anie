# How a wind turbine makes *electricity*: script and sources

One world (the IEA Wind 3.4 MW reference turbine on a 110 m tile), two cuts:

- **Long cut** (`long.ts`, 16:9, about 4:50): seven chapters with chapter cards, 14 story beats, a recap of six lines, the final hold and the end card.
- **Short cut** (`short.ts`, 9:16, about 2:15): the nine key beats with their shorter captions, no chapter cards. It is under X's 2:20, so one file serves every vertical channel. Its X trim (`xDrop: ['shaft']`) exists only as a fallback.

The kit times every beat from its words (`kit/src/pacing.ts`): each caption and label stays up for at least 2.5 s + 0.3 s per word, at no more than 12 characters a second, and no two texts appear within 0.6 s of each other. The camera is at rest whenever a text appears. `node tools/timeline.mjs wind-turbine` prints the computed times.

## The hero machine (one consistent turbine in every beat)

The hero is the **IEA Wind 3.4 MW land-based reference turbine** (IEA-3.4-130-RWT): a public design with no brand.

| Spec | Value | Source |
|---|---|---|
| Rated electrical power | 3.37 MW | [R1] Table 2 |
| Rotor diameter / hub height | 130 m / 110 m | [R1] Table 2 |
| Blade length | 63 m (the rotor radius 65 m minus the 2 m hub radius) | [R2] windIO yaml |
| Cut-in / rated / cut-out wind speed | 4 / 9.8 / 25 m/s | [R1] Table 7 |
| Rated rotor speed, min rotor speed | 11.75 rpm, 3.8 rpm | [R1] Table 7 |
| Rated torque | 2.925 MN·m | [R1] Table 7 |
| Max tip speed | 80.0 m/s | [R1] Tables 2 and 7 |
| Max power coefficient Cp | 0.481 | [R1] Table 7 |
| Tip-speed ratio at rated | 8.16 | [R1] Table 7 |
| Max pitch rate | 7 °/s | [R1] text under Table 7 |
| Drivetrain | 3-stage gearbox (2 planetary + 1 parallel), 1 : 97; DFIG; uptower transformer | [R1] section 4.4.1; [R2] |
| Electrical energy per year (AEP) | 13.94 GWh | [R1] Table 2 |

## Long cut: chapter by chapter

Each row is one beat. Numbers on screen ride on mono plates; the caption says what happens and why.

### 1 · Wind in, electricity out

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `site` | Wind turns the blades, and the machine behind them turns that motion into electricity. | dimension `110 m to the hub`; hand-off `WIND 9.8 m/s` along a streamline | [R1] Table 2 (hub height), Table 7 (rated wind) |
| `scale` | Each of its three blades is 63 m long, so the rotor sweeps a circle 130 m across. | the swept disc draws on; dimension `130 m` | [R1] Table 2, [R2] |

### 2 · The wind

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `air` | Moving air carries energy. The blades take some of it out, so the air behind them is slower and spreads wider. | stream tube by actuator-disc theory (a ≈ 1/3: 2/3 of the wind speed at the rotor, 1/3 far behind; radius by continuity); hand-off `9.8 → ~6.5 m/s` | [W1]; [R1] Table 7 |
| `cube` | Power grows with the cube of the wind speed: twice the wind carries eight times the power. | the wind really drops to 5 m/s and rises to 10 m/s, the rotor follows its controller (TSR 8.16, min 3.8 rpm); plates `5 m/s · POWER ×1`, `10 m/s · POWER ×8` | [W1] (P = ½ρAv³, so ×2 speed = ×8 power); [R1] Table 7 |
| `betz` | No rotor can catch all of it, or the air would stop and block the flow. The limit is 59 %; this one reaches 48 %. | tags `LIMIT 59 %`, `THIS ROTOR 48 %` | [W1] (16/27 = 59.3 %); [R1] Table 7 (Cp max 0.481) |

### 3 · The blades

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `lift` | Each blade is a wing. Moving fast, it meets the air almost side-on, so its lift leans forward and pulls it round. | SECTION A–A at 70 % span; velocity triangle to scale: wind at the rotor ~6.5 m/s, headwind 2π × 46.1 m × 11.75 rpm = 56.7 m/s, apparent wind, lift at 90° to it; `ROTOR SLOWED ×20` while held; hand-off `TORQUE 2.9 MN·m` | [R1] Table 7; [R2] (twist −0.1° at 70 %, rated pitch 1.09°) |
| `tip` | One turn takes about five seconds, yet the blade tips move at about 80 m/s: nearly 290 km/h. | arc arrow on the tip path; `11.75 rpm · 5.1 s A TURN`, `TIP 80 m/s` | [R1] Tables 2, 7 (60 / 11.75 = 5.1 s; 80 × 3.6 = 288 km/h) |

### 4 · Inside the nacelle

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `shaft` | The rotor turns one thick main shaft: slowly, but with enormous twisting force. | dive into the nacelle (cut open: lid and +u wall removed); main shaft at true speed; hand-off `11.75 rpm` | [R1] section 4.4.1, Table 7 |
| `gearbox` | The gearbox trades that force for speed: its output shaft spins about 100 times faster. | the stages part along the shaft and turn; `GEARBOX 1 : 97`; `SLOWED ×38`; hand-off `11.75 → 1 140 rpm` (11.75 × 97 = 1 140) | [R1] section 4.4.1 |
| `gen` | Spinning electromagnets sweep their magnetic field past copper coils, and the changing field pushes current through them. | dive into the generator, end shield off; field loops, coils light as poles pass; `SCHEMATIC · SLOWED ×80` (9 schematic coils for 90 slots; 6 poles = 3 pole pairs); hand-off `690 V · AC` | [R2] (3 pole pairs); [D1] (generator); ND PSC 10-0147 (690 V class) |

### 5 · To the grid

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `trafo` | A transformer raises the voltage, so far less current flows and far less power is lost as heat. | surface into the nacelle; the uptower transformer lit; thick 690 V cable in, thin 34.5 kV cable out; hand-off `690 V → 34.5 kV` | [R1] section 4.4.1 ("an uptower transformer"); [D1]; ND PSC 09-0370, 10-0147, 11-0646 (34.5 kV collection) |
| `tower` | Cables carry the power down the tower and underground, out to the shared grid. | tower ghost stretch, current down the cable, under the tile and out of its section face; plate `34.5 kV` rides it | ND PSC filings (buried collector cable) |

### 6 · Wind speed and storms

| Beat | Caption | On screen | Sources |
|---|---|---|---|
| `window` | It starts turning at 4 m/s, gives full power from about 10 m/s, and shuts down when the wind passes 25 m/s. | the wind drops below cut-in (rotor idles), rises to 4 (it starts, min speed 3.8 rpm), 9.8 (rated 11.75 rpm), then 25 m/s; tags `4 m/s · IT STARTS`, `9.8 m/s · FULL POWER`, `25 m/s · SHUT DOWN` | [R1] Table 7 |
| `pitch` | In a storm, each blade turns on its long axis until it is edge-on to the wind, and the rotor stops. | arc arrow about the blade axis; pitch 0 → 90° at 5 × the 7 °/s maximum (`TIME-LAPSE ×5`); the rotor parks in a Y and restarts after | [R1] Table 7 and text ("pitch to feather"); [D1] |

### 7 · Recap

Six short captions over the establishing shot, one link of the chain lit at a time:

1. Wind slows as the blades take its energy. ([W1])
2. Lift, not push, turns the rotor. ([R1])
3. A gearbox turns slow force into fast spin. ([R1] 4.4.1)
4. Moving magnets push current through coils. ([D1])
5. Higher voltage carries it to the grid. ([D1])
6. In a year it makes about 14 GWh: the use of about 1 300 US homes. ([R1] Table 2: 13.94 GWh; [E1]: 10 791 kWh per US home in 2022; 13 940 000 / 10 791 ≈ 1 292, rounded to "about 1 300")

## Short cut

`site` → `air` → `lift` → `shaft` → `gearbox` → `gen` → `trafo` → `tower` → `pitch`, with the `short` captions:

1. Wind turns the blades. The machine behind them turns that motion into electricity.
2. Moving air carries energy. The blades take some, so the air behind them slows and spreads.
3. Each blade is a wing. Its lift leans forward and pulls it round, like a sail.
4. Inside, the rotor turns one thick shaft: slowly, with enormous force.
5. A gearbox trades force for speed: the output spins about 100 times faster.
6. Spinning magnets sweep their field past copper coils, and that pushes current through them.
7. A transformer raises the voltage, so less current flows and less power is lost as heat.
8. Cables carry it down the tower and underground, out to the grid.
9. In a storm, each blade turns edge-on to the wind, and the rotor stops.

Hook: the headline "How a wind turbine makes electricity" is on screen from 0.25 s over the turning rotor.

## Honest speeds and schematic tags on screen

- The rotor turns at its true speed (11.75 rpm at rated, following the controller in the `cube` and `window` beats), except in `lift` (`ROTOR SLOWED ×20`) and the storm (`TIME-LAPSE ×5`).
- The high-speed shaft (1 140 rpm) is shown at 0.5 rev/s (`SLOWED ×38`); the generator rotor at 1/80 (`SCHEMATIC · SLOWED ×80`).
- Wind comets move at the true wind speed of each moment.

## Left out on purpose

Yaw (the rotor stays facing the wind along −v, so the wind always reads left to right); the DFIG converter (no frequency is claimed on screen); the substation and transmission (the grid is reached through the tile's section face).

## Sources

- **[R1]** IEA Wind TCP Task 37, *Systems Engineering in Wind Energy, WP2.1 Reference Wind Turbines*, NREL/TP-5000-73492 (2019): https://docs.nrel.gov/docs/fy19osti/73492.pdf (local copy used: `dl/nlr.txt`, Tables 2 and 7, section 4.4.1).
- **[R2]** IEA-3.4-130-RWT windIO model (geometry: tower, blade chord, twist and pitch-axis offset, 3 pole pairs, uptower transformer): https://github.com/IEAWindTask37/IEA-3.4-130-RWT
- **[W1]** Wikipedia, *Betz's law* (no turbine captures more than 16/27 = 59.3 % of the wind's kinetic energy; wind power through area S is ½ρSv³; at the optimum the air leaves at 1/3 of its speed): https://en.wikipedia.org/wiki/Betz%27s_law
- **[D1]** US DOE, *How a Wind Turbine Works (text version)*: https://www.energy.gov/eere/wind/how-wind-turbine-works-text-version
- **[E1]** US EIA, *How much electricity does an American home use?* (10 791 kWh in 2022): https://www.eia.gov/tools/faqs/faq.php?id=97&t=3
- North Dakota Public Service Commission filings 09-0370, 10-0147 and 11-0646 (690 V generators, 34.5 kV underground collection): https://psc.nd.gov/
