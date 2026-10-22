# Batches 1-3: the step stand-in and a re-ordering, for the integrator (22 Oct 2026)

WS-Bb's proposal, from the drawing list (`docs/evaluations/icon-variety-2026-10-21/`), under the integrator's call 4 of
21 Oct (`docs/strategy/p3-icon-variety.md` section 14): human-process gaps first, physical gaps wait for scenes. It
changes no spec's name, adds one spec (Q-V3) and drops one. **The integrator approves it** and mirrors it into
`scripts/fixtures/resolver/spec-list.json`. WS-Bb does not edit that file.

It sits in this folder because a batch's number decides its blind-naming round: round 1 covers batches 1-4 and round
2 covers batches 5-7 (D7).

## In short

| Change | From | To | Why |
|---|---|---|---|
| **process_step** joins (Q-V3) | — | 3 | The step stand-in with a face. The owner said yes on 21 Oct. |
| **pallet** leaves (the swap) | 6 | — | No dev lesson, template or drawing-list entry asks for it (below). |
| bill_scroll, law_book, veto_stamp, capitol_dome | 4 | 3 | The bill and the act are the documents call 4 names; all four serve bill-to-law, an exit-3 template. |
| person_seated, pill_bottle, antibody, heart_monitor | 3 | 4 | They make room. Antibody is a body item; person_seated is never indexed; heart_monitor's `recess` stays available. |
| virus | 3 | 6 | Takes pallet's slot. It is a body item (the vaccine lessons), so it waits longest. |
| person_voter | 7 | 2 | The election and voting lessons ask for a voter; it is the only person on the drawing list outside batch 2. |
| person_investor | 2 | 7 | No dev lesson on the drawing list asks for it. It joins the fundraising specs of batch 7. |

Batch 1 does not change. Each batch still holds 10. Round 1 still holds 40 items and round 2 still 30. No batch date
moves.

## The proposed batches

- **1** (unchanged): syringe, x_ray_film, dendritic_cell, immune_cell, order_ticket, ticket_rail, plated_dish,
  co2_molecule, o2_molecule, glucose_ring.
- **2:** person_medic, person_chef, person_patient, person_business, **person_voter**, person_official, person_judge,
  person_support, person_creator, person_worker.
- **3:** **process_step**, blood_sample, triage_tag, ambulance, chamber, committee_table, **bill_scroll**,
  **law_book**, **veto_stamp**, **capitol_dome**.
- **4:** **person_seated**, **pill_bottle**, **antibody**, **heart_monitor**, podium, signing_pen, dining_table,
  stove_range, heat_pass, stock_pot.
- **5** (unchanged): cloche, menu_card, video_screen, content_feed, microphone, clapperboard, watch_signal,
  thumbnail_card, comment_bubble, chloroplast.
- **6:** plant_cell, root_system, vapour_rise, ocean_wave, soil_layers, crate, **virus**, shelf_rack, cold_box,
  barcode_scanner.
- **7:** conveyor_belt, grain_silo, quality_gauge, pitch_easel, term_sheet, wire_transfer, cap_table_pie,
  bank_building, person_teacher, **person_investor**.

## The step stand-in (Q-V3)

On dev, the library's `step` card stands in for 34 components in 10 lessons. 23 of those are repeats among
different things (results.md section 2), such as the election count's five identical benches. The design run with
step marks takes the repeats among different things from 94 to 71 (results.md section 1).

The draft is `assets/shapes/drafts/3/process_step.json`, with its brief and sidecar. It is a chevron block on its flat
base, pointing up and forward, with a white 24 x 20 panel on its front face for the mark. It is drawn with an extrude
and a plate, so p3-Ba2 changes nothing in it. Its dry sketch passes every gate the tree has, and its nearest neighbour
by G8 is far from T (poster, 0.35 against 0.64).

Batch 3 is out on day 15 and due on day 17 (13 Nov). That meets Q-V3's "due by 20 Nov" and gives C eleven days before
the 24 Nov data merge to add the mark face. Batch 1 would give C more time, but batch 1 is all dev cases and holds
the day-7 skill trial, so it is left alone.

**For C:** the panel is a plate on the `vw` plane (the right-hand face as drawn), on the chevron's front face: u = 4
to 6, centred at v = -4.5 and w = 0, 24 units along v and 20 up. The card's screen faces the other way (its left-hand
face), so the step's marks are the card's marks mirrored across the vertical.

## Why pallet is the one to swap

Q-V3 asks for an Appendix A spec that no dev lesson or template asks for. Pallet and stock_pot are the only specs
with no evidence in any dev source below. Of the two, only pallet serves no template, and the library already draws
its meanings. Its row in Appendix A says "judged", with no dev case and no template.

| Source | pallet | stock_pot (runner-up) | dining_table |
|---|---|---|---|
| Appendix A source | judged | judged (pot) | judged (table) |
| The 10 templates (Appendix C) | none named | restaurant has a Kitchen lane | restaurant has a Guest lane |
| Dev lesson fixtures (`scripts/fixtures/lesson/*`) | 0 lines | 0 lines | 0 lines |
| The 41 dev lessons of 20 Oct (labels, IR, documents) | 0 | 0 (one "storeroom stock" is inventory) | the restaurant lesson names the customer's table |
| The drawing list (`hand-judgement.json`) | 0 members | 0 members | 0 members |
| The library already draws it | forklift ("pallet handling"), warehouse, inventory | nothing | nothing |

- **pallet** is a logistics object, and after the 21 Oct split P3 is for human processes. Its meanings are already in
  the library.
- **stock_pot** is the runner-up. It has no dev evidence either, but the restaurant, an exit-3 template, has a
  Kitchen lane that can use it. Pallet serves no template.
- **dining_table** comes third. A dev lesson names the customer's table, and the restaurant's Guest lane will likely
  want one. Dropping it would also remove its committee_table risk, but that is not enough.

Not considered: specs with a dev case in Appendix A (for example x_ray_film, f35) or with a template source (for
example podium, cloche, thumbnail_card, plant_cell, term_sheet), even where the dev lessons are silent.

**What the integrator checks before the swap:** whether any gold list names `shape:pallet` (founder77, fresh-p3, traps
or traps-p3). WS-Bb cannot look, because those lists hold held-out rows. If one does, stock_pot is the next
candidate, with the same check.

## Batches 1-3 from the drawing list

The drawing list has 233 members that need a picture. By theme, the human-process ones are people (28), civics (27),
care (22), food (14), media (13) and money (11). Planned specs cover 11, 8, 14, 2, 4 and 1 of them.

**People.** Batch 2 already holds the roles the dev lessons ask for most: medic (4), official (3), chef (2), creator
(2), judge, business and support (1 each). The voter (election count: "Voter marks ballot") is the only drawing-list
person outside batch 2. The investor has no drawing-list demand; it serves the fundraising template, whose other
specs are all in batch 7.

**Documents.** The ticket (order_ticket) is in batch 1. The bill (bill_scroll), the act (law_book) and the refusal to
sign (veto_stamp) are the bill-to-law lesson's documents. All three are drawn with `invoice` today; the act's and the
refusal's picks are traps-p3 tp02 and tp03. capitol_dome is the government in two dev lessons (election count and tax). All four move up to batch
3, beside chamber and committee_table, so the bill-to-law template's specs land together.

**Care.** triage_tag (2), ambulance (1) and blood_sample (1) stay in batch 3. pill_bottle and heart_monitor (1 each)
move to batch 4, still in round 1.

**What moves later.** antibody and virus are the vaccine lessons' body items, a physical topic since the split. They
move to batches 4 and 6. person_seated is never indexed (templates and the picker only), so batch 4 is soon enough.

## What waits, and what no spec covers

**Physical gaps wait for scenes** (call 4): the 26 body-organ members (heart chambers, stomach, intestines), the
magma chamber, the moon's phases, a river's delta, and the earth and living gaps with no spec. Nothing here plans
them.

**Human-process gaps with no planned spec**, for the integrator's record. The step stand-in's marks now cover the
actions among them:
- people with no prop on the list: waiter, editor, copy editor, reporter, police officer, lawyer, cashier, librarian,
  blood donor;
- civics documents and places: ballot paper, results form, voter register, polling station, evidence;
- care: blood bag, transfusion drip, emergency call, handover report;
- money: loan application form, collateral, credit score;
- media and food: newspaper, studio camera, aerial, dough, loaf, espresso.

## Sources and discipline

- `docs/evaluations/icon-variety-2026-10-21/hand-judgement.json` (the drawing list) and `results.md`;
- `docs/evaluations/lesson-2026-10-20/results.json` (the 41 dev lessons of 20 Oct);
- `scripts/fixtures/lesson/{topics,outlines,scripts}.json`, `vaccine.ir` and `vaccine.draft.txt`;
- Appendix A and C of `docs/strategy/p3-explain-anything-plan.md`, and `spec-list.json` (read only);
- `assets/isometry/index.json` and `guidance.json` for what the library already draws.

No held-out row was read: not founder77's, not fresh-p3's, not `heldout-*.json`. WS-F's template drafts were not
read, so "template" means Appendix A and C only.
