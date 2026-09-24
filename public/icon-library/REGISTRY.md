# Component registry — 385 components

One entry per component: what the object is, when to use it, and which neighbour to pick instead
when the meaning is close. Ids match `icons/index.json` and the filenames in `icons/`. Groups:
architecture · frontend · process · ai · training · agentic · finance · operations · growth · org
· cognition · manufacturing · physics · chemistry · life_science · maths · learning · research · earth · resources · ecology. Colour family is fixed per group (blue / violet / teal / amber); `hot` red and `go`
green appear only where the real object is that colour; coins are always gold.

## How to choose

1. **Pick the noun before the verb.** Every icon is one object. Find the object your box in the
   diagram *is* (a queue, a warehouse, a person), not the activity around it.
2. **Group decides family colour.** Mixed-domain diagrams read best when each swimlane keeps one
   family — architecture blue, data teal, process amber, model violet.
3. **Prefer the specific over the generic.** `last_mile` beats `navigation` for a delivery;
   `payroll` beats `transfer` for salaries; `search_tree` beats `plan` for MCTS.
4. **Tie-breakers are listed per entry** as "not: `other_id` (why)".

---

## Architecture (blue / violet / teal / amber) — 37

| id | object | use when | not |
|---|---|---|---|
| alert | beacon lamp, red | paging, incidents, threshold breaches | `probe` (routine health), `escalation` (human chain) |
| bridge | plug seating into a block | a shim between two systems that otherwise fit | `plugin` (extends a host), `external` (the far system itself) |
| builder | block dropping onto a stack | build step, image/artefact assembly | `compiler` (source → binary), `pipeline` (whole CI chain) |
| cache | hot layer in front of a store; request bounces off | any read-through cache, CDN edge | `database` (source of truth), `memory` (agent state) |
| cli | dark terminal, blinking cursor | command-line tool, shell access | `computer_use` (agent driving a machine) |
| client | browser panel, card slides in | web frontend as a system box | `mobile` (phone), `component` (one widget) |
| cluster | three linked cubes | a pool of identical nodes, k8s cluster | `swarm` (agents), `load_balancer` (the distributor) |
| collector | samples fall into a gauge box | metrics/telemetry ingestion | `ingest` (data endpoint), `dashboard` (display) |
| compiler | sheets in, dense brick out | compile, transpile, codegen | `builder`, `transform` (data reshaping) |
| compositor | three slabs registering | rendering/compositing layers, merging views | `merge` (process join) |
| container | ribbed shipping container | Docker/OCI container, packaged runtime | `sandbox` (isolation for agents), `line_haul` (physical freight) |
| dashboard | panel with three live bars | BI / ops dashboards | `kpi` (one target), `timeseries` (the store) |
| database | three discs, a write drops in | relational/document DB | `storage` (blobs), `timeseries`, `vector_store` |
| discovery | radar sweep + blip | service discovery, DNS, registry lookup | `registry` (the catalogue), `search` (user search box) |
| external | cube outside a dashed boundary | third-party system, vendor API | `supplier` (physical goods), `bridge` (the adapter) |
| fanout | hub throwing four tokens | pub/sub broadcast, webhooks to many | `parallel` (process split), `load_balancer` (one of N) |
| function | hex block, input drops in, output leaves | serverless function, lambda | `service` (long-running), `tool` (agent-invoked) |
| gateway | arch, request passes | API gateway, ingress, reverse proxy | `security` (auth policy), `conversion` (sales gate) |
| ingest | card entering a port | data intake endpoint, ETL source | `collector` (metrics), `upload` (user action) |
| library | three books | SDK, shared library | `procedural` (agent skill library), `registry` |
| load_balancer | distributor dropping onto two receivers | L4/L7 balancing | `fanout` (to all), `orchestrator` (agents) |
| pipeline | three ascending steps | CI/CD, build & delivery chain | `assembly` (physical line), `gantt` (schedule) |
| plugin | plug into a socket | extension, add-on | `bridge` (adapter), `tool` (agent tool call) |
| probe | heartbeat trace | health check, liveness | `alert` (when it fails), `tracking` (parcels) |
| query | request card in, result card out of a store | query engine, SQL layer | `search` (UI), `retrieval` (agent RAG) |
| queue | cubes on a rail | message queue, backlog | `bottleneck` (constrained throughput), `stream` (continuous) |
| registry | cabinet, drawer slides | catalogue, artefact/schema registry | `discovery` (lookup), `library` |
| runtime | engine block with pistons | VM/runtime/engine | `service`, `worker` |
| scheduler | alarm clock | cron, timers | `wait` (delay step), `gantt` (plan) |
| schema | two tables, link draws | data model, ERD | `semantic` (knowledge graph), `embedding` |
| scraper | rows lifted off a page into a box | web scraping, export | `ingest`, `browser_use` (agent) |
| security | padlock, shackle lifts | identity, auth, policy | `encryption` (data at rest), `compliance` (governance) |
| service | rack with LEDs | a microservice / backend service | `runtime`, `worker` |
| sink | token down a drain | egress, dead-letter, log sink | `download` (user), `forgetting` (memory decay) |
| storage | 2×2 cubes | object/blob storage | `database`, `warehouse` (goods) |
| timeseries | four live bars | metrics/time-series store | `dashboard` (display), `forecast` |
| worker | gear on a machine | background job, worker pool | `service`, `orchestrator` |

## Frontend (blue) — 29

| id | object | use when | not |
|---|---|---|---|
| audio_output | speaker + equaliser | spoken/audio response | `voice` (input) |
| camera_input | camera, shutter iris | photo/video capture | `screen_read` (agent reads screen) |
| checkout | card swipes through a reader, green light | payment step in a UI flow | `storefront` (physical POS), `transfer` (money moves) |
| click | cursor pressing a button | tap/click interaction | `browser_use` (agent clicks) |
| compare | balance scale | user compares options | `ab_test` (experiment), `decision` (process branch) |
| component | brick on a baseplate | a UI component | `client` (whole frontend) |
| diff | red row out, green row in | review changes | `undo` |
| download | sheet drops into the tray | file download | `sink`, `upload` |
| editor | pencil drawing a line | compose / edit text | `form` (submit) |
| empty | dashed placeholder on a tray | empty state | `clarify` |
| filter | funnel, one drop passes | filter/sort controls | `funnel` (marketing stages) |
| form | sheet into a slot | form submission | `invoice` (billing doc), `ingest` |
| gesture | fingertip swiping a trail | swipe/gesture | `click` |
| keyboard | keys, one presses | shortcut, typing | `computer_use` |
| media | play wedge + progress | media loading/playback | `stream` (tokens) |
| mobile | phone, notification slides in | mobile app / push | `wearable`, `client` |
| multimodal | disc, cube, wedge | mixed input modalities | `attach` |
| navigation | token along a route to a pin | in-app navigation, wayfinding | `last_mile` (physical delivery), `tracking` |
| preview | card lifts and expands | detail preview, hover card | `tooltip` |
| refresh | turntable | refresh/reload | `retry` (after failure) |
| remote_control | handset signal to a device | remote control, IoT | `reach` (broadcast to people) |
| search | lens over 2×2 cells | search box | `query` (engine), `discovery` |
| session | keycard tapping a pad | login/session | `security` |
| state | slide toggle | UI state change | `decision` |
| tooltip | info tag over a button | contextual help | `preview`, `clarify` |
| undo | eraser wiping a bar | undo/restore | `diff`, `retry` |
| upload | sheet rises out of the tray | file upload | `ingest` (system side) |
| voice | microphone | voice input | `audio_output` |
| wearable | slim watch, notification pulses | watch/wearable | `mobile` |

## Process (amber / violet / teal) — 13

| id | object | use when | not |
|---|---|---|---|
| approval | green seal stamped on a document | human approval gate | `compliance` (standing rule), `deal` (two-party) |
| batch | tray of items lifted together | batch processing | `parallel` |
| cancel | stop sign | stop/abort | `safety` (guardrail) |
| complete | chequered flag rising | end / done | `goal` (target reached) |
| decision | signpost, token alternates | XOR branch | `compare` (user), `search_tree` (agent) |
| encryption | key turns in a strongbox | encrypt/decrypt | `security` |
| merge | two lanes into one | join/synchronise | `consolidation` (memory), `compositor` |
| parallel | three tokens from one bar | AND split | `fanout` (messaging) |
| retry | car lapping a circuit | retry/correction loop | `refresh`, `self_improve` |
| start | traffic light goes green | start/trigger event | `launch` (product/rocket) |
| step | gate on a rail | generic process step | `assembly` |
| transform | cube through a membrane comes out bigger | data transformation | `compiler`, `conversion` |
| wait | hourglass | delay, timer event | `scheduler` |

## AI (teal / violet / amber / blue) — 16

| id | object | use when | not |
|---|---|---|---|
| attach | clip on a document | attach context/files | `multimodal` |
| citation | tab out of a book | source citation | `retrieval` |
| clarify | dashed ghost becomes solid | clarifying question | `tooltip` |
| context | window filling | context window | `long_context`, `working_memory` |
| decompose | cube splits in four | task decomposition | `plan` |
| evaluate | three lights filling | evals / grading | `benchmark` (leaderboard), `quality` (goods) |
| handoff | baton between two agents | agent hand-off | `referral` (people) |
| learn | bars growing | learning / training as a concept | `fine_tune` |
| memory | memo board | agent memory, generic | `episodic` / `semantic` / `procedural` (specific kinds) |
| model | three layers with nodes | model inference | `transformer` |
| observe | eye | observation step | `screen_read` |
| plan | path across stepping stones | task planning | `search_tree`, `strategy` |
| retrieval | cube lifted by a claw | RAG retrieval | `query`, `vector_store` |
| safety | boom gate | guardrail | `compliance` |
| stream | rows arriving | streaming tokens | `media` |
| tool | wrench on a bolt | tool call | `plugin`, `function` |

## Model training (violet) — 14

| id | object | use when | not |
|---|---|---|---|
| accelerator | chip with pins, die pulses | GPU/TPU | `runtime` |
| attention | focus ring steps along coins | attention mechanism | `observe` |
| checkpoint | flag post saves a dashed copy | checkpointing | `milestone`-type meaning → `gantt` |
| dataset | stack of cards, top one drawn off | training data | `synthetic_data`, `ledger` |
| decoder | narrow → wide funnel | decoder | `encoder` |
| distill | teacher drips into student | distillation | `consolidation` |
| embedding | card becomes a point in 3-axis space | embedding | `vector_store` |
| encoder | wide → narrow funnel | encoder | `tokenizer` |
| experts | router drops coins into three models | mixture of experts | `load_balancer` |
| fine_tune | dial on the model, ready light | fine-tuning | `learn` |
| gradient | ball settles in a valley | optimisation | — |
| rlhf | green reward drops onto the model | RLHF / preference | `rating` (users) |
| tokenizer | blade cuts a bar into coins | tokenisation | `decompose` |
| transformer | hex layers on a rail | transformer architecture | `model` |

## Agentic actions (amber) — 12

| id | object | use when | not |
|---|---|---|---|
| browser_use | pointer crosses a page, presses | agent browses | `click` (human) |
| computer_use | laptop, pointer + key press | agent operates a computer | `cli` |
| environment | bot hops tile to tile | RL environment | `world_model` (the sim) |
| file_access | sheet drawn from a folder | agent reads/writes files | `download` |
| goal | coin drops on a bullseye | objective reached | `kpi` (business target), `complete` |
| orchestrator | conductor dispatches to three | multi-agent orchestrator | `load_balancer`, `meeting` |
| reflect | bot and its dashed mirror image | reflection | `self_improve` |
| sandbox | bot inside a see-through enclosure | isolated execution | `container` |
| screen_read | scan line sweeps a screen | agent reads screen | `camera_input` |
| self_improve | output loops into its own head | self-improvement loop | `retry`, `reflect` |
| spawn | child rises from a hatch | spawn sub-agent | `hiring` (people) |
| swarm | message circulates between three bots | agent swarm | `cluster`, `team` |

## Finance (teal, coins gold) — 16

| id | object | use when | not |
|---|---|---|---|
| revenue | coin drops onto the stack | income, sales revenue, top line | `profit` (after cost), `cashflow` (movement) |
| expense | top coin leaves the stack along a red arrow | cost, opex, spend line | `ad_spend` (marketing specifically), `tax` |
| cashflow | coins run an open channel | cash moving through the business, working capital | `transfer` (one payment) |
| profit | green margin grows on the cost bar | margin, EBITDA, bottom line | `revenue` |
| debt | red weight bears down on the slab | liabilities, loans owed, leverage | `loan` (the lending act) |
| loan | bank hands a coin to a person, smaller one returns | credit, lending, financing | `debt` (the burden), `investment` |
| invoice | bill rises out of the terminal | billing, AR/AP documents | `form`, `checkout` |
| transfer | coin arcs between two accounts | payment, settlement, remittance | `cashflow`, `payroll` |
| budget | coins dealt into three bins | allocation, planning envelopes | `forecast` |
| forecast | dashed projection grows beside history | projection, plan vs actual | `timeseries`, `gantt` |
| ledger | entry written in an open book | accounting, bookkeeping, audit trail | `dataset`, `memory` |
| tax | top coin into the collector's slot | tax, duties, levies | `expense` |
| reserve | tank with a sight glass, level breathes | cash balance, runway, treasury | `capacity` (goods) |
| pricing | hanging tag swings | price, tariff, discount | `checkout` |
| investment | coins into the ground, an asset rises | capex, funding, R&D spend | `loan`, `launch` |
| subscription | coin circles the recurring ring | recurring billing, SaaS revenue | `revenue` |

## Operations & supply chain (amber) — 17

| id | object | use when | not |
|---|---|---|---|
| supplier | factory pushes a crate out | vendor, plant, origin of goods | `external` (software), `sourcing` (choosing) |
| sourcing | selector settles on one of three | procurement, vendor selection | `decision` |
| assembly | base receives its top under the gantry | manufacturing, make step | `pipeline`, `builder` |
| quality | lens passes over the item, pass light | QA/QC inspection | `evaluate` (models), `compliance` |
| inventory | one box pulled from the rack | stock on hand, SKUs | `warehouse` (the site), `storage` |
| warehouse | crate in through the roller door | DC, fulfilment centre, inbound | `inventory`, `cross_dock` |
| packaging | item drops in, flaps fold | pack step, kitting | `container` |
| first_mile | parcel from sender's door onto the truck | pickup, collection | `last_mile`, `upload` |
| line_haul | truck runs the road | trunk transport, freight leg | `air_freight`, `container` |
| cross_dock | in one dock, out the other | hub, sortation, transhipment | `warehouse`, `gateway` |
| last_mile | courier from van to door, bell lights | final delivery | `navigation`, `first_mile` |
| storefront | awning, customer walks in | retail store, POS site, branch | `checkout` (UI), `customer` |
| tracking | pin bobs over the parcel | shipment visibility, ETA | `probe`, `discovery` |
| returns | parcel back along the lane into the hatch | RMA, reverse logistics | `undo`, `retry` |
| bottleneck | items queue at the gate, pass singly | constraint, throughput limit | `queue` (buffer), `capacity` |
| capacity | rack fills to the dashed limit, full light | utilisation, headroom | `reserve` (cash), `bottleneck` |
| air_freight | plane taxis, rotates, climbs | air cargo, launch cargo, any flight leg | `launch` (product/rocket launch), `line_haul` |

## Growth — marketing & sales (violet) — 15

| id | object | use when | not |
|---|---|---|---|
| funnel | three in at the top, one out the bottom | marketing/sales funnel stages | `filter` (UI), `conversion` (one step) |
| campaign | poster slides onto the billboard | campaign, promotion, content push | `ad_spend`, `brand` |
| ad_spend | gold coins into the ad slot, poster lights | paid media budget | `expense` (generic), `campaign` |
| reach | mast broadcasts over an audience | reach, impressions, awareness | `fanout` (systems), `remote_control` |
| lead | magnet draws the prospect | lead gen, top of funnel | `customer` |
| conversion | visitor passes the gate, comes out green | conversion event, sign-up, purchase | `transform`, `gateway` |
| customer | person with bag | customer, user, buyer | `team` (staff), `lead` |
| segment | one audience splits in two | segmentation, cohorts, personas | `decompose`, `parallel` |
| churn | one walks off the edge | churn, attrition | `forgetting`, `cancel` |
| referral | token passed, receiver lights | referral, word of mouth | `handoff` (agents) |
| deal | contract settles, green seal | closed deal, contract, partnership | `approval`, `regulation` |
| brand | flag waves | brand, identity | `campaign`, `launch` |
| ab_test | B lifts and lights | experiment, split test | `compare`, `evaluate` |
| rating | stars fill in turn | reviews, NPS, CSAT | `rlhf`, `evaluate` |
| launch | rocket lifts off the pad | product launch, go-live, (literal) launch | `start` (process trigger), `air_freight` |

## Org, governance & strategy (blue) — 11

| id | object | use when | not |
|---|---|---|---|
| team | three people, ripple | team, department, staff | `swarm`, `customer` |
| hiring | newcomer takes the dashed spot | hiring, onboarding, headcount | `spawn` |
| meeting | three speak in turn | meeting, sync, committee | `orchestrator` |
| compliance | shield, check confirms | standing policy, certification, regulatory conformance | `approval` (one gate), `safety` (agent guardrail) |
| risk | block teeters under a hot mark | risk, exposure, fragility | `alert` (already firing) |
| kpi | standing gauge, needle into the green | KPI, OKR, target | `dashboard` (many), `goal` (agent) |
| strategy | compass needle finds its heading | strategy, direction, north star | `plan` (agent), `navigation` |
| gantt | staggered bars fill in sequence | timeline, roadmap, schedule | `pipeline`, `scheduler` |
| escalation | issue climbs the tiers, alarm lights | escalation path, tiered support | `alert`, `handoff` |
| regulation | gavel strikes | law, legal, court, ruling | `compliance`, `deal` |
| payroll | coin lands on each person | payroll, compensation, benefits | `transfer` |

## Cognition — agent memory & research (teal) — 13

| id | object | use when | not |
|---|---|---|---|
| episodic | one event card on the timeline is recalled | episodic memory, interaction history | `memory` (generic), `dataset` |
| semantic | graph gains a node and links | semantic memory, facts, knowledge graph | `schema` |
| procedural | skill cartridge slots into the rack | procedural memory, skills, playbooks | `library`, `tool` |
| working_memory | scratchpad fills then wipes | scratchpad, short-term state | `context` |
| consolidation | three cards compress into one block | consolidation, summarisation, compaction | `merge`, `distill` |
| forgetting | oldest card slides out and fades | decay, eviction, TTL | `sink`, `churn` |
| vector_store | query pulses, nearest neighbours link | vector DB, ANN index | `embedding`, `database` |
| world_model | dashed twin hovers over the world | world model, simulator, digital twin | `environment` |
| search_tree | chosen path lights root to leaf | tree search, MCTS, planning over branches | `plan`, `decision` |
| benchmark | podium, leader bounces under a gold star | leaderboard, benchmark ranking | `evaluate` (scoring one), `kpi` |
| synthetic_data | model prints cards onto a stack | synthetic/generated data | `dataset` |
| long_context | sheet unrolls from the scroll | long context, document length | `context` |
| reasoning | chain lights in order, last is green | chain of thought, multi-step reasoning | `plan`, `pipeline` |

## Manufacturing (amber; additive violet; semiconductor & process chemistry blue) — 47

Covers a factory end to end — 3D printing, chip fabrication, steel — at the level of a process
diagram: one box per machine or station. `hot` red marks only what is literally molten, glowing or
a laser; `go` green only a pass light. Pair with the operations group for the supply chain around
the plant (`supplier`, `warehouse`, `quality`, `inventory`, `packaging`).

### Material & feed

| id | object | use when | not |
|---|---|---|---|
| hopper | open hopper on legs, granules run out of the neck | raw-material feed, dosing, pellets/powder intake | `silo` (bulk store), `ingest` (data) |
| spool | filament spool unwinding, flange turns | filament / wire / feedstock reel (FDM, wire feed) | `hopper` (loose material) |
| silo | tall bin with a sight glass, level drops through the outlet | bulk storage of powder, grain, cement, pellets | `reserve` (cash), `storage` (blobs) |
| crusher | rock drops in the top, gravel leaves the front | crushing, milling, size reduction, ore prep | `grinding` (surface finish), `tokenizer` |
| mixer | open drum, paddle turns in the mouth | mixing, blending, compounding, batching | `reactor` (closed vessel with chemistry) |
| conveyor | dark belt, items ride along it | belt transfer between stations, any material flow | `pipeline` (software), `line_haul` (truck) |

### Heat & forming

| id | object | use when | not |
|---|---|---|---|
| furnace | tall body, door glows, stack | furnace, blast furnace, arc furnace, smelting | `heat_treat` (tunnel oven for parts) |
| ladle | ladle pours a molten stream into the mould | tapping, pouring, transfer of molten metal | `casting` (the mould filling) |
| casting | open mould, molten level rises | casting, continuous casting, mould fill | `injection_mold` (polymer) |
| rolling_mill | thick slab in between the rolls, thin sheet out | rolling, calendering, thickness reduction | `press` (stamping), `extruder` |
| press | ram comes down on the blank | stamping, forging, pressing, punching | `compiler` (software), `bending` |
| extruder | profile pushed out of the die plate | extrusion (metal, polymer, ceramic) | `printer_3d` |
| injection_mold | mould opens, part drops out, closes | injection moulding, die casting | `casting` (open mould) |
| heat_treat | part goes through the tunnel oven, comes out glowing | annealing, tempering, sintering, curing ovens, reflow | `furnace` (melting), `curing` (UV) |
| quench | hot part lowered into the tank, steam | quenching, cooling bath, plating / washing bath (label it) | `reserve` (tank of cash) |
| bending | punch descends, both wings fold up | press brake, bending, folding sheet metal | `press` |

### Machining

| id | object | use when | not |
|---|---|---|---|
| cnc_mill | spindle plunges into the workpiece | milling, drilling, machining centre | `lathe` (turning), `printer_3d` |
| lathe | bar spins about its axis, tool traverses | turning, lathe work | `cnc_mill` |
| laser_cut | head runs the gantry, cut line follows | laser / plasma / waterjet cutting | `powder_bed` (laser sintering) |
| welding | torch runs the seam, arc flickers | welding, brazing, joining | `fastening` (mechanical join) |
| grinding | wheel turns on the surface, sparks | grinding, polishing, lapping, CMP | `crusher` (size reduction) |

### Additive

| id | object | use when | not |
|---|---|---|---|
| printer_3d | part grows under the head, head lifts with it | FDM / FFF printing, any additive step | `powder_bed`, `extruder` |
| powder_bed | laser sinters a track across the powder | SLS, SLM, DMLS, binder jetting | `laser_cut` |
| curing | UV hood lights, the part sets | UV / resin curing, post-cure | `heat_treat` (thermal) |

### Semiconductor & process chemistry

| id | object | use when | not |
|---|---|---|---|
| wafer | die grid, the stepper visits one die after another | wafer as an object, wafer start, lot | `dataset` |
| lithography | light through the mask prints the pattern | photolithography, exposure, patterning | `curing` |
| etching | etchant drips, the layer is eaten away | wet / dry etch, material removal on a wafer | `deposition` (the reverse) |
| deposition | showerhead rains, a film grows | CVD, PVD, ALD, epitaxy, ion implant (label it) | `coating` (paint on a part) |
| cleanroom | sealed see-through room, filtered air streams down | cleanroom, controlled environment | `sandbox` (agents) |
| dicing | blade saws the wafer along a street | dicing, singulation | `tokenizer` |
| die_bond | die placed on the substrate, lid closes | die attach, packaging, encapsulation | `packaging` (cartons) |
| wafer_test | probe card touches down, pass light | wafer probe, final test, electrical test | `quality` (visual inspection), `probe` (health check) |
| gas_supply | two bottles, gas runs down the line | process gas, oxygen lance supply, utilities | `valve` |
| reactor | stirred closed vessel, bubbles in the sight glass | chemical reactor, electrolysis cell, digester | `mixer` (open drum) |
| valve | flow in the pipe, handwheel turns a quarter | valve, flow control, any pipe junction | `gateway` (software) |

### Floor — handling, control, people

| id | object | use when | not |
|---|---|---|---|
| robot_arm | arm swings between two stations | industrial robot, pick-and-place, automation cell | `assembly` (the line) |
| fastening | driver runs the screw down | screwdriving, bolting, riveting | `welding` |
| coating | gun sprays, the part takes the colour | painting, powder coat, galvanising, plating | `deposition` (thin film on wafer) |
| forklift | lifts the load on its forks | in-plant transport, pallet handling | `line_haul` (truck), `crane` |
| crane | trolley carries the load along the beam | overhead crane, hoist, heavy lifting | `forklift` |
| control_panel | cabinet with a screen, status lights step | PLC, HMI, SCADA, machine controller | `dashboard` (BI) |
| sensor | item breaks the beam as it passes | sensors, detection, counting, IoT edge | `probe` (health), `quality` |
| metrology | probe touches the part at two points | CMM, dimensional inspection, measurement | `quality` (pass/fail lens) |
| scrap | offcuts drop off the chute into the bin | scrap, offcuts, recycling loop, yield loss | `returns` (customer returns) |
| operator | person at the bench works the part | manual station, operator, technician | `team`, `customer` |
| andon | light tower: green, amber, red in turn | machine status, downtime, andon call | `alert` (software paging) |
| kanban | card moves across three columns | kanban, WIP board, pull signal, scheduling | `gantt` (timeline) |

## Knowledge & learning (all teal) — 81

Six groups for explaining things: a teacher walking a class through a concept, a student's notes, a
researcher laying out a study. One family for the whole suite so a lesson reads as one thing beside a
blue system or an amber process. Pair with `clarify` (a question), `plan`, `compare`, `dataset`,
`citation`, `observe` and `reasoning` from the earlier groups.

### Physics

| id | object | use when | not |
|---|---|---|---|
| pendulum | bob swings from a frame | oscillation, period, simple harmonic motion | `wait` (a timer), `scheduler` |
| spring_mass | block on a coil that compresses and extends | Hooke's law, elasticity, restoring force | `pendulum` |
| inclined_plane | block slides down a ramp | forces on a slope, friction, resolving vectors | `gradient` (optimisation) |
| pulley | rope over a wheel lifts a load | mechanical advantage, tension | `crane` (industrial lifting) |
| lever | beam tilts on a fulcrum | torque, moments, balance of forces | `compare` (a scale weighing two options) |
| projectile | ball flies a parabola to a target | kinematics, trajectory, gravity on a moving body | `goal` (a target reached), `launch` |
| collision | one puck stops, the other moves off | momentum, conservation, elastic collision | `merge` |
| wave | travelling wave on a rope | wave motion, frequency, wavelength, sound | `stream` (data), `probe` (heartbeat) |
| lens | parallel rays converge to a focus | optics, refraction, focal length | `search` (magnifier UI), `zoom_scale` |
| prism | one beam in, three out | dispersion, spectrum, splitting into components | `parallel` (process split) |
| magnet | bar magnet in its field lines, iron drawn to it | magnetism, attraction, fields | `discovery` (radar) |
| circuit | battery, wire loop, bulb lights | electricity, current, closed circuit | `pipeline`, `plugin` |
| orbit | body circles its primary | gravity, planetary motion, satellites | `refresh` (turntable), `retry` |
| gas_piston | piston squeezes particles in a chamber | pressure, gas laws, thermodynamics | `press` (stamping) |
| thermometer | column rises and falls | temperature, heat | `kpi` (a gauge of a target) |
| atom | nucleus with two electrons on crossed orbits | atomic structure, particles, nuclear | `molecule` (bonded atoms) |
| energy | bouncing ball loses height | energy transfer, dissipation, damping | `gradient` |

### Chemistry

| id | object | use when | not |
|---|---|---|---|
| beaker | liquid stirred, bubbles rise | a solution, mixing, dissolving | `mixer` (industrial), `reactor` (vessel) |
| flask | contents change colour | a reaction observed, a result, colour change | `titration` (measured addition) |
| test_tubes | rack of three, a drop fills one | samples, trials, comparing conditions | `sample` (statistical) |
| burner | flame flickers | heating, energy input, combustion | `furnace` (industrial) |
| reaction | A and B slide together and become AB | synthesis, chemical change, combining | `merge` (process join) |
| equilibrium | particles shuttle both ways between two piles | reversible reaction, dynamic equilibrium, balance | `transfer` (money), `compare` |
| molecule | ball-and-stick turning on a stand | molecular structure, bonds, compounds | `atom`, `cluster` |
| periodic_table | grid of tiles, one lit at a time | elements, the periodic table, classification | `schema` |
| titration | drops from a burette, indicator turns | quantitative analysis, measured addition to an end point | `flask` |
| distillation | vapour rises, runs the condenser, drips down | separation, purification, phase change | `filter` |
| crystal | hex crystal grows out of the dish | crystallisation, solidification, lattice | `storage` |
| catalyst | reactant crosses the catalyst and leaves changed | catalysis, enzymes, an unchanged enabler | `transform` (data) |
| ph_indicator | strip dips and takes a colour | pH, acids and bases, a test that reads out | `quality` (inspection) |
| electrolysis | two electrodes in a bath, gas bubbles off both | electrolysis, electrochemistry, batteries | `circuit` |

### Life science

| id | object | use when | not |
|---|---|---|---|
| cell_division | one cell pinches into two | mitosis, growth, reproduction | `decompose` (a task split) |
| dna | double helix turns | genetics, heredity, code of life | `schema` |
| neuron | signal runs the axon to the terminals | nervous system, signalling, biological networks | `model` (neural net), `semantic` |
| plant_growth | shoot rises and unfolds leaves | photosynthesis, growth, development | `learn` (bars) |
| heart | beats | circulation, pulse, physiology | `probe` (heartbeat trace) |
| microscope | slide goes under the objective | magnification, observation of the very small | `observe` (eye), `zoom_scale` |
| petri_dish | colonies grow one after another | culture, microbiology, growth over time | `spawn` |
| food_chain | energy passes up three sizes | ecosystems, trophic levels, dependencies | `pipeline` |

### Maths

| id | object | use when | not |
|---|---|---|---|
| graph_curve | curve drawn on upright axes | functions, plotting, relationships between variables | `timeseries`, `forecast` |
| equation | a term crosses the equals sign | algebra, rearranging, solving | `transfer` |
| vector | arrow turns in the plane | vectors, direction and magnitude, forces as arrows | `navigation` |
| fraction | sector of a disc fills | fractions, proportion, percentage | `segment` (audience split) |
| angle | one arm opens, the arc grows | geometry, angles, rotation | `decision` |
| dice | die hops and lands on a new face | probability, chance, randomness | `ab_test` |
| venn | two sets slide together, the overlap appears | sets, intersection, logic | `merge`, `compare` |
| proof | statements step up to a sealed conclusion | proof, deduction, QED | `reasoning` (agent chain), `approval` |
| number_line | counter hops the ticks | counting, integers, arithmetic | `gantt` (timeline) |
| symmetry | shape folds over the axis onto its image | symmetry, reflection, transformations | `reflect` (agent), `compare` |
| sequence | 1, 2, 3 stacks and the next term appears | sequences, patterns, induction | `learn` |

### Learning & teaching

| id | object | use when | not |
|---|---|---|---|
| whiteboard | marker writes across the board | an explanation, a lesson, working something out | `editor` (a UI) |
| lecture | speaker at the lectern, a bubble pops | the teacher, a lecture, telling | `talk` (research presentation), `meeting` |
| idea | bulb lights | insight, the aha moment, an idea | `hypothesis` (a testable claim) |
| concept_card | card on a stand, definition lines appear | a concept, a definition, a term to learn | `flashcard` (recall) |
| example | a concrete cube drops into the rule's dashed outline | an example, an instance of a rule, abstract → concrete | `sample` |
| flashcard | card flips to its answer | recall, memorisation, spaced repetition | `concept_card` |
| quiz | answers ticked one by one | a quiz, a test, checking understanding | `evaluate` (agent), `survey` |
| score | progress bar fills to the star | a score, progress, achievement | `kpi`, `rating` |
| feedback_loop | token circles attempt → feedback | feedback, iteration, correction cycles | `retry` |
| practice_loop | token rounds three stations | learn – practise – review, deliberate practice | `feedback_loop`, `self_improve` |
| mastery_steps | a learner climbs four levels | mastery, levels, progression | `pipeline`, `mastery` |
| misconception | wrong dashed idea struck out, right one takes its place | misconceptions, correction, unlearning | `cancel`, `diff` |
| mentor | knowledge passes from the taller to the shorter figure | mentoring, tutoring, coaching | `handoff`, `hiring` |
| discussion | two people take turns speaking | discussion, debate, Socratic dialogue | `meeting` (a sync), `swarm` |
| cause_effect | dominoes fall in sequence | cause and effect, chains of consequence, mechanisms | `pipeline`, `escalation` |
| analogy | a pulse passes between two unlike things | analogy, metaphor, "this is like that" | `bridge` (an adapter), `compare` |
| zoom_scale | small thing grows to fill the frame | scale, zooming in, micro ↔ macro | `lens`, `preview` |
| before_after | rough thing left, finished one rises on the right | before/after, transformation, improvement | `transform` (data), `diff` |

### Research

| id | object | use when | not |
|---|---|---|---|
| hypothesis | dashed claim on the sheet becomes solid | a hypothesis, a claim to test | `idea`, `clarify` |
| experiment | control and treatment, the treated one responds | an experiment, intervention vs control | `ab_test` (product), `test_tubes` |
| observation | ring pulses on the subject, the record fills | observation, data collection, field notes | `observe` (agent), `collector` |
| sample | three cubes lifted from a grid of nine | sampling, a sample of a population, statistics | `example`, `test_tubes` |
| lab_notebook | entry written into the bound book | lab notes, records, documentation | `memory`, `editor` |
| paper | manuscript on a stand, a highlight runs down it | a paper, a publication, reading | `dataset`, `invoice` |
| peer_review | reviewers mark the manuscript, then it is accepted | peer review, refereeing, acceptance | `approval`, `compliance` |
| literature_review | scan passes over a shelf of sources | literature review, prior work, survey of the field | `library`, `search` |
| poster | easel board, the presenter points at panels | poster session, a poster | `talk`, `dashboard` |
| talk | presenter and a screen whose chart builds | a talk, conference presentation | `lecture` (teaching), `meeting` |
| replication | second lab reproduces the result, the two match | replication, reproducibility | `cluster`, `compare` |
| finding | one point stands out of the data | a finding, a result, a discovery | `goal`, `kpi` |
| survey | respondents each send an answer to the form | survey, questionnaire, polling | `quiz`, `rating` |

## Nature & natural resources — 64

Earth and resources are blue (water is always water-coloured), ecology is teal. Pair with `supplier`,
`warehouse` and `line_haul` for a supply chain that starts in the ground, with `plant_growth`,
`food_chain` and `cell_division` (life science) for biology, and with `risk`, `alert` and
`compliance` for environmental governance.

### Earth — land, water, weather (blue)

| id | object | use when | not |
|---|---|---|---|
| sun | red-hot disc, rays breathe | sunlight, solar energy input, daytime, heat | `idea` (a bulb), `day_night` |
| cloud | lozenge slab drifting over its shadow | cloud, sky, weather in general | `rain`, `emissions` (smoke) |
| rain | drops from a cloud into a puddle | rain, precipitation, rainfall | `irrigation` (man-made), `snow` |
| snow | flakes settle on a white ground | snow, winter, cold | `glacier` (ice), `rain` |
| wind | streaks pass, a flag waves | wind, air movement, weather front | `wind_turbine` (energy), `stream` |
| lightning | bolt flashes from a dark cloud | storm, thunder, severe weather | `alert` (system), `energy` |
| mountain | snow-capped peak, cloud in front | mountains, terrain, elevation | `mine` (a hill with an entrance), `volcano` |
| volcano | lava rises from the crater | volcano, eruption, geothermal heat at source | `furnace`, `geothermal` (harnessed) |
| earthquake | ground splits, one side shakes | earthquake, seismic risk, fault | `risk` (generic), `erosion` |
| river | water runs the meander | river, stream, flow of water across land | `stream` (data), `pipeline` |
| lake | still water with ripples, a tree on the shore | lake, pond, standing water | `reserve` (money), `tide` |
| tide | water comes up the shore and back | tide, coast, sea level | `wave` (physics), `flood` |
| glacier | ice shrinks into meltwater | glacier, ice melt, climate change | `quench` (cooling), `snow` |
| waterfall | water drops off a ledge into a pool | waterfall, drop, hydraulic head | `hydro_power` (harnessed), `sink` |
| aquifer | water table in a porous layer, a well draws it up | groundwater, aquifer, water table | `well` (the structure), `strata` |
| water_cycle | evaporation off the sea, rain over the mountain | the water cycle, evaporation and precipitation | `refresh`, `feedback_loop` |
| dune | sand carried over two mounds | desert, dunes, arid land, sand | `hopper`, `wind` |
| strata | layered block, one band picked out | geology, rock layers, sediment, deep time | `aquifer`, `dataset` |
| moon | phases turn | the moon, lunar cycle, night | `day_night`, `orbit` |
| day_night | sun and moon cross the sky in turn | day and night, diurnal cycle, time of day | `scheduler`, `sun` |
| erosion | cliff loses blocks to the waves | erosion, weathering, coastal retreat | `forgetting` (memory), `scrap` |
| flood | water rises around the house | flood, inundation, rising water | `tide`, `risk` |

### Natural resources & land use (blue)

| id | object | use when | not |
|---|---|---|---|
| forest | four trees, canopies stir | forest, woodland, timber stock | `tree` (one, growing), `protected_area` |
| logging | tree falls, stump stays, cut log | logging, timber harvest, felling | `deforestation` (the loss), `scrap` |
| deforestation | trees vanish one by one, stumps remain | deforestation, habitat loss, clearing | `logging` (the activity), `extinction` |
| mine | cart comes out of the hill | mining, a mine, underground extraction | `quarry` (open pit), `ore` |
| quarry | block lifted out of a stepped pit | quarrying, stone, aggregate, open-pit extraction | `mine`, `crusher` |
| ore | rock with a metal vein, a chunk lifts | ore, minerals, raw metal | `ingot`-like steel in `casting`, `storage` |
| coal | lumps drop off the chute onto the heap | coal, fossil fuel stock, bulk solid fuel | `hopper`, `silo` |
| oil_well | pump jack nods | oil, petroleum extraction, onshore drilling | `offshore_rig`, `gas_supply` |
| offshore_rig | platform on legs, flare burns | offshore oil and gas, a platform | `oil_well`, `reactor` |
| crop_field | crop comes up in rows | agriculture, arable farming, a field | `plant_growth` (one plant), `harvest` |
| irrigation | sprinkler line waters the rows | irrigation, water use in farming | `rain`, `valve` |
| harvest | harvester passes, crop behind is cut | harvest, yield, reaping | `crop_field`, `batch` |
| livestock | animal grazes in a fenced pasture | livestock, grazing, animal farming | `food_chain`, `extinction` |
| fishery | line down from a boat, the catch comes up | fishing, fisheries, marine harvest | `fish` (the animal), `last_mile` |
| well | bucket comes up the shaft | a well, water supply, drawing water | `aquifer` (the source), `storage` |
| dam | wall holds the reservoir, water runs the spillway | dam, reservoir, water storage, flood control | `hydro_power` (the electricity), `gateway` |
| hydro_power | falling water turns the wheel | hydro-electric power, water energy | `dam`, `waterfall` |
| wind_turbine | rotor turns | wind power, renewable energy | `wind` (the weather), `refresh` |
| solar_panel | tilted panel, light in, current out | solar power, photovoltaics | `sun`, `accelerator` (chip) |
| geothermal | heat from below comes up as steam | geothermal energy, ground heat | `volcano`, `heat_treat` |
| greenhouse | plants grow under glass | greenhouse, controlled cultivation, horticulture | `cleanroom`, `crop_field` |
| landfill | heap grows with every load | landfill, waste, disposal | `scrap` (recycling), `sink` |
| emissions | stack puffs | emissions, pollution, carbon output | `carbon_sink` (uptake), `supplier` (a factory) |

### Ecology — living nature (teal)

| id | object | use when | not |
|---|---|---|---|
| tree | grows from a sapling | a tree, growth, maturity | `forest`, `plant_growth` |
| flower | petals open | flowering, bloom, spring | `pollination`, `seeds` |
| seeds | seeds blow off the head | seed dispersal, spreading, propagation | `spawn`, `fanout` |
| pollination | bee goes flower to flower | pollination, pollinators, mutual dependence | `handoff`, `butterfly` |
| bird | flies across, wings beating | a bird, flight, wildlife | `migration` (many), `air_freight` |
| fish | swims through the water, tail beating | a fish, aquatic life | `fishery` (the catch), `coral_reef` |
| butterfly | rests on a stem, wings beating | insects, pollinators, metamorphosis | `pollination`, `bird` |
| fungus | mushrooms come up | fungi, decomposers, soil life | `decay`, `plant_growth` |
| coral_reef | fish pass through the coral | reef, marine ecosystem, ocean biodiversity | `fish`, `biodiversity` |
| migration | the flock passes over | migration, seasonal movement, routes | `bird`, `navigation` |
| nest | egg hatches | nesting, hatching, birth, breeding season | `spawn`, `tree` |
| biodiversity | tree, flower, bird, fungus, shell appear in turn | biodiversity, richness of species, an ecosystem's variety | `multimodal`, `segment` |
| wetland | reeds in shallow water, a heron | wetland, marsh, habitat | `lake`, `river` |
| decay | leaf litter breaks down into soil | decomposition, nutrient cycling, compost | `forgetting`, `fungus` |
| photosynthesis | light in, oxygen bubbles out of the leaf | photosynthesis, primary production | `plant_growth`, `solar_panel` |
| carbon_sink | tree takes up carbon | carbon sink, sequestration, offset | `emissions` (the output), `forest` |
| seasons | canopy fills and bares, leaves fall | seasons, annual cycle, phenology | `day_night`, `scheduler` |
| extinction | animal fades, only its outline remains | extinction, species loss, endangered | `deforestation`, `forgetting` |
| protected_area | dashed boundary around the trees, a sign | conservation, a reserve, protected land | `external` (a system boundary), `compliance` |
