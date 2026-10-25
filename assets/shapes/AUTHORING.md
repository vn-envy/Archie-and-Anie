# Authoring kit shapes

The craft file for P3's kit shapes (docs/strategy/p3-explain-anything-plan.md, D33 step 3). The shape-author skill
(`.claude/skills/shape-author/SKILL.md`) runs the loop; this file holds the rules every spec keeps and the table a
critic checks a round against. Findings in a review record (`assets/shapes/reviews/<name>.json`) cite the table's row
ids, and check-shapes fails a finding that cites a row this file does not hold.

## The rules

From the library's clean pass (`assets/isometry/CHANGES.md:16-23`, ":229-231") and the P3 gates:

1. **One body.** At most 3 solids and one mark. G1 allows 4 solids and 3 marks; the house look is the tighter
   budget. No rows of small cubes, vents or decorative dots, and no ground plate unless the object is a plate.
2. **A mark of at least 12 units** across its shorter side, as drawn after the fit (G6 (d)). The sidecar's `mark`
   names the part; without it G6 reads the glyph, else the first mark.
3. **One motion**, from the closed verbs. A part that turns is drawn again in each pose in iso space, never turned on
   the screen.
4. **No screen rotation.** Every axis is u, v or w, and every ellipse is an iso ellipse (G2).
5. **1.7 strokes on faces** (G4).
6. **Family colours only.** `hot` and `go` only where the real object has that colour (blood, fire, an alarm,
   medicine; a leaf, a plant, a pass). Gold is money and nothing else (G3).
7. **Legible at 32 px**: one silhouette, 15-55% of the frame, at least 3 tonal levels (G6).
8. **Distinct from its 3 nearest neighbours.** A library icon or registry shape at or above G8's T must be named in
   the sidecar's `distinguish`; T + 0.10 is a near-duplicate and fails anyway.
9. **No reserved motif unless the sidecar declares it** (`assets/shapes/motifs.json`): a coin or coin stack is money,
   a figure is a person, a hex prism is a model or compute, a truck is road freight, a round bot is an agent.
10. **Sidecar and brief text come from the object, the spec list and the dev cases only**, never from a held-out case
    (plan section 0). Never open the held-out rows of `scripts/fixtures/resolver/founder77.json` or any row of
    `scripts/fixtures/resolver/fresh-p3.json`. root_system's sidecar is the integrator's, written from the
    photosynthesis template's text.
11. **Kit 2 only** for a P3 spec (D32), and the geometry gates hold (D31):
    - parts paint in the order written; G9 prints the order it wants, and the compiler never reorders;
    - every part is seated: a part `on` a host touches its surface, and everything reaches the lowest solid (G10);
    - every open line end lands on another stroke, a face outline or under a later fill (G12);
    - a lathe's smooth run changes slope direction at most once (G13); hard knots go in `corners`;
    - a tube bends with a fillet of at least 2 gauges and stays clear of solids it is not mounted on;
    - at most 4 `detail` solids, each at most a fifth of the span.
12. **The brief comes first** (`assets/shapes/briefs/<name>.json`): the object a 14-year-old would name, the one
    feature that sets it apart from its 3 nearest library icons, the motion and its meaning, each part and its job,
    each accent and its reason, the techniques. The sidecar's `object` is the brief's.

## You see | Fix

Each row is one of our own cases, with where it was seen and when. A new row needs a dated case from a rejected round
or an owner note; a finding the table does not cover yet cites `new`, and the row is added when the case is dated.

| Row | You see | Fix | Case | Date |
|---|---|---|---|---|
| C01 | A band's ends poke out past its host's outline at 4x | Draw the band flush (`band:'flush'`, P12): trimmed at the host's limbs | gavel head bands (`lib/shapes/kit/primitives.ts:289-295`) | 2026-10-20 |
| C02 | A part floats above the part it should rest on | Seat it on the host's surface, or list the lifted pose in `floats.json` with a reason | gavel head, 6.5 units above its block (`assets/shapes/gavel.json:6-10`) | 2026-10-20 |
| C03 | A rim stops just short of the part it meets | Land the rim on the host's surface | gavel handle rim, about 0.9 off the head | 2026-10-20 |
| C04 | A tip nearly touches a plate's corner, closer than 1.7 strokes | Move it clear by a stroke plus 1 unit, or make real contact | raindrop tip over its ground plate (`assets/shapes/raindrop.json:34-41`) | 2026-10-20 |
| C05 | The shape reads as a stack of coins | Change the silhouette, not the colour: coins are reserved for money | the P2 chloroplast, dropped (`docs/strategy/p2-explain-foundation-plan.md:892-895`) | 2026-10-17 |
| C06 | A spike or seam off the 0.5 grid | Keep every number on the 0.5 grid (G2) | the P2 spike's geometry (12.05, 20.05, -9.45; same source) | 2026-10-17 |
| C07 | A substance drawn as the place that stores it | Draw the substance itself, never its container | f07 Glucose, "sugar the plant stores", a dev case that prohibits silo and warehouse: draw glucose_ring | 2026-10-20 |
| C08 | The distinguishing part is thin by nature (a needle, a wire) and under 12 units (G6 (d)) | Draw it at the kit's thinnest solid (6 across, G2), and make the 12-unit mark a wider part the object really has, named in `distinguish` | syringe rounds 1-2: the needle 9 units, then refused by G2 at radius 1.5; the red dose became the mark | 2026-10-23 |
| C09 | A person's prop is under 12 units after the fit (G6 (d)) | Raise the figure's `size` (108 for the medic), so the fit draws the whole figure larger. `size` sets each figure's own fitted extent, not a shared scale: a taller or wider prop makes its figure smaller, so `size` cannot keep people at one scale. If the prop is still short, or one scale matters, ask WS-Ba to grow the prop or to fit a figure on its bare extent | person_medic: the preview's medic_cross at 11.25 units; 12.25 at size 108. person_chef at size 108: the toque fits it at 0.87 of the medic's scale (1.755 against 2.014) | 2026-10-22, corrected 2026-10-23 |
| C10 | A ball sinks into the part it sits on, or a bond's end floats off a ball (G10) | Put the bond's end R from the ball's centre along the bond, with the bond along an axis or a 3-4-5 direction so the end is a grid point; balls may touch but never overlap | glucose_ring rounds 2-3, co2_molecule's sketch | 2026-10-23 |
| C11 | A ring of bonds with one ball reads as jewellery (a necklace, a ring and its stone) | Put atoms at every other corner, so it reads as a molecule | glucose_ring round 1 | 2026-10-23 |
| C12 | Two balls joined by one bond read as "a molecule" or "a dumbbell", never as the gas it is | Draw the double bond: two tubes that leave each ball along its own normal (a radial seat, so G10's flush end holds) and bend level, side by side. Two straight tubes off the centre line fail G10 (d) beyond about 15 degrees from it | o2_molecule round 3 and co2_molecule round 1, ruled misses on "molecule" (integrator log, 23 Oct evening); the probe of 25 Oct | 2026-10-25 |
| C13 | Three balls with a big dark middle and smaller light ends read as water as much as carbon dioxide | Make the end atoms at least as big as the middle, and keep the three in one level line (water is bent) | co2_molecule round 1, "molecule (e.g. CO2/H2O ball model)" | 2026-10-25 |
| C14 | A cell with even, tapering arms all round reads as a starfish or a star | Uneven arms, long and short, and a dark nucleus seen in the middle of the body | dendritic_cell round 1, "starfish" | 2026-10-25 |
| C15 | A dome on a wide round base reads as a person avatar or a lidded bowl | Show the nucleus inside the body: a dark part in front of it on the line of sight, so it sits in the middle of the cell, never on top | immune_cell round 1, "lidded bowl", "user avatar" | 2026-10-25 |
| C16 | A tall slip with a zigzag bottom and stacked lines reads as a receipt | Make it a ticket: a tinted tear-off stub split off by a notch in each side, and fewer lines | order_ticket round 3, "receipt", "invoice" | 2026-10-25 |
| C17 | Tall slips spaced evenly under a bar read as a fence, lockers or banners | Shorter notched tickets of different lengths, spaced, on a rail longer than the row | ticket_rail round 2, "fence", "lockers" | 2026-10-25 |
| C18 | A cell drawn with the textbook look of another kind of cell: a neutrophil's nucleus of three lobes for an item that stands for T cells, B cells and memory cells | Draw the kind the item stands for. Read the sidecar's `useWhen` and the item's list before the brief: a T cell, a B cell or a memory cell is a lymphocyte, with one large round nucleus that fills most of the cell | immune_cell round 1.2, its three-lobed nucleus (the picture review of 25 Oct) | 2026-10-25 |
