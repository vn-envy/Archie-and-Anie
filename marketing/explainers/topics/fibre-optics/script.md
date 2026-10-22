# How a fibre cable carries *light*: script and sources

Why now: fibre optics is in the news this week. On 17 October 2026
Live Science, syndicated by NewsBeep [F28], reported a planned transatlantic cable of "approximately 7,000 km (4,300
mi)" [F29] with "24 pairs of dual-core fibers" [F28], designed for "1 petabit per second of capacity" and "Expected to
enter service in 2029" [F29]. IEEE ComSoc calls the capacity "a design target, not deployed capacity." [F30]. On 19
October 2026 an industry body released what it calls "the world's first international standard for multicore optical
fiber" at a fibre conference (BigGo Finance, 19 October [F31]; Science and Technology Daily, 20 October [F32]; IT Home,
21 October [F33]). "World's first" is the organisers' framing, and the standard comes from an Asia-Pacific industry
association, not the ITU-T. Searched 22 October 2026; the news coverage (17-21 October) is in the window; [F29] and [F30] are older background. The video explains the mechanism, which is settled engineering, and treats the news
only as the reason to ask. It names no company, cable, product, channel or place on screen: the world is "a cable", "a
shore station" and "a repeater", and the news cable is only "a planned cable", with no capacity, date or "first" claim.

One world, two cuts:

- **Long cut** (`long.ts`, 16:9, 5:13 = 313.2 s against 4:40-5:20): six chapters with chapter cards and 12 story beats,
  then a recap of three lines that reopens each part (the trapped light, the boost, the lanes), the final hold and the
  end card.
- **Short cut** (`short.ts`, 9:16, 2:29 = 149.5 s against 2:00-2:50): nine of the same beats. Six carry their own
  `short` caption (`laser`, `cable`, `reflect`, `fade`, `amplify`, `arrive`; for `laser`, `fade` and `arrive` it is
  the long caption word for word); `site`, `fibre` and `lanes` read the long cut's caption. The X trim drops `laser` (`xDrop`) and runs 2:15 = 135.9 s.

The captions below are the ones in `world.ts`, item by item. Every number on screen has its source in the right-hand
column and again in "Numbers" below. Every caption was rewritten against the fact sheet of 22 October 2026, with the
same number of words as the provisional caption or fewer, and none over 22 words, so the cuts keep their timing.

## The world

A block of sea floor is the stage, SCHEMATIC · NOT TO SCALE from the first beat: a strip of land at each end, sloping
down to a flat floor, under a low translucent sea. A shore station stands on each strip. At one, a data line carries
bits (squares: filled 1, hollow 0) into a LASER unit. At the other, a LIGHT SENSOR unit sends bits out on its own data
line. A subsea CABLE leaves the laser, runs down the shore slope, across the floor and up to the sensor. It is drawn far
too thick so it reads. The light is short bright dashes riding the cable, tagged SLOWED · INFRARED DRAWN VISIBLE for the
whole video: real signals are invisible infrared [F10][F28] and cross 7,000 km in about 0.035 s (derived, see "Numbers").
The dashes grow thinner and fainter with distance and are restored at the repeater.

- **The cut** (`cable` onwards): a short stretch of the cable near the first shore is cut away, and its face shows the
  layers as rings. This is the armoured kind used in shallow water [F15][F16]: from the outside in, ARMOUR WIRES (a
  ring of steel wires, with helical wires drawn along the cable towards the shore), INSULATION, the COPPER LAYER that
  carries power, an unlabelled ring that stands for the steel strength wires, and the FIBRE TUBE with seven fibres.
  Deep-ocean cable has no armour [F17]. The fibres blink as their pulses pass the cut.
- **The magnifier** (`fibre`, `reflect`, `leak`, `lanes` and two recap lines): a bubble on one fibre of the cut face
  shows the fibre in section, tagged MAGNIFIED: a lighter CORE inside the CLADDING. The core is drawn about a third as
  wide as the cladding (in reality about a tenth, derived). The trapped ray zig-zags at 26° to the axis and the leaking
  ray hits at 52°, both far steeper than real, because only rays within a few degrees of the axis stay trapped [F5]
  (see `leak`). In single-mode fibre the light travels as one mode [F4], so the zig-zag is a picture of the reflection,
  not of the path. The wavelengths are four lanes of pulses told apart by their dash pattern, never by colour, so no
  caption names a colour and the topic needs no colour palette.
- **The repeater** (`repeater`, `amplify`, `power`): one housing sits on the cable midway. Opened, its shell ghosted,
  it shows a coil of doped fibre and a small PUMP LASER box whose light feeds the coil. The coil shape is the drawing's;
  the sources say "short lengths of erbium-doped optical fibre" [F17], so no caption says "coil".
- **The power feed** (`power`, `r-boost`): current runs as dashes along the cable's lower edge, from the station
  outwards, labelled POWER FEED.

## Long cut, chapter by chapter (the shipped captions)

| Chapter | Beat | Caption (as in `world.ts`) | On screen | Sources |
|---|---|---|---|---|
| 1 · Light under the sea | `site` | Nearly all data between continents crosses the sea floor as flashes of light in hair-thin glass fibres. | the whole block: both shores, the stations, the cable lying across the floor with pulses riding it, bits on the data lines; tags SCHEMATIC · NOT TO SCALE and SLOWED · INFRARED DRAWN VISIBLE; no labels | [F26] ("over 95 percent of international data and voice transfers are currently routed through the many fiber optic cables that crisscross the world’s seafloors."); [F19] ("submarine cables carry over 99% of global intercontinental data (Burnett and Carter 2017)."); [F25] ("The filaments that carry light signals are extremely thin — roughly the diameter of a human hair."; "Lasers on one end fire at extremely rapid rates down thin glass fibers to receptors at the other end of the cable."; "in the deep sea they are laid directly on the ocean floor."); [F4] ("125 microns is 0.005 inches- a bit larger than the typical human hair."). "Nearly all" stands for over 95 to over 99 %. The provisional "most messages" undersold it, and "thinner than a hair" was wrong: the fibre is "a bit larger than the typical human hair" [F4], so the caption says "hair-thin". |
| | `laser` | In the simplest form, bits switch a shore laser on and off: pulses of invisible infrared light. | close on the first shore: the data line with bits as squares, the LASER unit glowing as each pulse leaves; labels BITS, LASER | [F9] ("In the transmitter, a source driver sends current through a source, typically a laser but sometimes a LED, which creates a pulse of light."; "Above  about 25-50 Gb/s, the average limit for direct modulation of typical laser sources, amplitude modulation, wavelength division multiplexing, parallel optics and coherent fiber optic systems are used."); [F25] ("Lasers on one end fire at extremely rapid rates"); [F10] ("the light is in the infrared and you can't see anything anyway!"); [F28] ("tiny pulses of infrared light"). No source maps a flash to 1 and no flash to 0, and fast long links use other schemes [F9], so the caption says "in the simplest form". |
| 2 · Inside the cable | `cable` | Near shore, cut it open: steel armour, insulation, a copper layer that carries power, and a tube of fibres. | a stretch of the cable is cut away; the face shows the rings, outside in; labels ARMOUR WIRES, INSULATION, COPPER LAYER, FIBRE TUBE, each lit in turn and stacked in that order | [F15] ("Deep-water cables consist of (from inside to outside; Figure 23.2) (i) hair-like glass fibres encased in a steel tube filled with a thixotropic medium, (ii) a covering of steel wire strands to provide strength, (iii) a copper-based composite conductor to carry electrical power and (iv) a protective insulating sheath of polyethylene (Hagadorn, 2009)."; "For water depths <2000 m, various layers of galvanized steel wire armour are applied according to the nature of the risk. These armoured types are finally wrapped in a hard-wearing polyethylene sheath."); [F16] ("Used mainly in shallow water (up to 2000m depth) in an attempt to prevent damage to the cable by fishing gear, anchors etc."); [F17] ("Cables are small: deep-ocean types, without protective armour, are typically 17-20 mm diameter – the size of a garden hose or beer bottle cap"). The provisional caption listed the copper before the insulation, but the insulation is outside the copper [F15], and the sea is the return path [F3]. It also put armour on every cable, but deep-ocean cable has none [F17], so the caption says "Near shore". The labels now arrive outside in, matching the caption; "COPPER SLEEVE" became COPPER LAYER, the caption's word. |
| | `fibre` | Each fibre is a glass core inside glass cladding that slows light slightly less. | MAGNIFIED: one fibre of the cut face; the core lit, then the cladding; dimensions `CORE: 9-15 µm` and `CLADDING: 125 µm` | [F5] ("An optical fiber is comprised of a light-carrying core in the center, surrounded by a cladding that acts to traps light in the core."; "the core glass is of slightly higher refractive index, ~1.46 to the cladding at ~1.45."); [F4] ("The core is designed to have a higher index of refraction, an optical parameter that is a measure of the speed of light in the material, than the cladding"; "The core and cladding of most fibers are made of ultra-pure glass"; "Singlemode fiber has a much smaller core, only about 9 microns"; "specified as "mode field diameter," the effective size of the core"); [F2] (G.654.D mode field diameter: "Range of nominal values 11.5-15.0", in µm); [F1] ("The recommended nominal value of the cladding diameter is 125 µm."). The provisional "bends light" became "slows light": the index is "a measure of the speed of light in the material" [F4]. The provisional `about 9 µm` holds for standard fibre only, and subsea-grade fibre spreads the light over 11.5-15.0 µm [F2], so the label gives the range. |
| 3 · Trapped light | `reflect` | Light meeting the cladding at a shallow angle reflects back into the core every time: no mirror coating needed. | MAGNIFIED: the ray zig-zags along the core, comets of light riding it (angles exaggerated, under the SCHEMATIC tag); label TOTAL INTERNAL REFLECTION | [F5] ("Below that angle, it will be reflected back into the core of the fiber and transmitted to the end of the fiber."); [F14] ("Total internal reflection occurs for any incident angle greater than the critical angle θc, and it can only occur when the second medium has an index of refraction less than the first."; "This makes the inside surface of the clear plastic a perfect mirror for such rays, without any need for the silvering used on common mirrors."). The OpenStax mirror line is about a plastic rod; the same physics holds at the glass boundary [F5]. "Again and again, along the fibre" became "every time": total internal reflection loses nothing at the wall. |
| | `leak` | Too steep, and the light escapes into the cladding: only rays nearly parallel to the core stay trapped. | MAGNIFIED: a steeper ray crosses into the cladding and out, a faint part reflecting; the normal at the hit and the critical angle measured from it; label CRITICAL ANGLE | [F5] ("At higher angles a ray of light will still be refracted but not enough to be reflected back into the core, so it is lost in the cladding of the fiber."; "That indicates that a ray 6.8 degrees off axis (90 - 83.2 degrees) or less will see total internal reflection."); [F14] (the critical angle, measured from the normal). "Nearly parallel" stands for within about 7° of the axis in the FOA example (6.7°, derived as 90° − asin(1.45/1.46)), and about 4° with the indices in [F27] (derived). No angle goes on screen: the arc is measured from the normal (the OpenStax convention), and a "few degrees" in the caption would be measured from the axis. The provisional "the fibre keeps its rays" is gone: the fibre does nothing; the steeper rays are lost. |
| 4 · Fading and boosting | `fade` | Glass absorbs and scatters a little light: subsea fibre loses about 4% per kilometre, so the pulses fade. | the first half of the cable; a burst of pulses leaves the laser bright and reaches the repeater faint (ACTION); labels BRIGHT, FAINT | [F4] ("The attenuation of the optical fiber is a result of two factors, absorption and scattering. The absorption is caused by the absorption of the light and conversion to heat by molecules in the glass."; "Scattering occurs when light collides with individual atoms in the glass and is anisotropic."); [F2] (G.654.D: "Maximum at 1550 nm 0.20 dB/km"; a typical submarine link: "1550 nm 0.25 dB/km"); [F27] ("extremely low absorption and scattering losses of the order of 0.2 dB/km."). "About 5 %" is derived: 0.20 dB/km loses 4.5 % per km and 0.25 dB/km loses 5.6 % (see "Numbers"). The provisional "even the purest glass" is gone: the number now says how little. |
| | `repeater` | So roughly every 70-100 km, a repeater on the seabed boosts the light. | the repeater housing on the cable, lit, pulses passing; label REPEATER | [F17] ("Because the light signal loses strength en route, repeaters are required at regular intervals to restore it"); [F18] ("The typical spacing for this type of repeater is 70 km."); [F15] ("repeaters are installed at intervals approaching 100 km along a cable route."); [F23] ("every 60km or so" / "stretching the inter-repeater distance to 100km"); [F20] ("spaced at intervals from 60 to 150 km"). "Roughly" carries the spread of 50 to 150 km in the sources. |
| | `amplify` | Inside, a pump laser energises erbium-laced fibre; the passing signal makes it release matching light, without becoming electricity. | the repeater's shell ghosted: the coil of doped fibre and the pump laser, its light feeding the coil; a burst enters faint and leaves bright (ACTION); labels PUMP LASER, DOPED FIBRE | [F17] ("Repeaters are now based on optical amplifying technology, which requires short lengths of erbium-doped optical fibre to be spliced into the cable system. These are then energized by lasers that cause them to ‘lase’, thus boosting the incoming light signal"); [F6] ("The typical fiber amplifier works in the 1550 nm band and consists of a length of fiber doped with Erbium pumped with a laser at 980."; "The amplifier itself emits light energy in a signal wavelength (usually about 1540nm) using energy supplied to it by photons in a pump wavelength (usually 980nm) when stimulated by incoming photons in the signal - the signal which needs amplification."); [F16] ("This is done without the optical signal being regenerated by conversion to an electrical signal and then converted back into an optical signal, as is the case with optical regenerators."); [F3] ("OFAs use erbium doped fibre (EDF) to achieve amplification of the optical signal."). The provisional "excites atoms" is gone (the sources speak of erbium ions), and so is "a coil of special fibre" (the sources say "short lengths"). |
| | `power` | Shore stations push about 1 amp, at around 10,000 volts, along the copper to power every repeater. | the first half again: current runs along the copper from the station outwards; label POWER FEED | [F3] ("OSRs are powered from the terminal end station at a constant current via the electrical conductor on the cable."; "The PFE provides, through the cable power conductor with return through the sea, a stabilized electric current to power the electrical circuits of the OSR(s) and/or optical submarine branching unit(s)."); [F21] ("These are powered by a 1.1-ampere regulated current from the PFE."; "A power feeding voltage of about 11 kV is thus required for a system with a length of 9,000 km and a four fiber pair arrangement."; "One PFE feeds positive voltage while the other feeds negative voltage, so that each PFE feeds half of the required voltage."); [F22] ("Voltage may be up to 10kV with respect to surrounding seawater"); [F23] ("long haul cable systems are powered by systems that typically use 10KVDC feeds at both ends of the cable"). The voltage is "around", with no claim of per end or in total, because the sources differ on both (see "Numbers"). |
| 5 · More at once | `lanes` | Dozens of wavelengths share one fibre, all boosted together; a planned cable puts two cores in each fibre. | MAGNIFIED: four lanes of pulses in the core, told apart by dash pattern; label WAVELENGTHS | [F7] ("Wavelength division multiplexing is a technique that sends signals down optical fibers at different wavelengths, using the physical property of light that different wavelengths do not mix when transmitted together."; "Current systems offer up to 96 or 128 channels of wavelengths"; "They can amplify numerous wavelengths of light simultaneously, as long as all are in the wavelength range of the FO amplifier."); [F8] ("a typical system might use 40 channels at 100 GHz spacing or 80 channels with 50 GHz spacing."); [F28] ("Whereas conventional fiber strands typically contain a single core, each of Petal’s fiber strands will contain two cores that carry optical signals in opposite directions, allowing a single strand to provide the capacity that would conventionally require a pair of single-core fibers."). The provisional "new fibres even hold two cores" read as built and general; the two-core strand belongs to one cable that is still planned, so the caption says "a planned cable" and never "first" (multicore fibre "is used for submarine cables", [F4]). |
| | `arrive` | At the far shore, a light sensor turns pulses back into bits; 7,000 km of glass took them about 0.035 seconds. | the far shore: pulses reach the receiver unit, which lights; bits leave on the data line; label LIGHT SENSOR | [F9] ("At the receiver, the light pulse is converted to an electrical pulse by a photodetector, amplified by the receiver circuitry and converted to an electrical pulse compatible with the communications equipment it connects."); [F11] ("But typical optical fibers where the light is traveling in pure glass, has a "speed of light" about 2/3 that of light in the vacuum of space or air."); [F13] ("c = 2.99792458 × 10⁸ m/s ≈ 3.00 × 10⁸ m/s"); [F27] ("will travel at around 200,000 kilometers per second."); [F12] ("300,000 km/s divided by 1.4670 = 204,500 km/s."). 7,000 km is an ocean crossing the length of the planned cable [F29]. The 0.035 s is derived and counts the glass only (see "Numbers"); the provisional "a few hundredths of a second after they left" gave no distance and no source. |
| Recap | `r-trap` | Glass traps the light: shallow rays reflect back into the core. | MAGNIFIED: the trapped ray running | as `reflect`. The provisional "it bounces wall to wall" drew the steep zig-zag the fact sheet warns against. |
| | `r-boost` | Powered from the shore, repeaters boost the fading pulses. | the repeater opened, the current running, a burst boosted as it passes | as `fade`, `amplify` and `power` (unchanged) |
| | `r-lanes` | Dozens of wavelengths share a fibre without mixing. | MAGNIFIED: the lanes | as `lanes`; [F7] ("different wavelengths do not mix when transmitted together"). The provisional "side by side" suggested lanes apart in space; they share the same core. |

Chapter cards: Light under the sea · Inside the cable · Trapped light · Fading and boosting · More at once · Recap.

## Short cut (9:16)

The beats are `site`, `laser`, `cable`, `fibre`, `reflect`, `fade`, `amplify`, `lanes` and `arrive`, with
`xDrop: ['laser']`. The `repeater` beat is folded into the short `amplify` caption, `leak` into `reflect` ("at a
shallow angle"), and `power` is left to the long cut. The items are the long cut's. The captions, as shown:

- `site` (the long caption): Nearly all data between continents crosses the sea floor as flashes of light in hair-thin glass fibres. (sources as `site`)
- `laser`: In the simplest form, bits switch a shore laser on and off: pulses of invisible infrared light. (as `laser`)
- `cable`: Near shore, cut it open: steel armour, insulation, copper that carries power, and a tube of fibres. (as `cable`)
- `fibre` (the long caption): Each fibre is a glass core inside glass cladding that slows light slightly less. (as `fibre`)
- `reflect`: Light meeting the cladding at a shallow angle reflects back into the core, with no mirror coating. (as `reflect`)
- `fade`: Glass absorbs and scatters a little light: subsea fibre loses about 4% per kilometre, so the pulses fade. (as `fade`)
- `amplify`: Roughly every 70-100 km, a repeater's pump laser energises erbium-laced fibre; the passing signal makes it release matching light. (as `repeater` and `amplify`)
- `lanes` (the long caption): Dozens of wavelengths share one fibre, all boosted together; a planned cable puts two cores in each fibre. (as `lanes`)
- `arrive`: At the far shore, a light sensor turns pulses back into bits; 7,000 km of glass took them about 0.035 seconds. (as `arrive`)

The unused `leak` short caption: Too steep, and the light escapes: only rays nearly parallel to the core stay trapped.
The short makes no new claims: every line is a long-cut caption or a shorter form of one.

## Numbers and how they were rounded (every number on screen)

- **Nearly all** data between continents (caption `site`, both cuts). Over 95 % of international data and voice [F26]
  ([F15] also says over 95 %), and over 99 % of intercontinental data [F19] ([F28] quotes the ITU for "around 99% of
  the world's internet traffic"). No percentage goes on screen, because the two figures differ.
- **Hair-thin** (caption `site`). The cladding is 125 µm across [F1]: "a bit larger than the typical human hair" [F4],
  "roughly the diameter of a human hair" [F25].
- **`CORE: 9-15 µm`** (dimension on `fibre`, both cuts). Standard fibre's core is "only about 9 microns" [F4] (8-10 µm,
  given as the mode field diameter [F4]; G.652.D 8.6-9.2 µm at 1310 nm [F1]). Subsea-grade G.654.D fibre spreads
  the light over 11.5-15.0 µm at 1550 nm [F2]. The label runs from FOA's "about 9" to G.654.D's upper 15.0. It is the
  width the light fills (the mode field), which FOA calls "the effective size of the core". The core is drawn a third of
  the cladding's width; the real ratio is 7-12 % (derived: 8.6/125 to 15.0/125).
- **`CLADDING: 125 µm`** (dimension on `fibre`, both cuts). "The recommended nominal value of the cladding diameter is
  125 µm." [F1], for standard and subsea fibre alike [F2]; FOA: "Most glass fibers are 125 microns in outside diameter"
  [F4].
- **About 4 % per kilometre** (caption `fade`, both cuts). Derived: a loss of L dB leaves 10^(−L/10) of the light.
  At 0.20 dB/km, the G.654.D cable maximum [F2], 1 − 10^(−0.020) = 4.5 % is lost per km; the 0.15-0.19 dB/km that G.654
  says has been achieved is 3.4-4.3 %. "About 4 %" is the fibre itself (the fact-check's rounding); a whole typical
  submarine link at 0.25 dB/km [F2] loses 5.6 %. Standard land fibre (0.30 dB/km maximum, [F1]) would lose 6.7 %. Off
  screen: at 0.2 dB/km, 10 % is left after 50 km, 4 % after 70 km and 1 % after 100 km (20 dB). The 0.18 dB/km figure
  for a branded fibre was never read and is not used.
- **Roughly every 70-100 km** (caption `repeater`; caption `amplify` in the short). 70 km is "the typical spacing"
  [F18]; "intervals approaching 100 km" [F15]; 60 to 100 km [F23]; 60 to 150 km [F20]; about 50 km for older systems
  [F24]. A 2010 design has about 130 repeaters over 9,000 km, about 69 km apart (derived from [F21]). "Roughly" carries
  the spread.
- **About 1 amp** (caption `power`). "a 1.1-ampere regulated current" [F21]; Hackaday gives 1 to 2 A [F24].
- **Around 10,000 volts** (caption `power`). "up to 10kV with respect to surrounding seawater" [F22]; "10KVDC feeds at
  both ends" [F23]; "about 11 kV" in total for 9,000 km, half from each end [F21]; 10-15 kV [F24]. Other stated values
  run from 3 to 18 kV, and the sources differ on per end or in total, so the caption says "around" and neither.
- **Dozens** of wavelengths (captions `lanes`, `r-lanes`). Up to 96 or 128 channels [F7]; a typical system 40 or 80
  [F8]; 96 in the 2010 design [F21]. "Dozens" is the honest floor; no maximum goes on screen.
- **Two cores in each fibre** (caption `lanes`, planned). The planned cable's strands "will contain two cores" [F28];
  the owner's announcement says "two-core fiber" [F29]. This is a design, not a built cable.
- **About 0.035 seconds across 7,000 km of glass** (caption `arrive`, both cuts). Derived; no source states it. Light in
  glass travels at about two-thirds of its vacuum speed [F11], about 300,000 km/s [F13], so about 200,000 km/s [F27]
  (204,500 km/s for one fibre at 1310 nm, [F12]). 7,000 km ÷ 200,000 km/s = 0.035 s; ÷ 204,500 km/s = 0.034 s. It
  counts the light's trip through the glass only, as the caption says: no equipment delay and no land route. 7,000 km is
  the planned cable's length, "approximately 7,000 km (4,300 mi)" [F29][F28]. FOA's own figure, "0.00000489 seconds or
  about 5 milliseconds" per km [F12], has the wrong unit (4.89 µs, not ms) and is never shown.
- **The tags**: SLOWED (the drawn pulses move a few units a second; the real light, about 200,000 km/s) and INFRARED
  DRAWN VISIBLE (the light is infrared [F10][F28]; no visible-light wavelength is on screen, since no source gives one).
- **In the post copy only** (`topic.json`, not in the video): the same numbers as above ("about 4% of the light per
  kilometre", "roughly every 70-100 km", "about 1 amp, at around 10,000 volts", "7,000 km", "about 0.035 seconds"), and
  in the trend note the planned cable's 1 petabit per second and 2029, each called planned or expected.

## Misconceptions the video corrects

- **"The light bounces off a mirror coating."** The reflection happens where the core glass meets the cladding glass:
  "a perfect mirror for such rays, without any need for the silvering used on common mirrors" [F14] (`reflect`: "no
  mirror coating needed"; `fibre`: "glass core inside glass cladding").
- **"The light is visible."** It is infrared [F10] (`laser`: "invisible infrared light"; the tag INFRARED DRAWN
  VISIBLE). The lanes are told apart by dash pattern, never by colour.
- **"Fibres are hollow tubes."** Core and cladding are glass [F4] (`fibre`). Hollow-core fibre exists but is not what
  subsea cables use, so it is left out.
- **"Light zig-zags steeply down the fibre."** Only rays nearly parallel to the core stay trapped [F5] (`leak`,
  `r-trap`). The drawn angles are exaggerated under SCHEMATIC · NOT TO SCALE.
- **"Fibre carries light at the speed of light."** About two-thirds of it [F11]: the `arrive` time (0.035 s for 7,000 km)
  is set by about 200,000 km/s, not 300,000. The speed itself stays off screen to keep the beat to one number.
- **"The copper carries the internet."** It carries power to the repeaters (`cable`: "a copper layer that carries
  power"; `power`). The data is light in the glass.
- **"Repeaters turn the light into electricity and back."** They amplify optically, "without the optical signal being
  regenerated by conversion to an electrical signal" [F16] (`amplify`: "without becoming electricity").
- **"Satellites carry most international traffic."** Cables carry over 95 % [F26], over 99 % by the 2025 estimate [F19]
  (`site`: "Nearly all data between continents").
- **"Subsea cables are armoured everywhere."** Armour is for shallow water, up to about 2,000 m [F16][F15]; deep-ocean
  cable is unarmoured and hose-sized [F17] (`cable`: "Near shore").
- **"Light is simply switched on and off."** Only in the simplest systems [F9] (`laser`: "In the simplest form").
- **"A fibre is thinner than a hair"** (the provisional hook's own error). It is about as thick as one [F4][F25]
  (`site`: "hair-thin").

## What was left out, and why

- **Companies, cables, products and places on screen**: the planned cable's name, owner, builders and suppliers, the
  fibre brand behind the 1.4670 index and 204,500 km/s, the trending video's channel and title, and the organisers,
  companies, university and city of the multicore standard. On screen the news cable is "a planned cable". The NEC
  Technical Journal is cited only as a 2010 engineering source. Company and place names appear only in source titles
  here and in `topic.json` (the post copy prints publishers only, through `sourcesLine`).
- **The planned cable's figures**: 1 petabit per second ("a design target, not deployed capacity." [F30]), service in
  2029, 24 pairs, 96 cores, "as much data as 48 conventional fiber pairs", about 100 repeaters (a typical figure, not
  a disclosed count: IEEE ComSoc lists "Repeater count, electrical feed limits, and wet-plant power." as undisclosed
  [F30]), and the fan-in/fan-out repeaters. None is needed for the mechanism, and all are planned.
- **Hype claims**: "first petabit", "first commercial subsea multicore", "double the capacity", and "world's first
  standard" as fact. FOA already says multicore fibre "is used for submarine cables" [F4].
- **Geopolitics, security and sabotage**: cable cutting, espionage, ownership, and anchor or fishing damage as a
  security story. The "AI demand 100,000-fold" headline framing.
- **Unverified or erroneous numbers**: the branded 0.18 dB/km (never read), FOA's "5 milliseconds" (wrong unit), FOA's
  "1/46" typo and "OH+" notation, FOA's 83.2° and 6.8° as precise values, the 2014 "150 million phone calls", "up to 8
  pairs" as a current maximum (2019), and the Wikipedia submarine-cable page as a sole source (LLM-content warning).
- **True but not needed for the beats**: the refractive indices (1.46 and 1.45; their gap disagrees between sources),
  the 20° acceptance cone, the three low-loss windows (850, 1300, 1550 nm), the water absorption peaks, scattering
  falling with the fourth power of wavelength, the amplifier band (its lower edge is given as 1520, 1525 or 1530 nm),
  the 980 or 1480 nm pump (FOA calls 1480 "typically undesirable"; five sources say both are used), erbium's 10 ms
  storage, the 40 dB gain (an amplifier's capability, not what a repeater needs), 300 mW pumps, the 70 kV factory test,
  the 8,000 m depth rating, the 25-year design life, the 30 cm repeater housing, the cable's 17-22 mm (and up to 50 mm
  armoured) diameter, the 1.5 million km and hundreds of cables in service, satellites' 0.37 % of US capacity, 1987
  (working fibre amplifiers) and 1988 (the first transoceanic fibre cable, which had electronic repeaters), the
  grating that splits the wavelengths at the far shore, and amplifier noise.
- **Light leaking at sharp bends**: no source in the set explains it.
- **Hollow-core fibre**: a specialist type, not what subsea cables use; it would blur misconception 3.
- **Licensing**: OpenStax is CC BY-NC-SA and the Carter and Burnett chapter CC BY-NC-ND 3.0. Their facts are used;
  none of their figures is reused.

## Sources

Weaker sources are marked: [F28] stands in for the unreadable Live Science original; [F18] carries a DRAFT header;
[F22]'s slides say 2019 but point to May 2018; [F23], [F24] and [F27] only support figures that a primary source gives.

- **[F1]** ITU-T, Recommendation G.652 (08/2024): Characteristics of a single-mode optical fibre and cable (approved 29 August 2024), https://www.itu.int/rec/T-REC-G.652-202408-I/en. It supports the 125 µm cladding, the G.652.D mode field diameter of 8.6-9.2 µm at 1310 nm, and the 0.30 dB/km maximum for standard fibre.
- **[F2]** ITU-T, Recommendation G.654 (08/2024): Characteristics of a cut-off shifted single-mode optical fibre and cable (approved 29 August 2024), https://www.itu.int/rec/T-REC-G.654/en. It supports the subsea-grade G.654.D mode field diameter of 11.5-15.0 µm at 1550 nm (cladding still 125 µm), the 0.20 dB/km maximum at 1550 nm, and the typical submarine link of 0.25 dB/km.
- **[F3]** ITU-T, Recommendation G.977 (01/2015): Characteristics of optically amplified optical fibre submarine cable systems (approved 13 January 2015), https://www.itu.int/rec/T-REC-G.977/en. It supports constant-current power from the terminal station through the cable's conductor "with return through the sea", erbium-doped fibre amplifiers pumped by lasers, and fibre pairs, one per direction.
- **[F4]** The Fiber Optic Association, Optical Fiber, FOA Reference Guide (undated, © 1999-2018), https://www.thefoa.org/tech/ref/basic/fiber.html. It supports 125 µm as "a bit larger than the typical human hair", the core of about 9 µm (8-10 µm, as mode field diameter), ultra-pure glass core and cladding, the index as a measure of the speed of light, absorption and scattering as the two losses, single-mode light as one mode, and multicore fibre already used in submarine cables.
- **[F5]** The Fiber Optic Association, Total Internal Reflection: The Basic Principle of Optical Fiber and Fiber Numerical Aperture (undated, © 1999-2018), https://www.thefoa.org/tech/ref/basic/total_internal_reflection.html. It supports the core and cladding, the core's slightly higher index (~1.46 against ~1.45), rays reflected below the limiting angle and lost in the cladding above it, and the 6.8° example (used only as "nearly parallel").
- **[F6]** The Fiber Optic Association, Fiber Amplifiers (undated, © 2003-20), https://www.thefoa.org/tech/fiberamp.htm. It supports a length of erbium-doped fibre pumped by a laser at 980 nm, and emission at the signal's own wavelength, stimulated by the signal.
- **[F7]** The Fiber Optic Association, Wavelength Division Multiplexing (undated, © 2003-20), https://www.thefoa.org/tech/dwdm.htm. It supports wavelengths that "do not mix", up to 96 or 128 channels, and amplifiers boosting many wavelengths at once.
- **[F8]** The Fiber Optic Association, Testing: Chromatic Dispersion and Polarization Mode Dispersion (© 2022), https://www.thefoa.org/tech/ref/testing/test/CD_PMD.html. It supports a typical system of 40 or 80 channels.
- **[F9]** The Fiber Optic Association, Fiber Optic Datalinks, FOA Reference Guide (undated, © 1999-2022), https://www.thefoa.org/tech/ref/appln/datalink.html. It supports the laser transmitter making pulses of light, the photodetector at the receiver, and the faster schemes (beyond simple on and off) above 25-50 Gb/s.
- **[F10]** The Fiber Optic Association, Fiber Optics: Basic Overview, FOA Reference Guide (undated, © 1999-2018), https://www.thefoa.org/tech/ref/basic/basics.html. It supports the light being infrared and invisible.
- **[F11]** The Fiber Optic Association, Hollow Core Fiber (undated, © 2025), https://www.thefoa.org/tech/ref/fiber/Hollow-core-fiber.html. It supports light in glass at about two-thirds of its speed in a vacuum.
- **[F12]** The Fiber Optic Association, Good Question! Q&A From FOA Readers (Fiber FAQs, updated November 2021), https://foa.org/FiberFAQs.html. It supports 204,500 km/s in one fibre at 1310 nm. Its "about 5 milliseconds" per km is a unit error and is not used.
- **[F13]** OpenStax (Rice University), University Physics Volume 3, 1.1 The Propagation of Light (29 September 2016), https://openstax.org/books/university-physics-volume-3/pages/1-1-the-propagation-of-light. It supports the speed of light in a vacuum, about 3.00 × 10⁸ m/s.
- **[F14]** OpenStax (Rice University), University Physics Volume 3, 1.4 Total Internal Reflection (29 September 2016), https://openstax.org/books/university-physics-volume-3/pages/1-4-total-internal-reflection. It supports total internal reflection above the critical angle (measured from the normal), and the inside surface as "a perfect mirror for such rays, without any need for the silvering used on common mirrors."
- **[F15]** Carter and Burnett, Chapter 23: Subsea Telecommunications, Routledge Handbook of Ocean Resources and Management (2015), https://www.iscpc.org/documents/?id=2115. It supports the deep-water cable's layers from inside to outside, steel armour for water shallower than 2,000 m under a final polyethylene sheath, repeaters at "intervals approaching 100 km", and over 95 % of traffic.
- **[F16]** International Cable Protection Committee, Glossary and Abbreviations (updated 29 May 2025), https://www.iscpc.org/information/glossary-and-abbreviations/. It supports armoured cable "Used mainly in shallow water (up to 2000m depth)", and the optical amplifier working without conversion to an electrical signal.
- **[F17]** International Cable Protection Committee, About Submarine Telecommunications Cables (October 2011), https://www.iscpc.org/documents/?id=1753. It supports deep-ocean cable without armour, 17-20 mm, "the size of a garden hose", repeaters at regular intervals, and short lengths of erbium-doped fibre energized by lasers.
- **[F18]** UNEP-WCMC and International Cable Protection Committee (Carter et al.), Submarine cables and the oceans: connecting the world, Biodiversity Series No. 31 (2009; the copy has a DRAFT header), https://www.iscpc.org/documents/?id=132. It supports the typical repeater spacing of 70 km.
- **[F19]** UNEP-WCMC and International Cable Protection Committee, Submarine cables and marine biodiversity (2025), https://www.iscpc.org/documents/?id=4266. It supports cables carrying over 99 % of intercontinental data.
- **[F20]** Howe et al., Frontiers in Marine Science, SMART Cables for Observing the Global Ocean: Science and Implementation (2 August 2019), https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2019.00424/full. It supports repeaters spaced 60 to 150 km apart and the terminal station equipment.
- **[F21]** NEC Technical Journal (Yoneyama, Sakuyama, Hagisawa), Construction Technology for Use in Repeatered Transoceanic Optical Submarine Cable Systems (2010), https://www.nec.com/en/global/techrep/journal/g10/n01/pdf/100110.pdf. It supports the 1.1 A regulated current, about 11 kV in total for 9,000 km, half from each end (positive and negative), about 130 repeaters in series (about 69 km apart, derived), and 96 wavelengths. Cited as a 2010 engineering source only.
- **[F22]** Lentz and Howe, IEEE/MTS OCEANS conference slides, SMART Cable Systems: Integration of Sensors into Telecommunications Repeaters (slides dated 2019, probably May 2018), https://www.smartcables.org/s/Lentz-Howe-OceansKobe-SMART-cables-sensor-integration.pdf. It supports a voltage of up to 10 kV with respect to the seawater.
- **[F23]** APNIC Blog (Geoff Huston), At the bottom of the sea: a short history of submarine cables (12 February 2020), https://blog.apnic.net/2020/02/12/at-the-bottom-of-the-sea-a-short-history-of-submarine-cables/. Supporting only: 10 kV DC feeds at both ends, and repeater spacing from about 60 to 100 km.
- **[F24]** Hackaday (Dan Maloney), Under The Sea: Optical Repeaters For Submarine Cables (8 August 2023), https://hackaday.com/2023/08/08/under-the-sea-optical-repeaters-for-submarine-cables/. Supporting only: 10-15 kV and 1-2 A, and spacing of about 50 km in older systems.
- **[F25]** TeleGeography, Submarine Cable Frequently Asked Questions (undated, "As of 2026"), https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions. It supports fibres "roughly the diameter of a human hair", lasers firing "at extremely rapid rates", and cables buried near shore and laid on the deep-sea floor.
- **[F26]** NOAA Office of General Counsel, Submarine Cables (updated 5 March 2024), https://www.noaa.gov/submarine-cables. It supports over 95 % of international data and voice through seafloor fibre cables.
- **[F27]** Wikipedia, Optical fiber (revision 1380214181). Secondary, never alone: about 200,000 km/s in fibre, losses "of the order of 0.2 dB/km", and the indices behind the derived 4° limit.
- **[F28]** NewsBeep (syndicating Live Science), Meta's 4,300-mile-long internet cable will shuttle data along the ocean floor at 1 million gigabits per second (17 October 2026), https://www.newsbeep.com/us/885608/. Trend coverage; it supports the planned cable's two-core strands and infrared pulses. Its company claims ("first", "double") are not used.
- **[F29]** The planned cable's owner, newsroom announcement of the cable (21 September 2026), https://about.fb.com/news/2026/09/announcing-petal-meta-petabit-transoceanic-cable/. It supports "approximately 7,000 km (4,300 mi)", the 1 Pbps design target and "Expected to enter service in 2029" (the last two in the trend note only).
- **[F30]** IEEE ComSoc Technology Blog (28 September 2026), https://techblog.comsoc.org/?p=1077321. It supports "It is a design target, not deployed capacity." and the undisclosed repeater count.
- **[F31]** BigGo Finance (BigGo Editorial Team), report on the multicore optical fibre standard released at a fibre conference (19 October 2026), https://finance.biggo.com/news/bd5c63fd-0931-446c-bd38-7ac5e997ab17. Trend coverage: the release on 19 October, and "the world's first international standard for multicore optical fiber" as the organisers' framing.
- **[F32]** Science and Technology Daily (科技日报), 全球首个多芯光纤国际标准在武汉发布 (20 October 2026), https://www.stdaily.com/web/gdxw/2026-10/20/content_599699.html. Trend coverage: the conference of 18-20 October and the standard.
- **[F33]** IT之家 (IT Home), citing Hubei Daily, 全球首个多芯光纤国际标准在武汉发布 (21 October 2026), https://www.ithome.com/1/015/847.htm. Trend coverage: multicore fibre raising one fibre's capacity "several to dozens of times" (our translation; not used on screen).

A trending-list claim for a YouTube fibre-optics explainer was dropped in the fact-check: the list it named could not be found again, so the trend rests on the news coverage above.
