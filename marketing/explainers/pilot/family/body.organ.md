# Family card: body.organ

The scene family for "how the body works" lessons (split plan section 4, C.2 and C.4 days 4-5). It is written from
the 7 body lessons of the 20 Oct corpus and nothing else, and it is frozen with `pilot-family-v0`, before the
held-out topic is revealed. The pilot then tests a new pack inside this designed family, not an unseen family.

The builder does not know the held-out organ and has not tried to narrow it. The card treats every organ the corpus
asks for the same way, and it names no favourite.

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

One organ, or a small set of organs that work together, as the stage, opened along its near face like the volcano and
the sea. Every scene uses the same three levels:

| Level | What it is | Shot | Scale tag |
|---|---|---|---|
| L0 body | A neutral body outline (no face, no sex, no skin tone) with the organ placed where it sits. | `wide`, used for the first beat and the recap. | SCHEMATIC |
| L1 organ | The organ (or organ set) in section: chambers, tubes, side organs, the flow through them. | `sect`, plus one shot per part that a beat is about. | SCHEMATIC · NOT TO SCALE |
| L2 micro | A magnifier over one place in L1: the thin wall, the filter, the valve leaflet, a cell meeting. | `magnifier` room. | MAGNIFIED |

L0 to L1 is a `dive`; L1 to L2 is a `magnify` reveal (lava's bubble), so the organ stays in view around the bubble.

## 3. Grammar the family adds (C.2: valve, membrane, cell)

These join v0's parts. Their schemas and grammar rules are in `kit/spec/spec.ts` from `pilot-family-v0`, so a body
spec parses and is checked. Their drawing is not: the first body pack writes it, and those lines count in that pack's
single-use lines (S). That overstates a pack's cost rather than hiding part of it. Everything else the seven lessons
need is already in v0 or in what El Niño added.

| Part | Fields | Draws as | Used by |
|---|---|---|---|
| `valve` | `between: [part, part]`, `open: channel` (0 shut, 1 open), `way: '+'` | Two leaflets across the join, opening one way only; a closed valve stops the flow comets at it. | heart (4), veins in general; the gut's sphincters (stomach in and out) |
| `membrane` | `between: [part, part]`, `form: 'wall' \| 'filter'`, `area` | A thin wall with pores; in a magnifier, particles cross it in the direction of the channel's sign. `filter` keeps big particles back. | lungs (air sac and capillary), kidneys (nephron), gut wall (absorption), skin vessels (fever) |
| `cell` | `in: part`, `form: 'round' \| 'disc' \| 'immune' \| 'branched'`, `count`, `role` | A soft round shape with a nucleus dot (immune cells, macrophages), a dimpled disc (red cells), drawn in groups; never a box or a gear. | vaccine (both), fever, blood in every organ |

Parts reused from v0 and El Niño:

- `chamber` (lens or a new `form: 'organ'` outline) for heart chambers, the stomach, the bladder, lung lobes;
- `pipe` with `path: 'curve'` for vessels, airways, ureters, the gut;
- `field` lines for blood loops and air paths, with `dir`;
- `instrument` `dial` for a set point (fever) or a level (bladder, water balance);
- `prop` for a side organ drawn as a simple form (the pancreas, the liver);
- `marker` for a named place on a part (the site of infection, the hypothalamus).

Phenomena (no new kinds):

- `stream` along a pipe or a field: blood, air, food, urine; its channel is the flow, `dir` the way it goes;
- `swell` on a chamber: the heartbeat, the breath, the stomach churning, the bladder filling;
- `swell` with `pos` on a pipe: a wave of squeeze moving along a tube (the gut), the same mechanism as El Niño's Kelvin
  wave moving along its layer;
- `particles` across a membrane: oxygen and carbon dioxide, nutrients, waste, cytokines; `heat` for fever;
- `rings` from a cell: a signal sent (cytokines, helper T signals); `force` for antibodies binding.

Scene devices: `section` on the organ, `magnify` into L2, `dive` from L0, `explode` to separate a set of organs.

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
- Drawing code for `valve`, `membrane` and `cell` before a body spec runs it: untested lines would sit in
  `kit/spec/**`, and the compiler refuses those kinds until then.
