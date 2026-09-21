# Design changes

Edited folders: `icons/clean/{light,dark,light-active,dark-active}` (stills) and
`icons/animated/{...}` (same geometry + SMIL motion). All 94 components, 752 files.

## Clean pass (this round)

The previous set had too many parts per icon and too much rotation done as a 2-D screen
rotate, which breaks the projection (a beam tilting in screen space leaves the isometric plane).
Everything was rebuilt against three rules:

1. **Budget.** One body of at most three solids, one mark-coloured part, one motion. No rows of
   tiny cubes, no vents, no decorative dots, no ground plates unless the object is a plate.
2. **Scale.** Nothing smaller than ~10 units in a ~70-unit world, so every part survives 64px.
3. **Rotation is never a screen rotate.** A rotating part is re-drawn per pose in isometric space
   and morphed between poses (`<animate attributeName="d">`). The clock hands stay on the dial,
   the radar wedge stays on the disc, the balance beam tilts about its own axis, the boom gate
   lifts about its hinge, the gear turns in the machine's face. The same mechanism handles
   growing bars (dashboard, time-series, training), the sliding drawer, the shutter iris, and the
   expanding preview card.

The generator is now two layers instead of nineteen: `tools/isogen.js` (core: projection,
palette, primitives, morph, fit, SMIL emit) and `tools/icons-v7-{arch,frontend,ai}.js` (one
definition per icon, 6–10 lines each). All earlier layer files were deleted.

## What each icon is

Architecture — alert: beacon lamp · bridge: plug seating into a block · builder: block dropping
onto a stack · cache: small fast cube in front of the store · cli: dark terminal, blinking cursor ·
client: browser panel, card slides in · cluster: three linked cubes · collector: drops falling into
a drum · compiler: press head stamping an item · compositor: three slabs registering · container:
ribbed shipping container · dashboard: panel with three live bars · database: three discs, a write
drops in · discovery: radar sweep + blip · external: cube outside a dashed boundary · fanout: hub
throwing four tokens · function: ported box, token passes through · gateway: arch, request passes ·
ingest: card entering a port · library: three books · load_balancer: distributor dropping onto two
receivers · pipeline: three ascending steps · plugin: plug into a socket · probe: heartbeat trace ·
query: token in, answer out of a cylinder · queue: cubes on a rail · registry: cabinet, drawer
slides · runtime: engine block with a piston · scheduler: alarm clock · schema: two tables, link
draws · scraper: rows lifted off a page into a box · security: padlock, shackle lifts · service:
rack with LEDs · sink: token down a drain · storage: 2×2 cubes · timeseries: four live bars ·
worker: gear on a machine.

Frontend — audio_output: speaker + equaliser · camera_input: camera, shutter iris · checkout: card
swipes through a reader, green light · click: cursor pressing a button · compare: balance scale ·
component: brick on a baseplate · diff: red row out, green row in · editor: pencil drawing a line ·
empty: dashed placeholder on a tray · filter: funnel, one drop passes · form: sheet into a slot ·
gesture: fingertip swiping a trail · keyboard: keys, one presses · media: play wedge + progress ·
mobile: phone, notification slides in · multimodal: disc, cube, wedge · navigation: token along a
route to a pin · preview: card lifts and expands · refresh: turntable · remote_control: signal to
a box · search: lens over 2×2 cells · session: keycard tapping a pad · state: light switch ·
tooltip: placard popping up · undo: eraser wiping a bar · upload: cube rising to a plate · voice:
microphone · wearable: watch.

Process — approval: green seal stamped on a document · batch: tray of items lifted together ·
cancel: stop sign · complete: chequered flag rising · decision: signpost, token alternates ·
encryption: safe dial · merge: two lanes into one · parallel: three tokens from one bar · retry:
car lapping a circuit · start: traffic light goes green · step: gate on a rail · transform: cube
through a membrane comes out bigger · wait: hourglass.

AI — attach: clip on a document · citation: tab out of a book · clarify: dashed ghost becomes
solid · context: window filling · decompose: cube splits in four · evaluate: three lights filling ·
handoff: baton between two blocks · learn: bars growing · memory: memo board · model: three layers
with nodes · observe: eye · plan: path across stepping stones · retrieval: cube lifted by a claw ·
safety: boom gate · stream: rows arriving · tool: wrench on a bolt.

## Entering a volume (this round)

Tokens used to be drawn behind the body and then slid under it, which reads as "goes behind",
not "goes in". Now anything that enters a solid is drawn in front of it and **clipped to the
plane it enters through** (`clipBox`): the visible part shrinks to nothing as it passes the face,
and grows back out on the far side. Applied to: form (sheet into slot), checkout (card sits above
the slot), identity/policy (shackle legs end at the body top and grow as it lifts), ingest (card
into the port face), function (token enters the back, emerges from the front), filter (item into
the mouth, out of the stem), upload (cube up into the plate), merge (two items enter the visible
faces, the merged one rises out of the top), transform (item enters behind the membrane, larger
one grows out of the front). Round tokens that cannot be clipped (collector, sink, query, fanout,
external, scraper's row) are drawn in front and fade at the moment of contact.

## Metaphor round (this round)

Fourteen icons redrawn as objects that say what the component does. `download` added (95 now).

- adapter: two ports (round, square) joined by a bridge; a round token crosses and comes out square
- cache: a thin hot layer in front of the store; a request bounces off it and never reaches the store
- compiler: sheets of source drop into the top slot, one dense brick slides out the front
- metrics collector: samples fall into a gauge box, the needle answers
- function: hex block — input drops in the top, a smaller output leaves the front
- query engine: a result card (with a highlighted row) slides out of the store's face
- contextual help: an info tag (i) pops over a button
- ui state change: a slide toggle — knob moves, track lights
- file upload / download: a tray with a slot and an arrow on its front; the sheet rises out of /
  drops into the slot
- wearable: a slim watch lying flat, notification pulses on the face
- clarification: a question bubble (?) rises from the agent block
- agent hand-off: two agents side by side; the lit ring and the baton pass from one to the other
- remote control: a slim handset, a signal spreading to a device whose screen lights up

Definitions live in `tools/icons-v7b-redesign.js`, loaded after the three v7 files.

## Refinement pass (this round)

- clarification: question mark was mirrored (glyphs on the +u face run right-to-left) — fixed
- encryption: safe dial → a key turning 90° in the keyhole of a strongbox
- upload vs download: bigger arrows on the tray front; upload's sheet rises OUT and floats
  away, download's floats in from above and drops IN — the stills now differ (emerging vs hovering)
- multimodal: the three modalities sit on even centres (−20 / 0 / 20)
- runtime / engine: three square pistons running out of phase in the block (1.6s cycle)
- query engine: a request card drops into the store, a result card with a highlighted row rises out
- cache: the store's front face carries a raised hot layer; a request hits it and bounces back
- adapter: token travel shortened so it no longer overlaps the far port
- camera, checkout, click, keyboard, component, session: bodies thinned by 25–40 %

## Two new groups (this round) — 121 components

Cleanups first: adapter's ports are narrower and further apart so the token never overlaps the far
port on screen; encryption's key is a big flat key (bow, shaft, bit) that turns 90° in the keyhole —
the generator gained `boxR` for boxes under large rotation (all six faces emitted, hidden ones
collapse) so the key bit can swing without mis-drawn faces.

**Model training** (violet): transformer (stack of identical layers, residual rail, token rides
up and each layer fires) · encoder (wide sheet in the front, narrow code up out of the top) ·
decoder (the reverse) · attention (focus ring steps along four tokens, the attended one lifts) ·
embedding (a text card becomes a point in a 3-axis space) · tokenizer (text bar through a blade,
tokens out) · dataset (stack of sheets, the top one drawn off) · rlhf (model presents an output,
a green human reward drops in) · fine_tune (a knob on the model's face, small turn, ready light) ·
distill (teacher on a pillar drips into a small student) · checkpoint (marker post on the rail
saves a dashed copy of the passing state) · gradient (a ball rolls down a valley, overshoots,
settles) · accelerator (chip with pins, die pulses) · experts (router bar drops each token into
one of three experts).

**Agentic actions** (amber): self_improve (output loops back into its own top, a new layer lights)
· browser_use (pointer crosses a page and presses a button) · computer_use (laptop: pointer on
screen, key press) · sandbox (code bouncing inside a see-through enclosure) · swarm (message
circulates between three agents) · orchestrator (conductor dispatches to three workers in turn) ·
reflect (agent and its dashed image in a mirror) · goal (token drops onto a bullseye) ·
environment (agent hops tile to tile) · file_access (sheet drawn from a folder) · screen_read
(scan line sweeps a screen of text) · spawn (child grows out of the parent's face and walks off).

Definitions in `tools/icons-v8-future.js`; `icons/index.json` carries the two new group ids.

## Final pass — personality, dark mode, cleanup

**Visual language for the new groups.** Two motifs replace the bare cubes: a MODEL is a
hexagonal prism (transformer = stack of hex layers on a residual rail; RLHF, fine-tune,
distillation, mixture-of-experts all use it), and an AGENT is a round bot — cylinder body, one
eye (self-improvement, swarm, orchestrator, reflection, sandbox, environment, spawn). Encoder and
decoder are stepped funnels (wide→narrow and narrow→wide), attention's tokens are coins, the
tokenizer is a blade that cuts a bar into coins, checkpoint is a flag post, embedding's card
lands as a point on three axes. Spawn: a parent bot beside a hatch in the floor; the child bot
rises out of the hatch, eye appearing last.

**Dark mode.** Two palette fixes, then every icon rebuilt and checked on a dark sheet:
- `card` — a new tone for anything that moves against a body (sheets, dials, cards, the mirror,
  the toggle knob, the clock face, the hourglass glass). In light it is the face tint as before;
  in dark it is a light family tint, so a card sliding into a slot no longer sinks into the body.
- `ink` (slots, keyholes, screens) is darker in dark mode so openings read as openings.

**Cleanup.** 121 components × 4 states × clean/animated = 968 files, every animated file
carries motion, no NaN/undefined coordinates, index and folders agree. Old manifests removed;
the generator is `tools/isogen.js` + `icons-v7-{arch,frontend,ai}.js` + `icons-v7b-redesign.js`
+ `icons-v8-future.js`, loaded in that order (later files override by id).

## System (unchanged)



True 30° isometric, one flat coordinate space per file, 1.7 stroke on faces, four family colours
on a fixed top/left/right ramp plus `hot` and `go` accents used only where the real object is
that colour. Active states recolour the top face and flip marks. Motion is SMIL inside each file,
3.6s loop, cubic-bézier `.45 0 .25 1`, `linear` only for constant motion (spin, orbit, lapping).
Tokens that reset teleport while invisible so no loop pops. `prefers-reduced-motion` is honoured
by the wrapper (`iso-icon.js` / `IsoIcon.jsx`).

## Index

| id | label | group | family |
|---|---|---|---|
| accelerator | Accelerator / GPU | training | violet |
| alert | Alerting | architecture | amber |
| approval | Human approval | process | amber |
| attach | Attach context | ai | teal |
| attention | Attention | training | violet |
| audio_output | Spoken response | frontend | blue |
| batch | Batch processing | process | violet |
| bridge | Adapter / bridge | architecture | blue |
| browser_use | Browser use | agentic | amber |
| builder | Builder | architecture | violet |
| cache | Cache | architecture | teal |
| camera_input | Camera capture | frontend | blue |
| cancel | Stop / cancel | process | amber |
| checkout | Checkout | frontend | blue |
| checkpoint | Checkpoint | training | violet |
| citation | Source citation | ai | teal |
| clarify | Clarification | ai | blue |
| cli | Command line | architecture | blue |
| click | Click / tap | frontend | blue |
| client | Frontend | architecture | blue |
| cluster | Cluster | architecture | violet |
| collector | Metrics collector | architecture | amber |
| compare | Compare options | frontend | blue |
| compiler | Compiler / codegen | architecture | violet |
| complete | Completion | process | amber |
| component | UI component | frontend | blue |
| compositor | Compositor | architecture | blue |
| computer_use | Computer use | agentic | amber |
| container | Container | architecture | violet |
| context | Context window | ai | teal |
| dashboard | Dashboard | architecture | blue |
| database | Database | architecture | teal |
| dataset | Training dataset | training | violet |
| decision | Decision | process | amber |
| decoder | Decoder | training | violet |
| decompose | Task decomposition | ai | violet |
| diff | Review changes | frontend | blue |
| discovery | Service discovery | architecture | amber |
| distill | Distillation | training | violet |
| download | File download | frontend | blue |
| editor | Edit / compose | frontend | blue |
| embedding | Embedding | training | violet |
| empty | Empty state | frontend | blue |
| encoder | Encoder | training | violet |
| encryption | Encryption | process | teal |
| environment | Environment | agentic | amber |
| evaluate | Evaluation | ai | amber |
| experts | Mixture of experts | training | violet |
| external | External system | architecture | blue |
| fanout | Fan-out | architecture | amber |
| file_access | File access | agentic | amber |
| filter | Filter / sort | frontend | blue |
| fine_tune | Fine-tuning | training | violet |
| form | Form submission | frontend | blue |
| function | Function | architecture | violet |
| gateway | API gateway | architecture | blue |
| gesture | Gesture | frontend | blue |
| goal | Goal | agentic | amber |
| gradient | Gradient descent | training | violet |
| handoff | Agent handoff | ai | violet |
| ingest | Ingest endpoint | architecture | blue |
| keyboard | Keyboard shortcut | frontend | blue |
| learn | Model training | ai | violet |
| library | Library / SDK | architecture | violet |
| load_balancer | Load balancer | architecture | blue |
| media | Media loading | frontend | blue |
| memory | Agent memory | ai | teal |
| merge | Join / merge | process | amber |
| mobile | Mobile interface | frontend | blue |
| model | Model inference | ai | violet |
| multimodal | Multimodal input | frontend | blue |
| navigation | Navigation | frontend | blue |
| observe | Observation | ai | amber |
| orchestrator | Orchestrator | agentic | amber |
| parallel | Parallel split | process | amber |
| pipeline | Build / delivery | architecture | violet |
| plan | Task planning | ai | violet |
| plugin | Plugin / extension | architecture | violet |
| preview | Detail preview | frontend | blue |
| probe | Health probe | architecture | amber |
| query | Query engine | architecture | teal |
| queue | Message queue | architecture | amber |
| reflect | Reflection | agentic | amber |
| refresh | Refresh | frontend | blue |
| registry | Registry / catalog | architecture | teal |
| remote_control | Remote control | frontend | blue |
| retrieval | Knowledge retrieval | ai | teal |
| retry | Retry / correction | process | amber |
| rlhf | RLHF | training | violet |
| runtime | Runtime / engine | architecture | violet |
| safety | Safety check | ai | blue |
| sandbox | Code sandbox | agentic | amber |
| scheduler | Scheduler | architecture | amber |
| schema | Data model | architecture | teal |
| scraper | Scraper / exporter | architecture | amber |
| screen_read | Screen reading | agentic | amber |
| search | Search input | frontend | blue |
| security | Identity / policy | architecture | blue |
| self_improve | Self-improvement | agentic | amber |
| service | Service | architecture | violet |
| session | User session | frontend | blue |
| sink | Sink / egress | architecture | teal |
| spawn | Spawn sub-agent | agentic | amber |
| start | Start / trigger | process | amber |
| state | UI state change | frontend | blue |
| step | Process step | process | violet |
| storage | Object storage | architecture | teal |
| stream | Streaming response | ai | violet |
| swarm | Agent swarm | agentic | amber |
| timeseries | Time-series store | architecture | teal |
| tokenizer | Tokenizer | training | violet |
| tool | Tool invocation | ai | violet |
| tooltip | Contextual help | frontend | blue |
| transform | Data transformation | process | teal |
| transformer | Transformer | training | violet |
| undo | Undo / restore | frontend | blue |
| upload | File upload | frontend | blue |
| voice | Voice input | frontend | blue |
| wait | Wait / delay | process | amber |
| wearable | Wearable interface | frontend | blue |
| worker | Background worker | architecture | violet |
