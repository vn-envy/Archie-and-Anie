# Component registry — 193 components

One entry per component: what the object is, when to use it, and which neighbour to pick instead
when the meaning is close. Ids match `icons/index.json` and the filenames in `icons/`. Groups:
architecture · frontend · process · ai · training · agentic · finance · operations · growth · org
· cognition. Colour family is fixed per group (blue / violet / teal / amber); `hot` red and `go`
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
