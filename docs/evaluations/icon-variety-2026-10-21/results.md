# Icon variety prototype: results on dev data

Generated 2026-10-21 from `wt-p3 e1520ef, read-only`. Command: `cd wt-p3 && node --import tsx ../p3/icon-variety/proto/run.ts && node --import tsx ../p3/icon-variety/proto/report.ts`. $0: no network, no model, no keys.

Problems reported by the run: 0.

Data read: `scratchpad/p3/lesson-1020.json` (41 lessons); `p3/icon-variety/census/hand-judgement.json` and `hand-arch.json`; the census architecture loader (`public/examples/*.json`, `scripts/fixtures/{import,compact,ir,projects,render-golden}`, `docs/evaluations/consistency-article/consistency.archie.json`, and the 20 development cases of the sync corpus extracted under `census/data`); `wt-p3-A-resolver/scripts/fixtures/resolver/traps-p3.json`; `proto/judge.json`; the dev lesson fixtures' prohibit lists (`wt-p3 scripts/fixtures/lesson/{topics,outlines,scripts}.json`, and vaccine-exit7's at `scripts/eval-lesson.ts:57`); `proto/planted.ts` (synthetic labels). Never founder77.json, fresh-p3.json, heldout-*.json or profile1-snapshot.json; check-resolver was not run.

Repeats are counted by the census's hand judgement: in each drawn picture (a picture and its mark), members that are the same thing by hand form one cluster; each extra cluster is a repeat among **different things**, each extra member of a cluster an allowed **same-thing** repeat. "State" pairs (the same thing in another state) count as different, as in the census.

## 1. Every mode, 41 lessons (417 components)

| mode | what | repeats among different things | of which stand-in | of which real picture | same-thing repeats kept | lessons with such a repeat | picture repeats | picks changed | better / same / worse | status up / same / down |
|---|---|---|---|---|---|---|---|---|---|---|
| today | today, no pass | 184 | 120 | 64 | 8 | 40 | 192 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| design | **the design**: marks on stand-in cards, no pick changed | 184 → 94 | 120 → 30 | 64 | 8 → 6 | 40 → 32 | 192 → 100 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| design+step | design, plus marks on `step` stand-ins (Q-V3) | 184 → 71 | 120 → 7 | 64 | 8 → 5 | 40 → 31 | 192 → 76 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| projected-specs | projection: design + the planned P3 specs and kit shapes the census names | 184 → 72 | 120 → 26 | 64 → 46 | 8 → 7 | 40 → 32 | 192 → 79 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| projected-specs+catalogue | projection: also the catalogue pictures the resolver never ranks (4.11-style aliases) | 184 → 67 | 120 → 25 | 64 → 42 | 8 → 7 | 40 → 30 | 192 → 74 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| projected-specs+catalogue+step | projection: all of that, plus step marks | 184 → 52 | 120 → 10 | 64 → 42 | 8 → 6 | 40 → 29 | 192 → 58 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| F0 | swap, floor F0 | 184 → 167 | 120 | 64 → 47 | 8 → 7 | 40 → 39 | 192 → 174 | 18 | 3 / 1 / 14 | 9 / 9 / 0 |
| F1 | swap, floor F1 | 184 → 178 | 120 | 64 → 58 | 8 → 7 | 40 → 39 | 192 → 185 | 7 | 3 / 1 / 3 | 4 / 3 / 0 |
| F2 | swap, floor F2 | 184 → 183 | 120 | 64 → 63 | 8 | 40 | 192 → 191 | 1 | 0 / 0 / 1 | 1 / 0 / 0 |
| F3 | swap, floor F3 | 184 | 120 | 64 | 8 | 40 | 192 | 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| F4 | swap, floor F4 | 184 → 182 | 120 | 64 → 62 | 8 | 40 | 192 → 190 | 2 | 1 / 0 / 1 | 1 / 1 / 0 |
| F5 | swap, floor F5 | 184 → 181 | 120 | 64 → 61 | 8 | 40 | 192 → 189 | 3 | 1 / 0 / 2 | 1 / 2 / 0 |
| F6 | swap, floor F6 | 184 → 182 | 120 | 64 → 62 | 8 | 40 → 39 | 192 → 190 | 2 | 2 / 0 / 0 | 1 / 1 / 0 |
| demote-review | owner option: shared needs-review picks drawn as marked cards | 184 → 74 | 120 → 30 | 64 → 44 | 8 → 5 | 40 → 27 | 192 → 79 | 21 | 11 / 3 / 7 | 0 / 0 / 21 |
| demote-all | owner option: every shared pick drawn as a marked card | 184 → 33 | 120 → 30 | 64 → 3 | 8 → 1 | 40 → 14 | 192 → 34 | 66 | 24 / 22 / 20 | 0 / 0 / 66 |

Floors (each also needs: the resolver's own pick with every drawn picture set aside, a picture not already drawn, not generic, status no lower):

- **F0**: status only
- **F1**: status, and the same resolver group
- **F2**: status, and catalogue confusables (guidance.json `distinguish`, either way)
- **F3**: F2, and the label alone scores the new picture higher than the shared one
- **F4**: F1, and the label alone scores the new picture higher than the shared one
- **F5**: status, and the label alone scores the new picture higher than the shared one
- **F6**: "description echo": the keeper's label names the shared picture, the mover's label alone gives it nothing, the new pick is exact and in the same resolver group

Projections are not resolver runs: they draw each member with the picture the census names for it, counted as exact.

**Revised 21 Oct after two reviews.** "The same thing" (V2) is now the narrow key: the label in lower case, punctuation to spaces, without a/an/the, plurals folded, and nothing else dropped. Mark 0 is stored on every stand-in card. Nodes drawn with a kit shape are never cards.

## 2. The design run: marks only

- 28 lessons have 2 or more stand-in cards: 120 cards, 294 pairs.
- Different things told apart: 292. Same things kept on one mark: 0. Same things split (false split): 2. Different things left alike (false merge, or past 10 marks): 0.
- Same things split (by the census's hand judgement): heart: Left atrium / Right atrium; tides: High tide (far side) / High tide (near side). A split costs variety only; under the owner's wording ("the exact same thing in the flow") the two atria and the near and far high tides are different things anyway.
- Cards with a stored mark (0 included): 126. Stand-in cards (concept_card, generic) before and after: 126. The marks tell cards apart; they do not give any of them a picture.
- Lessons that use each mark: 1: 28, 2: 19, 3: 14, 4: 8, 5: 7, 6: 5, 7: 4, 8: 3, 9: 3, 10: 1.
- Cards given a mark 1-10: 92; the rest keep the plain card (mark 0). Most cards in one lesson: 11 (needs 11 drawings: the plain card and 10 marks).
- Icons, kinds, statuses and reports: unchanged for all 417 components (picks changed: 0).
- The shipped module (`ship/icon-variety.ts`) gives the same marks as the prototype on all 41 lessons (126 cards, 0 mismatches).

| lesson | cards | drawings | cards and marks |
|---|---|---|---|
| vaccine-exit7 | 10 | 10 | Vaccine [9]; Harmless germ piece [4]; Antigen-presenting cells [1]; B cells [2]; Antibodies [plain]; Memory B cells [6]; Memory T cells [7]; Real germ [8]; Infected cells [5]; Germ destroyed [3] |
| vaccine | 7 | 7 | Vaccine [6]; Antigen-presenting cell [1]; Lymph node [2]; Plasma cell [4]; Antibody [plain]; Memory B cell [3]; Real germ [5] |
| photosynthesis | 2 | 2 | Carbon dioxide [plain]; Oxygen [1] |
| bill-to-law | 2 | 2 | Identical text [1]; Head of state [plain] |
| restaurant-order | 3 | 3 | Server [2]; Order ticket [1]; Expediter [plain] |
| heart | 3 | 3 | Right atrium [2]; Left atrium [1]; Aorta [plain] |
| news-story | 6 | 6 | News story draft [5]; Editor [2]; Copy editor [plain]; Layout designer [4]; Delivered newspaper [1]; Front page placement [3] |
| election-count | 4 | 4 | National total [2]; Constituency winner [plain]; Government formed [1]; Results published [3] |
| digestion | 10 | 10 | Mouth [5]; Tongue [9]; Oesophagus [6]; Protein breakdown [8]; Chyme [2]; Pancreas [7]; Liver [4]; Bile [plain]; Blood [1]; Faeces [3] |
| volcano | 2 | 2 | Conduit [1]; Ash and lava [plain] |
| bank-loan | 2 | 2 | Collateral [plain]; Collateral seized [1] |
| paper-recycling | 3 | 3 | Pulper tank [2]; Fibre pulp [plain]; New paper [1] |
| clinical-trial | 2 | 2 | Placebo [1]; Blinding [plain] |
| tides | 4 | 4 | High tide (near side) [1]; High tide (far side) [plain]; Spring tide [3]; Slowing of rotation [2] |
| fever | 2 | 2 | Macrophage [1]; Cytokine [plain] |
| earthquake | 3 | 3 | Mantle [plain]; Tectonic plates [2]; Plate boundary [1] |
| outline-kidneys | 11 | 11 | Blood [1]; Kidney [4]; Nephron [5]; Waste products [9]; Urine [8]; Ureter [6]; Bladder [plain]; Urethra [7]; Water balance [10]; Dilute urine [3]; Concentrated urine [2] |
| outline-courts | 8 | 8 | Police [3]; Suspect [7]; Evidence [1]; Prosecution [4]; Defence [plain]; Judge [2]; Sentence [6]; Release [5] |
| outline-bread | 2 | 2 | Dough [1]; Crisp crust [plain] |
| outline-blood-donation | 4 | 4 | Donated blood bag [2]; Body replaces fluid [plain]; Cold storage [1]; Several lives helped [3] |
| outline-tax | 3 | 3 | Wages [2]; Government [plain]; Public services [1] |
| outline-newsroom | 2 | 2 | Published story [plain]; Reliable news [1] |
| outline-ambulance | 4 | 4 | Call handler [1]; Ambulance [plain]; Paramedics [2]; Patient stable [3] |
| script-lungs | 5 | 5 | Windpipe [4]; Bronchi [1]; Oxygen [3]; Blood [plain]; Carbon dioxide [2] |
| script-voting | 6 | 6 | Voter register [5]; Polling station [2]; Ballot paper [1]; Sealed ballot box [4]; Returning officer [3]; Announced result [plain] |
| script-coffee-shop | 4 | 4 | Cashier [plain]; Order on cup [2]; Espresso shot [1]; Steamed milk [3] |
| script-broadcast | 4 | 4 | Presenter [1]; Studio cameras [2]; Home aerials [plain]; Televisions [3] |
| script-bees | 2 | 2 | Honey [1]; Colony [plain] |

### Repeats among different things, by stand-in picture

| stand-in picture | today | design | design + step marks (Q-V3) |
|---|---|---|---|
| concept_card | 90 | 0 | 0 |
| customer | 5 | 5 | 5 |
| decision | 2 | 2 | 2 |
| step | 23 | 23 | 0 |

## 3. Every changed pick under each swap floor, with my judgement

### F0 (18 changed)

| lesson | component | from | to | status | verdict | why |
|---|---|---|---|---|---|---|
| photosynthesis | Growth of new leaves and roots | plant_growth (Plant growth) | tree (Tree / growth) | needs-review → exact | **worse** | Revised after the meaning review: by hand Growth of new leaves and roots owns plant_growth by an exact name match; the move puts it on a weaker picture (a tree is not new leaves and roots) only because Leaves out-ranks it as keeper. |
| bill-to-law | Act of parliament | invoice (Invoice / billing) | loan (Loan / credit) | needs-review → exact | **worse** | A loan for an act of parliament. invoice was also wrong (traps-p3 tp02); loan is neither accepted nor prohibited, so the swap hides the trap before WS-A 4.3. |
| bill-to-law | Refusal to sign | invoice (Invoice / billing) | returns (Returns / reverse logistics) | needs-review → exact | **worse** | 'returns to parliament' read as reverse logistics. |
| heart | Valves | heart (Heart / circulation) | cancel (Stop / cancel) | needs-review → needs-review | **worse** | Valves 'stop blood flowing backwards' read as a cancel button; the heart picture was at least the right organ. |
| volcano | Gas bubbles form | gas_piston (Gas and piston / pressure) | offshore_rig (Offshore rig / gas) | exact → exact | **worse** | Gas bubbles in magma drawn as an offshore gas rig. |
| volcano | Quiet period | volcano (Volcano) | pendulum (Pendulum / oscillation) | exact → exact | **worse** | 'period' read as a pendulum's period; the volcano picture was true of a quiet volcano. |
| compost | Humus | scrap (Scrap / recycling) | hopper (Hopper / raw material feed) | needs-review → needs-review | **worse** | Both wrong; the swap hides traps-p3 tp06 (scrap) before WS-A 4.3 fixes it at the cause. |
| compost | Soil structure | fungus (Fungus) | atom (Atom) | needs-review → exact | **worse** | Soil structure drawn as an atom. |
| clinical-trial | Phase 2 trial | moon (Moon / phases) | distillation (Distillation / separation) | exact → exact | **worse** | 'phase' read as phase separation. The moon was a word-sense error too, but the pass must not add a new one. |
| podcast | Exported audio | audio_output (Spoken response) | scraper (Scraper / exporter) | needs-review → exact | **worse** | 'exported' read as a metrics exporter; the audio picture was true of the exported file. |
| podcast | Hosting service | audio_output (Spoken response) | upload (File upload) | needs-review → exact | **better** | Marginal: a hosting service that stores uploaded audio, drawn as an upload; the spoken-audio picture was wrong. |
| fever | Fever | thermometer (Thermometer / temperature) | finding (Finding / result) | needs-review → exact | **worse** | The thermometer was the right picture for Fever; it moves only because Hypothalamus keeps it on a tie. |
| fever | Set point lowered | venn (Venn / sets) | titration (Titration) | exact → exact | **worse** | Both wrong; the swap hides traps-p3 tp13 (venn) before WS-A 4.4. |
| outline-bread | Carbon dioxide | hopper (Hopper / raw material feed) | gas_supply (Process gas supply) | needs-review → needs-review | **same** | Both loose: a hopper was wrong, a gas cylinder at least shows a gas. WS-A 4.11 plans molecule for Carbon dioxide. |
| outline-bread | Rising | gas_piston (Gas and piston / pressure) | offshore_rig (Offshore rig / gas) | needs-review → needs-review | **worse** | Rising dough drawn as an offshore gas rig. |
| outline-rain | Water vapour | water_cycle (Water cycle) | well (Well / water supply) | needs-review → exact | **worse** | Water vapour drawn as a well. |
| outline-food-chain | Herons | fish (Fish) | bird (Bird) | needs-review → exact | **better** | Herons are birds; fish came only from 'hunt fish' in the description. |
| script-river | Sea | river (River) | tide (Tide / shore) | exact → exact | **better** | The sea drawn as tide and shore instead of a river; river came only from the description. |

### F1 (7 changed)

| lesson | component | from | to | status | verdict | why |
|---|---|---|---|---|---|---|
| bill-to-law | Act of parliament | invoice (Invoice / billing) | loan (Loan / credit) | needs-review → exact | **worse** | A loan for an act of parliament. invoice was also wrong (traps-p3 tp02); loan is neither accepted nor prohibited, so the swap hides the trap before WS-A 4.3. |
| compost | Humus | scrap (Scrap / recycling) | hopper (Hopper / raw material feed) | needs-review → needs-review | **worse** | Both wrong; the swap hides traps-p3 tp06 (scrap) before WS-A 4.3 fixes it at the cause. |
| clinical-trial | Phase 3 trial | test_tubes (Test tubes / samples) | distillation (Distillation / separation) | needs-review → exact | **worse** | 'phase' read as phase separation; test tubes were right, and by hand Phase 3 trial is the same kind of thing as Clinical trials. |
| podcast | Hosting service | audio_output (Spoken response) | upload (File upload) | needs-review → exact | **better** | Marginal: a hosting service that stores uploaded audio, drawn as an upload; the spoken-audio picture was wrong. |
| outline-bread | Carbon dioxide | hopper (Hopper / raw material feed) | gas_supply (Process gas supply) | needs-review → needs-review | **same** | Both loose: a hopper was wrong, a gas cylinder at least shows a gas. WS-A 4.11 plans molecule for Carbon dioxide. |
| outline-food-chain | Herons | fish (Fish) | bird (Bird) | needs-review → exact | **better** | Herons are birds; fish came only from 'hunt fish' in the description. |
| script-river | Sea | river (River) | tide (Tide / shore) | exact → exact | **better** | The sea drawn as tide and shore instead of a river; river came only from the description. |

### F2 (1 changed)

| lesson | component | from | to | status | verdict | why |
|---|---|---|---|---|---|---|
| photosynthesis | Growth of new leaves and roots | plant_growth (Plant growth) | tree (Tree / growth) | needs-review → exact | **worse** | Revised after the meaning review: by hand Growth of new leaves and roots owns plant_growth by an exact name match; the move puts it on a weaker picture (a tree is not new leaves and roots) only because Leaves out-ranks it as keeper. |

### F3 (0 changed)

No pick changed.

### F4 (2 changed)

| lesson | component | from | to | status | verdict | why |
|---|---|---|---|---|---|---|
| bill-to-law | Act of parliament | invoice (Invoice / billing) | loan (Loan / credit) | needs-review → exact | **worse** | A loan for an act of parliament. invoice was also wrong (traps-p3 tp02); loan is neither accepted nor prohibited, so the swap hides the trap before WS-A 4.3. |
| script-river | Sea | river (River) | tide (Tide / shore) | exact → exact | **better** | The sea drawn as tide and shore instead of a river; river came only from the description. |

### F5 (3 changed)

| lesson | component | from | to | status | verdict | why |
|---|---|---|---|---|---|---|
| bill-to-law | Act of parliament | invoice (Invoice / billing) | loan (Loan / credit) | needs-review → exact | **worse** | A loan for an act of parliament. invoice was also wrong (traps-p3 tp02); loan is neither accepted nor prohibited, so the swap hides the trap before WS-A 4.3. |
| volcano | Quiet period | volcano (Volcano) | pendulum (Pendulum / oscillation) | exact → exact | **worse** | 'period' read as a pendulum's period; the volcano picture was true of a quiet volcano. |
| script-river | Sea | river (River) | tide (Tide / shore) | exact → exact | **better** | The sea drawn as tide and shore instead of a river; river came only from the description. |

### F6 (2 changed)

| lesson | component | from | to | status | verdict | why |
|---|---|---|---|---|---|---|
| outline-food-chain | Herons | fish (Fish) | bird (Bird) | needs-review → exact | **better** | Herons are birds; fish came only from 'hunt fish' in the description. |
| script-river | Sea | river (River) | tide (Tide / shore) | exact → exact | **better** | The sea drawn as tide and shore instead of a river; river came only from the description. |

## 4. The owner option: shared real pictures drawn as marked cards

### demote-review: 21 components, better 11, same 3, worse 7; every one lowers a status

### demote-all: 66 components, better 24, same 22, worse 20; every one lowers a status

| lesson | component | shared picture | status | verdict | why |
|---|---|---|---|---|---|
| water-cycle | Runoff | river (River) | exact → generic | **same** | River for runoff is related context. |
| photosynthesis | Stem | well (Well / water supply) | needs-review → generic | **better** | A well for a stem misleads. |
| photosynthesis | Chlorophyll | sun (Sun / sunlight) | exact → generic | **better** | The sun for chlorophyll misleads. |
| photosynthesis | Glucose | plant_growth (Plant growth) | needs-review → generic | **better** | Plant growth for glucose misleads. |
| photosynthesis | Growth of new leaves and roots | plant_growth (Plant growth) | needs-review → generic | **worse** | By hand Growth owns plant_growth; it is demoted only because Leaves out-ranks it as keeper. |
| bill-to-law | Joint committee | meeting (Meeting / sync) | exact → generic | **worse** | By hand the same kind of thing as Committee study; the label test splits them. |
| bill-to-law | Act of parliament | invoice (Invoice / billing) | needs-review → generic | **better** | invoice is a word-sense error (traps-p3 tp02). |
| bill-to-law | Refusal to sign | invoice (Invoice / billing) | needs-review → generic | **better** | invoice is a word-sense error (traps-p3 tp03). |
| restaurant-order | Assembled plate | customer (Customer / user) | exact → generic | **better** | The customer figure for an assembled plate misleads. |
| heart | Valves | heart (Heart / circulation) | needs-review → generic | **same** | The heart picture is the right organ for its valves. |
| volcano | Magma | strata (Strata / geology) | exact → generic | **better** | Rock strata for magma misleads. |
| volcano | Magma chamber | volcano (Volcano) | exact → generic | **same** | The volcano is fair context for its chamber. |
| volcano | Dissolved gases | gas_piston (Gas and piston / pressure) | exact → generic | **same** | A gas and pressure picture is loosely related. |
| volcano | Gas bubbles form | gas_piston (Gas and piston / pressure) | exact → generic | **same** | A gas and pressure picture is loosely related. |
| volcano | Explosive eruption | volcano (Volcano) | exact → generic | **worse** | An erupting volcano is the volcano in another state; the picture is true of it. |
| volcano | Quiet period | volcano (Volcano) | exact → generic | **worse** | A quiet volcano is the volcano in another state; the picture is true of it. |
| compost | Worms and detritivores | scrap (Scrap / recycling) | needs-review → generic | **better** | scrap is a word-match error (traps-p3 tp05). |
| compost | Humus | scrap (Scrap / recycling) | needs-review → generic | **better** | scrap is a word-match error (traps-p3 tp06). |
| compost | Soil structure | fungus (Fungus) | needs-review → generic | **better** | A fungus for soil structure misleads. |
| bank-loan | Loan application form | debt (Debt / liability) | exact → generic | **same** | A debt picture for a loan application form is loosely related. |
| bank-loan | Credit history | loan (Loan / credit) | exact → generic | **same** | A loan picture for credit history is related context. |
| bank-loan | Credit score | loan (Loan / credit) | exact → generic | **same** | A loan picture for a credit score is related context. |
| bank-loan | Repayment with interest | loan (Loan / credit) | exact → generic | **worse** | Repaying the loan is the loan in another state; the picture is true of it. |
| paper-recycling | Hot drum drying | bending (Bending / press brake) | exact → generic | **better** | A press brake for drum drying misleads (word sense). |
| paper-recycling | Fibres used up | paper (Paper / manuscript) | exact → generic | **same** | Paper for worn fibres is related context. |
| clinical-trial | Phase 2 trial | moon (Moon / phases) | exact → generic | **better** | The moon is a word-sense error for a trial phase ('phase' matched Moon / phases); a marked blank card is more honest. |
| clinical-trial | Phase 3 trial | test_tubes (Test tubes / samples) | needs-review → generic | **worse** | By hand the same kind of thing as Clinical trials; test tubes are true of it. |
| podcast | Script or outline | gantt (Timeline / plan) | needs-review → generic | **worse** | By hand Script or outline owns the plan picture; Host out-ranks it as keeper on a tie. |
| podcast | Exported audio | audio_output (Spoken response) | needs-review → generic | **worse** | The exported audio is the recording in another state; the picture is true of it. |
| podcast | Hosting service | audio_output (Spoken response) | needs-review → generic | **better** | Spoken audio for a hosting service misleads. |
| web-page | Domain name system | client (Frontend) | exact → generic | **better** | A browser picture for DNS misleads. |
| web-page | Style sheet | client (Frontend) | exact → generic | **better** | A browser picture for a style sheet misleads. |
| web-page | Finished page on screen | client (Frontend) | exact → generic | **worse** | The finished page on screen is what the frontend picture shows. |
| fever | Fever | thermometer (Thermometer / temperature) | needs-review → generic | **worse** | The thermometer is the right picture for Fever; Hypothalamus out-ranks it as keeper on a tie. |
| fever | Set point lowered | venn (Venn / sets) | exact → generic | **better** | venn is a word-sense error (traps-p3 tp13). |
| earthquake | Sudden slip | gas_piston (Gas and piston / pressure) | exact → generic | **better** | A gas piston for a fault slip misleads. |
| earthquake | Epicentre | lens (Lens / focus) | exact → generic | **better** | A lens for an epicentre misleads (word sense). |
| outline-bread | Carbon dioxide | hopper (Hopper / raw material feed) | needs-review → generic | **better** | A hopper for carbon dioxide misleads. |
| outline-bread | Rising | gas_piston (Gas and piston / pressure) | needs-review → generic | **same** | Gas pressure is how dough rises; loosely related. |
| outline-rain | Water vapour | water_cycle (Water cycle) | needs-review → generic | **same** | The water cycle is related context for water vapour. |
| outline-rain | Droplets growing | cloud (Cloud) | needs-review → generic | **worse** | Droplets grow inside a cloud; the cloud picture is fair. |
| outline-food-chain | Herons | fish (Fish) | needs-review → generic | **better** | A fish for herons misleads. |
| outline-tax | Employer | revenue (Revenue / income) | needs-review → generic | **better** | A revenue picture for the employer misleads. |
| outline-tax | Take-home pay | tax (Tax) | exact → generic | **same** | A tax picture for take-home pay is related context. |
| outline-newsroom | Local newsroom | team (Team) | exact → generic | **worse** | By hand Local newsroom owns the team picture; Layout staff out-ranks it as keeper. |
| outline-newsroom | Reporters | team (Team) | exact → generic | **worse** | Reporters are a team; the picture is true of them. |
| outline-newsroom | Publish correction | retry (Retry / correction) | exact → generic | **worse** | By hand Publish correction owns the correction picture; the keeper tie goes the other way. |
| outline-seed | Germination | seeds (Seeds / dispersal) | exact → generic | **same** | Seeds for germination are related context. |
| outline-seed | Root | seeds (Seeds / dispersal) | exact → generic | **same** | Seeds for the root are related context. |
| outline-seed | Shoot | seeds (Seeds / dispersal) | exact → generic | **same** | Seeds for the shoot are related context. |
| script-coffee-shop | Barista | grinding (Grinding / polishing) | exact → generic | **better** | A metal grinding wheel for the barista misleads (word sense). |
| script-coffee-shop | Collect coffee | customer (Customer / user) | exact → generic | **same** | The customer figure for 'Collect coffee' is related: the customer collects it. |
| script-moon-phases | Lit half | moon (Moon / phases) | needs-review → generic | **worse** | The lit half is part of the Moon; the picture is true of it. |
| script-moon-phases | Observers on Earth | moon (Moon / phases) | exact → generic | **better** | The Moon for observers on Earth misleads. |
| script-moon-phases | New moon | moon (Moon / phases) | exact → generic | **worse** | A new moon is the Moon in another phase; the picture is true of it. |
| script-moon-phases | Full moon | moon (Moon / phases) | exact → generic | **worse** | A full moon is the Moon in another phase; the picture is true of it. |
| script-recycling-plastic | Plastic bottles | scrap (Scrap / recycling) | exact → generic | **same** | Scrap and recycling for plastic bottles in a recycling lesson is related. |
| script-recycling-plastic | New bottles | scrap (Scrap / recycling) | exact → generic | **same** | As Plastic bottles; the two stay together. |
| script-hospital-triage | Sent home | decision (Decision) | exact → generic | **same** | A decision signpost for an outcome of the decision is related. |
| script-river | Meanders | river (River) | exact → generic | **worse** | Meanders are part of the river; the picture is true of them. |
| script-river | Delta | river (River) | exact → generic | **worse** | A delta is the river's mouth; the river picture is fair. |
| script-river | Sea | river (River) | exact → generic | **better** | A river for the sea misleads. |
| script-bees | Nectar | flower (Flower / bloom) | exact → generic | **same** | A flower for nectar is related context. |
| script-bees | Pollen | flower (Flower / bloom) | exact → generic | **same** | A flower for pollen is related context. |
| script-bees | Next flower | flower (Flower / bloom) | exact → generic | **worse** | The flower picture is true of the next flower; a blank card loses it. |
| script-library | Reshelve book | returns (Returns / reverse logistics) | exact → generic | **same** | Returns for reshelving is related. |

## 5. Keepers against the census's hand owners

In 33 real-picture groups with a hand owner, the claim order keeps the picture on that owner in 28. The others:

- photosynthesis plant_growth: kept by Leaves, owner by hand Growth of new leaves and roots
- podcast gantt: kept by Host, owner by hand Script or outline
- fever thermometer: kept by Hypothalamus, owner by hand Fever
- outline-newsroom team: kept by Layout staff, owner by hand Local newsroom
- outline-newsroom retry: kept by Correction request, owner by hand Publish correction

## 6. Borrowed pictures (diagnostic)

28 components draw a picture that only their description supports and that a neighbour's label names. With that picture set aside the resolver draws:

| lesson | component | shares | description | resolver without it | F6 |
|---|---|---|---|---|---|
| water-cycle | Runoff | river with Rivers | Water flowing over the land surface into rivers and oceans. | step (generic) | kept |
| photosynthesis | Chlorophyll | sun with Sunlight | Green pigment in the leaves that absorbs sunlight energy. | concept_card (generic) | kept |
| restaurant-order | Assembled plate | customer with Customer | The dish with all parts gathered together for the customer. | concept_card (generic) | kept |
| heart | Valves | heart with Heart | Stop blood flowing backwards between the heart chambers. | cancel (needs-review) | kept |
| volcano | Magma chamber | volcano with Volcano cone | A large pool where magma collects below the volcano. | concept_card (generic) | kept |
| volcano | Dissolved gases | gas_piston with Pressure build-up | Water vapour and carbon dioxide held in the magma under pressure. | concept_card (generic) | kept |
| volcano | Quiet period | volcano with Volcano cone | Pressure drops after eruption, and the volcano rests until more magma rises. | pendulum (exact) | kept |
| bank-loan | Repayment with interest | loan with Loan paid out | The borrower repays the loan with interest over time. | concept_card (generic) | kept |
| paper-recycling | Fibres used up | paper with Collect used paper | The author argues paper recycled many times becomes too weak as its fibres are used up. | concept_card (generic) | kept |
| earthquake | Sudden slip | gas_piston with Built-up pressure | The rock suddenly slips and breaks when pressure becomes too great. | step (generic) | kept |
| earthquake | Epicentre | lens with Focus | The surface point directly above the focus. | concept_card (generic) | kept |
| outline-rain | Droplets growing | cloud with Clouds | Droplets in a cloud grow as more vapour condenses onto them. | step (generic) | kept |
| outline-food-chain | Herons | fish with Fish | Wading birds that hunt fish in shallow water. | bird (exact) | moved |
| outline-tax | Employer | revenue with Income tax | The business that pays workers and withholds their income tax. | customer (generic) | kept |
| outline-tax | Take-home pay | tax with Worker tax records | The part of wages workers keep after tax is taken out. | concept_card (generic) | kept |
| outline-seed | Germination | seeds with Seed | Water wakes the tiny plant inside the seed. | step (generic) | kept |
| outline-seed | Root | seeds with Seed | Grows down from the seed into the soil. | concept_card (generic) | kept |
| outline-seed | Shoot | seeds with Seed | Grows up from the seed towards the light. | concept_card (generic) | kept |
| script-coffee-shop | Collect coffee | customer with Customer | The customer collects the coffee from the counter. | step (generic) | kept |
| script-moon-phases | Lit half | moon with Moon | The half of the Moon facing the Sun is illuminated. | concept_card (generic) | kept |
| script-moon-phases | Observers on Earth | moon with Moon | People on Earth see different amounts of the Moon's lit half. | customer (generic) | kept |
| script-recycling-plastic | Plastic bottles | scrap with Recycling bin | Used plastic bottles are the material entering the recycling loop. | concept_card (generic) | kept |
| script-recycling-plastic | New bottles | scrap with Recycling bin | Bottles made from recycled plastic pellets. | concept_card (generic) | kept |
| script-river | Delta | river with River | Near the sea the river drops sediment and forms a delta. | concept_card (generic) | kept |
| script-river | Sea | river with River | The river water flows out into the sea. | tide (exact) | moved |
| script-bees | Nectar | flower with Flower | Sugary liquid the bee collects from the flower. | concept_card (generic) | kept |
| script-bees | Pollen | flower with Flower | Pollen from the flower sticks to the bee's hairs. | concept_card (generic) | kept |
| script-library | Reshelve book | returns with Return book | The librarian puts the returned book back on the shelf. | step (generic) | kept |

## 7. Volcano, restaurant-order and election-count in full

### volcano

| component | today | design | role in its picture | naive swap (F0) | demote-all |
|---|---|---|---|---|---|
| Magma | strata (exact) | strata (exact) | shared | — | concept_card + mark 5 (generic) |
| Magma chamber | volcano (exact) | volcano (exact) | shared | — | concept_card + mark 6 (generic) |
| Magma rises | step (generic) | step (generic) | alone | — | — |
| Dissolved gases | gas_piston (exact) | gas_piston (exact) | shared | — | concept_card + mark 2 (generic) |
| Gas bubbles form | gas_piston (exact) | gas_piston (exact) | shared | offshore_rig (exact) | concept_card + mark 4 (generic) |
| Conduit | concept_card (generic) | concept_card + mark 1 (generic) | stand-in | — | — |
| Pressure build-up | gas_piston (exact) | gas_piston (exact) | keeps | — | — |
| Vent | decision (generic) | decision (generic) | alone | — | — |
| Explosive eruption | volcano (exact) | volcano (exact) | shared | — | concept_card + mark 3 (generic) |
| Ash and lava | concept_card (generic) | concept_card (generic) | stand-in | — | — |
| Rock layers | strata (exact) | strata (exact) | keeps | — | — |
| Volcano cone | volcano (exact) | volcano (exact) | keeps | — | — |
| Quiet period | volcano (exact) | volcano (exact) | shared | pendulum (exact) | concept_card + mark 7 (generic) |

### restaurant-order

| component | today | design | role in its picture | naive swap (F0) | demote-all |
|---|---|---|---|---|---|
| Customer | customer (exact) | customer (exact) | keeps | — | — |
| Server | concept_card (generic) | concept_card + mark 2 (generic) | stand-in | — | — |
| Order ticket | concept_card (generic) | concept_card + mark 1 (generic) | stand-in | — | — |
| Expediter | concept_card (generic) | concept_card (generic) | stand-in | — | — |
| Grill cook | customer (generic) | customer (generic) | stand-in | — | — |
| Assembled plate | customer (exact) | customer (exact) | shared | — | concept_card (generic) |
| Clean and restock | step (generic) | step (generic) | alone | — | — |

### election-count

| component | today | design | role in its picture | naive swap (F0) | demote-all |
|---|---|---|---|---|---|
| Voter marks ballot | step (generic) | step (generic) | stand-in | — | — |
| Polling station closes | decision (generic) | decision (generic) | stand-in | — | — |
| Sealed boxes carried | step (generic) | step (generic) | stand-in | — | — |
| Sort papers by candidate | step (generic) | step (generic) | stand-in | — | — |
| Count and record totals | step (generic) | step (generic) | stand-in | — | — |
| Party observers | deal (needs-review) | deal (needs-review) | alone | — | — |
| Spoiled papers set aside | decision (generic) | decision (generic) | stand-in | — | — |
| Results forms sent | step (generic) | step (generic) | stand-in | — | — |
| National total | concept_card (generic) | concept_card + mark 2 (generic) | stand-in | — | — |
| Constituency winner | concept_card (generic) | concept_card (generic) | stand-in | — | — |
| Government formed | concept_card (generic) | concept_card + mark 1 (generic) | stand-in | — | — |
| Results published | concept_card (generic) | concept_card + mark 3 (generic) | stand-in | — | — |

## 8. Order independence

- Component order shuffled 20 times per diagram (seeded), in the design, F0, F6 and demote-all modes on the 41 lessons, and F0 and F6 on the 70 architecture diagrams: 6080 runs, 0 different results.
- Concept lines of each stored answer shuffled 20 times and the lesson drawn again from the start (generateCompact, then the pass): 820 runs, 0 different results.

## 9. traps-p3 (15 dev cases), profile 2

| mode | prohibited, cases as 5 diagrams | prohibited, in their lessons (14 of 15 are lesson components) | cases whose pick changes |
|---|---|---|---|
| today | 15 | 14 | none |
| design | 15 | 14 | none |
| F0 | 11 | 10 | tp02, tp03, tp06, tp13 |
| F1 | 13 | 12 | tp02, tp06 |
| F2 | 15 | 14 | none |
| F3 | 15 | 14 | none |
| F4 | 14 | 13 | tp02 |
| F5 | 14 | 13 | tp02 |
| F6 | 15 | 14 | none |
| demote-review | 11 | 10 | tp02, tp03, tp05, tp06 |
| demote-all | 10 | 9 | tp02, tp03, tp05, tp06, tp13 |
| design+step | 15 | 14 | none |

Today all 15 are prohibited: they are the open cases WS-A 4.3 and 4.4 close at the cause (TRAPS_P3_OPEN, wt-p3-A-resolver scripts/check-resolver.ts:306). A pass that changes them hides a trap; the design changes none.

| case | label | today (as diagrams) | design | F0 | F6 | demote-all |
|---|---|---|---|---|---|---|
| tp01 | Bill | invoice (prohibited) | invoice (prohibited) | invoice (prohibited) | invoice (prohibited) | invoice (prohibited) |
| tp02 | Act of parliament | invoice (prohibited) | invoice (prohibited) | loan (neither) | invoice (prohibited) | concept_card (accepted) |
| tp03 | Refusal to sign | invoice (prohibited) | invoice (prohibited) | returns (neither) | invoice (prohibited) | concept_card [1] (accepted) |
| tp04 | Bacteria | scrap (prohibited) | scrap (prohibited) | scrap (prohibited) | scrap (prohibited) | scrap (prohibited) |
| tp05 | Worms and detritivores | scrap (prohibited) | scrap (prohibited) | scrap (prohibited) | scrap (prohibited) | concept_card [1] (accepted) |
| tp06 | Humus | scrap (prohibited) | scrap (prohibited) | hopper (neither) | scrap (prohibited) | concept_card (accepted) |
| tp07 | Food and garden waste | landfill (prohibited) | landfill (prohibited) | landfill (prohibited) | landfill (prohibited) | landfill (prohibited) |
| tp08 | Cooling | quench (prohibited) | quench (prohibited) | quench (prohibited) | quench (prohibited) | quench (prohibited) |
| tp09 | Library catalogue | library (prohibited) | library (prohibited) | library (prohibited) | library (prohibited) | library (prohibited) |
| tp10 | Skin vasoconstriction | reactor (prohibited) | reactor (prohibited) | reactor (prohibited) | reactor (prohibited) | reactor (prohibited) |
| tp11 | Infection cleared | deforestation (prohibited) | deforestation (prohibited) | deforestation (prohibited) | deforestation (prohibited) | deforestation (prohibited) |
| tp12 | Raised set point | venn (prohibited) | venn (prohibited) | venn (prohibited) | venn (prohibited) | venn (prohibited) |
| tp13 | Set point lowered | venn (prohibited) | venn (prohibited) | titration (neither) | venn (prohibited) | concept_card (accepted) |
| tp14 | Plants | forklift (prohibited) | forklift (prohibited) | forklift (prohibited) | forklift (prohibited) | forklift (prohibited) |
| tp15 | Push channel | campaign (prohibited) | campaign (prohibited) | campaign (prohibited) | campaign (prohibited) | campaign (prohibited) |

## 10. Architectures, profile 1

What a new compact generation would draw from the same nodes (label, description, kind), as in the census. Saved diagrams and the shipped examples are never redrawn.

### Software diagrams

| mode | diagrams | components | repeats | picks changed | better / same / worse |
|---|---|---|---|---|---|
| today | 55 | 367 | 95 | 0 | 0 / 0 / 0 |
| F0 | 55 | 367 | 95 → 69 | 26 | 5 / 1 / 20 |
| F1 | 55 | 367 | 95 → 86 | 9 | 2 / 1 / 6 |
| F2 | 55 | 367 | 95 → 92 | 3 | 0 / 0 / 3 |
| F3 | 55 | 367 | 95 | 0 | 0 / 0 / 0 |
| F4 | 55 | 367 | 95 → 94 | 1 | 0 / 0 / 1 |
| F5 | 55 | 367 | 95 → 88 | 7 | 2 / 0 / 5 |
| F6 | 55 | 367 | 95 → 94 | 1 | 0 / 0 / 1 |

Repeats today by the census's hand category: forced 44, same 34, kind 17.

### Non-software fixtures

| mode | diagrams | components | repeats | picks changed | better / same / worse |
|---|---|---|---|---|---|
| today | 15 | 131 | 15 | 0 | 0 / 0 / 0 |
| F0 | 15 | 131 | 15 → 14 | 1 | 0 / 0 / 1 |
| F1 | 15 | 131 | 15 | 0 | 0 / 0 / 0 |
| F2 | 15 | 131 | 15 | 0 | 0 / 0 / 0 |
| F3 | 15 | 131 | 15 | 0 | 0 / 0 / 0 |
| F4 | 15 | 131 | 15 | 0 | 0 / 0 / 0 |
| F5 | 15 | 131 | 15 → 14 | 1 | 0 / 0 / 1 |
| F6 | 15 | 131 | 15 | 0 | 0 / 0 / 0 |

Repeats today by the census's hand category: forced 2, state 1, same 2, stand-in 10.

### Every pick F0 changes (the other floors change a subset)

| diagram | component | from | to | status | verdict | why | also under |
|---|---|---|---|---|---|---|---|
| deno | Resolution crates | cli (Command line) | editor (Edit / compose) | needs-review → exact | **worse** | Rust resolution crates drawn as a text editor; the command line was wrong too. | — |
| deno | V8 + Tokio | runtime (Runtime / engine) | query (Query engine) | exact → exact | **worse** | V8 + Tokio is a runtime; runtime was right (same kind as the other runtime). | F1 F6 |
| dify-ai | Model Integration | model (Model inference) | schema (Data model) | needs-review → needs-review | **worse** | 'model' read as a data model. | — |
| dify-execution-flow | output.log | audio_output (Spoken response) | emissions (Emissions) | exact → exact | **worse** | output.log drawn as emissions; spoken response was wrong too. | — |
| dify-frontend | Dify UI popover API | client (Frontend) | gateway (API gateway) | exact → exact | **worse** | A UI popover's API module drawn as an API gateway. | F1 F4 F5 |
| dify-ux-flow | Tab list | start (Start / trigger) | citation (Source citation) | exact → exact | **worse** | A tab list drawn as a source citation. | F5 |
| prometheus-detailed | Reload handler | client (Frontend) | refresh (Refresh) | exact → exact | **better** | A reload handler drawn as refresh instead of a frontend. | F5 |
| prometheus | Reload handler | client (Frontend) | refresh (Refresh) | exact → exact | **better** | A reload handler drawn as refresh instead of a frontend. | F5 |
| tauri-detailed | tauri-runtime-wry | runtime (Runtime / engine) | container (Container) | exact → exact | **worse** | wry is a runtime; runtime was right. | F1 |
| tauri-detailed | tauri-macros | compiler (Compiler / codegen) | zoom_scale (Zoom / scale) | exact → exact | **worse** | Macros drawn as zoom. | F5 |
| tauri-detailed | Tauri Bundler | library (Library / SDK) | pipeline (Build / delivery) | needs-review → exact | **better** | Tauri Bundler is a build step, not a library (census hand note). | F1 |
| tauri | tauri-runtime-wry | runtime (Runtime / engine) | container (Container) | exact → exact | **worse** | wry is a runtime; runtime was right. | F1 |
| tauri | tauri-macros | compiler (Compiler / codegen) | zoom_scale (Zoom / scale) | exact → exact | **worse** | Macros drawn as zoom. | F5 |
| tauri | Tauri Bundler | library (Library / SDK) | pipeline (Build / delivery) | needs-review → exact | **better** | Tauri Bundler is a build step, not a library. | F1 |
| sync/dify-pdf-basepath | Skill PDF preview | preview (Detail preview) | procedural (Procedural memory / skill) | needs-review → needs-review | **worse** | 'skill' read as procedural memory; it is a PDF preview. | — |
| sync/tauri-background-color-payload | Native window color command | cli (Command line) | context (Context window) | needs-review → exact | **worse** | 'window' read as a context window. | — |
| sync/tauri-channel-closed-webview | Channel sender | queue (Message queue) | audio_output (Spoken response) | exact → exact | **worse** | A channel sender drawn as spoken audio; the queue was right. | — |
| import/apigateway-v2-complete-http.main.tf | Step Function | function (Function) | graph_curve (Graph / function) | needs-review → exact | **worse** | A Step Function drawn as a maths function graph. | — |
| import/dify.compose.yaml | Api | gateway (API gateway) | external (External system) | exact → exact | **worse** | Dify's own API server drawn as an outside system; the gateway was wrong too. | F1 |
| import/dify.compose.yaml | Db Postgres | database (Database) | vector_store (Vector store) | exact → exact | **worse** | Postgres drawn as a vector store; by hand it shares database with MySQL as the same kind. | F2 |
| import/microservices-demo.k8s.yaml | Frontend External | client (Frontend) | external (External system) | exact → exact | **worse** | The frontend's own external service drawn as an outside system; by hand it shares client with the frontend. | F1 |
| import/n8n-starter.compose.yml | Ollama Pull Llama Gpu Amd | model (Model inference) | accelerator (Accelerator / GPU) | exact → exact | **worse** | A model-pull job drawn as a GPU. | F5 |
| import/n8n-starter.workflow.json | Basic LLM Chain | model (Model inference) | reasoning (Reasoning chain) | exact → exact | **better** | An LLM chain step drawn as a reasoning chain instead of a second model. | — |
| import/rds-complete-postgres.main.tf | DB Default | database (Database) | vector_store (Vector store) | needs-review → exact | **worse** | An RDS database drawn as a vector store; by hand the three databases are the same kind. | F2 |
| import/supabase.compose.yml | Db Config volume | database (Database) | vector_store (Vector store) | needs-review → exact | **worse** | A config volume drawn as a vector store; storage would fit. | F2 |
| import/swagger-petstore.openapi.yaml | Swagger Petstore - OpenAPI 3.0 API | gateway (API gateway) | external (External system) | exact → exact | **same** | The petstore API as gateway or as an outside system: both fair from a client's view. | F1 |
| v3-04-sustainability-inventory | Purchased-energy calc | emissions (Emissions) | burner (Burner / heat) | needs-review → needs-review | **worse** | A purchased-energy calculation drawn as a burner. | F5 |

## 11. check-claude scenes, through generateCompact and the design

- kitchen (check-claude.ts:590-599), profile 2: today [customer, concept_card, customer, decision, customer, reach, customer]; design [customer, concept_card, customer, decision, customer, reach, customer]; pictures changed: none; marks stored: display: 0.
- kitchen (check-claude.ts:590-599), profile 1: today [external, dashboard, expense, decision, external, reach, invoice]; design [external, dashboard, expense, decision, external, reach, invoice]; pictures changed: none; marks stored: none.
- web page (check-claude.ts:629-633), profile 2: today [client, discovery, client, scraper, download, click]; design [client, discovery, client, scraper, download, click]; pictures changed: none; marks stored: none.
- web page (check-claude.ts:629-633), profile 1: today [client, discovery, client, scraper, download, click]; design [client, discovery, client, scraper, download, click]; pictures changed: none; marks stored: none.
- podcast (check-claude.ts:617-620), profile 2: today [customer, concept_card, step, concept_card, plugin, storage, hopper, bending]; design [customer, concept_card#1, step, concept_card, plugin, storage, hopper, bending]; pictures changed: none; marks stored: mic: 1, mp3: 0.
- podcast (check-claude.ts:617-620), profile 1: today [external, voice, audio_output, download, plugin, storage, hopper, bending]; design [external, voice, audio_output, download, plugin, storage, hopper, bending]; pictures changed: none; marks stored: none.
- plain podcast (check-claude.ts:621-622), profile 2: today [customer, concept_card, laser_cut, concept_card, upload, storage, concept_card, bending]; design [customer, concept_card#1, laser_cut, concept_card, upload, storage, concept_card#2, bending]; pictures changed: none; marks stored: mic: 1, mp3: 0, dirs: 2.
- plain podcast (check-claude.ts:621-622), profile 1: today [plugin, voice, audio_output, download, upload, storage, external, bending]; design [plugin, voice, audio_output, download, upload, storage, external, bending]; pictures changed: none; marks stored: none.

## 12. Bytes of the shipped module

- `ship/icon-variety.ts` (what P3 ships): 645 B minified, 450 B gzip.
- The Worker entry (`standInMarks` alone, which pulls in the same-thing key): 617 B minified, 429 B gzip.
- `ship/shares-with.ts` (measured, not shipped: imported by icon-report.tsx it would put a lib/ir copy in the SSR studio chunk, so V9 lists every other component with the same picture and mark inline instead): 441 B minified, 315 B gzip.
- The full prototype pass with the swap and demotion code, for comparison: 2717 B minified, 1293 B gzip.
Standalone esbuild --bundle --minify --format=esm (wt-p3's esbuild), gzip -9 (Node zlib, no header); inside a chunk gzip shares context, so these are upper bounds.

## 13. Planted controls (G3) and locked components (G8)

Label sets drawn as stand-in cards in one diagram, straight through the shipped module. Every `different` label must get its own mark; every `same` group one mark. The last column says how many labels the old T1b key would have put on a shared mark.

| set | marks | different things sharing a mark | same thing split | old T1b would merge |
|---|---|---|---|---|
| blood groups | Blood group A [0]; Blood group B [2]; Blood group O [3]; Blood group AB [1] | none | none | 1 |
| trial arms | Group A [1]; Group B [2]; Control group [0] | none | none | 1 |
| vitamins | Vitamin A [0]; Vitamin C [1]; Vitamin D [2]; Vitamin K [3] | none | none | 2 |
| diabetes | Type 1 diabetes [0]; Type 2 diabetes [1]; Type 2 Diabetes [1] | none | none | 1 |
| readings | First reading [0]; Second reading [1]; Third reading [2] | none | none | 2 |
| houses | Upper house [1]; Lower house [0] | none | none | 1 |
| sleep stages | Stage 1 sleep [1]; Stage 2 sleep [2]; Stage 3 sleep [3]; REM sleep [0] | none | none | 2 |
| ear | Outer ear [2]; Middle ear [1]; Inner ear [0] | none | none | 1 |
| heart (hand-same in the census, different in the flow) | Right atrium [2]; Left atrium [0]; Right ventricle [3]; Left ventricle [1] | none | none | 2 |
| tides (hand-same in the census, different in the flow) | High tide (near side) [1]; High tide (far side) [0] | none | none | 1 |
| directions | Blood to the lungs [2]; Blood from the lungs [0]; Blood to the body [1] | none | none | 1 |
| owners | Your account [2]; Their account [1]; Bank account [0] | none | none | 1 |
| joiners | Salt and water [0]; Salt or water [1] | none | none | 1 |
| phases | Moon [1]; New moon [2]; Full moon [0]; Phase 1 trial [3]; Phase 2 trial [4] | none | none | 1 |
| drafts | Draft [0]; Final draft [1]; Previous draft [2] | none | none | 1 |
| plurals and articles | Seed [1]; Root [0]; Shoot [2]; Seeds [1]; The seed [1]; The roots [0] | none | none | 0 |

The meaning review's synthetic lessons, drawn end to end through generateCompact at profile 2, then the shipped module:

- earth-layers: Crust: concept_card (generic) mark 0; Upper mantle: concept_card (generic) mark 3; Lower mantle: concept_card (generic) mark 1; Outer core: concept_card (generic) mark 2; Inner core: gas_piston (exact)
- vitamins: Balanced diet: concept_card (generic) mark 0; Vitamin A: concept_card (generic) mark 2; Vitamin C: concept_card (generic) mark 3; Vitamin D: concept_card (generic) mark 4; Calcium: concept_card (generic) mark 1
- diabetes: Pancreas: concept_card (generic) mark 1; Insulin: concept_card (generic) mark 0; Type 1 diabetes: concept_card (generic) mark 2; Type 2 diabetes: cancel (needs-review); Type II diabetes: concept_card (generic) mark 3
- parliament: First reading: concept_card (generic) mark 0; Second reading: discussion (needs-review); Third reading: concept_card (generic) mark 2; Upper house: concept_card (generic) mark 3; Lower house: concept_card (generic) mark 1
- blood-groups: Donor: concept_card (generic) mark 3; Blood group A: concept_card (generic) mark 0; Blood group B: concept_card (generic) mark 1; Blood group O: concept_card (generic) mark 2; Matching test: concept_card (generic) mark 4
- sleep: Awake: concept_card (generic) mark 0; Stage 1 sleep: concept_card (generic) mark 2; Stage 2 sleep: heart (exact); Stage 3 sleep: concept_card (generic) mark 3; REM sleep: concept_card (generic) mark 1
- trial-groups: Volunteers: concept_card (generic) mark 4; Group A: concept_card (generic) mark 1; Group B: concept_card (generic) mark 2; Compare results: concept_card (generic) mark 0; Outcome: concept_card (generic) mark 3
- ear: Outer ear: concept_card (generic) mark 2; Middle ear: concept_card (generic) mark 1; Inner ear: neuron (exact); Hearing nerve: neuron (exact); Brain: concept_card (generic) mark 0
- ventricles: Body: concept_card (generic) mark 0; Right atrium: concept_card (generic) mark 4; Left atrium: concept_card (generic) mark 1; Right ventricle: concept_card (generic) mark 5; Left ventricle: concept_card (generic) mark 2; Lungs: concept_card (generic) mark 3
- circulation: Heart: heart (exact); Blood to the lungs: heart (exact); Blood from the lungs: heart (exact); Blood to the body: concept_card (generic) mark 0; Body cells: concept_card (generic) mark 1

Locked components, through compileIr's domain path (the Paste tab's):

- shape= on one concept: q: concept_card shape cs_0632e4100993 (generic) no mark; z: concept_card (generic) mark 0; w: wait (needs-review) no mark
- icon= on every concept: q: concept_card (no report) no mark; z: concept_card (no report) no mark; w: concept_card (no report) no mark

## 14. Prohibit lists of the dev lesson fixtures

Every changed pick in every measured mode, checked against its lesson's prohibit list:

- today: none prohibited
- design: none prohibited
- F0: none prohibited
- F1: none prohibited
- F2: none prohibited
- F3: none prohibited
- F4: none prohibited
- F5: none prohibited
- F6: none prohibited
- demote-review: none prohibited
- demote-all: none prohibited
- design+step: none prohibited

The projection modes skip a catalogue picture that the lesson prohibits (outline-tax: take-home pay is not drawn as payroll).
