# Family card: body.organ

The scene family for "how the body works" lessons (split plan section 4, C.2 and C.4 days 4-5). It is written from
the 7 body lessons of the 20 Oct corpus and nothing else, and it is frozen with `pilot-family-v0`, before the
held-out topic is revealed. The pilot then tests a new pack inside this designed family, not an unseen family.

The builder does not know the held-out organ and has not tried to narrow it. The card treats every organ the corpus
asks for the same way, and it names no favourite.

Revised on 23 Oct in the review's fix pass, from the same reading: sections 2 and 3 now say exactly what the grammar
accepts and what the compiler draws, and how the compose arm lints the family's additions before its first pack. No
lesson was read again and nothing about the held-out topic was used.

## 1. Where it comes from

Read with `git show` from `origin/claude/p3-explain-anything` at c77db04:
`docs/evaluations/lesson-2026-10-20/results.json` (the live Haiku run of 20 Oct: each lesson's text and what was
drawn) and `scripts/fixtures/lesson/{topics,outlines,scripts}.json` (the dev fixtures). Split plan A.3 lists the body
lessons on the scene side.

| Lesson | Kind | What the lesson says happens | What a scene must show |
|---|---|---|---|
| `heart` | topic | Blood low in oxygen returns to the right side, is pumped to the lungs, comes back rich in oxygen to the left side and is pumped out through the aorta; valves stop backflow; each beat sends blood once round the loop. | Four chambers in section; two loops (lungs, body); valves opening one way; the beat as a squeeze; blood colour never blue. |
| `script-lungs` | script | Air in through nose and mouth, down the windpipe, into two bronchi, branching to tiny air sacs; oxygen passes into the blood; carbon dioxide comes back and is breathed out. | A branching airway in section; the chest filling; a magnifier on one air sac and its capillary; gas crossing a thin wall both ways. |
| `outline-kidneys` | outline | Blood comes in through the renal arteries; about a million nephrons filter waste out; useful things go back to the blood; what is left is urine, which runs down the ureters to the bladder; the kidneys tune how much water they keep. | Two organs with their artery, ureter and the bladder; a magnifier on one nephron: filter, take back, leave as urine; dilute versus concentrated. |
| `digestion` | topic | Teeth and saliva start it; the oesophagus carries food to the stomach, which churns it with acid and enzymes; the small intestine finishes the breakdown with enzymes from the pancreas and bile from the liver, and its wall absorbs the small molecules into the blood; the large intestine takes back water; waste leaves. | One long tube in order (mouth to rectum) with side organs feeding in; waves pushing food along; a magnifier on the gut wall where molecules cross into blood. |
| `fever` | topic | Microbes get in; macrophages detect them and release cytokines; cytokines reach the hypothalamus, which raises the set point; the body makes heat (shivering) and keeps it (narrow skin vessels); when the infection clears the set point drops and the body cools by sweating and wider vessels. | A body outline with a site of infection, a signal travelling in the blood to the brain, a set-point dial, heat in and heat out at the skin. |
| `vaccine` | topic | A harmless piece of a germ goes into the arm; antigen-presenting cells carry it to a lymph node; helper T cells activate B cells, which make plasma cells and antibodies; memory cells stay for years and answer fast the next time. | Cells as characters in one place (a lymph node) magnified; signals between them; antibodies as marks on the germ piece; a second, faster response. |
| `vaccine-exit7` | topic | The same lesson as `vaccine`, run as the exit-7 case, with killer T cells and memory T cells added. | As `vaccine`, plus a killer cell and an infected cell. |

Two patterns cover all seven:

- **Organ flow** (heart, lungs, kidneys, digestion): something travels through an organ cut open, is changed at one
  place (a valve, a thin wall, a filter), and leaves. The change happens at a scale far smaller than the organ, so the
  scene needs a magnifier.
- **Body signal** (fever, both vaccines): cells and messengers act in one place and send a signal through the blood to
  another. The cells are the actors, so they need a shape that reads as a cell, not as a machine part.

## 2. The family's world

One organ, or a small set of organs that work together, as the stage, opened along its near face like the volcano.
In v0 that stage is a `stage` with `top: 'dome'` and `section: 'front'`: the one stage whose section the compiler draws
with chambers and pipes in it (lava's plumbing). A low dome stands in for the organ's body until a pack draws the organ's
own outline (section 6). Every scene uses the same three levels:

| Level | What it is | Shot | Scale tag |
|---|---|---|---|
| L0 body | A neutral body outline (no face, no sex, no skin tone) with the organ placed where it sits: a `prop` with `form: 'figure'` on the stage (section 3). | `wide`, used for the first beat and the recap. | SCHEMATIC |
| L1 organ | The organ (or organ set) in section: chambers, tubes, side organs, the flow through them. | `sect`, plus one shot per part that a beat is about. | SCHEMATIC · NOT TO SCALE |
| L2 micro | A magnifier over one place in L1: the thin wall, the filter, the valve leaflet, a cell meeting. | `magnifier` room. | MAGNIFIED |

L0 to L1 is a `dive`; L1 to L2 is a `magnify` reveal (lava's bubble), so the organ stays in view around the bubble.

## 3. Grammar the family adds, and what v0 already draws

**The rule.** The compiler refuses any part, phenomenon or device it has no drawing for, and any field written where its
placement does not read it (`kit/spec/compile.ts` `drawnIssues`: a dial takes no `at`, a note's `axis` is read on a
plain dimension only, and a prop takes no `cs_` shape until P4 draws ShapeSpecs, gaps.md G4). The family's additions
below are in the grammar (`kit/spec/spec.ts`) and listed in `FAMILY_ADDS` (`compile.ts`), so a body spec parses and is
checked. No pack draws them yet: the family's first pack writes their drawing, and those lines count in that pack's
single-use lines (S). That overstates a pack's cost rather than hiding part of it. Until then, the compose arm lints a
body spec as a **family preview**: these additions compile as stand-ins (a shot frames them, a label or a caption points
at them) and are listed as not drawn, never silently dropped (`pilot/arms.mjs`). Anything else the compiler does not
draw is refused, as for any family.

| Addition (its `FAMILY_ADDS` name) | Fields | Draws as (the first pack writes it) | Used by |
|---|---|---|---|
| `valve` part | `between: [part, part]`, `open: channel` (0 shut, 1 open), `way: '+' \| '-'` | Two leaflets across the join, opening one way only; a closed valve stops the flow comets at it. | heart (4), veins in general; the gut's sphincters (stomach in and out) |
| `membrane` part | `between: [part, part]`, `form: 'wall' \| 'filter'`, `area` | A thin wall with pores; in a magnifier, particles cross it in the direction of the channel's sign. `filter` keeps big particles back. | lungs (air sac and capillary), kidneys (nephron), gut wall (absorption), skin vessels (fever) |
| `cell` part | `in: part`, `form: 'round' \| 'disc' \| 'immune' \| 'branched'`, `count` (1-40), `size` (metres); its colour is the part's `role` | A soft round shape with a nucleus dot (immune cells, macrophages), a dimpled disc (red cells), drawn in groups; never a box or a gear. | vaccine (both), fever, blood in every organ |
| `figure` (a `prop` with `form: 'figure'` on a stage) | `on: stage`, `size` | L0's neutral body outline: no face, no sex, no skin tone. | every lesson's first beat and recap |
| `side organ` (a `prop`, `box` or `cyl`, on a stage) | `on: stage`, `size` | A side organ as a simple form (the pancreas, the liver). | digestion, kidneys |
| `squeeze` (a `swell` on a section pipe, with `pos`) | `ch`, `pos`, `size` | A wave of squeeze moving along a tube (El Niño's Kelvin wave along its layer, on a pipe). | digestion, the ureters |
| `phenomenon on a body part` | any phenomenon on a valve, a membrane, a cell or the figure | `particles` across a membrane (oxygen and carbon dioxide, nutrients, waste, cytokines); `heat` across the skin wall (fever); `rings` from a cell (a signal sent); `force` on a cell (antibodies binding). | all seven |
| `magnifier on a body part` | `reveal.magnify` on a valve, a membrane or a cell | L2's bubble over the thin wall, the filter, the leaflet or a cell meeting. | all seven |

**What v0 already draws, and a body spec may use as it is:**

- a `stage` with a dome top and a front section, opened by a beat's `reveal.section`;
- `chamber` with `shape: 'lens'`, `in` the stage, at a `depth`: an ellipse in the section, for heart chambers, the
  stomach, the bladder and lung lobes; a `swell` on it (its channel) is the heartbeat, the breath, the churn, the
  filling;
- `pipe` in the section, from or to a lens chamber (or an edge: `below`, `left`, `right`), with `path: 'curve'` or
  `'wiggle'`: vessels, airways, ureters, the gut; a `stream` on it (its channel) is blood, air, food or urine flowing;
- `instrument` with `form: 'dial'` on the stage: a set point (fever) or a level (the bladder, water balance);
- `marker` at a part: a named place (the site of infection, the hypothalamus);
- devices: `section` on the stage, `dive` and `surface` between shots, `magnify` on a body part (above, from its first
  pack). Every label, note, tag, caption and hand-off works as for any family; a hand-off runs `along` a pipe.

**Not in v0 for this family:** a `field` around a chamber or a dome stage (fields are drawn around a sea, a sky, a
planet or its star), `explode` on anything but a gear train, a flat or sea stage's section plumbing, and a chamber shaped
other than a lens. Flows go along pipes instead of fields.

## 4. Beats a body lesson is made of

A lesson cut of 60-90 s holds 4 or 5 beats. The seven lessons fall into these beat types, in this order:

1. **Where it is** (L0): the organ in the body, one label, the flow at rest.
2. **The path** (L1): what comes in and where it goes, the flow lit part by part (2 or 3 labels at most).
3. **The change** (L2 magnifier): the one place where the thing that matters happens (gas crosses, a filter holds
   back, a valve shuts, a cell signals).
4. **The control** (L1 or L0): what speeds it up or slows it down (water balance, the set point, the beat rate, the
   second, faster immune response).
5. **The result** (L1): what leaves, and the recap line.

Long and short cuts follow the kit's windows; the long cut adds a recap that reopens each level.

## 5. Honesty and science rules

- Every organ section carries SCHEMATIC; L2 carries MAGNIFIED; a slow process played fast carries TIME-LAPSE (food,
  immune responses over days); a heartbeat shown slower than real carries SLOWED.
- Blood is drawn with the water or power role's ramp, never as blue for "low oxygen". Low-oxygen and oxygen-rich blood
  differ by form (dashes against solid comets) as well as by tone, so mono palettes keep the difference.
- Gas crosses a wall by diffusion: no pumps or arrows of force at an air sac.
- A valve opens one way only; the scene never shows a flow through a shut valve.
- Every number on screen comes from a fact the beat cites (G0's rule). The corpus's numbers to source first: "about a
  million" nephrons, four chambers, two bronchi.
- No organ, cell or germ has a face. Immune cells are actors by their motion, not by cartoon features.
- A body outline is neutral and the same in every lesson.

## 6. What a new organ pack costs in this family

A pack is one organ's spec plus the compiler lines only it runs. In this family, a pack should need:

- its parts and their relations (about 10-16 parts), its channels, beats, facts and sources: JSON only;
- organ-specific drawing only where a v0 or family kind cannot draw the part (one outline shape, a branching tree);
- no new phenomena and no new scene devices.

The pilot's gate for the held-out port is at most 100 single-use lines after `pilot-family-v0` and at most one builder
day (S15).

## 7. What is not in the family

- Lessons about people and services (blood donation, hospital triage, an ambulance): they stay diagrams (S1).
- Medicine and treatment claims, symptoms of illness, doses: out of scope for a how-it-works scene.
- Drawing code for the additions in section 3 before a body spec runs it: untested lines would sit in `kit/spec/**`.
  The compiler refuses them outside a family preview until the first pack draws them.
