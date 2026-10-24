# How an inkjet fires its *drops*: script and sources

Why now: on 21 October 2026 the winners of a long-running microscope-photography contest were announced, and first prize
went to a picture of ink droplets frozen in mid-air inside a working inkjet printer (shot through a microscope objective,
a brief flash freezing the drops). Science News, NBC's stations and CNN (syndicated by CP24 and CTV) carried it the same
day [T1] [T2] [T3]. The video explains the settled mechanism behind the picture. It names no contest, camera maker,
printer maker or person on screen, and does not claim which kind of printer was photographed (no source says). The
platforms' own trend lists were not checked. Searched 24 October 2026; post date 26 October 2026.

The world (SCHEMATIC, SLOWED; nothing is to scale): a platen with a sheet of paper and, over it on a rail, a print head
with its ink tank. The head's near face is a section through its nozzle row: the ink manifold, a feed slot into each
firing chamber, a heater facing each nozzle, the nozzle plate. Nozzles fire on a pattern, the drops fall the gap
(SLOWED) and land as dots, and the paper feeds the dots out as letters (the head stays still and the paper moves, as in
the photographer's rig [T1]; real desktop printers also sweep the head across). A magnifier opens one chamber and plays
its firing cycle (SLOWED: the real one takes tens of microseconds).

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · A frozen drop | `hook` | A prize-winning microscope photo caught inkjet drops in mid-air, each far narrower than a human hair. | The head over the paper, drops falling, dots feeding out: PRINT HEAD, PAPER | [T1] [T2] [T3] [S11] |
| 2 · The print head | `head` | A print head carries hundreds of nozzles or more in rows, each narrower than a hair, fed from an ink tank. | The head's section: NOZZLES, INK TANK | [S1] [S2] [S10] [S11] |
| 3 · Boil and fire | `chamber` | Behind every nozzle sits a tiny chamber of ink, with a heater facing the nozzle. | MAGNIFIED chamber: CHAMBER, HEATER | [S2] |
| | `heat` | To fire, a current pulse lasting a few millionths of a second heats the ink touching the heater to about 300 °C. | The heater glows on its pulse: HEAT PULSE | [S1] [S7] |
| | `bubble` | A thin film of ink flash-boils into a vapour bubble, which shoves ink out through the nozzle. | The bubble grows off the heater, a jet leaves the nozzle: VAPOUR BUBBLE, JET | [S1] [S3] [S7] |
| | `pinch` | The bubble collapses and tugs ink back, the jet snaps, and a drop flies free, sometimes trailing tiny droplets. | The meniscus pulls back into the nozzle, the jet necks and breaks: DROP | [S1] [S4] [S5] [S8] |
| | `refill` | Surface tension draws fresh ink back in, so each nozzle can fire again thousands of times a second. | Chevrons along the feed, the meniscus settling: FRESH INK | [S1] [S4] [S6] [S5] |
| 4 · Onto the paper | `flight` | The drop flies across a gap of a millimetre or two and hits the paper in a fraction of a millisecond. | Drops falling; the gap's dimension: 1-2 mm | [S2] [S6] [S9] |
| | `dot` | Each drop lands as a dot. Nozzles firing on cue, as the paper moves, build up letters and pictures. | Dots feeding out as letters: DOTS, PAPER FEED | [S4] [S5] [S9] |
| 5 · Another way | `piezo` | Other printers skip the heat: a piezo element flexes under voltage, pushing a drop out. | MAGNIFIED chamber with a plate that bows in: PIEZO ELEMENT | [S5] [S9] [S12] |
| Recap | `r-fire` | A heat pulse boils a film of ink, and the bubble fires a drop out of the nozzle. | The head's section | [S1] |
| | `r-refill` | Surface tension pulls in fresh ink, ready for the next pulse thousands of times a second. | The whole machine | [S1] [S6] |
| | `r-dot` | Drops fired on cue land as dots, and the dots become every letter on the page. | The paper | [S5] [S9] |

## Short cut

The same beats minus `flight` (2:05, under X's 2:20, so no X trim), each with its `short` caption (the same words,
except `head`: "A print head carries hundreds of nozzles or more, each narrower than a hair, fed from an ink tank." and `heat`:
"... heats the ink at the heater to about 300 °C."). No claim in the short is not in the long.

## Numbers and how they were rounded

- Far narrower than a hair: nozzles and drops are about 20-50 micrometres across [S5]; a hair is about 80-100
  micrometres [S11]. NBC said the photographed drops were "one-tenth the width of a human hair" [T2]; that figure is
  from one outlet only, so the caption says "far narrower".
- Hundreds of nozzles or more: early heads had 12-50 (1984-88) [S2] and 104 (1994) [S3]; a modern chip carries 6,000 or
  more [S10].
- A few millionths of a second: the pulse lasts about two to six microseconds [S1].
- About 300 °C: the ink at the heater flashes to vapour near its superheat limit, about 300 °C (sources 250-330 °C); the
  heater itself can reach about 400 °C [S1] [S7], so the caption gives the ink's temperature.
- Thousands of times a second: several thousand to tens of thousands per nozzle (1.25-3.6 kHz in 1988, 8 kHz in 1994,
  12-15 kHz in a 2007 research head) [S2] [S6] [S4].
- A millimetre or two: a desktop head-to-paper gap, nominally 1.0 mm [S2]; drop-on-demand printing generally, 2-3 mm
  [S5]. At 5-12 m/s [S6] [S9] a drop crosses 1-3 mm in about 0.1-0.6 ms, "a fraction of a millisecond".

## What it corrects

- The bubble is ink vapour (mostly steam), not air [S1] [S9].
- The ink is not boiled at 100 °C like a kettle: a thin film is superheated to about 300 °C and flashes at once, too fast
  for ordinary boiling [S1] [S7]. The rest of the ink barely warms.
- The drop is not simply pinched off by surface tension: the collapsing bubble pulls ink back while the drop's head flies
  on, and the jet snaps [S1]; surface tension then pulls the tail in or breaks it into satellites [S8] [S5].

## Left out on purpose

- The contest's and the camera maker's names, the photographer, and any printer brand or model.
- Which kind of printer was photographed (no source says), and the photographer's 20 m/s estimate (faster than the
  textbook 5-10 m/s [S9]).
- Continuous inkjet, colour mixing and halftones, drop volumes in picolitres, the heater's materials, cavitation wear,
  the head's sideways sweep.

## Sources

- **[S1]** Hewlett-Packard Journal (May 1985), Thermodynamics and Hydrodynamics of Thermal Ink Jets (Allen, Meyer,
  Knight): heater "can reach 400°C within five microseconds"; pulses of "three to six microseconds"; the superheat limit;
  "drop breakoff is primarily driven by velocity gradients ... from bubble collapse"; "surface tension provides the
  pressure differential to draw ink from the reservoir".
- **[S2]** Hewlett-Packard Journal (Oct 1988), Development of a High-Resolution Thermal Inkjet Printhead and DeskJet
  Printer Chassis and Mechanism Design: "a resistor surrounded by an ink channel ... aligned to an exit nozzle"; capillary
  refill; nozzle counts; "the distance from the print cartridge to the paper (nominally 1.0 mm)".
- **[S3]** Hewlett-Packard Journal (Feb 1994), An Inside View of the Drop Generation Process (Canfield): only a very thin
  layer of ink heats; the vaporising ink "acts like a piston".
- **[S4]** Transducer Research Foundation (1996), A Chronology of Thermal Ink-Jet Structures (Beatty): the firing
  timeline; refill and settling take 25-50 µs; 96 to 600 dpi.
- **[S5]** Annual Review of Materials Research (2010), Derby: drops "typically 20 – 50 µm diameter"; the tail and
  satellite drops; drops at "typically 1 – 20 kHz".
- **[S6]** IOP Publishing (2008), Martin, Hoath and Hutchings: drop-on-demand; "The jet is typically travelling at 5-10 m
  s-1"; heater ('bubble jet') or piezo.
- **[S7]** Cornell Chronicle (1996): heating "almost 1 billion degrees per second"; one bubble instead of teapot boiling.
- **[S8]** University of Twente (2021), Sen et al.: the tail retracts by surface tension or breaks into satellite drops.
- **[S9]** IEEE JMEMS (2007), Lindemann et al.: droplet velocity 10-12 m/s, print frequency 12-15 kHz (thermal bubble
  jet head).
- **[S10]** Canon, inkjet technology page: "6,000 or more nozzles on a single chip" (cited as a source; no
  brand on screen).
- **[S11]** US National Nanotechnology Initiative, Just How Small Is Nano?: "A human hair is approximately
  80,000–100,000 nanometers wide."
- **[S12]** American Physical Society, Physical Review Fluids (2018), Lohse: the piezo actuator "gives short pulses ...
  Each pressure pulse drives out a little droplet."
- **[T1]** Science News (21 Oct 2026): the winning image of ink droplets frozen in flight; the paper moved under a still
  printhead; the photographer's estimate of nearly 20 m/s (trend).
- **[T2]** NBC New York (21 Oct 2026): "droplets of ink one-tenth the width of a human hair" (trend).
- **[T3]** CP24 / CTV syndicating CNN (21 Oct 2026): the first-prize image of ink droplets inside a printer (trend).
