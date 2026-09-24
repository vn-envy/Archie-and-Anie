// Prepared from the user-authored Archie & Anie v3 library; IDs remain append-only.
export const isometryNewIds=[
  "accelerator",
  "attention",
  "browser_use",
  "checkpoint",
  "computer_use",
  "dataset",
  "decoder",
  "distill",
  "download",
  "embedding",
  "encoder",
  "environment",
  "experts",
  "file_access",
  "fine_tune",
  "goal",
  "gradient",
  "orchestrator",
  "reflect",
  "rlhf",
  "sandbox",
  "screen_read",
  "self_improve",
  "spawn",
  "swarm",
  "tokenizer",
  "transformer",
  "ab_test",
  "ad_spend",
  "air_freight",
  "assembly",
  "benchmark",
  "bottleneck",
  "brand",
  "budget",
  "campaign",
  "capacity",
  "cashflow",
  "churn",
  "compliance",
  "consolidation",
  "conversion",
  "cross_dock",
  "customer",
  "deal",
  "debt",
  "episodic",
  "escalation",
  "expense",
  "first_mile",
  "forecast",
  "forgetting",
  "funnel",
  "gantt",
  "hiring",
  "inventory",
  "investment",
  "invoice",
  "kpi",
  "last_mile",
  "launch",
  "lead",
  "ledger",
  "line_haul",
  "loan",
  "long_context",
  "meeting",
  "packaging",
  "payroll",
  "pricing",
  "procedural",
  "profit",
  "quality",
  "rating",
  "reach",
  "reasoning",
  "referral",
  "regulation",
  "reserve",
  "returns",
  "revenue",
  "risk",
  "search_tree",
  "segment",
  "semantic",
  "sourcing",
  "storefront",
  "strategy",
  "subscription",
  "supplier",
  "synthetic_data",
  "tax",
  "team",
  "tracking",
  "transfer",
  "vector_store",
  "warehouse",
  "working_memory",
  "world_model",
  "analogy",
  "andon",
  "angle",
  "aquifer",
  "atom",
  "beaker",
  "before_after",
  "bending",
  "biodiversity",
  "bird",
  "burner",
  "butterfly",
  "carbon_sink",
  "casting",
  "catalyst",
  "cause_effect",
  "cell_division",
  "circuit",
  "cleanroom",
  "cloud",
  "cnc_mill",
  "coal",
  "coating",
  "collision",
  "concept_card",
  "control_panel",
  "conveyor",
  "coral_reef",
  "crane",
  "crop_field",
  "crusher",
  "crystal",
  "curing",
  "dam",
  "day_night",
  "decay",
  "deforestation",
  "deposition",
  "dice",
  "dicing",
  "die_bond",
  "discussion",
  "distillation",
  "dna",
  "dune",
  "earthquake",
  "electrolysis",
  "emissions",
  "energy",
  "equation",
  "equilibrium",
  "erosion",
  "etching",
  "example",
  "experiment",
  "extinction",
  "extruder",
  "fastening",
  "feedback_loop",
  "finding",
  "fish",
  "fishery",
  "flashcard",
  "flask",
  "flood",
  "flower",
  "food_chain",
  "forest",
  "forklift",
  "fraction",
  "fungus",
  "furnace",
  "gas_piston",
  "gas_supply",
  "geothermal",
  "glacier",
  "graph_curve",
  "greenhouse",
  "grinding",
  "harvest",
  "heart",
  "heat_treat",
  "hopper",
  "hydro_power",
  "hypothesis",
  "idea",
  "inclined_plane",
  "injection_mold",
  "irrigation",
  "kanban",
  "lab_notebook",
  "ladle",
  "lake",
  "landfill",
  "laser_cut",
  "lathe",
  "lecture",
  "lens",
  "lever",
  "lightning",
  "literature_review",
  "lithography",
  "livestock",
  "logging",
  "magnet",
  "mastery_steps",
  "mentor",
  "metrology",
  "microscope",
  "migration",
  "mine",
  "misconception",
  "mixer",
  "molecule",
  "moon",
  "mountain",
  "nest",
  "neuron",
  "number_line",
  "observation",
  "offshore_rig",
  "oil_well",
  "operator",
  "orbit",
  "ore",
  "paper",
  "peer_review",
  "pendulum",
  "periodic_table",
  "petri_dish",
  "ph_indicator",
  "photosynthesis",
  "plant_growth",
  "pollination",
  "poster",
  "powder_bed",
  "practice_loop",
  "press",
  "printer_3d",
  "prism",
  "projectile",
  "proof",
  "protected_area",
  "pulley",
  "quarry",
  "quench",
  "quiz",
  "rain",
  "reaction",
  "reactor",
  "replication",
  "river",
  "robot_arm",
  "rolling_mill",
  "sample",
  "score",
  "scrap",
  "seasons",
  "seeds",
  "sensor",
  "sequence",
  "silo",
  "snow",
  "solar_panel",
  "spool",
  "spring_mass",
  "strata",
  "sun",
  "survey",
  "symmetry",
  "talk",
  "test_tubes",
  "thermometer",
  "tide",
  "titration",
  "tree",
  "valve",
  "vector",
  "venn",
  "volcano",
  "wafer",
  "wafer_test",
  "water_cycle",
  "waterfall",
  "wave",
  "welding",
  "well",
  "wetland",
  "whiteboard",
  "wind",
  "wind_turbine",
  "zoom_scale"
] as const;
export const isometryCatalog={
  "ab_test": {
    "label": "A/B test",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "B lifts and lights. Use for experiment, split test. Distinguish from compare, evaluate."
  },
  "accelerator": {
    "label": "Accelerator / GPU",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "chip with pins, die pulses. Use for GPU/TPU. Distinguish from runtime."
  },
  "ad_spend": {
    "label": "Ad spend",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "gold coins into the ad slot, poster lights. Use for paid media budget. Distinguish from expense (generic), campaign."
  },
  "air_freight": {
    "label": "Air freight / launch cargo",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "plane taxis, rotates, climbs. Use for air cargo, launch cargo, any flight leg. Distinguish from launch (product/rocket launch), line_haul."
  },
  "alert": {
    "label": "Alerting",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "beacon lamp, red. Use for paging, incidents, threshold breaches. Distinguish from probe (routine health), escalation (human chain)."
  },
  "analogy": {
    "label": "Analogy",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "a pulse passes between two unlike things. Use for analogy, metaphor, \"this is like that\". Distinguish from bridge (an adapter), compare."
  },
  "andon": {
    "label": "Andon / status light",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "light tower: green, amber, red in turn. Use for machine status, downtime, andon call. Distinguish from alert (software paging)."
  },
  "angle": {
    "label": "Angle / geometry",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "one arm opens, the arc grows. Use for geometry, angles, rotation. Distinguish from decision."
  },
  "approval": {
    "label": "Human approval",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "green seal stamped on a document. Use for human approval gate. Distinguish from compliance (standing rule), deal (two-party)."
  },
  "aquifer": {
    "label": "Aquifer / groundwater",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "water table in a porous layer, a well draws it up. Use for groundwater, aquifer, water table. Distinguish from well (the structure), strata."
  },
  "assembly": {
    "label": "Assembly line",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "base receives its top under the gantry. Use for manufacturing, make step. Distinguish from pipeline, builder."
  },
  "atom": {
    "label": "Atom",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "nucleus with two electrons on crossed orbits. Use for atomic structure, particles, nuclear. Distinguish from molecule (bonded atoms)."
  },
  "attach": {
    "label": "Attach context",
    "family": "data",
    "secondary": "data",
    "kind": "client",
    "meaning": "clip on a document. Use for attach context/files. Distinguish from multimodal."
  },
  "attention": {
    "label": "Attention",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "focus ring steps along coins. Use for attention mechanism. Distinguish from observe."
  },
  "audio_output": {
    "label": "Spoken response",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "speaker + equaliser. Use for spoken/audio response. Distinguish from voice (input)."
  },
  "batch": {
    "label": "Batch processing",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "tray of items lifted together. Use for batch processing. Distinguish from parallel."
  },
  "beaker": {
    "label": "Beaker / solution",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "liquid stirred, bubbles rise. Use for a solution, mixing, dissolving. Distinguish from mixer (industrial), reactor (vessel)."
  },
  "before_after": {
    "label": "Before / after",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "rough thing left, finished one rises on the right. Use for before/after, transformation, improvement. Distinguish from transform (data), diff."
  },
  "benchmark": {
    "label": "Benchmark / leaderboard",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "podium, leader bounces under a gold star. Use for leaderboard, benchmark ranking. Distinguish from evaluate (scoring one), kpi."
  },
  "bending": {
    "label": "Bending / press brake",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "punch descends, both wings fold up. Use for press brake, bending, folding sheet metal. Distinguish from press."
  },
  "biodiversity": {
    "label": "Biodiversity",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "tree, flower, bird, fungus, shell appear in turn. Use for biodiversity, richness of species, an ecosystem's variety. Distinguish from multimodal, segment."
  },
  "bird": {
    "label": "Bird",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "flies across, wings beating. Use for a bird, flight, wildlife. Distinguish from migration (many), air_freight."
  },
  "bottleneck": {
    "label": "Bottleneck / constraint",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "items queue at the gate, pass singly. Use for constraint, throughput limit. Distinguish from queue (buffer), capacity."
  },
  "brand": {
    "label": "Brand",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "flag waves. Use for brand, identity. Distinguish from campaign, launch."
  },
  "bridge": {
    "label": "Adapter / bridge",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "plug seating into a block. Use for a shim between two systems that otherwise fit. Distinguish from plugin (extends a host), external (the far system itself)."
  },
  "browser_use": {
    "label": "Browser use",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "pointer crosses a page, presses. Use for agent browses. Distinguish from click (human)."
  },
  "budget": {
    "label": "Budget allocation",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "coins dealt into three bins. Use for allocation, planning envelopes. Distinguish from forecast."
  },
  "builder": {
    "label": "Builder",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "block dropping onto a stack. Use for build step, image/artefact assembly. Distinguish from compiler (source → binary), pipeline (whole CI chain)."
  },
  "burner": {
    "label": "Burner / heat",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "flame flickers. Use for heating, energy input, combustion. Distinguish from furnace (industrial)."
  },
  "butterfly": {
    "label": "Butterfly / insect",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "rests on a stem, wings beating. Use for insects, pollinators, metamorphosis. Distinguish from pollination, bird."
  },
  "cache": {
    "label": "Cache",
    "family": "data",
    "secondary": "data",
    "kind": "database",
    "meaning": "hot layer in front of a store; request bounces off. Use for any read-through cache, CDN edge. Distinguish from database (source of truth), memory (agent state)."
  },
  "camera_input": {
    "label": "Camera capture",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "camera, shutter iris. Use for photo/video capture. Distinguish from screen_read (agent reads screen)."
  },
  "campaign": {
    "label": "Campaign",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "poster slides onto the billboard. Use for campaign, promotion, content push. Distinguish from ad_spend, brand."
  },
  "cancel": {
    "label": "Stop / cancel",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "stop sign. Use for stop/abort. Distinguish from safety (guardrail)."
  },
  "capacity": {
    "label": "Capacity / utilisation",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "rack fills to the dashed limit, full light. Use for utilisation, headroom. Distinguish from reserve (cash), bottleneck."
  },
  "carbon_sink": {
    "label": "Carbon sink",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "tree takes up carbon. Use for carbon sink, sequestration, offset. Distinguish from emissions (the output), forest."
  },
  "cashflow": {
    "label": "Cash flow",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "coins run an open channel. Use for cash moving through the business, working capital. Distinguish from transfer (one payment)."
  },
  "casting": {
    "label": "Casting / mould fill",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "open mould, molten level rises. Use for casting, continuous casting, mould fill. Distinguish from injection_mold (polymer)."
  },
  "catalyst": {
    "label": "Catalyst",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "reactant crosses the catalyst and leaves changed. Use for catalysis, enzymes, an unchanged enabler. Distinguish from transform (data)."
  },
  "cause_effect": {
    "label": "Cause and effect",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "dominoes fall in sequence. Use for cause and effect, chains of consequence, mechanisms. Distinguish from pipeline, escalation."
  },
  "cell_division": {
    "label": "Cell division",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "one cell pinches into two. Use for mitosis, growth, reproduction. Distinguish from decompose (a task split)."
  },
  "checkout": {
    "label": "Checkout",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "card swipes through a reader, green light. Use for payment step in a UI flow. Distinguish from storefront (physical POS), transfer (money moves)."
  },
  "checkpoint": {
    "label": "Checkpoint",
    "family": "compute",
    "secondary": "compute",
    "kind": "storage",
    "meaning": "flag post saves a dashed copy. Use for checkpointing. Distinguish from milestone-type meaning → gantt."
  },
  "churn": {
    "label": "Churn",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "one walks off the edge. Use for churn, attrition. Distinguish from forgetting, cancel."
  },
  "circuit": {
    "label": "Circuit / current",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "battery, wire loop, bulb lights. Use for electricity, current, closed circuit. Distinguish from pipeline, plugin."
  },
  "citation": {
    "label": "Source citation",
    "family": "data",
    "secondary": "data",
    "kind": "client",
    "meaning": "tab out of a book. Use for source citation. Distinguish from retrieval."
  },
  "clarify": {
    "label": "Clarification",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "dashed ghost becomes solid. Use for clarifying question. Distinguish from tooltip."
  },
  "cleanroom": {
    "label": "Cleanroom",
    "family": "interface",
    "secondary": "interface",
    "kind": "security",
    "meaning": "sealed see-through room, filtered air streams down. Use for cleanroom, controlled environment. Distinguish from sandbox (agents)."
  },
  "cli": {
    "label": "Command line",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "dark terminal, blinking cursor. Use for command-line tool, shell access. Distinguish from computer_use (agent driving a machine)."
  },
  "click": {
    "label": "Click / tap",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "cursor pressing a button. Use for tap/click interaction. Distinguish from browser_use (agent clicks)."
  },
  "client": {
    "label": "Frontend",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "browser panel, card slides in. Use for web frontend as a system box. Distinguish from mobile (phone), component (one widget)."
  },
  "cloud": {
    "label": "Cloud",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "lozenge slab drifting over its shadow. Use for cloud, sky, weather in general. Distinguish from rain, emissions (smoke)."
  },
  "cluster": {
    "label": "Cluster",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "three linked cubes. Use for a pool of identical nodes, k8s cluster. Distinguish from swarm (agents), load_balancer (the distributor)."
  },
  "cnc_mill": {
    "label": "CNC mill",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "spindle plunges into the workpiece. Use for milling, drilling, machining centre. Distinguish from lathe (turning), printer_3d."
  },
  "coal": {
    "label": "Coal",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "lumps drop off the chute onto the heap. Use for coal, fossil fuel stock, bulk solid fuel. Distinguish from hopper, silo."
  },
  "coating": {
    "label": "Coating / paint",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "gun sprays, the part takes the colour. Use for painting, powder coat, galvanising, plating. Distinguish from deposition (thin film on wafer)."
  },
  "collector": {
    "label": "Metrics collector",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "samples fall into a gauge box. Use for metrics/telemetry ingestion. Distinguish from ingest (data endpoint), dashboard (display)."
  },
  "collision": {
    "label": "Collision / momentum",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "one puck stops, the other moves off. Use for momentum, conservation, elastic collision. Distinguish from merge."
  },
  "compare": {
    "label": "Compare options",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "balance scale. Use for user compares options. Distinguish from ab_test (experiment), decision (process branch)."
  },
  "compiler": {
    "label": "Compiler / codegen",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "sheets in, dense brick out. Use for compile, transpile, codegen. Distinguish from builder, transform (data reshaping)."
  },
  "complete": {
    "label": "Completion",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "chequered flag rising. Use for end / done. Distinguish from goal (target reached)."
  },
  "compliance": {
    "label": "Compliance",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "shield, check confirms. Use for standing policy, certification, regulatory conformance. Distinguish from approval (one gate), safety (agent guardrail)."
  },
  "component": {
    "label": "UI component",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "brick on a baseplate. Use for a UI component. Distinguish from client (whole frontend)."
  },
  "compositor": {
    "label": "Compositor",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "three slabs registering. Use for rendering/compositing layers, merging views. Distinguish from merge (process join)."
  },
  "computer_use": {
    "label": "Computer use",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "laptop, pointer + key press. Use for agent operates a computer. Distinguish from cli."
  },
  "concept_card": {
    "label": "Concept / definition",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "card on a stand, definition lines appear. Use for a concept, a definition, a term to learn. Distinguish from flashcard (recall)."
  },
  "consolidation": {
    "label": "Memory consolidation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "three cards compress into one block. Use for consolidation, summarisation, compaction. Distinguish from merge, distill."
  },
  "container": {
    "label": "Container",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "ribbed shipping container. Use for Docker/OCI container, packaged runtime. Distinguish from sandbox (isolation for agents), line_haul (physical freight)."
  },
  "context": {
    "label": "Context window",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "window filling. Use for context window. Distinguish from long_context, working_memory."
  },
  "control_panel": {
    "label": "Control panel (PLC / HMI)",
    "family": "operations",
    "secondary": "operations",
    "kind": "client",
    "meaning": "cabinet with a screen, status lights step. Use for PLC, HMI, SCADA, machine controller. Distinguish from dashboard (BI)."
  },
  "conversion": {
    "label": "Conversion",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "visitor passes the gate, comes out green. Use for conversion event, sign-up, purchase. Distinguish from transform, gateway."
  },
  "conveyor": {
    "label": "Conveyor",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "dark belt, items ride along it. Use for belt transfer between stations, any material flow. Distinguish from pipeline (software), line_haul (truck)."
  },
  "coral_reef": {
    "label": "Coral reef",
    "family": "data",
    "secondary": "data",
    "kind": "external",
    "meaning": "fish pass through the coral. Use for reef, marine ecosystem, ocean biodiversity. Distinguish from fish, biodiversity."
  },
  "crane": {
    "label": "Overhead crane",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "trolley carries the load along the beam. Use for overhead crane, hoist, heavy lifting. Distinguish from forklift."
  },
  "crop_field": {
    "label": "Crop field",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "crop comes up in rows. Use for agriculture, arable farming, a field. Distinguish from plant_growth (one plant), harvest."
  },
  "cross_dock": {
    "label": "Cross-dock / hub",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "in one dock, out the other. Use for hub, sortation, transhipment. Distinguish from warehouse, gateway."
  },
  "crusher": {
    "label": "Crusher / mill",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "rock drops in the top, gravel leaves the front. Use for crushing, milling, size reduction, ore prep. Distinguish from grinding (surface finish), tokenizer."
  },
  "crystal": {
    "label": "Crystallisation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "hex crystal grows out of the dish. Use for crystallisation, solidification, lattice. Distinguish from storage."
  },
  "curing": {
    "label": "UV curing",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "UV hood lights, the part sets. Use for UV / resin curing, post-cure. Distinguish from heat_treat (thermal)."
  },
  "customer": {
    "label": "Customer / user",
    "family": "compute",
    "secondary": "compute",
    "kind": "client",
    "meaning": "person with bag. Use for customer, user, buyer. Distinguish from team (staff), lead."
  },
  "dam": {
    "label": "Dam / reservoir",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "wall holds the reservoir, water runs the spillway. Use for dam, reservoir, water storage, flood control. Distinguish from hydro_power (the electricity), gateway."
  },
  "dashboard": {
    "label": "Dashboard",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "panel with three live bars. Use for BI / ops dashboards. Distinguish from kpi (one target), timeseries (the store)."
  },
  "database": {
    "label": "Database",
    "family": "data",
    "secondary": "data",
    "kind": "database",
    "meaning": "three discs, a write drops in. Use for relational/document DB. Distinguish from storage (blobs), timeseries, vector_store."
  },
  "dataset": {
    "label": "Training dataset",
    "family": "compute",
    "secondary": "compute",
    "kind": "storage",
    "meaning": "stack of cards, top one drawn off. Use for training data. Distinguish from synthetic_data, ledger."
  },
  "day_night": {
    "label": "Day and night",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "sun and moon cross the sky in turn. Use for day and night, diurnal cycle, time of day. Distinguish from scheduler, sun."
  },
  "deal": {
    "label": "Deal / contract",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "contract settles, green seal. Use for closed deal, contract, partnership. Distinguish from approval, regulation."
  },
  "debt": {
    "label": "Debt / liability",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "red weight bears down on the slab. Use for liabilities, loans owed, leverage. Distinguish from loan (the lending act)."
  },
  "decay": {
    "label": "Decay / decomposition",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "leaf litter breaks down into soil. Use for decomposition, nutrient cycling, compost. Distinguish from forgetting, fungus."
  },
  "decision": {
    "label": "Decision",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "signpost, token alternates. Use for XOR branch. Distinguish from compare (user), search_tree (agent)."
  },
  "decoder": {
    "label": "Decoder",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "narrow → wide funnel. Use for decoder. Distinguish from encoder."
  },
  "decompose": {
    "label": "Task decomposition",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "cube splits in four. Use for task decomposition. Distinguish from plan."
  },
  "deforestation": {
    "label": "Deforestation",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "trees vanish one by one, stumps remain. Use for deforestation, habitat loss, clearing. Distinguish from logging (the activity), extinction."
  },
  "deposition": {
    "label": "Deposition (CVD / PVD)",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "showerhead rains, a film grows. Use for CVD, PVD, ALD, epitaxy, ion implant (label it). Distinguish from coating (paint on a part)."
  },
  "dice": {
    "label": "Dice / probability",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "die hops and lands on a new face. Use for probability, chance, randomness. Distinguish from ab_test."
  },
  "dicing": {
    "label": "Wafer dicing",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "blade saws the wafer along a street. Use for dicing, singulation. Distinguish from tokenizer."
  },
  "die_bond": {
    "label": "Die attach / chip packaging",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "die placed on the substrate, lid closes. Use for die attach, packaging, encapsulation. Distinguish from packaging (cartons)."
  },
  "diff": {
    "label": "Review changes",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "red row out, green row in. Use for review changes. Distinguish from undo."
  },
  "discovery": {
    "label": "Service discovery",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "radar sweep + blip. Use for service discovery, DNS, registry lookup. Distinguish from registry (the catalogue), search (user search box)."
  },
  "discussion": {
    "label": "Discussion / debate",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "two people take turns speaking. Use for discussion, debate, Socratic dialogue. Distinguish from meeting (a sync), swarm."
  },
  "distill": {
    "label": "Distillation",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "teacher drips into student. Use for distillation. Distinguish from consolidation."
  },
  "distillation": {
    "label": "Distillation / separation",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "vapour rises, runs the condenser, drips down. Use for separation, purification, phase change. Distinguish from filter."
  },
  "dna": {
    "label": "DNA / genetics",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "double helix turns. Use for genetics, heredity, code of life. Distinguish from schema."
  },
  "download": {
    "label": "File download",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "sheet drops into the tray. Use for file download. Distinguish from sink, upload."
  },
  "dune": {
    "label": "Dune / desert",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "sand carried over two mounds. Use for desert, dunes, arid land, sand. Distinguish from hopper, wind."
  },
  "earthquake": {
    "label": "Earthquake",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "ground splits, one side shakes. Use for earthquake, seismic risk, fault. Distinguish from risk (generic), erosion."
  },
  "editor": {
    "label": "Edit / compose",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "pencil drawing a line. Use for compose / edit text. Distinguish from form (submit)."
  },
  "electrolysis": {
    "label": "Electrolysis",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "two electrodes in a bath, gas bubbles off both. Use for electrolysis, electrochemistry, batteries. Distinguish from circuit."
  },
  "embedding": {
    "label": "Embedding",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "card becomes a point in 3-axis space. Use for embedding. Distinguish from vector_store."
  },
  "emissions": {
    "label": "Emissions",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "stack puffs. Use for emissions, pollution, carbon output. Distinguish from carbon_sink (uptake), supplier (a factory)."
  },
  "empty": {
    "label": "Empty state",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "dashed placeholder on a tray. Use for empty state. Distinguish from clarify."
  },
  "encoder": {
    "label": "Encoder",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "wide → narrow funnel. Use for encoder. Distinguish from tokenizer."
  },
  "encryption": {
    "label": "Encryption",
    "family": "data",
    "secondary": "data",
    "kind": "security",
    "meaning": "key turns in a strongbox. Use for encrypt/decrypt. Distinguish from security."
  },
  "energy": {
    "label": "Energy / bounce",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "bouncing ball loses height. Use for energy transfer, dissipation, damping. Distinguish from gradient."
  },
  "environment": {
    "label": "Environment",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "bot hops tile to tile. Use for RL environment. Distinguish from world_model (the sim)."
  },
  "episodic": {
    "label": "Episodic memory",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "one event card on the timeline is recalled. Use for episodic memory, interaction history. Distinguish from memory (generic), dataset."
  },
  "equation": {
    "label": "Equation / algebra",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "a term crosses the equals sign. Use for algebra, rearranging, solving. Distinguish from transfer."
  },
  "equilibrium": {
    "label": "Equilibrium / reversible",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "particles shuttle both ways between two piles. Use for reversible reaction, dynamic equilibrium, balance. Distinguish from transfer (money), compare."
  },
  "erosion": {
    "label": "Erosion",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "cliff loses blocks to the waves. Use for erosion, weathering, coastal retreat. Distinguish from forgetting (memory), scrap."
  },
  "escalation": {
    "label": "Escalation",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "issue climbs the tiers, alarm lights. Use for escalation path, tiered support. Distinguish from alert, handoff."
  },
  "etching": {
    "label": "Etching",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "etchant drips, the layer is eaten away. Use for wet / dry etch, material removal on a wafer. Distinguish from deposition (the reverse)."
  },
  "evaluate": {
    "label": "Evaluation",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "three lights filling. Use for evals / grading. Distinguish from benchmark (leaderboard), quality (goods)."
  },
  "example": {
    "label": "Example / instance",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "a concrete cube drops into the rule's dashed outline. Use for an example, an instance of a rule, abstract → concrete. Distinguish from sample."
  },
  "expense": {
    "label": "Expense / cost",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "top coin leaves the stack along a red arrow. Use for cost, opex, spend line. Distinguish from ad_spend (marketing specifically), tax."
  },
  "experiment": {
    "label": "Experiment / control",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "control and treatment, the treated one responds. Use for an experiment, intervention vs control. Distinguish from ab_test (product), test_tubes."
  },
  "experts": {
    "label": "Mixture of experts",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "router drops coins into three models. Use for mixture of experts. Distinguish from load_balancer."
  },
  "external": {
    "label": "External system",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "cube outside a dashed boundary. Use for third-party system, vendor API. Distinguish from supplier (physical goods), bridge (the adapter)."
  },
  "extinction": {
    "label": "Extinction",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "animal fades, only its outline remains. Use for extinction, species loss, endangered. Distinguish from deforestation, forgetting."
  },
  "extruder": {
    "label": "Extruder",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "profile pushed out of the die plate. Use for extrusion (metal, polymer, ceramic). Distinguish from printer_3d."
  },
  "fanout": {
    "label": "Fan-out",
    "family": "operations",
    "secondary": "operations",
    "kind": "queue",
    "meaning": "hub throwing four tokens. Use for pub/sub broadcast, webhooks to many. Distinguish from parallel (process split), load_balancer (one of N)."
  },
  "fastening": {
    "label": "Fastening / screwdriving",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "driver runs the screw down. Use for screwdriving, bolting, riveting. Distinguish from welding."
  },
  "feedback_loop": {
    "label": "Feedback loop",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "token circles attempt → feedback. Use for feedback, iteration, correction cycles. Distinguish from retry."
  },
  "file_access": {
    "label": "File access",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "sheet drawn from a folder. Use for agent reads/writes files. Distinguish from download."
  },
  "filter": {
    "label": "Filter / sort",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "funnel, one drop passes. Use for filter/sort controls. Distinguish from funnel (marketing stages)."
  },
  "finding": {
    "label": "Finding / result",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "one point stands out of the data. Use for a finding, a result, a discovery. Distinguish from goal, kpi."
  },
  "fine_tune": {
    "label": "Fine-tuning",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "dial on the model, ready light. Use for fine-tuning. Distinguish from learn."
  },
  "first_mile": {
    "label": "First mile / pickup",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "parcel from sender's door onto the truck. Use for pickup, collection. Distinguish from last_mile, upload."
  },
  "fish": {
    "label": "Fish",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "swims through the water, tail beating. Use for a fish, aquatic life. Distinguish from fishery (the catch), coral_reef."
  },
  "fishery": {
    "label": "Fishery",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "line down from a boat, the catch comes up. Use for fishing, fisheries, marine harvest. Distinguish from fish (the animal), last_mile."
  },
  "flashcard": {
    "label": "Flashcard / recall",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "card flips to its answer. Use for recall, memorisation, spaced repetition. Distinguish from concept_card."
  },
  "flask": {
    "label": "Flask / colour change",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "contents change colour. Use for a reaction observed, a result, colour change. Distinguish from titration (measured addition)."
  },
  "flood": {
    "label": "Flood",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "water rises around the house. Use for flood, inundation, rising water. Distinguish from tide, risk."
  },
  "flower": {
    "label": "Flower / bloom",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "petals open. Use for flowering, bloom, spring. Distinguish from pollination, seeds."
  },
  "food_chain": {
    "label": "Food chain / ecosystem",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "energy passes up three sizes. Use for ecosystems, trophic levels, dependencies. Distinguish from pipeline."
  },
  "forecast": {
    "label": "Forecast",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "dashed projection grows beside history. Use for projection, plan vs actual. Distinguish from timeseries, gantt."
  },
  "forest": {
    "label": "Forest",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "four trees, canopies stir. Use for forest, woodland, timber stock. Distinguish from tree (one, growing), protected_area."
  },
  "forgetting": {
    "label": "Forgetting / decay",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "oldest card slides out and fades. Use for decay, eviction, TTL. Distinguish from sink, churn."
  },
  "forklift": {
    "label": "Forklift",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "lifts the load on its forks. Use for in-plant transport, pallet handling. Distinguish from line_haul (truck), crane."
  },
  "form": {
    "label": "Form submission",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "sheet into a slot. Use for form submission. Distinguish from invoice (billing doc), ingest."
  },
  "fraction": {
    "label": "Fraction / proportion",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "sector of a disc fills. Use for fractions, proportion, percentage. Distinguish from segment (audience split)."
  },
  "function": {
    "label": "Function",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "hex block, input drops in, output leaves. Use for serverless function, lambda. Distinguish from service (long-running), tool (agent-invoked)."
  },
  "fungus": {
    "label": "Fungus",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "mushrooms come up. Use for fungi, decomposers, soil life. Distinguish from decay, plant_growth."
  },
  "funnel": {
    "label": "Marketing funnel",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "three in at the top, one out the bottom. Use for marketing/sales funnel stages. Distinguish from filter (UI), conversion (one step)."
  },
  "furnace": {
    "label": "Furnace",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "tall body, door glows, stack. Use for furnace, blast furnace, arc furnace, smelting. Distinguish from heat_treat (tunnel oven for parts)."
  },
  "gantt": {
    "label": "Timeline / plan",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "staggered bars fill in sequence. Use for timeline, roadmap, schedule. Distinguish from pipeline, scheduler."
  },
  "gas_piston": {
    "label": "Gas and piston / pressure",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "piston squeezes particles in a chamber. Use for pressure, gas laws, thermodynamics. Distinguish from press (stamping)."
  },
  "gas_supply": {
    "label": "Process gas supply",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "two bottles, gas runs down the line. Use for process gas, oxygen lance supply, utilities. Distinguish from valve."
  },
  "gateway": {
    "label": "API gateway",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "arch, request passes. Use for API gateway, ingress, reverse proxy. Distinguish from security (auth policy), conversion (sales gate)."
  },
  "geothermal": {
    "label": "Geothermal",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "heat from below comes up as steam. Use for geothermal energy, ground heat. Distinguish from volcano, heat_treat."
  },
  "gesture": {
    "label": "Gesture",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "fingertip swiping a trail. Use for swipe/gesture. Distinguish from click."
  },
  "glacier": {
    "label": "Glacier / ice melt",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "ice shrinks into meltwater. Use for glacier, ice melt, climate change. Distinguish from quench (cooling), snow."
  },
  "goal": {
    "label": "Goal",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "coin drops on a bullseye. Use for objective reached. Distinguish from kpi (business target), complete."
  },
  "gradient": {
    "label": "Gradient descent",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "ball settles in a valley. Use for optimisation."
  },
  "graph_curve": {
    "label": "Graph / function",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "curve drawn on upright axes. Use for functions, plotting, relationships between variables. Distinguish from timeseries, forecast."
  },
  "greenhouse": {
    "label": "Greenhouse",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "plants grow under glass. Use for greenhouse, controlled cultivation, horticulture. Distinguish from cleanroom, crop_field."
  },
  "grinding": {
    "label": "Grinding / polishing",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "wheel turns on the surface, sparks. Use for grinding, polishing, lapping, CMP. Distinguish from crusher (size reduction)."
  },
  "handoff": {
    "label": "Agent handoff",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "baton between two agents. Use for agent hand-off. Distinguish from referral (people)."
  },
  "harvest": {
    "label": "Harvest",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "harvester passes, crop behind is cut. Use for harvest, yield, reaping. Distinguish from crop_field, batch."
  },
  "heart": {
    "label": "Heart / circulation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "beats. Use for circulation, pulse, physiology. Distinguish from probe (heartbeat trace)."
  },
  "heat_treat": {
    "label": "Heat treatment / oven",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "part goes through the tunnel oven, comes out glowing. Use for annealing, tempering, sintering, curing ovens, reflow. Distinguish from furnace (melting), curing (UV)."
  },
  "hiring": {
    "label": "Hiring / onboarding",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "newcomer takes the dashed spot. Use for hiring, onboarding, headcount. Distinguish from spawn."
  },
  "hopper": {
    "label": "Hopper / raw material feed",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "open hopper on legs, granules run out of the neck. Use for raw-material feed, dosing, pellets/powder intake. Distinguish from silo (bulk store), ingest (data)."
  },
  "hydro_power": {
    "label": "Hydro power",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "falling water turns the wheel. Use for hydro-electric power, water energy. Distinguish from dam, waterfall."
  },
  "hypothesis": {
    "label": "Hypothesis",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "dashed claim on the sheet becomes solid. Use for a hypothesis, a claim to test. Distinguish from idea, clarify."
  },
  "idea": {
    "label": "Idea / insight",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "bulb lights. Use for insight, the aha moment, an idea. Distinguish from hypothesis (a testable claim)."
  },
  "inclined_plane": {
    "label": "Inclined plane",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "block slides down a ramp. Use for forces on a slope, friction, resolving vectors. Distinguish from gradient (optimisation)."
  },
  "ingest": {
    "label": "Ingest endpoint",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "card entering a port. Use for data intake endpoint, ETL source. Distinguish from collector (metrics), upload (user action)."
  },
  "injection_mold": {
    "label": "Injection moulding",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "mould opens, part drops out, closes. Use for injection moulding, die casting. Distinguish from casting (open mould)."
  },
  "inventory": {
    "label": "Inventory / stock",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "one box pulled from the rack. Use for stock on hand, SKUs. Distinguish from warehouse (the site), storage."
  },
  "investment": {
    "label": "Investment / capex",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "coins into the ground, an asset rises. Use for capex, funding, R&D spend. Distinguish from loan, launch."
  },
  "invoice": {
    "label": "Invoice / billing",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "bill rises out of the terminal. Use for billing, AR/AP documents. Distinguish from form, checkout."
  },
  "irrigation": {
    "label": "Irrigation",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "sprinkler line waters the rows. Use for irrigation, water use in farming. Distinguish from rain, valve."
  },
  "kanban": {
    "label": "Kanban board",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "card moves across three columns. Use for kanban, WIP board, pull signal, scheduling. Distinguish from gantt (timeline)."
  },
  "keyboard": {
    "label": "Keyboard shortcut",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "keys, one presses. Use for shortcut, typing. Distinguish from computer_use."
  },
  "kpi": {
    "label": "KPI / target",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "standing gauge, needle into the green. Use for KPI, OKR, target. Distinguish from dashboard (many), goal (agent)."
  },
  "lab_notebook": {
    "label": "Lab notebook",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "entry written into the bound book. Use for lab notes, records, documentation. Distinguish from memory, editor."
  },
  "ladle": {
    "label": "Ladle / pour",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "ladle pours a molten stream into the mould. Use for tapping, pouring, transfer of molten metal. Distinguish from casting (the mould filling)."
  },
  "lake": {
    "label": "Lake",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "still water with ripples, a tree on the shore. Use for lake, pond, standing water. Distinguish from reserve (money), tide."
  },
  "landfill": {
    "label": "Landfill / waste",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "heap grows with every load. Use for landfill, waste, disposal. Distinguish from scrap (recycling), sink."
  },
  "laser_cut": {
    "label": "Laser cutter",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "head runs the gantry, cut line follows. Use for laser / plasma / waterjet cutting. Distinguish from powder_bed (laser sintering)."
  },
  "last_mile": {
    "label": "Last mile / delivery",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "courier from van to door, bell lights. Use for final delivery. Distinguish from navigation, first_mile."
  },
  "lathe": {
    "label": "Lathe / turning",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "bar spins about its axis, tool traverses. Use for turning, lathe work. Distinguish from cnc_mill."
  },
  "launch": {
    "label": "Launch",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "rocket lifts off the pad. Use for product launch, go-live, (literal) launch. Distinguish from start (process trigger), air_freight."
  },
  "lead": {
    "label": "Lead generation",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "magnet draws the prospect. Use for lead gen, top of funnel. Distinguish from customer."
  },
  "learn": {
    "label": "Model training",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "bars growing. Use for learning / training as a concept. Distinguish from fine_tune."
  },
  "lecture": {
    "label": "Lecture / teacher",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "speaker at the lectern, a bubble pops. Use for the teacher, a lecture, telling. Distinguish from talk (research presentation), meeting."
  },
  "ledger": {
    "label": "Ledger / accounting",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "entry written in an open book. Use for accounting, bookkeeping, audit trail. Distinguish from dataset, memory."
  },
  "lens": {
    "label": "Lens / focus",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "parallel rays converge to a focus. Use for optics, refraction, focal length. Distinguish from search (magnifier UI), zoom_scale."
  },
  "lever": {
    "label": "Lever / torque",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "beam tilts on a fulcrum. Use for torque, moments, balance of forces. Distinguish from compare (a scale weighing two options)."
  },
  "library": {
    "label": "Library / SDK",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "three books. Use for SDK, shared library. Distinguish from procedural (agent skill library), registry."
  },
  "lightning": {
    "label": "Storm / lightning",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "bolt flashes from a dark cloud. Use for storm, thunder, severe weather. Distinguish from alert (system), energy."
  },
  "line_haul": {
    "label": "Line haul / freight",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "truck runs the road. Use for trunk transport, freight leg. Distinguish from air_freight, container."
  },
  "literature_review": {
    "label": "Literature review",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "scan passes over a shelf of sources. Use for literature review, prior work, survey of the field. Distinguish from library, search."
  },
  "lithography": {
    "label": "Lithography",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "light through the mask prints the pattern. Use for photolithography, exposure, patterning. Distinguish from curing."
  },
  "livestock": {
    "label": "Livestock / pasture",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "animal grazes in a fenced pasture. Use for livestock, grazing, animal farming. Distinguish from food_chain, extinction."
  },
  "load_balancer": {
    "label": "Load balancer",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "distributor dropping onto two receivers. Use for L4/L7 balancing. Distinguish from fanout (to all), orchestrator (agents)."
  },
  "loan": {
    "label": "Loan / credit",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "bank hands a coin to a person, smaller one returns. Use for credit, lending, financing. Distinguish from debt (the burden), investment."
  },
  "logging": {
    "label": "Logging / timber",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "tree falls, stump stays, cut log. Use for logging, timber harvest, felling. Distinguish from deforestation (the loss), scrap."
  },
  "long_context": {
    "label": "Long context",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "sheet unrolls from the scroll. Use for long context, document length. Distinguish from context."
  },
  "magnet": {
    "label": "Magnet / field",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "bar magnet in its field lines, iron drawn to it. Use for magnetism, attraction, fields. Distinguish from discovery (radar)."
  },
  "mastery_steps": {
    "label": "Mastery / levels",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "a learner climbs four levels. Use for mastery, levels, progression. Distinguish from pipeline, mastery."
  },
  "media": {
    "label": "Media loading",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "play wedge + progress. Use for media loading/playback. Distinguish from stream (tokens)."
  },
  "meeting": {
    "label": "Meeting / sync",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "three speak in turn. Use for meeting, sync, committee. Distinguish from orchestrator."
  },
  "memory": {
    "label": "Agent memory",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "memo board. Use for agent memory, generic. Distinguish from episodic / semantic / procedural (specific kinds)."
  },
  "mentor": {
    "label": "Mentor / tutor",
    "family": "data",
    "secondary": "data",
    "kind": "client",
    "meaning": "knowledge passes from the taller to the shorter figure. Use for mentoring, tutoring, coaching. Distinguish from handoff, hiring."
  },
  "merge": {
    "label": "Join / merge",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "two lanes into one. Use for join/synchronise. Distinguish from consolidation (memory), compositor."
  },
  "metrology": {
    "label": "Metrology (CMM)",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "probe touches the part at two points. Use for CMM, dimensional inspection, measurement. Distinguish from quality (pass/fail lens)."
  },
  "microscope": {
    "label": "Microscope",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "slide goes under the objective. Use for magnification, observation of the very small. Distinguish from observe (eye), zoom_scale."
  },
  "migration": {
    "label": "Migration",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "the flock passes over. Use for migration, seasonal movement, routes. Distinguish from bird, navigation."
  },
  "mine": {
    "label": "Mine",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "cart comes out of the hill. Use for mining, a mine, underground extraction. Distinguish from quarry (open pit), ore."
  },
  "misconception": {
    "label": "Misconception / correction",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "wrong dashed idea struck out, right one takes its place. Use for misconceptions, correction, unlearning. Distinguish from cancel, diff."
  },
  "mixer": {
    "label": "Mixer",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "open drum, paddle turns in the mouth. Use for mixing, blending, compounding, batching. Distinguish from reactor (closed vessel with chemistry)."
  },
  "mobile": {
    "label": "Mobile interface",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "phone, notification slides in. Use for mobile app / push. Distinguish from wearable, client."
  },
  "model": {
    "label": "Model inference",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "three layers with nodes. Use for model inference. Distinguish from transformer."
  },
  "molecule": {
    "label": "Molecule",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "ball-and-stick turning on a stand. Use for molecular structure, bonds, compounds. Distinguish from atom, cluster."
  },
  "moon": {
    "label": "Moon / phases",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "phases turn. Use for the moon, lunar cycle, night. Distinguish from day_night, orbit."
  },
  "mountain": {
    "label": "Mountain",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "snow-capped peak, cloud in front. Use for mountains, terrain, elevation. Distinguish from mine (a hill with an entrance), volcano."
  },
  "multimodal": {
    "label": "Multimodal input",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "disc, cube, wedge. Use for mixed input modalities. Distinguish from attach."
  },
  "navigation": {
    "label": "Navigation",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "token along a route to a pin. Use for in-app navigation, wayfinding. Distinguish from last_mile (physical delivery), tracking."
  },
  "nest": {
    "label": "Nest / hatching",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "egg hatches. Use for nesting, hatching, birth, breeding season. Distinguish from spawn, tree."
  },
  "neuron": {
    "label": "Neuron / signal",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "signal runs the axon to the terminals. Use for nervous system, signalling, biological networks. Distinguish from model (neural net), semantic."
  },
  "number_line": {
    "label": "Number line / counting",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "counter hops the ticks. Use for counting, integers, arithmetic. Distinguish from gantt (timeline)."
  },
  "observation": {
    "label": "Observation / record",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "ring pulses on the subject, the record fills. Use for observation, data collection, field notes. Distinguish from observe (agent), collector."
  },
  "observe": {
    "label": "Observation",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "eye. Use for observation step. Distinguish from screen_read."
  },
  "offshore_rig": {
    "label": "Offshore rig / gas",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "platform on legs, flare burns. Use for offshore oil and gas, a platform. Distinguish from oil_well, reactor."
  },
  "oil_well": {
    "label": "Oil well",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "pump jack nods. Use for oil, petroleum extraction, onshore drilling. Distinguish from offshore_rig, gas_supply."
  },
  "operator": {
    "label": "Operator / workstation",
    "family": "operations",
    "secondary": "operations",
    "kind": "client",
    "meaning": "person at the bench works the part. Use for manual station, operator, technician. Distinguish from team, customer."
  },
  "orbit": {
    "label": "Orbit / gravity",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "body circles its primary. Use for gravity, planetary motion, satellites. Distinguish from refresh (turntable), retry."
  },
  "orchestrator": {
    "label": "Orchestrator",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "conductor dispatches to three. Use for multi-agent orchestrator. Distinguish from load_balancer, meeting."
  },
  "ore": {
    "label": "Ore / minerals",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "rock with a metal vein, a chunk lifts. Use for ore, minerals, raw metal. Distinguish from ingot-like steel in casting, storage."
  },
  "packaging": {
    "label": "Packaging",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "item drops in, flaps fold. Use for pack step, kitting. Distinguish from container."
  },
  "paper": {
    "label": "Paper / manuscript",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "manuscript on a stand, a highlight runs down it. Use for a paper, a publication, reading. Distinguish from dataset, invoice."
  },
  "parallel": {
    "label": "Parallel split",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "three tokens from one bar. Use for AND split. Distinguish from fanout (messaging)."
  },
  "payroll": {
    "label": "Payroll / compensation",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "coin lands on each person. Use for payroll, compensation, benefits. Distinguish from transfer."
  },
  "peer_review": {
    "label": "Peer review",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "reviewers mark the manuscript, then it is accepted. Use for peer review, refereeing, acceptance. Distinguish from approval, compliance."
  },
  "pendulum": {
    "label": "Pendulum / oscillation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "bob swings from a frame. Use for oscillation, period, simple harmonic motion. Distinguish from wait (a timer), scheduler."
  },
  "periodic_table": {
    "label": "Periodic table / element",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "grid of tiles, one lit at a time. Use for elements, the periodic table, classification. Distinguish from schema."
  },
  "petri_dish": {
    "label": "Petri dish / culture",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "colonies grow one after another. Use for culture, microbiology, growth over time. Distinguish from spawn."
  },
  "ph_indicator": {
    "label": "pH indicator",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "strip dips and takes a colour. Use for pH, acids and bases, a test that reads out. Distinguish from quality (inspection)."
  },
  "photosynthesis": {
    "label": "Photosynthesis",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "light in, oxygen bubbles out of the leaf. Use for photosynthesis, primary production. Distinguish from plant_growth, solar_panel."
  },
  "pipeline": {
    "label": "Build / delivery",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "three ascending steps. Use for CI/CD, build & delivery chain. Distinguish from assembly (physical line), gantt (schedule)."
  },
  "plan": {
    "label": "Task planning",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "path across stepping stones. Use for task planning. Distinguish from search_tree, strategy. Represents an explicit workflow or artifact, never private model reasoning."
  },
  "plant_growth": {
    "label": "Plant growth",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "shoot rises and unfolds leaves. Use for photosynthesis, growth, development. Distinguish from learn (bars)."
  },
  "plugin": {
    "label": "Plugin / extension",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "plug into a socket. Use for extension, add-on. Distinguish from bridge (adapter), tool (agent tool call)."
  },
  "pollination": {
    "label": "Pollination",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "bee goes flower to flower. Use for pollination, pollinators, mutual dependence. Distinguish from handoff, butterfly."
  },
  "poster": {
    "label": "Poster session",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "easel board, the presenter points at panels. Use for poster session, a poster. Distinguish from talk, dashboard."
  },
  "powder_bed": {
    "label": "Powder bed (SLS / SLM)",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "laser sinters a track across the powder. Use for SLS, SLM, DMLS, binder jetting. Distinguish from laser_cut."
  },
  "practice_loop": {
    "label": "Practice loop",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "token rounds three stations. Use for learn – practise – review, deliberate practice. Distinguish from feedback_loop, self_improve."
  },
  "press": {
    "label": "Press / stamping",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "ram comes down on the blank. Use for stamping, forging, pressing, punching. Distinguish from compiler (software), bending."
  },
  "preview": {
    "label": "Detail preview",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "card lifts and expands. Use for detail preview, hover card. Distinguish from tooltip."
  },
  "pricing": {
    "label": "Pricing",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "hanging tag swings. Use for price, tariff, discount. Distinguish from checkout."
  },
  "printer_3d": {
    "label": "3D printer (FDM)",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "part grows under the head, head lifts with it. Use for FDM / FFF printing, any additive step. Distinguish from powder_bed, extruder."
  },
  "prism": {
    "label": "Prism / dispersion",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "one beam in, three out. Use for dispersion, spectrum, splitting into components. Distinguish from parallel (process split)."
  },
  "probe": {
    "label": "Health probe",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "heartbeat trace. Use for health check, liveness. Distinguish from alert (when it fails), tracking (parcels)."
  },
  "procedural": {
    "label": "Procedural memory / skill",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "skill cartridge slots into the rack. Use for procedural memory, skills, playbooks. Distinguish from library, tool."
  },
  "profit": {
    "label": "Profit / margin",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "green margin grows on the cost bar. Use for margin, EBITDA, bottom line. Distinguish from revenue."
  },
  "projectile": {
    "label": "Projectile motion",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "ball flies a parabola to a target. Use for kinematics, trajectory, gravity on a moving body. Distinguish from goal (a target reached), launch."
  },
  "proof": {
    "label": "Proof",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "statements step up to a sealed conclusion. Use for proof, deduction, QED. Distinguish from reasoning (agent chain), approval."
  },
  "protected_area": {
    "label": "Protected area / conservation",
    "family": "data",
    "secondary": "data",
    "kind": "security",
    "meaning": "dashed boundary around the trees, a sign. Use for conservation, a reserve, protected land. Distinguish from external (a system boundary), compliance."
  },
  "pulley": {
    "label": "Pulley",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "rope over a wheel lifts a load. Use for mechanical advantage, tension. Distinguish from crane (industrial lifting)."
  },
  "quality": {
    "label": "Quality inspection",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "lens passes over the item, pass light. Use for QA/QC inspection. Distinguish from evaluate (models), compliance."
  },
  "quarry": {
    "label": "Quarry",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "block lifted out of a stepped pit. Use for quarrying, stone, aggregate, open-pit extraction. Distinguish from mine, crusher."
  },
  "quench": {
    "label": "Quench / cooling",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "hot part lowered into the tank, steam. Use for quenching, cooling bath, plating / washing bath (label it). Distinguish from reserve (tank of cash)."
  },
  "query": {
    "label": "Query engine",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "request card in, result card out of a store. Use for query engine, SQL layer. Distinguish from search (UI), retrieval (agent RAG)."
  },
  "queue": {
    "label": "Message queue",
    "family": "operations",
    "secondary": "operations",
    "kind": "queue",
    "meaning": "cubes on a rail. Use for message queue, backlog. Distinguish from bottleneck (constrained throughput), stream (continuous)."
  },
  "quiz": {
    "label": "Quiz / assessment",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "answers ticked one by one. Use for a quiz, a test, checking understanding. Distinguish from evaluate (agent), survey."
  },
  "rain": {
    "label": "Rain",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "drops from a cloud into a puddle. Use for rain, precipitation, rainfall. Distinguish from irrigation (man-made), snow."
  },
  "rating": {
    "label": "Rating / feedback",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "stars fill in turn. Use for reviews, NPS, CSAT. Distinguish from rlhf, evaluate."
  },
  "reach": {
    "label": "Reach / audience",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "mast broadcasts over an audience. Use for reach, impressions, awareness. Distinguish from fanout (systems), remote_control."
  },
  "reaction": {
    "label": "Reaction A + B → AB",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "A and B slide together and become AB. Use for synthesis, chemical change, combining. Distinguish from merge (process join)."
  },
  "reactor": {
    "label": "Reactor / vessel",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "stirred closed vessel, bubbles in the sight glass. Use for chemical reactor, electrolysis cell, digester. Distinguish from mixer (open drum)."
  },
  "reasoning": {
    "label": "Reasoning chain",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "chain lights in order, last is green. Use for chain of thought, multi-step reasoning. Distinguish from plan, pipeline. Represents an explicit workflow or artifact, never private model reasoning."
  },
  "referral": {
    "label": "Referral",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "token passed, receiver lights. Use for referral, word of mouth. Distinguish from handoff (agents)."
  },
  "reflect": {
    "label": "Reflection",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "bot and its dashed mirror image. Use for reflection. Distinguish from self_improve. Represents an explicit workflow or artifact, never private model reasoning."
  },
  "refresh": {
    "label": "Refresh",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "turntable. Use for refresh/reload. Distinguish from retry (after failure)."
  },
  "registry": {
    "label": "Registry / catalog",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "cabinet, drawer slides. Use for catalogue, artefact/schema registry. Distinguish from discovery (lookup), library."
  },
  "regulation": {
    "label": "Regulation / legal",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "gavel strikes. Use for law, legal, court, ruling. Distinguish from compliance, deal."
  },
  "remote_control": {
    "label": "Remote control",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "handset signal to a device. Use for remote control, IoT. Distinguish from reach (broadcast to people)."
  },
  "replication": {
    "label": "Replication",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "second lab reproduces the result, the two match. Use for replication, reproducibility. Distinguish from cluster, compare."
  },
  "reserve": {
    "label": "Cash reserve / balance",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "tank with a sight glass, level breathes. Use for cash balance, runway, treasury. Distinguish from capacity (goods)."
  },
  "retrieval": {
    "label": "Knowledge retrieval",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "cube lifted by a claw. Use for RAG retrieval. Distinguish from query, vector_store."
  },
  "retry": {
    "label": "Retry / correction",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "car lapping a circuit. Use for retry/correction loop. Distinguish from refresh, self_improve."
  },
  "returns": {
    "label": "Returns / reverse logistics",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "parcel back along the lane into the hatch. Use for RMA, reverse logistics. Distinguish from undo, retry."
  },
  "revenue": {
    "label": "Revenue / income",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "coin drops onto the stack. Use for income, sales revenue, top line. Distinguish from profit (after cost), cashflow (movement)."
  },
  "risk": {
    "label": "Risk",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "block teeters under a hot mark. Use for risk, exposure, fragility. Distinguish from alert (already firing)."
  },
  "river": {
    "label": "River",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "water runs the meander. Use for river, stream, flow of water across land. Distinguish from stream (data), pipeline."
  },
  "rlhf": {
    "label": "RLHF",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "green reward drops onto the model. Use for RLHF / preference. Distinguish from rating (users)."
  },
  "robot_arm": {
    "label": "Robot arm",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "arm swings between two stations. Use for industrial robot, pick-and-place, automation cell. Distinguish from assembly (the line)."
  },
  "rolling_mill": {
    "label": "Rolling mill",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "thick slab in between the rolls, thin sheet out. Use for rolling, calendering, thickness reduction. Distinguish from press (stamping), extruder."
  },
  "runtime": {
    "label": "Runtime / engine",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "engine block with pistons. Use for VM/runtime/engine. Distinguish from service, worker."
  },
  "safety": {
    "label": "Safety check",
    "family": "interface",
    "secondary": "interface",
    "kind": "security",
    "meaning": "boom gate. Use for guardrail. Distinguish from compliance."
  },
  "sample": {
    "label": "Sample / sampling",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "three cubes lifted from a grid of nine. Use for sampling, a sample of a population, statistics. Distinguish from example, test_tubes."
  },
  "sandbox": {
    "label": "Code sandbox",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "bot inside a see-through enclosure. Use for isolated execution. Distinguish from container."
  },
  "scheduler": {
    "label": "Scheduler",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "alarm clock. Use for cron, timers. Distinguish from wait (delay step), gantt (plan)."
  },
  "schema": {
    "label": "Data model",
    "family": "data",
    "secondary": "data",
    "kind": "database",
    "meaning": "two tables, link draws. Use for data model, ERD. Distinguish from semantic (knowledge graph), embedding."
  },
  "score": {
    "label": "Score / progress",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "progress bar fills to the star. Use for a score, progress, achievement. Distinguish from kpi, rating."
  },
  "scrap": {
    "label": "Scrap / recycling",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "offcuts drop off the chute into the bin. Use for scrap, offcuts, recycling loop, yield loss. Distinguish from returns (customer returns)."
  },
  "scraper": {
    "label": "Scraper / exporter",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "rows lifted off a page into a box. Use for web scraping, export. Distinguish from ingest, browser_use (agent)."
  },
  "screen_read": {
    "label": "Screen reading",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "scan line sweeps a screen. Use for agent reads screen. Distinguish from camera_input."
  },
  "search": {
    "label": "Search input",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "lens over 2×2 cells. Use for search box. Distinguish from query (engine), discovery."
  },
  "search_tree": {
    "label": "Search tree / planning",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "chosen path lights root to leaf. Use for tree search, MCTS, planning over branches. Distinguish from plan, decision."
  },
  "seasons": {
    "label": "Seasons",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "canopy fills and bares, leaves fall. Use for seasons, annual cycle, phenology. Distinguish from day_night, scheduler."
  },
  "security": {
    "label": "Identity / policy",
    "family": "interface",
    "secondary": "interface",
    "kind": "security",
    "meaning": "padlock, shackle lifts. Use for identity, auth, policy. Distinguish from encryption (data at rest), compliance (governance)."
  },
  "seeds": {
    "label": "Seeds / dispersal",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "seeds blow off the head. Use for seed dispersal, spreading, propagation. Distinguish from spawn, fanout."
  },
  "segment": {
    "label": "Segmentation",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "one audience splits in two. Use for segmentation, cohorts, personas. Distinguish from decompose, parallel."
  },
  "self_improve": {
    "label": "Self-improvement",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "output loops into its own head. Use for self-improvement loop. Distinguish from retry, reflect. Represents an explicit workflow or artifact, never private model reasoning."
  },
  "semantic": {
    "label": "Semantic memory",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "graph gains a node and links. Use for semantic memory, facts, knowledge graph. Distinguish from schema."
  },
  "sensor": {
    "label": "Sensor / detection",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "item breaks the beam as it passes. Use for sensors, detection, counting, IoT edge. Distinguish from probe (health), quality."
  },
  "sequence": {
    "label": "Sequence / pattern",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "1, 2, 3 stacks and the next term appears. Use for sequences, patterns, induction. Distinguish from learn."
  },
  "service": {
    "label": "Service",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "rack with LEDs. Use for a microservice / backend service. Distinguish from runtime, worker."
  },
  "session": {
    "label": "User session",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "keycard tapping a pad. Use for login/session. Distinguish from security."
  },
  "silo": {
    "label": "Silo / bulk store",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "tall bin with a sight glass, level drops through the outlet. Use for bulk storage of powder, grain, cement, pellets. Distinguish from reserve (cash), storage (blobs)."
  },
  "sink": {
    "label": "Sink / egress",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "token down a drain. Use for egress, dead-letter, log sink. Distinguish from download (user), forgetting (memory decay)."
  },
  "snow": {
    "label": "Snow",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "flakes settle on a white ground. Use for snow, winter, cold. Distinguish from glacier (ice), rain."
  },
  "solar_panel": {
    "label": "Solar panel",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "tilted panel, light in, current out. Use for solar power, photovoltaics. Distinguish from sun, accelerator (chip)."
  },
  "sourcing": {
    "label": "Sourcing / vendor selection",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "selector settles on one of three. Use for procurement, vendor selection. Distinguish from decision."
  },
  "spawn": {
    "label": "Spawn sub-agent",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "child rises from a hatch. Use for spawn sub-agent. Distinguish from hiring (people)."
  },
  "spool": {
    "label": "Filament spool / feedstock",
    "family": "compute",
    "secondary": "compute",
    "kind": "storage",
    "meaning": "filament spool unwinding, flange turns. Use for filament / wire / feedstock reel (FDM, wire feed). Distinguish from hopper (loose material)."
  },
  "spring_mass": {
    "label": "Spring and mass",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "block on a coil that compresses and extends. Use for Hooke's law, elasticity, restoring force. Distinguish from pendulum."
  },
  "start": {
    "label": "Start / trigger",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "traffic light goes green. Use for start/trigger event. Distinguish from launch (product/rocket)."
  },
  "state": {
    "label": "UI state change",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "slide toggle. Use for UI state change. Distinguish from decision."
  },
  "step": {
    "label": "Process step",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "gate on a rail. Use for generic process step. Distinguish from assembly."
  },
  "storage": {
    "label": "Object storage",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "2×2 cubes. Use for object/blob storage. Distinguish from database, warehouse (goods)."
  },
  "storefront": {
    "label": "Store / point of sale",
    "family": "operations",
    "secondary": "operations",
    "kind": "client",
    "meaning": "awning, customer walks in. Use for retail store, POS site, branch. Distinguish from checkout (UI), customer."
  },
  "strata": {
    "label": "Strata / geology",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "layered block, one band picked out. Use for geology, rock layers, sediment, deep time. Distinguish from aquifer, dataset."
  },
  "strategy": {
    "label": "Strategy / direction",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "compass needle finds its heading. Use for strategy, direction, north star. Distinguish from plan (agent), navigation."
  },
  "stream": {
    "label": "Streaming response",
    "family": "compute",
    "secondary": "compute",
    "kind": "client",
    "meaning": "rows arriving. Use for streaming tokens. Distinguish from media."
  },
  "subscription": {
    "label": "Subscription / recurring",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "coin circles the recurring ring. Use for recurring billing, SaaS revenue. Distinguish from revenue."
  },
  "sun": {
    "label": "Sun / sunlight",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "red-hot disc, rays breathe. Use for sunlight, solar energy input, daytime, heat. Distinguish from idea (a bulb), day_night."
  },
  "supplier": {
    "label": "Supplier / factory",
    "family": "operations",
    "secondary": "operations",
    "kind": "client",
    "meaning": "factory pushes a crate out. Use for vendor, plant, origin of goods. Distinguish from external (software), sourcing (choosing)."
  },
  "survey": {
    "label": "Survey",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "respondents each send an answer to the form. Use for survey, questionnaire, polling. Distinguish from quiz, rating."
  },
  "swarm": {
    "label": "Agent swarm",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "message circulates between three bots. Use for agent swarm. Distinguish from cluster, team."
  },
  "symmetry": {
    "label": "Symmetry / reflection",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "shape folds over the axis onto its image. Use for symmetry, reflection, transformations. Distinguish from reflect (agent), compare."
  },
  "synthetic_data": {
    "label": "Synthetic data",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "model prints cards onto a stack. Use for synthetic/generated data. Distinguish from dataset."
  },
  "talk": {
    "label": "Talk / presentation",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "presenter and a screen whose chart builds. Use for a talk, conference presentation. Distinguish from lecture (teaching), meeting."
  },
  "tax": {
    "label": "Tax",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "top coin into the collector's slot. Use for tax, duties, levies. Distinguish from expense."
  },
  "team": {
    "label": "Team",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "three people, ripple. Use for team, department, staff. Distinguish from swarm, customer."
  },
  "test_tubes": {
    "label": "Test tubes / samples",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "rack of three, a drop fills one. Use for samples, trials, comparing conditions. Distinguish from sample (statistical)."
  },
  "thermometer": {
    "label": "Thermometer / temperature",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "column rises and falls. Use for temperature, heat. Distinguish from kpi (a gauge of a target)."
  },
  "tide": {
    "label": "Tide / shore",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "water comes up the shore and back. Use for tide, coast, sea level. Distinguish from wave (physics), flood."
  },
  "timeseries": {
    "label": "Time-series store",
    "family": "data",
    "secondary": "data",
    "kind": "database",
    "meaning": "four live bars. Use for metrics/time-series store. Distinguish from dashboard (display), forecast."
  },
  "titration": {
    "label": "Titration",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "drops from a burette, indicator turns. Use for quantitative analysis, measured addition to an end point. Distinguish from flask."
  },
  "tokenizer": {
    "label": "Tokenizer",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "blade cuts a bar into coins. Use for tokenisation. Distinguish from decompose."
  },
  "tool": {
    "label": "Tool invocation",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "wrench on a bolt. Use for tool call. Distinguish from plugin, function."
  },
  "tooltip": {
    "label": "Contextual help",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "info tag over a button. Use for contextual help. Distinguish from preview, clarify."
  },
  "tracking": {
    "label": "Tracking / visibility",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "pin bobs over the parcel. Use for shipment visibility, ETA. Distinguish from probe, discovery."
  },
  "transfer": {
    "label": "Transfer / settlement",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "coin arcs between two accounts. Use for payment, settlement, remittance. Distinguish from cashflow, payroll."
  },
  "transform": {
    "label": "Data transformation",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "cube through a membrane comes out bigger. Use for data transformation. Distinguish from compiler, conversion."
  },
  "transformer": {
    "label": "Transformer",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "hex layers on a rail. Use for transformer architecture. Distinguish from model."
  },
  "tree": {
    "label": "Tree / growth",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "grows from a sapling. Use for a tree, growth, maturity. Distinguish from forest, plant_growth."
  },
  "undo": {
    "label": "Undo / restore",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "eraser wiping a bar. Use for undo/restore. Distinguish from diff, retry."
  },
  "upload": {
    "label": "File upload",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "sheet rises out of the tray. Use for file upload. Distinguish from ingest (system side)."
  },
  "valve": {
    "label": "Valve / flow control",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "flow in the pipe, handwheel turns a quarter. Use for valve, flow control, any pipe junction. Distinguish from gateway (software)."
  },
  "vector": {
    "label": "Vector",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "arrow turns in the plane. Use for vectors, direction and magnitude, forces as arrows. Distinguish from navigation."
  },
  "vector_store": {
    "label": "Vector store",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "query pulses, nearest neighbours link. Use for vector DB, ANN index. Distinguish from embedding, database."
  },
  "venn": {
    "label": "Venn / sets",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "two sets slide together, the overlap appears. Use for sets, intersection, logic. Distinguish from merge, compare."
  },
  "voice": {
    "label": "Voice input",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "microphone. Use for voice input. Distinguish from audio_output."
  },
  "volcano": {
    "label": "Volcano",
    "family": "interface",
    "secondary": "interface",
    "kind": "external",
    "meaning": "lava rises from the crater. Use for volcano, eruption, geothermal heat at source. Distinguish from furnace, geothermal (harnessed)."
  },
  "wafer": {
    "label": "Wafer",
    "family": "interface",
    "secondary": "interface",
    "kind": "storage",
    "meaning": "die grid, the stepper visits one die after another. Use for wafer as an object, wafer start, lot. Distinguish from dataset."
  },
  "wafer_test": {
    "label": "Wafer test / probe",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "probe card touches down, pass light. Use for wafer probe, final test, electrical test. Distinguish from quality (visual inspection), probe (health check)."
  },
  "wait": {
    "label": "Wait / delay",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "hourglass. Use for delay, timer event. Distinguish from scheduler."
  },
  "warehouse": {
    "label": "Warehouse / inbound",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "crate in through the roller door. Use for DC, fulfilment centre, inbound. Distinguish from inventory, cross_dock."
  },
  "water_cycle": {
    "label": "Water cycle",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "evaporation off the sea, rain over the mountain. Use for the water cycle, evaporation and precipitation. Distinguish from refresh, feedback_loop."
  },
  "waterfall": {
    "label": "Waterfall",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "water drops off a ledge into a pool. Use for waterfall, drop, hydraulic head. Distinguish from hydro_power (harnessed), sink."
  },
  "wave": {
    "label": "Wave",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "travelling wave on a rope. Use for wave motion, frequency, wavelength, sound. Distinguish from stream (data), probe (heartbeat)."
  },
  "wearable": {
    "label": "Wearable interface",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "slim watch, notification pulses. Use for watch/wearable. Distinguish from mobile."
  },
  "welding": {
    "label": "Welding",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "torch runs the seam, arc flickers. Use for welding, brazing, joining. Distinguish from fastening (mechanical join)."
  },
  "well": {
    "label": "Well / water supply",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "bucket comes up the shaft. Use for a well, water supply, drawing water. Distinguish from aquifer (the source), storage."
  },
  "wetland": {
    "label": "Wetland",
    "family": "data",
    "secondary": "data",
    "kind": "external",
    "meaning": "reeds in shallow water, a heron. Use for wetland, marsh, habitat. Distinguish from lake, river."
  },
  "whiteboard": {
    "label": "Whiteboard / explanation",
    "family": "data",
    "secondary": "data",
    "kind": "client",
    "meaning": "marker writes across the board. Use for an explanation, a lesson, working something out. Distinguish from editor (a UI)."
  },
  "wind": {
    "label": "Wind",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "streaks pass, a flag waves. Use for wind, air movement, weather front. Distinguish from wind_turbine (energy), stream."
  },
  "wind_turbine": {
    "label": "Wind turbine",
    "family": "interface",
    "secondary": "interface",
    "kind": "service",
    "meaning": "rotor turns. Use for wind power, renewable energy. Distinguish from wind (the weather), refresh."
  },
  "worker": {
    "label": "Background worker",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "gear on a machine. Use for background job, worker pool. Distinguish from service, orchestrator."
  },
  "working_memory": {
    "label": "Working memory / scratchpad",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "scratchpad fills then wipes. Use for scratchpad, short-term state. Distinguish from context."
  },
  "world_model": {
    "label": "World model / simulation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "dashed twin hovers over the world. Use for world model, simulator, digital twin. Distinguish from environment."
  },
  "zoom_scale": {
    "label": "Zoom / scale",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "small thing grows to fill the frame. Use for scale, zooming in, micro ↔ macro. Distinguish from lens, preview."
  }
} as const;
export const isometryIndex=[
  {
    "id": "ab_test",
    "label": "A/B test",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "accelerator",
    "label": "Accelerator / GPU",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "ad_spend",
    "label": "Ad spend",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "air_freight",
    "label": "Air freight / launch cargo",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "alert",
    "label": "Alerting",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "analogy",
    "label": "Analogy",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "andon",
    "label": "Andon / status light",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "angle",
    "label": "Angle / geometry",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "approval",
    "label": "Human approval",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "aquifer",
    "label": "Aquifer / groundwater",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "assembly",
    "label": "Assembly line",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "atom",
    "label": "Atom",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "attach",
    "label": "Attach context",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "attention",
    "label": "Attention",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "audio_output",
    "label": "Spoken response",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "batch",
    "label": "Batch processing",
    "group": "process",
    "family": "violet"
  },
  {
    "id": "beaker",
    "label": "Beaker / solution",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "before_after",
    "label": "Before / after",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "benchmark",
    "label": "Benchmark / leaderboard",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "bending",
    "label": "Bending / press brake",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "biodiversity",
    "label": "Biodiversity",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "bird",
    "label": "Bird",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "bottleneck",
    "label": "Bottleneck / constraint",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "brand",
    "label": "Brand",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "bridge",
    "label": "Adapter / bridge",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "browser_use",
    "label": "Browser use",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "budget",
    "label": "Budget allocation",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "builder",
    "label": "Builder",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "burner",
    "label": "Burner / heat",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "butterfly",
    "label": "Butterfly / insect",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "cache",
    "label": "Cache",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "camera_input",
    "label": "Camera capture",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "campaign",
    "label": "Campaign",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "cancel",
    "label": "Stop / cancel",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "capacity",
    "label": "Capacity / utilisation",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "carbon_sink",
    "label": "Carbon sink",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "cashflow",
    "label": "Cash flow",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "casting",
    "label": "Casting / mould fill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "catalyst",
    "label": "Catalyst",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "cause_effect",
    "label": "Cause and effect",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "cell_division",
    "label": "Cell division",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "checkout",
    "label": "Checkout",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "checkpoint",
    "label": "Checkpoint",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "churn",
    "label": "Churn",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "circuit",
    "label": "Circuit / current",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "citation",
    "label": "Source citation",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "clarify",
    "label": "Clarification",
    "group": "ai",
    "family": "blue"
  },
  {
    "id": "cleanroom",
    "label": "Cleanroom",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "cli",
    "label": "Command line",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "click",
    "label": "Click / tap",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "client",
    "label": "Frontend",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "cloud",
    "label": "Cloud",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "cluster",
    "label": "Cluster",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "cnc_mill",
    "label": "CNC mill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "coal",
    "label": "Coal",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "coating",
    "label": "Coating / paint",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "collector",
    "label": "Metrics collector",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "collision",
    "label": "Collision / momentum",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "compare",
    "label": "Compare options",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "compiler",
    "label": "Compiler / codegen",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "complete",
    "label": "Completion",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "compliance",
    "label": "Compliance",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "component",
    "label": "UI component",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "compositor",
    "label": "Compositor",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "computer_use",
    "label": "Computer use",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "concept_card",
    "label": "Concept / definition",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "consolidation",
    "label": "Memory consolidation",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "container",
    "label": "Container",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "context",
    "label": "Context window",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "control_panel",
    "label": "Control panel (PLC / HMI)",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "conversion",
    "label": "Conversion",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "conveyor",
    "label": "Conveyor",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "coral_reef",
    "label": "Coral reef",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "crane",
    "label": "Overhead crane",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "crop_field",
    "label": "Crop field",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "cross_dock",
    "label": "Cross-dock / hub",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "crusher",
    "label": "Crusher / mill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "crystal",
    "label": "Crystallisation",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "curing",
    "label": "UV curing",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "customer",
    "label": "Customer / user",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "dam",
    "label": "Dam / reservoir",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "dashboard",
    "label": "Dashboard",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "database",
    "label": "Database",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "dataset",
    "label": "Training dataset",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "day_night",
    "label": "Day and night",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "deal",
    "label": "Deal / contract",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "debt",
    "label": "Debt / liability",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "decay",
    "label": "Decay / decomposition",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "decision",
    "label": "Decision",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "decoder",
    "label": "Decoder",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "decompose",
    "label": "Task decomposition",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "deforestation",
    "label": "Deforestation",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "deposition",
    "label": "Deposition (CVD / PVD)",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "dice",
    "label": "Dice / probability",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "dicing",
    "label": "Wafer dicing",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "die_bond",
    "label": "Die attach / chip packaging",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "diff",
    "label": "Review changes",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "discovery",
    "label": "Service discovery",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "discussion",
    "label": "Discussion / debate",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "distill",
    "label": "Distillation",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "distillation",
    "label": "Distillation / separation",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "dna",
    "label": "DNA / genetics",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "download",
    "label": "File download",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "dune",
    "label": "Dune / desert",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "earthquake",
    "label": "Earthquake",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "editor",
    "label": "Edit / compose",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "electrolysis",
    "label": "Electrolysis",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "embedding",
    "label": "Embedding",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "emissions",
    "label": "Emissions",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "empty",
    "label": "Empty state",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "encoder",
    "label": "Encoder",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "encryption",
    "label": "Encryption",
    "group": "process",
    "family": "teal"
  },
  {
    "id": "energy",
    "label": "Energy / bounce",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "environment",
    "label": "Environment",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "episodic",
    "label": "Episodic memory",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "equation",
    "label": "Equation / algebra",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "equilibrium",
    "label": "Equilibrium / reversible",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "erosion",
    "label": "Erosion",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "escalation",
    "label": "Escalation",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "etching",
    "label": "Etching",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "evaluate",
    "label": "Evaluation",
    "group": "ai",
    "family": "amber"
  },
  {
    "id": "example",
    "label": "Example / instance",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "expense",
    "label": "Expense / cost",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "experiment",
    "label": "Experiment / control",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "experts",
    "label": "Mixture of experts",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "external",
    "label": "External system",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "extinction",
    "label": "Extinction",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "extruder",
    "label": "Extruder",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "fanout",
    "label": "Fan-out",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "fastening",
    "label": "Fastening / screwdriving",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "feedback_loop",
    "label": "Feedback loop",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "file_access",
    "label": "File access",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "filter",
    "label": "Filter / sort",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "finding",
    "label": "Finding / result",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "fine_tune",
    "label": "Fine-tuning",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "first_mile",
    "label": "First mile / pickup",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "fish",
    "label": "Fish",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "fishery",
    "label": "Fishery",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "flashcard",
    "label": "Flashcard / recall",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "flask",
    "label": "Flask / colour change",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "flood",
    "label": "Flood",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "flower",
    "label": "Flower / bloom",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "food_chain",
    "label": "Food chain / ecosystem",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "forecast",
    "label": "Forecast",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "forest",
    "label": "Forest",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "forgetting",
    "label": "Forgetting / decay",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "forklift",
    "label": "Forklift",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "form",
    "label": "Form submission",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "fraction",
    "label": "Fraction / proportion",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "function",
    "label": "Function",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "fungus",
    "label": "Fungus",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "funnel",
    "label": "Marketing funnel",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "furnace",
    "label": "Furnace",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "gantt",
    "label": "Timeline / plan",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "gas_piston",
    "label": "Gas and piston / pressure",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "gas_supply",
    "label": "Process gas supply",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "gateway",
    "label": "API gateway",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "geothermal",
    "label": "Geothermal",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "gesture",
    "label": "Gesture",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "glacier",
    "label": "Glacier / ice melt",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "goal",
    "label": "Goal",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "gradient",
    "label": "Gradient descent",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "graph_curve",
    "label": "Graph / function",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "greenhouse",
    "label": "Greenhouse",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "grinding",
    "label": "Grinding / polishing",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "handoff",
    "label": "Agent handoff",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "harvest",
    "label": "Harvest",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "heart",
    "label": "Heart / circulation",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "heat_treat",
    "label": "Heat treatment / oven",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "hiring",
    "label": "Hiring / onboarding",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "hopper",
    "label": "Hopper / raw material feed",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "hydro_power",
    "label": "Hydro power",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "hypothesis",
    "label": "Hypothesis",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "idea",
    "label": "Idea / insight",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "inclined_plane",
    "label": "Inclined plane",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "ingest",
    "label": "Ingest endpoint",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "injection_mold",
    "label": "Injection moulding",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "inventory",
    "label": "Inventory / stock",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "investment",
    "label": "Investment / capex",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "invoice",
    "label": "Invoice / billing",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "irrigation",
    "label": "Irrigation",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "kanban",
    "label": "Kanban board",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "keyboard",
    "label": "Keyboard shortcut",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "kpi",
    "label": "KPI / target",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "lab_notebook",
    "label": "Lab notebook",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "ladle",
    "label": "Ladle / pour",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "lake",
    "label": "Lake",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "landfill",
    "label": "Landfill / waste",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "laser_cut",
    "label": "Laser cutter",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "last_mile",
    "label": "Last mile / delivery",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "lathe",
    "label": "Lathe / turning",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "launch",
    "label": "Launch",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "lead",
    "label": "Lead generation",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "learn",
    "label": "Model training",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "lecture",
    "label": "Lecture / teacher",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "ledger",
    "label": "Ledger / accounting",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "lens",
    "label": "Lens / focus",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "lever",
    "label": "Lever / torque",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "library",
    "label": "Library / SDK",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "lightning",
    "label": "Storm / lightning",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "line_haul",
    "label": "Line haul / freight",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "literature_review",
    "label": "Literature review",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "lithography",
    "label": "Lithography",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "livestock",
    "label": "Livestock / pasture",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "load_balancer",
    "label": "Load balancer",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "loan",
    "label": "Loan / credit",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "logging",
    "label": "Logging / timber",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "long_context",
    "label": "Long context",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "magnet",
    "label": "Magnet / field",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "mastery_steps",
    "label": "Mastery / levels",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "media",
    "label": "Media loading",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "meeting",
    "label": "Meeting / sync",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "memory",
    "label": "Agent memory",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "mentor",
    "label": "Mentor / tutor",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "merge",
    "label": "Join / merge",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "metrology",
    "label": "Metrology (CMM)",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "microscope",
    "label": "Microscope",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "migration",
    "label": "Migration",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "mine",
    "label": "Mine",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "misconception",
    "label": "Misconception / correction",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "mixer",
    "label": "Mixer",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "mobile",
    "label": "Mobile interface",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "model",
    "label": "Model inference",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "molecule",
    "label": "Molecule",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "moon",
    "label": "Moon / phases",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "mountain",
    "label": "Mountain",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "multimodal",
    "label": "Multimodal input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "navigation",
    "label": "Navigation",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "nest",
    "label": "Nest / hatching",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "neuron",
    "label": "Neuron / signal",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "number_line",
    "label": "Number line / counting",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "observation",
    "label": "Observation / record",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "observe",
    "label": "Observation",
    "group": "ai",
    "family": "amber"
  },
  {
    "id": "offshore_rig",
    "label": "Offshore rig / gas",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "oil_well",
    "label": "Oil well",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "operator",
    "label": "Operator / workstation",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "orbit",
    "label": "Orbit / gravity",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "orchestrator",
    "label": "Orchestrator",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "ore",
    "label": "Ore / minerals",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "packaging",
    "label": "Packaging",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "paper",
    "label": "Paper / manuscript",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "parallel",
    "label": "Parallel split",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "payroll",
    "label": "Payroll / compensation",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "peer_review",
    "label": "Peer review",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "pendulum",
    "label": "Pendulum / oscillation",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "periodic_table",
    "label": "Periodic table / element",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "petri_dish",
    "label": "Petri dish / culture",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "ph_indicator",
    "label": "pH indicator",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "photosynthesis",
    "label": "Photosynthesis",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "pipeline",
    "label": "Build / delivery",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "plan",
    "label": "Task planning",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "plant_growth",
    "label": "Plant growth",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "plugin",
    "label": "Plugin / extension",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "pollination",
    "label": "Pollination",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "poster",
    "label": "Poster session",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "powder_bed",
    "label": "Powder bed (SLS / SLM)",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "practice_loop",
    "label": "Practice loop",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "press",
    "label": "Press / stamping",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "preview",
    "label": "Detail preview",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "pricing",
    "label": "Pricing",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "printer_3d",
    "label": "3D printer (FDM)",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "prism",
    "label": "Prism / dispersion",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "probe",
    "label": "Health probe",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "procedural",
    "label": "Procedural memory / skill",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "profit",
    "label": "Profit / margin",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "projectile",
    "label": "Projectile motion",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "proof",
    "label": "Proof",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "protected_area",
    "label": "Protected area / conservation",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "pulley",
    "label": "Pulley",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "quality",
    "label": "Quality inspection",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "quarry",
    "label": "Quarry",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "quench",
    "label": "Quench / cooling",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "query",
    "label": "Query engine",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "queue",
    "label": "Message queue",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "quiz",
    "label": "Quiz / assessment",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "rain",
    "label": "Rain",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "rating",
    "label": "Rating / feedback",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reach",
    "label": "Reach / audience",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reaction",
    "label": "Reaction A + B → AB",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "reactor",
    "label": "Reactor / vessel",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "reasoning",
    "label": "Reasoning chain",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "referral",
    "label": "Referral",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reflect",
    "label": "Reflection",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "refresh",
    "label": "Refresh",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "registry",
    "label": "Registry / catalog",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "regulation",
    "label": "Regulation / legal",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "remote_control",
    "label": "Remote control",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "replication",
    "label": "Replication",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "reserve",
    "label": "Cash reserve / balance",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "retrieval",
    "label": "Knowledge retrieval",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "retry",
    "label": "Retry / correction",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "returns",
    "label": "Returns / reverse logistics",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "revenue",
    "label": "Revenue / income",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "risk",
    "label": "Risk",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "river",
    "label": "River",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "rlhf",
    "label": "RLHF",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "robot_arm",
    "label": "Robot arm",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "rolling_mill",
    "label": "Rolling mill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "runtime",
    "label": "Runtime / engine",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "safety",
    "label": "Safety check",
    "group": "ai",
    "family": "blue"
  },
  {
    "id": "sample",
    "label": "Sample / sampling",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "sandbox",
    "label": "Code sandbox",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "scheduler",
    "label": "Scheduler",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "schema",
    "label": "Data model",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "score",
    "label": "Score / progress",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "scrap",
    "label": "Scrap / recycling",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "scraper",
    "label": "Scraper / exporter",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "screen_read",
    "label": "Screen reading",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "search",
    "label": "Search input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "search_tree",
    "label": "Search tree / planning",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "seasons",
    "label": "Seasons",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "security",
    "label": "Identity / policy",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "seeds",
    "label": "Seeds / dispersal",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "segment",
    "label": "Segmentation",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "self_improve",
    "label": "Self-improvement",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "semantic",
    "label": "Semantic memory",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "sensor",
    "label": "Sensor / detection",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "sequence",
    "label": "Sequence / pattern",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "service",
    "label": "Service",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "session",
    "label": "User session",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "silo",
    "label": "Silo / bulk store",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "sink",
    "label": "Sink / egress",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "snow",
    "label": "Snow",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "solar_panel",
    "label": "Solar panel",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "sourcing",
    "label": "Sourcing / vendor selection",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "spawn",
    "label": "Spawn sub-agent",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "spool",
    "label": "Filament spool / feedstock",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "spring_mass",
    "label": "Spring and mass",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "start",
    "label": "Start / trigger",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "state",
    "label": "UI state change",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "step",
    "label": "Process step",
    "group": "process",
    "family": "violet"
  },
  {
    "id": "storage",
    "label": "Object storage",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "storefront",
    "label": "Store / point of sale",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "strata",
    "label": "Strata / geology",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "strategy",
    "label": "Strategy / direction",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "stream",
    "label": "Streaming response",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "subscription",
    "label": "Subscription / recurring",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "sun",
    "label": "Sun / sunlight",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "supplier",
    "label": "Supplier / factory",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "survey",
    "label": "Survey",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "swarm",
    "label": "Agent swarm",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "symmetry",
    "label": "Symmetry / reflection",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "synthetic_data",
    "label": "Synthetic data",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "talk",
    "label": "Talk / presentation",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "tax",
    "label": "Tax",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "team",
    "label": "Team",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "test_tubes",
    "label": "Test tubes / samples",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "thermometer",
    "label": "Thermometer / temperature",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "tide",
    "label": "Tide / shore",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "timeseries",
    "label": "Time-series store",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "titration",
    "label": "Titration",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "tokenizer",
    "label": "Tokenizer",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "tool",
    "label": "Tool invocation",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "tooltip",
    "label": "Contextual help",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "tracking",
    "label": "Tracking / visibility",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "transfer",
    "label": "Transfer / settlement",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "transform",
    "label": "Data transformation",
    "group": "process",
    "family": "teal"
  },
  {
    "id": "transformer",
    "label": "Transformer",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "tree",
    "label": "Tree / growth",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "undo",
    "label": "Undo / restore",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "upload",
    "label": "File upload",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "valve",
    "label": "Valve / flow control",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "vector",
    "label": "Vector",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "vector_store",
    "label": "Vector store",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "venn",
    "label": "Venn / sets",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "voice",
    "label": "Voice input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "volcano",
    "label": "Volcano",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "wafer",
    "label": "Wafer",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "wafer_test",
    "label": "Wafer test / probe",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "wait",
    "label": "Wait / delay",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "warehouse",
    "label": "Warehouse / inbound",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "water_cycle",
    "label": "Water cycle",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "waterfall",
    "label": "Waterfall",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "wave",
    "label": "Wave",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "wearable",
    "label": "Wearable interface",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "welding",
    "label": "Welding",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "well",
    "label": "Well / water supply",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "wetland",
    "label": "Wetland",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "whiteboard",
    "label": "Whiteboard / explanation",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "wind",
    "label": "Wind",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "wind_turbine",
    "label": "Wind turbine",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "worker",
    "label": "Background worker",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "working_memory",
    "label": "Working memory / scratchpad",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "world_model",
    "label": "World model / simulation",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "zoom_scale",
    "label": "Zoom / scale",
    "group": "learning",
    "family": "teal"
  }
] as const;
export const isometryGroups={
  "architecture": [
    "alert",
    "bridge",
    "builder",
    "cache",
    "cli",
    "client",
    "cluster",
    "collector",
    "compiler",
    "compositor",
    "container",
    "dashboard",
    "database",
    "discovery",
    "external",
    "fanout",
    "function",
    "gateway",
    "ingest",
    "library",
    "load_balancer",
    "pipeline",
    "plugin",
    "probe",
    "query",
    "queue",
    "registry",
    "runtime",
    "scheduler",
    "schema",
    "scraper",
    "security",
    "service",
    "sink",
    "storage",
    "timeseries",
    "worker"
  ],
  "frontend": [
    "audio_output",
    "camera_input",
    "checkout",
    "click",
    "compare",
    "component",
    "diff",
    "download",
    "editor",
    "empty",
    "filter",
    "form",
    "gesture",
    "keyboard",
    "media",
    "mobile",
    "multimodal",
    "navigation",
    "preview",
    "refresh",
    "remote_control",
    "search",
    "session",
    "state",
    "tooltip",
    "undo",
    "upload",
    "voice",
    "wearable"
  ],
  "process": [
    "approval",
    "batch",
    "cancel",
    "complete",
    "decision",
    "encryption",
    "merge",
    "parallel",
    "retry",
    "start",
    "step",
    "transform",
    "wait"
  ],
  "ai": [
    "attach",
    "citation",
    "clarify",
    "context",
    "decompose",
    "evaluate",
    "handoff",
    "learn",
    "memory",
    "model",
    "observe",
    "plan",
    "retrieval",
    "safety",
    "stream",
    "tool"
  ],
  "training": [
    "accelerator",
    "attention",
    "checkpoint",
    "dataset",
    "decoder",
    "distill",
    "embedding",
    "encoder",
    "experts",
    "fine_tune",
    "gradient",
    "rlhf",
    "tokenizer",
    "transformer"
  ],
  "agentic": [
    "browser_use",
    "computer_use",
    "environment",
    "file_access",
    "goal",
    "orchestrator",
    "reflect",
    "sandbox",
    "screen_read",
    "self_improve",
    "spawn",
    "swarm"
  ],
  "finance": [
    "budget",
    "cashflow",
    "debt",
    "expense",
    "forecast",
    "investment",
    "invoice",
    "ledger",
    "loan",
    "pricing",
    "profit",
    "reserve",
    "revenue",
    "subscription",
    "tax",
    "transfer"
  ],
  "operations": [
    "air_freight",
    "assembly",
    "bottleneck",
    "capacity",
    "cross_dock",
    "first_mile",
    "inventory",
    "last_mile",
    "line_haul",
    "packaging",
    "quality",
    "returns",
    "sourcing",
    "storefront",
    "supplier",
    "tracking",
    "warehouse"
  ],
  "growth": [
    "ab_test",
    "ad_spend",
    "brand",
    "campaign",
    "churn",
    "conversion",
    "customer",
    "deal",
    "funnel",
    "launch",
    "lead",
    "rating",
    "reach",
    "referral",
    "segment"
  ],
  "org": [
    "compliance",
    "escalation",
    "gantt",
    "hiring",
    "kpi",
    "meeting",
    "payroll",
    "regulation",
    "risk",
    "strategy",
    "team"
  ],
  "cognition": [
    "benchmark",
    "consolidation",
    "episodic",
    "forgetting",
    "long_context",
    "procedural",
    "reasoning",
    "search_tree",
    "semantic",
    "synthetic_data",
    "vector_store",
    "working_memory",
    "world_model"
  ],
  "manufacturing": [
    "andon",
    "bending",
    "casting",
    "cleanroom",
    "cnc_mill",
    "coating",
    "control_panel",
    "conveyor",
    "crane",
    "crusher",
    "curing",
    "deposition",
    "dicing",
    "die_bond",
    "etching",
    "extruder",
    "fastening",
    "forklift",
    "furnace",
    "gas_supply",
    "grinding",
    "heat_treat",
    "hopper",
    "injection_mold",
    "kanban",
    "ladle",
    "laser_cut",
    "lathe",
    "lithography",
    "metrology",
    "mixer",
    "operator",
    "powder_bed",
    "press",
    "printer_3d",
    "quench",
    "reactor",
    "robot_arm",
    "rolling_mill",
    "scrap",
    "sensor",
    "silo",
    "spool",
    "valve",
    "wafer",
    "wafer_test",
    "welding"
  ],
  "physics": [
    "atom",
    "circuit",
    "collision",
    "energy",
    "gas_piston",
    "inclined_plane",
    "lens",
    "lever",
    "magnet",
    "orbit",
    "pendulum",
    "prism",
    "projectile",
    "pulley",
    "spring_mass",
    "thermometer",
    "wave"
  ],
  "chemistry": [
    "beaker",
    "burner",
    "catalyst",
    "crystal",
    "distillation",
    "electrolysis",
    "equilibrium",
    "flask",
    "molecule",
    "periodic_table",
    "ph_indicator",
    "reaction",
    "test_tubes",
    "titration"
  ],
  "life_science": [
    "cell_division",
    "dna",
    "food_chain",
    "heart",
    "microscope",
    "neuron",
    "petri_dish",
    "plant_growth"
  ],
  "maths": [
    "angle",
    "dice",
    "equation",
    "fraction",
    "graph_curve",
    "number_line",
    "proof",
    "sequence",
    "symmetry",
    "vector",
    "venn"
  ],
  "learning": [
    "analogy",
    "before_after",
    "cause_effect",
    "concept_card",
    "discussion",
    "example",
    "feedback_loop",
    "flashcard",
    "idea",
    "lecture",
    "mastery_steps",
    "mentor",
    "misconception",
    "practice_loop",
    "quiz",
    "score",
    "whiteboard",
    "zoom_scale"
  ],
  "research": [
    "experiment",
    "finding",
    "hypothesis",
    "lab_notebook",
    "literature_review",
    "observation",
    "paper",
    "peer_review",
    "poster",
    "replication",
    "sample",
    "survey",
    "talk"
  ],
  "earth": [
    "aquifer",
    "cloud",
    "day_night",
    "dune",
    "earthquake",
    "erosion",
    "flood",
    "glacier",
    "lake",
    "lightning",
    "moon",
    "mountain",
    "rain",
    "river",
    "snow",
    "strata",
    "sun",
    "tide",
    "volcano",
    "water_cycle",
    "waterfall",
    "wind"
  ],
  "resources": [
    "coal",
    "crop_field",
    "dam",
    "deforestation",
    "emissions",
    "fishery",
    "forest",
    "geothermal",
    "greenhouse",
    "harvest",
    "hydro_power",
    "irrigation",
    "landfill",
    "livestock",
    "logging",
    "mine",
    "offshore_rig",
    "oil_well",
    "ore",
    "quarry",
    "solar_panel",
    "well",
    "wind_turbine"
  ],
  "ecology": [
    "biodiversity",
    "bird",
    "butterfly",
    "carbon_sink",
    "coral_reef",
    "decay",
    "extinction",
    "fish",
    "flower",
    "fungus",
    "migration",
    "nest",
    "photosynthesis",
    "pollination",
    "protected_area",
    "seasons",
    "seeds",
    "tree",
    "wetland"
  ]
} as const;
export const isometryGroupLabels={
  "architecture": "Architecture",
  "frontend": "Frontend UX",
  "process": "Process flows",
  "ai": "AI workflows",
  "training": "Model training",
  "agentic": "Agentic actions",
  "finance": "Finance",
  "operations": "Operations & logistics",
  "growth": "Growth & sales",
  "org": "People & governance",
  "cognition": "Memory & cognition",
  "manufacturing": "Manufacturing",
  "physics": "Physics",
  "chemistry": "Chemistry",
  "life_science": "Life science",
  "maths": "Mathematics",
  "learning": "Learning & teaching",
  "research": "Research",
  "earth": "Earth systems",
  "resources": "Natural resources",
  "ecology": "Ecology"
} as const;
export const isometryGuidance={
  "alert": {
    "object": "beacon lamp, red",
    "useWhen": "paging, incidents, threshold breaches",
    "distinguish": "`probe` (routine health), `escalation` (human chain)"
  },
  "bridge": {
    "object": "plug seating into a block",
    "useWhen": "a shim between two systems that otherwise fit",
    "distinguish": "`plugin` (extends a host), `external` (the far system itself)"
  },
  "builder": {
    "object": "block dropping onto a stack",
    "useWhen": "build step, image/artefact assembly",
    "distinguish": "`compiler` (source → binary), `pipeline` (whole CI chain)"
  },
  "cache": {
    "object": "hot layer in front of a store; request bounces off",
    "useWhen": "any read-through cache, CDN edge",
    "distinguish": "`database` (source of truth), `memory` (agent state)"
  },
  "cli": {
    "object": "dark terminal, blinking cursor",
    "useWhen": "command-line tool, shell access",
    "distinguish": "`computer_use` (agent driving a machine)"
  },
  "client": {
    "object": "browser panel, card slides in",
    "useWhen": "web frontend as a system box",
    "distinguish": "`mobile` (phone), `component` (one widget)"
  },
  "cluster": {
    "object": "three linked cubes",
    "useWhen": "a pool of identical nodes, k8s cluster",
    "distinguish": "`swarm` (agents), `load_balancer` (the distributor)"
  },
  "collector": {
    "object": "samples fall into a gauge box",
    "useWhen": "metrics/telemetry ingestion",
    "distinguish": "`ingest` (data endpoint), `dashboard` (display)"
  },
  "compiler": {
    "object": "sheets in, dense brick out",
    "useWhen": "compile, transpile, codegen",
    "distinguish": "`builder`, `transform` (data reshaping)"
  },
  "compositor": {
    "object": "three slabs registering",
    "useWhen": "rendering/compositing layers, merging views",
    "distinguish": "`merge` (process join)"
  },
  "container": {
    "object": "ribbed shipping container",
    "useWhen": "Docker/OCI container, packaged runtime",
    "distinguish": "`sandbox` (isolation for agents), `line_haul` (physical freight)"
  },
  "dashboard": {
    "object": "panel with three live bars",
    "useWhen": "BI / ops dashboards",
    "distinguish": "`kpi` (one target), `timeseries` (the store)"
  },
  "database": {
    "object": "three discs, a write drops in",
    "useWhen": "relational/document DB",
    "distinguish": "`storage` (blobs), `timeseries`, `vector_store`"
  },
  "discovery": {
    "object": "radar sweep + blip",
    "useWhen": "service discovery, DNS, registry lookup",
    "distinguish": "`registry` (the catalogue), `search` (user search box)"
  },
  "external": {
    "object": "cube outside a dashed boundary",
    "useWhen": "third-party system, vendor API",
    "distinguish": "`supplier` (physical goods), `bridge` (the adapter)"
  },
  "fanout": {
    "object": "hub throwing four tokens",
    "useWhen": "pub/sub broadcast, webhooks to many",
    "distinguish": "`parallel` (process split), `load_balancer` (one of N)"
  },
  "function": {
    "object": "hex block, input drops in, output leaves",
    "useWhen": "serverless function, lambda",
    "distinguish": "`service` (long-running), `tool` (agent-invoked)"
  },
  "gateway": {
    "object": "arch, request passes",
    "useWhen": "API gateway, ingress, reverse proxy",
    "distinguish": "`security` (auth policy), `conversion` (sales gate)"
  },
  "ingest": {
    "object": "card entering a port",
    "useWhen": "data intake endpoint, ETL source",
    "distinguish": "`collector` (metrics), `upload` (user action)"
  },
  "library": {
    "object": "three books",
    "useWhen": "SDK, shared library",
    "distinguish": "`procedural` (agent skill library), `registry`"
  },
  "load_balancer": {
    "object": "distributor dropping onto two receivers",
    "useWhen": "L4/L7 balancing",
    "distinguish": "`fanout` (to all), `orchestrator` (agents)"
  },
  "pipeline": {
    "object": "three ascending steps",
    "useWhen": "CI/CD, build & delivery chain",
    "distinguish": "`assembly` (physical line), `gantt` (schedule)"
  },
  "plugin": {
    "object": "plug into a socket",
    "useWhen": "extension, add-on",
    "distinguish": "`bridge` (adapter), `tool` (agent tool call)"
  },
  "probe": {
    "object": "heartbeat trace",
    "useWhen": "health check, liveness",
    "distinguish": "`alert` (when it fails), `tracking` (parcels)"
  },
  "query": {
    "object": "request card in, result card out of a store",
    "useWhen": "query engine, SQL layer",
    "distinguish": "`search` (UI), `retrieval` (agent RAG)"
  },
  "queue": {
    "object": "cubes on a rail",
    "useWhen": "message queue, backlog",
    "distinguish": "`bottleneck` (constrained throughput), `stream` (continuous)"
  },
  "registry": {
    "object": "cabinet, drawer slides",
    "useWhen": "catalogue, artefact/schema registry",
    "distinguish": "`discovery` (lookup), `library`"
  },
  "runtime": {
    "object": "engine block with pistons",
    "useWhen": "VM/runtime/engine",
    "distinguish": "`service`, `worker`"
  },
  "scheduler": {
    "object": "alarm clock",
    "useWhen": "cron, timers",
    "distinguish": "`wait` (delay step), `gantt` (plan)"
  },
  "schema": {
    "object": "two tables, link draws",
    "useWhen": "data model, ERD",
    "distinguish": "`semantic` (knowledge graph), `embedding`"
  },
  "scraper": {
    "object": "rows lifted off a page into a box",
    "useWhen": "web scraping, export",
    "distinguish": "`ingest`, `browser_use` (agent)"
  },
  "security": {
    "object": "padlock, shackle lifts",
    "useWhen": "identity, auth, policy",
    "distinguish": "`encryption` (data at rest), `compliance` (governance)"
  },
  "service": {
    "object": "rack with LEDs",
    "useWhen": "a microservice / backend service",
    "distinguish": "`runtime`, `worker`"
  },
  "sink": {
    "object": "token down a drain",
    "useWhen": "egress, dead-letter, log sink",
    "distinguish": "`download` (user), `forgetting` (memory decay)"
  },
  "storage": {
    "object": "2×2 cubes",
    "useWhen": "object/blob storage",
    "distinguish": "`database`, `warehouse` (goods)"
  },
  "timeseries": {
    "object": "four live bars",
    "useWhen": "metrics/time-series store",
    "distinguish": "`dashboard` (display), `forecast`"
  },
  "worker": {
    "object": "gear on a machine",
    "useWhen": "background job, worker pool",
    "distinguish": "`service`, `orchestrator`"
  },
  "audio_output": {
    "object": "speaker + equaliser",
    "useWhen": "spoken/audio response",
    "distinguish": "`voice` (input)"
  },
  "camera_input": {
    "object": "camera, shutter iris",
    "useWhen": "photo/video capture",
    "distinguish": "`screen_read` (agent reads screen)"
  },
  "checkout": {
    "object": "card swipes through a reader, green light",
    "useWhen": "payment step in a UI flow",
    "distinguish": "`storefront` (physical POS), `transfer` (money moves)"
  },
  "click": {
    "object": "cursor pressing a button",
    "useWhen": "tap/click interaction",
    "distinguish": "`browser_use` (agent clicks)"
  },
  "compare": {
    "object": "balance scale",
    "useWhen": "user compares options",
    "distinguish": "`ab_test` (experiment), `decision` (process branch)"
  },
  "component": {
    "object": "brick on a baseplate",
    "useWhen": "a UI component",
    "distinguish": "`client` (whole frontend)"
  },
  "diff": {
    "object": "red row out, green row in",
    "useWhen": "review changes",
    "distinguish": "`undo`"
  },
  "download": {
    "object": "sheet drops into the tray",
    "useWhen": "file download",
    "distinguish": "`sink`, `upload`"
  },
  "editor": {
    "object": "pencil drawing a line",
    "useWhen": "compose / edit text",
    "distinguish": "`form` (submit)"
  },
  "empty": {
    "object": "dashed placeholder on a tray",
    "useWhen": "empty state",
    "distinguish": "`clarify`"
  },
  "filter": {
    "object": "funnel, one drop passes",
    "useWhen": "filter/sort controls",
    "distinguish": "`funnel` (marketing stages)"
  },
  "form": {
    "object": "sheet into a slot",
    "useWhen": "form submission",
    "distinguish": "`invoice` (billing doc), `ingest`"
  },
  "gesture": {
    "object": "fingertip swiping a trail",
    "useWhen": "swipe/gesture",
    "distinguish": "`click`"
  },
  "keyboard": {
    "object": "keys, one presses",
    "useWhen": "shortcut, typing",
    "distinguish": "`computer_use`"
  },
  "media": {
    "object": "play wedge + progress",
    "useWhen": "media loading/playback",
    "distinguish": "`stream` (tokens)"
  },
  "mobile": {
    "object": "phone, notification slides in",
    "useWhen": "mobile app / push",
    "distinguish": "`wearable`, `client`"
  },
  "multimodal": {
    "object": "disc, cube, wedge",
    "useWhen": "mixed input modalities",
    "distinguish": "`attach`"
  },
  "navigation": {
    "object": "token along a route to a pin",
    "useWhen": "in-app navigation, wayfinding",
    "distinguish": "`last_mile` (physical delivery), `tracking`"
  },
  "preview": {
    "object": "card lifts and expands",
    "useWhen": "detail preview, hover card",
    "distinguish": "`tooltip`"
  },
  "refresh": {
    "object": "turntable",
    "useWhen": "refresh/reload",
    "distinguish": "`retry` (after failure)"
  },
  "remote_control": {
    "object": "handset signal to a device",
    "useWhen": "remote control, IoT",
    "distinguish": "`reach` (broadcast to people)"
  },
  "search": {
    "object": "lens over 2×2 cells",
    "useWhen": "search box",
    "distinguish": "`query` (engine), `discovery`"
  },
  "session": {
    "object": "keycard tapping a pad",
    "useWhen": "login/session",
    "distinguish": "`security`"
  },
  "state": {
    "object": "slide toggle",
    "useWhen": "UI state change",
    "distinguish": "`decision`"
  },
  "tooltip": {
    "object": "info tag over a button",
    "useWhen": "contextual help",
    "distinguish": "`preview`, `clarify`"
  },
  "undo": {
    "object": "eraser wiping a bar",
    "useWhen": "undo/restore",
    "distinguish": "`diff`, `retry`"
  },
  "upload": {
    "object": "sheet rises out of the tray",
    "useWhen": "file upload",
    "distinguish": "`ingest` (system side)"
  },
  "voice": {
    "object": "microphone",
    "useWhen": "voice input",
    "distinguish": "`audio_output`"
  },
  "wearable": {
    "object": "slim watch, notification pulses",
    "useWhen": "watch/wearable",
    "distinguish": "`mobile`"
  },
  "approval": {
    "object": "green seal stamped on a document",
    "useWhen": "human approval gate",
    "distinguish": "`compliance` (standing rule), `deal` (two-party)"
  },
  "batch": {
    "object": "tray of items lifted together",
    "useWhen": "batch processing",
    "distinguish": "`parallel`"
  },
  "cancel": {
    "object": "stop sign",
    "useWhen": "stop/abort",
    "distinguish": "`safety` (guardrail)"
  },
  "complete": {
    "object": "chequered flag rising",
    "useWhen": "end / done",
    "distinguish": "`goal` (target reached)"
  },
  "decision": {
    "object": "signpost, token alternates",
    "useWhen": "XOR branch",
    "distinguish": "`compare` (user), `search_tree` (agent)"
  },
  "encryption": {
    "object": "key turns in a strongbox",
    "useWhen": "encrypt/decrypt",
    "distinguish": "`security`"
  },
  "merge": {
    "object": "two lanes into one",
    "useWhen": "join/synchronise",
    "distinguish": "`consolidation` (memory), `compositor`"
  },
  "parallel": {
    "object": "three tokens from one bar",
    "useWhen": "AND split",
    "distinguish": "`fanout` (messaging)"
  },
  "retry": {
    "object": "car lapping a circuit",
    "useWhen": "retry/correction loop",
    "distinguish": "`refresh`, `self_improve`"
  },
  "start": {
    "object": "traffic light goes green",
    "useWhen": "start/trigger event",
    "distinguish": "`launch` (product/rocket)"
  },
  "step": {
    "object": "gate on a rail",
    "useWhen": "generic process step",
    "distinguish": "`assembly`"
  },
  "transform": {
    "object": "cube through a membrane comes out bigger",
    "useWhen": "data transformation",
    "distinguish": "`compiler`, `conversion`"
  },
  "wait": {
    "object": "hourglass",
    "useWhen": "delay, timer event",
    "distinguish": "`scheduler`"
  },
  "attach": {
    "object": "clip on a document",
    "useWhen": "attach context/files",
    "distinguish": "`multimodal`"
  },
  "citation": {
    "object": "tab out of a book",
    "useWhen": "source citation",
    "distinguish": "`retrieval`"
  },
  "clarify": {
    "object": "dashed ghost becomes solid",
    "useWhen": "clarifying question",
    "distinguish": "`tooltip`"
  },
  "context": {
    "object": "window filling",
    "useWhen": "context window",
    "distinguish": "`long_context`, `working_memory`"
  },
  "decompose": {
    "object": "cube splits in four",
    "useWhen": "task decomposition",
    "distinguish": "`plan`"
  },
  "evaluate": {
    "object": "three lights filling",
    "useWhen": "evals / grading",
    "distinguish": "`benchmark` (leaderboard), `quality` (goods)"
  },
  "handoff": {
    "object": "baton between two agents",
    "useWhen": "agent hand-off",
    "distinguish": "`referral` (people)"
  },
  "learn": {
    "object": "bars growing",
    "useWhen": "learning / training as a concept",
    "distinguish": "`fine_tune`"
  },
  "memory": {
    "object": "memo board",
    "useWhen": "agent memory, generic",
    "distinguish": "`episodic` / `semantic` / `procedural` (specific kinds)"
  },
  "model": {
    "object": "three layers with nodes",
    "useWhen": "model inference",
    "distinguish": "`transformer`"
  },
  "observe": {
    "object": "eye",
    "useWhen": "observation step",
    "distinguish": "`screen_read`"
  },
  "plan": {
    "object": "path across stepping stones",
    "useWhen": "task planning",
    "distinguish": "`search_tree`, `strategy`"
  },
  "retrieval": {
    "object": "cube lifted by a claw",
    "useWhen": "RAG retrieval",
    "distinguish": "`query`, `vector_store`"
  },
  "safety": {
    "object": "boom gate",
    "useWhen": "guardrail",
    "distinguish": "`compliance`"
  },
  "stream": {
    "object": "rows arriving",
    "useWhen": "streaming tokens",
    "distinguish": "`media`"
  },
  "tool": {
    "object": "wrench on a bolt",
    "useWhen": "tool call",
    "distinguish": "`plugin`, `function`"
  },
  "accelerator": {
    "object": "chip with pins, die pulses",
    "useWhen": "GPU/TPU",
    "distinguish": "`runtime`"
  },
  "attention": {
    "object": "focus ring steps along coins",
    "useWhen": "attention mechanism",
    "distinguish": "`observe`"
  },
  "checkpoint": {
    "object": "flag post saves a dashed copy",
    "useWhen": "checkpointing",
    "distinguish": "`milestone`-type meaning → `gantt`"
  },
  "dataset": {
    "object": "stack of cards, top one drawn off",
    "useWhen": "training data",
    "distinguish": "`synthetic_data`, `ledger`"
  },
  "decoder": {
    "object": "narrow → wide funnel",
    "useWhen": "decoder",
    "distinguish": "`encoder`"
  },
  "distill": {
    "object": "teacher drips into student",
    "useWhen": "distillation",
    "distinguish": "`consolidation`"
  },
  "embedding": {
    "object": "card becomes a point in 3-axis space",
    "useWhen": "embedding",
    "distinguish": "`vector_store`"
  },
  "encoder": {
    "object": "wide → narrow funnel",
    "useWhen": "encoder",
    "distinguish": "`tokenizer`"
  },
  "experts": {
    "object": "router drops coins into three models",
    "useWhen": "mixture of experts",
    "distinguish": "`load_balancer`"
  },
  "fine_tune": {
    "object": "dial on the model, ready light",
    "useWhen": "fine-tuning",
    "distinguish": "`learn`"
  },
  "gradient": {
    "object": "ball settles in a valley",
    "useWhen": "optimisation",
    "distinguish": "—"
  },
  "rlhf": {
    "object": "green reward drops onto the model",
    "useWhen": "RLHF / preference",
    "distinguish": "`rating` (users)"
  },
  "tokenizer": {
    "object": "blade cuts a bar into coins",
    "useWhen": "tokenisation",
    "distinguish": "`decompose`"
  },
  "transformer": {
    "object": "hex layers on a rail",
    "useWhen": "transformer architecture",
    "distinguish": "`model`"
  },
  "browser_use": {
    "object": "pointer crosses a page, presses",
    "useWhen": "agent browses",
    "distinguish": "`click` (human)"
  },
  "computer_use": {
    "object": "laptop, pointer + key press",
    "useWhen": "agent operates a computer",
    "distinguish": "`cli`"
  },
  "environment": {
    "object": "bot hops tile to tile",
    "useWhen": "RL environment",
    "distinguish": "`world_model` (the sim)"
  },
  "file_access": {
    "object": "sheet drawn from a folder",
    "useWhen": "agent reads/writes files",
    "distinguish": "`download`"
  },
  "goal": {
    "object": "coin drops on a bullseye",
    "useWhen": "objective reached",
    "distinguish": "`kpi` (business target), `complete`"
  },
  "orchestrator": {
    "object": "conductor dispatches to three",
    "useWhen": "multi-agent orchestrator",
    "distinguish": "`load_balancer`, `meeting`"
  },
  "reflect": {
    "object": "bot and its dashed mirror image",
    "useWhen": "reflection",
    "distinguish": "`self_improve`"
  },
  "sandbox": {
    "object": "bot inside a see-through enclosure",
    "useWhen": "isolated execution",
    "distinguish": "`container`"
  },
  "screen_read": {
    "object": "scan line sweeps a screen",
    "useWhen": "agent reads screen",
    "distinguish": "`camera_input`"
  },
  "self_improve": {
    "object": "output loops into its own head",
    "useWhen": "self-improvement loop",
    "distinguish": "`retry`, `reflect`"
  },
  "spawn": {
    "object": "child rises from a hatch",
    "useWhen": "spawn sub-agent",
    "distinguish": "`hiring` (people)"
  },
  "swarm": {
    "object": "message circulates between three bots",
    "useWhen": "agent swarm",
    "distinguish": "`cluster`, `team`"
  },
  "revenue": {
    "object": "coin drops onto the stack",
    "useWhen": "income, sales revenue, top line",
    "distinguish": "`profit` (after cost), `cashflow` (movement)"
  },
  "expense": {
    "object": "top coin leaves the stack along a red arrow",
    "useWhen": "cost, opex, spend line",
    "distinguish": "`ad_spend` (marketing specifically), `tax`"
  },
  "cashflow": {
    "object": "coins run an open channel",
    "useWhen": "cash moving through the business, working capital",
    "distinguish": "`transfer` (one payment)"
  },
  "profit": {
    "object": "green margin grows on the cost bar",
    "useWhen": "margin, EBITDA, bottom line",
    "distinguish": "`revenue`"
  },
  "debt": {
    "object": "red weight bears down on the slab",
    "useWhen": "liabilities, loans owed, leverage",
    "distinguish": "`loan` (the lending act)"
  },
  "loan": {
    "object": "bank hands a coin to a person, smaller one returns",
    "useWhen": "credit, lending, financing",
    "distinguish": "`debt` (the burden), `investment`"
  },
  "invoice": {
    "object": "bill rises out of the terminal",
    "useWhen": "billing, AR/AP documents",
    "distinguish": "`form`, `checkout`"
  },
  "transfer": {
    "object": "coin arcs between two accounts",
    "useWhen": "payment, settlement, remittance",
    "distinguish": "`cashflow`, `payroll`"
  },
  "budget": {
    "object": "coins dealt into three bins",
    "useWhen": "allocation, planning envelopes",
    "distinguish": "`forecast`"
  },
  "forecast": {
    "object": "dashed projection grows beside history",
    "useWhen": "projection, plan vs actual",
    "distinguish": "`timeseries`, `gantt`"
  },
  "ledger": {
    "object": "entry written in an open book",
    "useWhen": "accounting, bookkeeping, audit trail",
    "distinguish": "`dataset`, `memory`"
  },
  "tax": {
    "object": "top coin into the collector's slot",
    "useWhen": "tax, duties, levies",
    "distinguish": "`expense`"
  },
  "reserve": {
    "object": "tank with a sight glass, level breathes",
    "useWhen": "cash balance, runway, treasury",
    "distinguish": "`capacity` (goods)"
  },
  "pricing": {
    "object": "hanging tag swings",
    "useWhen": "price, tariff, discount",
    "distinguish": "`checkout`"
  },
  "investment": {
    "object": "coins into the ground, an asset rises",
    "useWhen": "capex, funding, R&D spend",
    "distinguish": "`loan`, `launch`"
  },
  "subscription": {
    "object": "coin circles the recurring ring",
    "useWhen": "recurring billing, SaaS revenue",
    "distinguish": "`revenue`"
  },
  "supplier": {
    "object": "factory pushes a crate out",
    "useWhen": "vendor, plant, origin of goods",
    "distinguish": "`external` (software), `sourcing` (choosing)"
  },
  "sourcing": {
    "object": "selector settles on one of three",
    "useWhen": "procurement, vendor selection",
    "distinguish": "`decision`"
  },
  "assembly": {
    "object": "base receives its top under the gantry",
    "useWhen": "manufacturing, make step",
    "distinguish": "`pipeline`, `builder`"
  },
  "quality": {
    "object": "lens passes over the item, pass light",
    "useWhen": "QA/QC inspection",
    "distinguish": "`evaluate` (models), `compliance`"
  },
  "inventory": {
    "object": "one box pulled from the rack",
    "useWhen": "stock on hand, SKUs",
    "distinguish": "`warehouse` (the site), `storage`"
  },
  "warehouse": {
    "object": "crate in through the roller door",
    "useWhen": "DC, fulfilment centre, inbound",
    "distinguish": "`inventory`, `cross_dock`"
  },
  "packaging": {
    "object": "item drops in, flaps fold",
    "useWhen": "pack step, kitting",
    "distinguish": "`container`"
  },
  "first_mile": {
    "object": "parcel from sender's door onto the truck",
    "useWhen": "pickup, collection",
    "distinguish": "`last_mile`, `upload`"
  },
  "line_haul": {
    "object": "truck runs the road",
    "useWhen": "trunk transport, freight leg",
    "distinguish": "`air_freight`, `container`"
  },
  "cross_dock": {
    "object": "in one dock, out the other",
    "useWhen": "hub, sortation, transhipment",
    "distinguish": "`warehouse`, `gateway`"
  },
  "last_mile": {
    "object": "courier from van to door, bell lights",
    "useWhen": "final delivery",
    "distinguish": "`navigation`, `first_mile`"
  },
  "storefront": {
    "object": "awning, customer walks in",
    "useWhen": "retail store, POS site, branch",
    "distinguish": "`checkout` (UI), `customer`"
  },
  "tracking": {
    "object": "pin bobs over the parcel",
    "useWhen": "shipment visibility, ETA",
    "distinguish": "`probe`, `discovery`"
  },
  "returns": {
    "object": "parcel back along the lane into the hatch",
    "useWhen": "RMA, reverse logistics",
    "distinguish": "`undo`, `retry`"
  },
  "bottleneck": {
    "object": "items queue at the gate, pass singly",
    "useWhen": "constraint, throughput limit",
    "distinguish": "`queue` (buffer), `capacity`"
  },
  "capacity": {
    "object": "rack fills to the dashed limit, full light",
    "useWhen": "utilisation, headroom",
    "distinguish": "`reserve` (cash), `bottleneck`"
  },
  "air_freight": {
    "object": "plane taxis, rotates, climbs",
    "useWhen": "air cargo, launch cargo, any flight leg",
    "distinguish": "`launch` (product/rocket launch), `line_haul`"
  },
  "funnel": {
    "object": "three in at the top, one out the bottom",
    "useWhen": "marketing/sales funnel stages",
    "distinguish": "`filter` (UI), `conversion` (one step)"
  },
  "campaign": {
    "object": "poster slides onto the billboard",
    "useWhen": "campaign, promotion, content push",
    "distinguish": "`ad_spend`, `brand`"
  },
  "ad_spend": {
    "object": "gold coins into the ad slot, poster lights",
    "useWhen": "paid media budget",
    "distinguish": "`expense` (generic), `campaign`"
  },
  "reach": {
    "object": "mast broadcasts over an audience",
    "useWhen": "reach, impressions, awareness",
    "distinguish": "`fanout` (systems), `remote_control`"
  },
  "lead": {
    "object": "magnet draws the prospect",
    "useWhen": "lead gen, top of funnel",
    "distinguish": "`customer`"
  },
  "conversion": {
    "object": "visitor passes the gate, comes out green",
    "useWhen": "conversion event, sign-up, purchase",
    "distinguish": "`transform`, `gateway`"
  },
  "customer": {
    "object": "person with bag",
    "useWhen": "customer, user, buyer",
    "distinguish": "`team` (staff), `lead`"
  },
  "segment": {
    "object": "one audience splits in two",
    "useWhen": "segmentation, cohorts, personas",
    "distinguish": "`decompose`, `parallel`"
  },
  "churn": {
    "object": "one walks off the edge",
    "useWhen": "churn, attrition",
    "distinguish": "`forgetting`, `cancel`"
  },
  "referral": {
    "object": "token passed, receiver lights",
    "useWhen": "referral, word of mouth",
    "distinguish": "`handoff` (agents)"
  },
  "deal": {
    "object": "contract settles, green seal",
    "useWhen": "closed deal, contract, partnership",
    "distinguish": "`approval`, `regulation`"
  },
  "brand": {
    "object": "flag waves",
    "useWhen": "brand, identity",
    "distinguish": "`campaign`, `launch`"
  },
  "ab_test": {
    "object": "B lifts and lights",
    "useWhen": "experiment, split test",
    "distinguish": "`compare`, `evaluate`"
  },
  "rating": {
    "object": "stars fill in turn",
    "useWhen": "reviews, NPS, CSAT",
    "distinguish": "`rlhf`, `evaluate`"
  },
  "launch": {
    "object": "rocket lifts off the pad",
    "useWhen": "product launch, go-live, (literal) launch",
    "distinguish": "`start` (process trigger), `air_freight`"
  },
  "team": {
    "object": "three people, ripple",
    "useWhen": "team, department, staff",
    "distinguish": "`swarm`, `customer`"
  },
  "hiring": {
    "object": "newcomer takes the dashed spot",
    "useWhen": "hiring, onboarding, headcount",
    "distinguish": "`spawn`"
  },
  "meeting": {
    "object": "three speak in turn",
    "useWhen": "meeting, sync, committee",
    "distinguish": "`orchestrator`"
  },
  "compliance": {
    "object": "shield, check confirms",
    "useWhen": "standing policy, certification, regulatory conformance",
    "distinguish": "`approval` (one gate), `safety` (agent guardrail)"
  },
  "risk": {
    "object": "block teeters under a hot mark",
    "useWhen": "risk, exposure, fragility",
    "distinguish": "`alert` (already firing)"
  },
  "kpi": {
    "object": "standing gauge, needle into the green",
    "useWhen": "KPI, OKR, target",
    "distinguish": "`dashboard` (many), `goal` (agent)"
  },
  "strategy": {
    "object": "compass needle finds its heading",
    "useWhen": "strategy, direction, north star",
    "distinguish": "`plan` (agent), `navigation`"
  },
  "gantt": {
    "object": "staggered bars fill in sequence",
    "useWhen": "timeline, roadmap, schedule",
    "distinguish": "`pipeline`, `scheduler`"
  },
  "escalation": {
    "object": "issue climbs the tiers, alarm lights",
    "useWhen": "escalation path, tiered support",
    "distinguish": "`alert`, `handoff`"
  },
  "regulation": {
    "object": "gavel strikes",
    "useWhen": "law, legal, court, ruling",
    "distinguish": "`compliance`, `deal`"
  },
  "payroll": {
    "object": "coin lands on each person",
    "useWhen": "payroll, compensation, benefits",
    "distinguish": "`transfer`"
  },
  "episodic": {
    "object": "one event card on the timeline is recalled",
    "useWhen": "episodic memory, interaction history",
    "distinguish": "`memory` (generic), `dataset`"
  },
  "semantic": {
    "object": "graph gains a node and links",
    "useWhen": "semantic memory, facts, knowledge graph",
    "distinguish": "`schema`"
  },
  "procedural": {
    "object": "skill cartridge slots into the rack",
    "useWhen": "procedural memory, skills, playbooks",
    "distinguish": "`library`, `tool`"
  },
  "working_memory": {
    "object": "scratchpad fills then wipes",
    "useWhen": "scratchpad, short-term state",
    "distinguish": "`context`"
  },
  "consolidation": {
    "object": "three cards compress into one block",
    "useWhen": "consolidation, summarisation, compaction",
    "distinguish": "`merge`, `distill`"
  },
  "forgetting": {
    "object": "oldest card slides out and fades",
    "useWhen": "decay, eviction, TTL",
    "distinguish": "`sink`, `churn`"
  },
  "vector_store": {
    "object": "query pulses, nearest neighbours link",
    "useWhen": "vector DB, ANN index",
    "distinguish": "`embedding`, `database`"
  },
  "world_model": {
    "object": "dashed twin hovers over the world",
    "useWhen": "world model, simulator, digital twin",
    "distinguish": "`environment`"
  },
  "search_tree": {
    "object": "chosen path lights root to leaf",
    "useWhen": "tree search, MCTS, planning over branches",
    "distinguish": "`plan`, `decision`"
  },
  "benchmark": {
    "object": "podium, leader bounces under a gold star",
    "useWhen": "leaderboard, benchmark ranking",
    "distinguish": "`evaluate` (scoring one), `kpi`"
  },
  "synthetic_data": {
    "object": "model prints cards onto a stack",
    "useWhen": "synthetic/generated data",
    "distinguish": "`dataset`"
  },
  "long_context": {
    "object": "sheet unrolls from the scroll",
    "useWhen": "long context, document length",
    "distinguish": "`context`"
  },
  "reasoning": {
    "object": "chain lights in order, last is green",
    "useWhen": "chain of thought, multi-step reasoning",
    "distinguish": "`plan`, `pipeline`"
  },
  "hopper": {
    "object": "open hopper on legs, granules run out of the neck",
    "useWhen": "raw-material feed, dosing, pellets/powder intake",
    "distinguish": "`silo` (bulk store), `ingest` (data)"
  },
  "spool": {
    "object": "filament spool unwinding, flange turns",
    "useWhen": "filament / wire / feedstock reel (FDM, wire feed)",
    "distinguish": "`hopper` (loose material)"
  },
  "silo": {
    "object": "tall bin with a sight glass, level drops through the outlet",
    "useWhen": "bulk storage of powder, grain, cement, pellets",
    "distinguish": "`reserve` (cash), `storage` (blobs)"
  },
  "crusher": {
    "object": "rock drops in the top, gravel leaves the front",
    "useWhen": "crushing, milling, size reduction, ore prep",
    "distinguish": "`grinding` (surface finish), `tokenizer`"
  },
  "mixer": {
    "object": "open drum, paddle turns in the mouth",
    "useWhen": "mixing, blending, compounding, batching",
    "distinguish": "`reactor` (closed vessel with chemistry)"
  },
  "conveyor": {
    "object": "dark belt, items ride along it",
    "useWhen": "belt transfer between stations, any material flow",
    "distinguish": "`pipeline` (software), `line_haul` (truck)"
  },
  "furnace": {
    "object": "tall body, door glows, stack",
    "useWhen": "furnace, blast furnace, arc furnace, smelting",
    "distinguish": "`heat_treat` (tunnel oven for parts)"
  },
  "ladle": {
    "object": "ladle pours a molten stream into the mould",
    "useWhen": "tapping, pouring, transfer of molten metal",
    "distinguish": "`casting` (the mould filling)"
  },
  "casting": {
    "object": "open mould, molten level rises",
    "useWhen": "casting, continuous casting, mould fill",
    "distinguish": "`injection_mold` (polymer)"
  },
  "rolling_mill": {
    "object": "thick slab in between the rolls, thin sheet out",
    "useWhen": "rolling, calendering, thickness reduction",
    "distinguish": "`press` (stamping), `extruder`"
  },
  "press": {
    "object": "ram comes down on the blank",
    "useWhen": "stamping, forging, pressing, punching",
    "distinguish": "`compiler` (software), `bending`"
  },
  "extruder": {
    "object": "profile pushed out of the die plate",
    "useWhen": "extrusion (metal, polymer, ceramic)",
    "distinguish": "`printer_3d`"
  },
  "injection_mold": {
    "object": "mould opens, part drops out, closes",
    "useWhen": "injection moulding, die casting",
    "distinguish": "`casting` (open mould)"
  },
  "heat_treat": {
    "object": "part goes through the tunnel oven, comes out glowing",
    "useWhen": "annealing, tempering, sintering, curing ovens, reflow",
    "distinguish": "`furnace` (melting), `curing` (UV)"
  },
  "quench": {
    "object": "hot part lowered into the tank, steam",
    "useWhen": "quenching, cooling bath, plating / washing bath (label it)",
    "distinguish": "`reserve` (tank of cash)"
  },
  "bending": {
    "object": "punch descends, both wings fold up",
    "useWhen": "press brake, bending, folding sheet metal",
    "distinguish": "`press`"
  },
  "cnc_mill": {
    "object": "spindle plunges into the workpiece",
    "useWhen": "milling, drilling, machining centre",
    "distinguish": "`lathe` (turning), `printer_3d`"
  },
  "lathe": {
    "object": "bar spins about its axis, tool traverses",
    "useWhen": "turning, lathe work",
    "distinguish": "`cnc_mill`"
  },
  "laser_cut": {
    "object": "head runs the gantry, cut line follows",
    "useWhen": "laser / plasma / waterjet cutting",
    "distinguish": "`powder_bed` (laser sintering)"
  },
  "welding": {
    "object": "torch runs the seam, arc flickers",
    "useWhen": "welding, brazing, joining",
    "distinguish": "`fastening` (mechanical join)"
  },
  "grinding": {
    "object": "wheel turns on the surface, sparks",
    "useWhen": "grinding, polishing, lapping, CMP",
    "distinguish": "`crusher` (size reduction)"
  },
  "printer_3d": {
    "object": "part grows under the head, head lifts with it",
    "useWhen": "FDM / FFF printing, any additive step",
    "distinguish": "`powder_bed`, `extruder`"
  },
  "powder_bed": {
    "object": "laser sinters a track across the powder",
    "useWhen": "SLS, SLM, DMLS, binder jetting",
    "distinguish": "`laser_cut`"
  },
  "curing": {
    "object": "UV hood lights, the part sets",
    "useWhen": "UV / resin curing, post-cure",
    "distinguish": "`heat_treat` (thermal)"
  },
  "wafer": {
    "object": "die grid, the stepper visits one die after another",
    "useWhen": "wafer as an object, wafer start, lot",
    "distinguish": "`dataset`"
  },
  "lithography": {
    "object": "light through the mask prints the pattern",
    "useWhen": "photolithography, exposure, patterning",
    "distinguish": "`curing`"
  },
  "etching": {
    "object": "etchant drips, the layer is eaten away",
    "useWhen": "wet / dry etch, material removal on a wafer",
    "distinguish": "`deposition` (the reverse)"
  },
  "deposition": {
    "object": "showerhead rains, a film grows",
    "useWhen": "CVD, PVD, ALD, epitaxy, ion implant (label it)",
    "distinguish": "`coating` (paint on a part)"
  },
  "cleanroom": {
    "object": "sealed see-through room, filtered air streams down",
    "useWhen": "cleanroom, controlled environment",
    "distinguish": "`sandbox` (agents)"
  },
  "dicing": {
    "object": "blade saws the wafer along a street",
    "useWhen": "dicing, singulation",
    "distinguish": "`tokenizer`"
  },
  "die_bond": {
    "object": "die placed on the substrate, lid closes",
    "useWhen": "die attach, packaging, encapsulation",
    "distinguish": "`packaging` (cartons)"
  },
  "wafer_test": {
    "object": "probe card touches down, pass light",
    "useWhen": "wafer probe, final test, electrical test",
    "distinguish": "`quality` (visual inspection), `probe` (health check)"
  },
  "gas_supply": {
    "object": "two bottles, gas runs down the line",
    "useWhen": "process gas, oxygen lance supply, utilities",
    "distinguish": "`valve`"
  },
  "reactor": {
    "object": "stirred closed vessel, bubbles in the sight glass",
    "useWhen": "chemical reactor, electrolysis cell, digester",
    "distinguish": "`mixer` (open drum)"
  },
  "valve": {
    "object": "flow in the pipe, handwheel turns a quarter",
    "useWhen": "valve, flow control, any pipe junction",
    "distinguish": "`gateway` (software)"
  },
  "robot_arm": {
    "object": "arm swings between two stations",
    "useWhen": "industrial robot, pick-and-place, automation cell",
    "distinguish": "`assembly` (the line)"
  },
  "fastening": {
    "object": "driver runs the screw down",
    "useWhen": "screwdriving, bolting, riveting",
    "distinguish": "`welding`"
  },
  "coating": {
    "object": "gun sprays, the part takes the colour",
    "useWhen": "painting, powder coat, galvanising, plating",
    "distinguish": "`deposition` (thin film on wafer)"
  },
  "forklift": {
    "object": "lifts the load on its forks",
    "useWhen": "in-plant transport, pallet handling",
    "distinguish": "`line_haul` (truck), `crane`"
  },
  "crane": {
    "object": "trolley carries the load along the beam",
    "useWhen": "overhead crane, hoist, heavy lifting",
    "distinguish": "`forklift`"
  },
  "control_panel": {
    "object": "cabinet with a screen, status lights step",
    "useWhen": "PLC, HMI, SCADA, machine controller",
    "distinguish": "`dashboard` (BI)"
  },
  "sensor": {
    "object": "item breaks the beam as it passes",
    "useWhen": "sensors, detection, counting, IoT edge",
    "distinguish": "`probe` (health), `quality`"
  },
  "metrology": {
    "object": "probe touches the part at two points",
    "useWhen": "CMM, dimensional inspection, measurement",
    "distinguish": "`quality` (pass/fail lens)"
  },
  "scrap": {
    "object": "offcuts drop off the chute into the bin",
    "useWhen": "scrap, offcuts, recycling loop, yield loss",
    "distinguish": "`returns` (customer returns)"
  },
  "operator": {
    "object": "person at the bench works the part",
    "useWhen": "manual station, operator, technician",
    "distinguish": "`team`, `customer`"
  },
  "andon": {
    "object": "light tower: green, amber, red in turn",
    "useWhen": "machine status, downtime, andon call",
    "distinguish": "`alert` (software paging)"
  },
  "kanban": {
    "object": "card moves across three columns",
    "useWhen": "kanban, WIP board, pull signal, scheduling",
    "distinguish": "`gantt` (timeline)"
  },
  "pendulum": {
    "object": "bob swings from a frame",
    "useWhen": "oscillation, period, simple harmonic motion",
    "distinguish": "`wait` (a timer), `scheduler`"
  },
  "spring_mass": {
    "object": "block on a coil that compresses and extends",
    "useWhen": "Hooke's law, elasticity, restoring force",
    "distinguish": "`pendulum`"
  },
  "inclined_plane": {
    "object": "block slides down a ramp",
    "useWhen": "forces on a slope, friction, resolving vectors",
    "distinguish": "`gradient` (optimisation)"
  },
  "pulley": {
    "object": "rope over a wheel lifts a load",
    "useWhen": "mechanical advantage, tension",
    "distinguish": "`crane` (industrial lifting)"
  },
  "lever": {
    "object": "beam tilts on a fulcrum",
    "useWhen": "torque, moments, balance of forces",
    "distinguish": "`compare` (a scale weighing two options)"
  },
  "projectile": {
    "object": "ball flies a parabola to a target",
    "useWhen": "kinematics, trajectory, gravity on a moving body",
    "distinguish": "`goal` (a target reached), `launch`"
  },
  "collision": {
    "object": "one puck stops, the other moves off",
    "useWhen": "momentum, conservation, elastic collision",
    "distinguish": "`merge`"
  },
  "wave": {
    "object": "travelling wave on a rope",
    "useWhen": "wave motion, frequency, wavelength, sound",
    "distinguish": "`stream` (data), `probe` (heartbeat)"
  },
  "lens": {
    "object": "parallel rays converge to a focus",
    "useWhen": "optics, refraction, focal length",
    "distinguish": "`search` (magnifier UI), `zoom_scale`"
  },
  "prism": {
    "object": "one beam in, three out",
    "useWhen": "dispersion, spectrum, splitting into components",
    "distinguish": "`parallel` (process split)"
  },
  "magnet": {
    "object": "bar magnet in its field lines, iron drawn to it",
    "useWhen": "magnetism, attraction, fields",
    "distinguish": "`discovery` (radar)"
  },
  "circuit": {
    "object": "battery, wire loop, bulb lights",
    "useWhen": "electricity, current, closed circuit",
    "distinguish": "`pipeline`, `plugin`"
  },
  "orbit": {
    "object": "body circles its primary",
    "useWhen": "gravity, planetary motion, satellites",
    "distinguish": "`refresh` (turntable), `retry`"
  },
  "gas_piston": {
    "object": "piston squeezes particles in a chamber",
    "useWhen": "pressure, gas laws, thermodynamics",
    "distinguish": "`press` (stamping)"
  },
  "thermometer": {
    "object": "column rises and falls",
    "useWhen": "temperature, heat",
    "distinguish": "`kpi` (a gauge of a target)"
  },
  "atom": {
    "object": "nucleus with two electrons on crossed orbits",
    "useWhen": "atomic structure, particles, nuclear",
    "distinguish": "`molecule` (bonded atoms)"
  },
  "energy": {
    "object": "bouncing ball loses height",
    "useWhen": "energy transfer, dissipation, damping",
    "distinguish": "`gradient`"
  },
  "beaker": {
    "object": "liquid stirred, bubbles rise",
    "useWhen": "a solution, mixing, dissolving",
    "distinguish": "`mixer` (industrial), `reactor` (vessel)"
  },
  "flask": {
    "object": "contents change colour",
    "useWhen": "a reaction observed, a result, colour change",
    "distinguish": "`titration` (measured addition)"
  },
  "test_tubes": {
    "object": "rack of three, a drop fills one",
    "useWhen": "samples, trials, comparing conditions",
    "distinguish": "`sample` (statistical)"
  },
  "burner": {
    "object": "flame flickers",
    "useWhen": "heating, energy input, combustion",
    "distinguish": "`furnace` (industrial)"
  },
  "reaction": {
    "object": "A and B slide together and become AB",
    "useWhen": "synthesis, chemical change, combining",
    "distinguish": "`merge` (process join)"
  },
  "equilibrium": {
    "object": "particles shuttle both ways between two piles",
    "useWhen": "reversible reaction, dynamic equilibrium, balance",
    "distinguish": "`transfer` (money), `compare`"
  },
  "molecule": {
    "object": "ball-and-stick turning on a stand",
    "useWhen": "molecular structure, bonds, compounds",
    "distinguish": "`atom`, `cluster`"
  },
  "periodic_table": {
    "object": "grid of tiles, one lit at a time",
    "useWhen": "elements, the periodic table, classification",
    "distinguish": "`schema`"
  },
  "titration": {
    "object": "drops from a burette, indicator turns",
    "useWhen": "quantitative analysis, measured addition to an end point",
    "distinguish": "`flask`"
  },
  "distillation": {
    "object": "vapour rises, runs the condenser, drips down",
    "useWhen": "separation, purification, phase change",
    "distinguish": "`filter`"
  },
  "crystal": {
    "object": "hex crystal grows out of the dish",
    "useWhen": "crystallisation, solidification, lattice",
    "distinguish": "`storage`"
  },
  "catalyst": {
    "object": "reactant crosses the catalyst and leaves changed",
    "useWhen": "catalysis, enzymes, an unchanged enabler",
    "distinguish": "`transform` (data)"
  },
  "ph_indicator": {
    "object": "strip dips and takes a colour",
    "useWhen": "pH, acids and bases, a test that reads out",
    "distinguish": "`quality` (inspection)"
  },
  "electrolysis": {
    "object": "two electrodes in a bath, gas bubbles off both",
    "useWhen": "electrolysis, electrochemistry, batteries",
    "distinguish": "`circuit`"
  },
  "cell_division": {
    "object": "one cell pinches into two",
    "useWhen": "mitosis, growth, reproduction",
    "distinguish": "`decompose` (a task split)"
  },
  "dna": {
    "object": "double helix turns",
    "useWhen": "genetics, heredity, code of life",
    "distinguish": "`schema`"
  },
  "neuron": {
    "object": "signal runs the axon to the terminals",
    "useWhen": "nervous system, signalling, biological networks",
    "distinguish": "`model` (neural net), `semantic`"
  },
  "plant_growth": {
    "object": "shoot rises and unfolds leaves",
    "useWhen": "photosynthesis, growth, development",
    "distinguish": "`learn` (bars)"
  },
  "heart": {
    "object": "beats",
    "useWhen": "circulation, pulse, physiology",
    "distinguish": "`probe` (heartbeat trace)"
  },
  "microscope": {
    "object": "slide goes under the objective",
    "useWhen": "magnification, observation of the very small",
    "distinguish": "`observe` (eye), `zoom_scale`"
  },
  "petri_dish": {
    "object": "colonies grow one after another",
    "useWhen": "culture, microbiology, growth over time",
    "distinguish": "`spawn`"
  },
  "food_chain": {
    "object": "energy passes up three sizes",
    "useWhen": "ecosystems, trophic levels, dependencies",
    "distinguish": "`pipeline`"
  },
  "graph_curve": {
    "object": "curve drawn on upright axes",
    "useWhen": "functions, plotting, relationships between variables",
    "distinguish": "`timeseries`, `forecast`"
  },
  "equation": {
    "object": "a term crosses the equals sign",
    "useWhen": "algebra, rearranging, solving",
    "distinguish": "`transfer`"
  },
  "vector": {
    "object": "arrow turns in the plane",
    "useWhen": "vectors, direction and magnitude, forces as arrows",
    "distinguish": "`navigation`"
  },
  "fraction": {
    "object": "sector of a disc fills",
    "useWhen": "fractions, proportion, percentage",
    "distinguish": "`segment` (audience split)"
  },
  "angle": {
    "object": "one arm opens, the arc grows",
    "useWhen": "geometry, angles, rotation",
    "distinguish": "`decision`"
  },
  "dice": {
    "object": "die hops and lands on a new face",
    "useWhen": "probability, chance, randomness",
    "distinguish": "`ab_test`"
  },
  "venn": {
    "object": "two sets slide together, the overlap appears",
    "useWhen": "sets, intersection, logic",
    "distinguish": "`merge`, `compare`"
  },
  "proof": {
    "object": "statements step up to a sealed conclusion",
    "useWhen": "proof, deduction, QED",
    "distinguish": "`reasoning` (agent chain), `approval`"
  },
  "number_line": {
    "object": "counter hops the ticks",
    "useWhen": "counting, integers, arithmetic",
    "distinguish": "`gantt` (timeline)"
  },
  "symmetry": {
    "object": "shape folds over the axis onto its image",
    "useWhen": "symmetry, reflection, transformations",
    "distinguish": "`reflect` (agent), `compare`"
  },
  "sequence": {
    "object": "1, 2, 3 stacks and the next term appears",
    "useWhen": "sequences, patterns, induction",
    "distinguish": "`learn`"
  },
  "whiteboard": {
    "object": "marker writes across the board",
    "useWhen": "an explanation, a lesson, working something out",
    "distinguish": "`editor` (a UI)"
  },
  "lecture": {
    "object": "speaker at the lectern, a bubble pops",
    "useWhen": "the teacher, a lecture, telling",
    "distinguish": "`talk` (research presentation), `meeting`"
  },
  "idea": {
    "object": "bulb lights",
    "useWhen": "insight, the aha moment, an idea",
    "distinguish": "`hypothesis` (a testable claim)"
  },
  "concept_card": {
    "object": "card on a stand, definition lines appear",
    "useWhen": "a concept, a definition, a term to learn",
    "distinguish": "`flashcard` (recall)"
  },
  "example": {
    "object": "a concrete cube drops into the rule's dashed outline",
    "useWhen": "an example, an instance of a rule, abstract → concrete",
    "distinguish": "`sample`"
  },
  "flashcard": {
    "object": "card flips to its answer",
    "useWhen": "recall, memorisation, spaced repetition",
    "distinguish": "`concept_card`"
  },
  "quiz": {
    "object": "answers ticked one by one",
    "useWhen": "a quiz, a test, checking understanding",
    "distinguish": "`evaluate` (agent), `survey`"
  },
  "score": {
    "object": "progress bar fills to the star",
    "useWhen": "a score, progress, achievement",
    "distinguish": "`kpi`, `rating`"
  },
  "feedback_loop": {
    "object": "token circles attempt → feedback",
    "useWhen": "feedback, iteration, correction cycles",
    "distinguish": "`retry`"
  },
  "practice_loop": {
    "object": "token rounds three stations",
    "useWhen": "learn – practise – review, deliberate practice",
    "distinguish": "`feedback_loop`, `self_improve`"
  },
  "mastery_steps": {
    "object": "a learner climbs four levels",
    "useWhen": "mastery, levels, progression",
    "distinguish": "`pipeline`, `mastery`"
  },
  "misconception": {
    "object": "wrong dashed idea struck out, right one takes its place",
    "useWhen": "misconceptions, correction, unlearning",
    "distinguish": "`cancel`, `diff`"
  },
  "mentor": {
    "object": "knowledge passes from the taller to the shorter figure",
    "useWhen": "mentoring, tutoring, coaching",
    "distinguish": "`handoff`, `hiring`"
  },
  "discussion": {
    "object": "two people take turns speaking",
    "useWhen": "discussion, debate, Socratic dialogue",
    "distinguish": "`meeting` (a sync), `swarm`"
  },
  "cause_effect": {
    "object": "dominoes fall in sequence",
    "useWhen": "cause and effect, chains of consequence, mechanisms",
    "distinguish": "`pipeline`, `escalation`"
  },
  "analogy": {
    "object": "a pulse passes between two unlike things",
    "useWhen": "analogy, metaphor, \"this is like that\"",
    "distinguish": "`bridge` (an adapter), `compare`"
  },
  "zoom_scale": {
    "object": "small thing grows to fill the frame",
    "useWhen": "scale, zooming in, micro ↔ macro",
    "distinguish": "`lens`, `preview`"
  },
  "before_after": {
    "object": "rough thing left, finished one rises on the right",
    "useWhen": "before/after, transformation, improvement",
    "distinguish": "`transform` (data), `diff`"
  },
  "hypothesis": {
    "object": "dashed claim on the sheet becomes solid",
    "useWhen": "a hypothesis, a claim to test",
    "distinguish": "`idea`, `clarify`"
  },
  "experiment": {
    "object": "control and treatment, the treated one responds",
    "useWhen": "an experiment, intervention vs control",
    "distinguish": "`ab_test` (product), `test_tubes`"
  },
  "observation": {
    "object": "ring pulses on the subject, the record fills",
    "useWhen": "observation, data collection, field notes",
    "distinguish": "`observe` (agent), `collector`"
  },
  "sample": {
    "object": "three cubes lifted from a grid of nine",
    "useWhen": "sampling, a sample of a population, statistics",
    "distinguish": "`example`, `test_tubes`"
  },
  "lab_notebook": {
    "object": "entry written into the bound book",
    "useWhen": "lab notes, records, documentation",
    "distinguish": "`memory`, `editor`"
  },
  "paper": {
    "object": "manuscript on a stand, a highlight runs down it",
    "useWhen": "a paper, a publication, reading",
    "distinguish": "`dataset`, `invoice`"
  },
  "peer_review": {
    "object": "reviewers mark the manuscript, then it is accepted",
    "useWhen": "peer review, refereeing, acceptance",
    "distinguish": "`approval`, `compliance`"
  },
  "literature_review": {
    "object": "scan passes over a shelf of sources",
    "useWhen": "literature review, prior work, survey of the field",
    "distinguish": "`library`, `search`"
  },
  "poster": {
    "object": "easel board, the presenter points at panels",
    "useWhen": "poster session, a poster",
    "distinguish": "`talk`, `dashboard`"
  },
  "talk": {
    "object": "presenter and a screen whose chart builds",
    "useWhen": "a talk, conference presentation",
    "distinguish": "`lecture` (teaching), `meeting`"
  },
  "replication": {
    "object": "second lab reproduces the result, the two match",
    "useWhen": "replication, reproducibility",
    "distinguish": "`cluster`, `compare`"
  },
  "finding": {
    "object": "one point stands out of the data",
    "useWhen": "a finding, a result, a discovery",
    "distinguish": "`goal`, `kpi`"
  },
  "survey": {
    "object": "respondents each send an answer to the form",
    "useWhen": "survey, questionnaire, polling",
    "distinguish": "`quiz`, `rating`"
  },
  "sun": {
    "object": "red-hot disc, rays breathe",
    "useWhen": "sunlight, solar energy input, daytime, heat",
    "distinguish": "`idea` (a bulb), `day_night`"
  },
  "cloud": {
    "object": "lozenge slab drifting over its shadow",
    "useWhen": "cloud, sky, weather in general",
    "distinguish": "`rain`, `emissions` (smoke)"
  },
  "rain": {
    "object": "drops from a cloud into a puddle",
    "useWhen": "rain, precipitation, rainfall",
    "distinguish": "`irrigation` (man-made), `snow`"
  },
  "snow": {
    "object": "flakes settle on a white ground",
    "useWhen": "snow, winter, cold",
    "distinguish": "`glacier` (ice), `rain`"
  },
  "wind": {
    "object": "streaks pass, a flag waves",
    "useWhen": "wind, air movement, weather front",
    "distinguish": "`wind_turbine` (energy), `stream`"
  },
  "lightning": {
    "object": "bolt flashes from a dark cloud",
    "useWhen": "storm, thunder, severe weather",
    "distinguish": "`alert` (system), `energy`"
  },
  "mountain": {
    "object": "snow-capped peak, cloud in front",
    "useWhen": "mountains, terrain, elevation",
    "distinguish": "`mine` (a hill with an entrance), `volcano`"
  },
  "volcano": {
    "object": "lava rises from the crater",
    "useWhen": "volcano, eruption, geothermal heat at source",
    "distinguish": "`furnace`, `geothermal` (harnessed)"
  },
  "earthquake": {
    "object": "ground splits, one side shakes",
    "useWhen": "earthquake, seismic risk, fault",
    "distinguish": "`risk` (generic), `erosion`"
  },
  "river": {
    "object": "water runs the meander",
    "useWhen": "river, stream, flow of water across land",
    "distinguish": "`stream` (data), `pipeline`"
  },
  "lake": {
    "object": "still water with ripples, a tree on the shore",
    "useWhen": "lake, pond, standing water",
    "distinguish": "`reserve` (money), `tide`"
  },
  "tide": {
    "object": "water comes up the shore and back",
    "useWhen": "tide, coast, sea level",
    "distinguish": "`wave` (physics), `flood`"
  },
  "glacier": {
    "object": "ice shrinks into meltwater",
    "useWhen": "glacier, ice melt, climate change",
    "distinguish": "`quench` (cooling), `snow`"
  },
  "waterfall": {
    "object": "water drops off a ledge into a pool",
    "useWhen": "waterfall, drop, hydraulic head",
    "distinguish": "`hydro_power` (harnessed), `sink`"
  },
  "aquifer": {
    "object": "water table in a porous layer, a well draws it up",
    "useWhen": "groundwater, aquifer, water table",
    "distinguish": "`well` (the structure), `strata`"
  },
  "water_cycle": {
    "object": "evaporation off the sea, rain over the mountain",
    "useWhen": "the water cycle, evaporation and precipitation",
    "distinguish": "`refresh`, `feedback_loop`"
  },
  "dune": {
    "object": "sand carried over two mounds",
    "useWhen": "desert, dunes, arid land, sand",
    "distinguish": "`hopper`, `wind`"
  },
  "strata": {
    "object": "layered block, one band picked out",
    "useWhen": "geology, rock layers, sediment, deep time",
    "distinguish": "`aquifer`, `dataset`"
  },
  "moon": {
    "object": "phases turn",
    "useWhen": "the moon, lunar cycle, night",
    "distinguish": "`day_night`, `orbit`"
  },
  "day_night": {
    "object": "sun and moon cross the sky in turn",
    "useWhen": "day and night, diurnal cycle, time of day",
    "distinguish": "`scheduler`, `sun`"
  },
  "erosion": {
    "object": "cliff loses blocks to the waves",
    "useWhen": "erosion, weathering, coastal retreat",
    "distinguish": "`forgetting` (memory), `scrap`"
  },
  "flood": {
    "object": "water rises around the house",
    "useWhen": "flood, inundation, rising water",
    "distinguish": "`tide`, `risk`"
  },
  "forest": {
    "object": "four trees, canopies stir",
    "useWhen": "forest, woodland, timber stock",
    "distinguish": "`tree` (one, growing), `protected_area`"
  },
  "logging": {
    "object": "tree falls, stump stays, cut log",
    "useWhen": "logging, timber harvest, felling",
    "distinguish": "`deforestation` (the loss), `scrap`"
  },
  "deforestation": {
    "object": "trees vanish one by one, stumps remain",
    "useWhen": "deforestation, habitat loss, clearing",
    "distinguish": "`logging` (the activity), `extinction`"
  },
  "mine": {
    "object": "cart comes out of the hill",
    "useWhen": "mining, a mine, underground extraction",
    "distinguish": "`quarry` (open pit), `ore`"
  },
  "quarry": {
    "object": "block lifted out of a stepped pit",
    "useWhen": "quarrying, stone, aggregate, open-pit extraction",
    "distinguish": "`mine`, `crusher`"
  },
  "ore": {
    "object": "rock with a metal vein, a chunk lifts",
    "useWhen": "ore, minerals, raw metal",
    "distinguish": "`ingot`-like steel in `casting`, `storage`"
  },
  "coal": {
    "object": "lumps drop off the chute onto the heap",
    "useWhen": "coal, fossil fuel stock, bulk solid fuel",
    "distinguish": "`hopper`, `silo`"
  },
  "oil_well": {
    "object": "pump jack nods",
    "useWhen": "oil, petroleum extraction, onshore drilling",
    "distinguish": "`offshore_rig`, `gas_supply`"
  },
  "offshore_rig": {
    "object": "platform on legs, flare burns",
    "useWhen": "offshore oil and gas, a platform",
    "distinguish": "`oil_well`, `reactor`"
  },
  "crop_field": {
    "object": "crop comes up in rows",
    "useWhen": "agriculture, arable farming, a field",
    "distinguish": "`plant_growth` (one plant), `harvest`"
  },
  "irrigation": {
    "object": "sprinkler line waters the rows",
    "useWhen": "irrigation, water use in farming",
    "distinguish": "`rain`, `valve`"
  },
  "harvest": {
    "object": "harvester passes, crop behind is cut",
    "useWhen": "harvest, yield, reaping",
    "distinguish": "`crop_field`, `batch`"
  },
  "livestock": {
    "object": "animal grazes in a fenced pasture",
    "useWhen": "livestock, grazing, animal farming",
    "distinguish": "`food_chain`, `extinction`"
  },
  "fishery": {
    "object": "line down from a boat, the catch comes up",
    "useWhen": "fishing, fisheries, marine harvest",
    "distinguish": "`fish` (the animal), `last_mile`"
  },
  "well": {
    "object": "bucket comes up the shaft",
    "useWhen": "a well, water supply, drawing water",
    "distinguish": "`aquifer` (the source), `storage`"
  },
  "dam": {
    "object": "wall holds the reservoir, water runs the spillway",
    "useWhen": "dam, reservoir, water storage, flood control",
    "distinguish": "`hydro_power` (the electricity), `gateway`"
  },
  "hydro_power": {
    "object": "falling water turns the wheel",
    "useWhen": "hydro-electric power, water energy",
    "distinguish": "`dam`, `waterfall`"
  },
  "wind_turbine": {
    "object": "rotor turns",
    "useWhen": "wind power, renewable energy",
    "distinguish": "`wind` (the weather), `refresh`"
  },
  "solar_panel": {
    "object": "tilted panel, light in, current out",
    "useWhen": "solar power, photovoltaics",
    "distinguish": "`sun`, `accelerator` (chip)"
  },
  "geothermal": {
    "object": "heat from below comes up as steam",
    "useWhen": "geothermal energy, ground heat",
    "distinguish": "`volcano`, `heat_treat`"
  },
  "greenhouse": {
    "object": "plants grow under glass",
    "useWhen": "greenhouse, controlled cultivation, horticulture",
    "distinguish": "`cleanroom`, `crop_field`"
  },
  "landfill": {
    "object": "heap grows with every load",
    "useWhen": "landfill, waste, disposal",
    "distinguish": "`scrap` (recycling), `sink`"
  },
  "emissions": {
    "object": "stack puffs",
    "useWhen": "emissions, pollution, carbon output",
    "distinguish": "`carbon_sink` (uptake), `supplier` (a factory)"
  },
  "tree": {
    "object": "grows from a sapling",
    "useWhen": "a tree, growth, maturity",
    "distinguish": "`forest`, `plant_growth`"
  },
  "flower": {
    "object": "petals open",
    "useWhen": "flowering, bloom, spring",
    "distinguish": "`pollination`, `seeds`"
  },
  "seeds": {
    "object": "seeds blow off the head",
    "useWhen": "seed dispersal, spreading, propagation",
    "distinguish": "`spawn`, `fanout`"
  },
  "pollination": {
    "object": "bee goes flower to flower",
    "useWhen": "pollination, pollinators, mutual dependence",
    "distinguish": "`handoff`, `butterfly`"
  },
  "bird": {
    "object": "flies across, wings beating",
    "useWhen": "a bird, flight, wildlife",
    "distinguish": "`migration` (many), `air_freight`"
  },
  "fish": {
    "object": "swims through the water, tail beating",
    "useWhen": "a fish, aquatic life",
    "distinguish": "`fishery` (the catch), `coral_reef`"
  },
  "butterfly": {
    "object": "rests on a stem, wings beating",
    "useWhen": "insects, pollinators, metamorphosis",
    "distinguish": "`pollination`, `bird`"
  },
  "fungus": {
    "object": "mushrooms come up",
    "useWhen": "fungi, decomposers, soil life",
    "distinguish": "`decay`, `plant_growth`"
  },
  "coral_reef": {
    "object": "fish pass through the coral",
    "useWhen": "reef, marine ecosystem, ocean biodiversity",
    "distinguish": "`fish`, `biodiversity`"
  },
  "migration": {
    "object": "the flock passes over",
    "useWhen": "migration, seasonal movement, routes",
    "distinguish": "`bird`, `navigation`"
  },
  "nest": {
    "object": "egg hatches",
    "useWhen": "nesting, hatching, birth, breeding season",
    "distinguish": "`spawn`, `tree`"
  },
  "biodiversity": {
    "object": "tree, flower, bird, fungus, shell appear in turn",
    "useWhen": "biodiversity, richness of species, an ecosystem's variety",
    "distinguish": "`multimodal`, `segment`"
  },
  "wetland": {
    "object": "reeds in shallow water, a heron",
    "useWhen": "wetland, marsh, habitat",
    "distinguish": "`lake`, `river`"
  },
  "decay": {
    "object": "leaf litter breaks down into soil",
    "useWhen": "decomposition, nutrient cycling, compost",
    "distinguish": "`forgetting`, `fungus`"
  },
  "photosynthesis": {
    "object": "light in, oxygen bubbles out of the leaf",
    "useWhen": "photosynthesis, primary production",
    "distinguish": "`plant_growth`, `solar_panel`"
  },
  "carbon_sink": {
    "object": "tree takes up carbon",
    "useWhen": "carbon sink, sequestration, offset",
    "distinguish": "`emissions` (the output), `forest`"
  },
  "seasons": {
    "object": "canopy fills and bares, leaves fall",
    "useWhen": "seasons, annual cycle, phenology",
    "distinguish": "`day_night`, `scheduler`"
  },
  "extinction": {
    "object": "animal fades, only its outline remains",
    "useWhen": "extinction, species loss, endangered",
    "distinguish": "`deforestation`, `forgetting`"
  },
  "protected_area": {
    "object": "dashed boundary around the trees, a sign",
    "useWhen": "conservation, a reserve, protected land",
    "distinguish": "`external` (a system boundary), `compliance`"
  }
} as const;
export const isometryFunctionalGroups={
  architecture:{label:"Software systems, execution, networks and data infrastructure.",icons:isometryGroups.architecture},
  frontend:{label:"User interfaces, input, navigation, media and interaction feedback.",icons:isometryGroups.frontend},
  process:{label:"Workflow entry, branching, transformations, waiting and completion.",icons:isometryGroups.process},
  ai:{label:"Model inference, context, tools, retrieval and explicit AI workflow actions.",icons:isometryGroups.ai},
  training:{label:"Explicit model architecture, training, optimization and hardware stages.",icons:isometryGroups.training},
  agentic:{label:"Agent tools, delegated tasks, coordination and environments.",icons:isometryGroups.agentic},
  finance:{label:"Money, billing, accounting and financial planning.",icons:isometryGroups.finance},
  operations:{label:"Physical goods, inventory, sourcing and delivery.",icons:isometryGroups.operations},
  growth:{label:"Marketing, sales, customers and business experiments.",icons:isometryGroups.growth},
  org:{label:"Teams, hiring, compensation, governance and business planning.",icons:isometryGroups.org},
  cognition:{label:"Explicit memory systems, simulation, search and evaluation; never private model reasoning.",icons:isometryGroups.cognition},
  manufacturing:{label:"Factory equipment, material processing, assembly and semiconductor fabrication.",icons:isometryGroups.manufacturing},
  physics:{label:"Forces, motion, waves, energy, circuits and physical instruments.",icons:isometryGroups.physics},
  chemistry:{label:"Molecules, reactions, laboratory apparatus and chemical processes.",icons:isometryGroups.chemistry},
  life_science:{label:"Cells, genetics, organisms, biological processes and laboratory observation.",icons:isometryGroups.life_science},
  maths:{label:"Numbers, equations, geometry, probability, sets and mathematical reasoning.",icons:isometryGroups.maths},
  learning:{label:"Teaching, explanation, practice, assessment and learning progress.",icons:isometryGroups.learning},
  research:{label:"Scientific questions, experimental methods, evidence, publication and review.",icons:isometryGroups.research},
  earth:{label:"Landforms, water, weather, geology, celestial cycles and natural hazards.",icons:isometryGroups.earth},
  resources:{label:"Resource extraction, farming, energy production and human environmental impacts.",icons:isometryGroups.resources},
  ecology:{label:"Organisms, ecosystems, natural cycles, conservation and biodiversity.",icons:isometryGroups.ecology},
} as const;
