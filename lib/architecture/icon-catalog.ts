import {isometryNewIds,isometryCatalog,isometryIndex} from './isometry-catalog.ts';
import {uxIconIds,uxCatalog} from './ux-components.ts';
import type {Kind,Node} from './model';
export const iconIds=['client','service','database','queue','storage','external','pipeline','security','gateway','load_balancer','cache','worker','scheduler','container','cluster','function','cli','library','compiler','plugin','runtime','bridge','collector','scraper','timeseries','query','alert','dashboard','registry','discovery','click','keyboard','gesture','form','navigation','tooltip','state','session','search','media','refresh','component','start','step','decision','parallel','merge','approval','wait','retry','batch','transform','encryption','complete','model','retrieval','plan','decompose','tool','memory','observe','safety','context','evaluate','clarify','learn','sink','fanout','probe','schema','builder','ingest','compositor',...uxIconIds,...isometryNewIds] as const;
export type IconId=typeof iconIds[number];
export type Family='interface'|'compute'|'data'|'operations';
export const families:Record<Family,{label:string;color:string;dark:string}>={interface:{label:'Interfaces & people',color:'#357ac9',dark:'#80b7f3'},compute:{label:'Execution & growth',color:'#8060c9',dark:'#b49aef'},data:{label:'Data & finance',color:'#208c8c',dark:'#6bc7c7'},operations:{label:'Coordination & operations',color:'#bd7d24',dark:'#e6b86f'}};
export const catalog:Record<IconId,{label:string;family:Family;secondary:Family;kind:Kind;meaning:string}>={
 ...uxCatalog,
 ...isometryCatalog,
 client:{label:'Frontend',family:'interface',secondary:'compute',kind:'client',meaning:'Browser or customer-facing application'},
 service:{label:'Service',family:'compute',secondary:'compute',kind:'service',meaning:'General server or service; use when no more specific role applies'},
 database:{label:'Database',family:'data',secondary:'data',kind:'database',meaning:'General relational or document database'},
 queue:{label:'Message queue',family:'operations',secondary:'data',kind:'queue',meaning:'Buffered asynchronous messages or jobs'},
 storage:{label:'Object storage',family:'data',secondary:'data',kind:'storage',meaning:'Files, blobs, or object storage'},
 external:{label:'External system',family:'interface',secondary:'interface',kind:'external',meaning:'System outside the architecture boundary'},
 pipeline:{label:'Build / delivery',family:'compute',secondary:'operations',kind:'pipeline',meaning:'Build, bundling, release or CI/CD stages'},
 security:{label:'Identity / policy',family:'interface',secondary:'data',kind:'security',meaning:'Authentication, authorization or permission enforcement'},
 gateway:{label:'API gateway',family:'interface',secondary:'compute',kind:'service',meaning:'Entry point routing API requests to services'},
 load_balancer:{label:'Load balancer',family:'interface',secondary:'operations',kind:'service',meaning:'Distributes requests among replicas'},
 cache:{label:'Cache',family:'data',secondary:'compute',kind:'database',meaning:'Fast ephemeral or in-memory data cache'},
 worker:{label:'Background worker',family:'compute',secondary:'operations',kind:'service',meaning:'Consumes jobs or performs background work'},
 scheduler:{label:'Scheduler',family:'operations',secondary:'compute',kind:'service',meaning:'Schedules periodic or future work'},
 container:{label:'Container',family:'compute',secondary:'compute',kind:'service',meaning:'An explicitly described isolated container'},
 cluster:{label:'Cluster',family:'compute',secondary:'operations',kind:'service',meaning:'A group of coordinated replicas or machines'},
 function:{label:'Function',family:'compute',secondary:'interface',kind:'service',meaning:'An explicitly described serverless function or function execution unit'},
 cli:{label:'Command line',family:'interface',secondary:'compute',kind:'client',meaning:'Command-line entry point or developer command tool'},
 library:{label:'Library / SDK',family:'compute',secondary:'interface',kind:'service',meaning:'Reusable package, utility library or client SDK'},
 compiler:{label:'Compiler / codegen',family:'compute',secondary:'data',kind:'service',meaning:'Transforms source, macros or schemas into code'},
 plugin:{label:'Plugin / extension',family:'compute',secondary:'interface',kind:'service',meaning:'Pluggable capability or extension module'},
 runtime:{label:'Runtime / engine',family:'compute',secondary:'compute',kind:'service',meaning:'Executes code or manages an event loop; includes browser/webview engines'},
 bridge:{label:'Adapter / bridge',family:'interface',secondary:'compute',kind:'service',meaning:'Binds or adapts two interfaces, runtimes or languages'},
 collector:{label:'Metrics collector',family:'operations',secondary:'data',kind:'service',meaning:'Receives or ingests telemetry samples'},
 scraper:{label:'Scraper / exporter',family:'operations',secondary:'interface',kind:'service',meaning:'Pulls metrics from targets or exposes metrics to a scraper'},
 timeseries:{label:'Time-series store',family:'data',secondary:'operations',kind:'database',meaning:'Stores timestamped metric samples'},
 query:{label:'Query engine',family:'data',secondary:'compute',kind:'service',meaning:'Parses, plans or evaluates data queries'},
 alert:{label:'Alerting',family:'operations',secondary:'interface',kind:'service',meaning:'Evaluates alert rules or routes notifications'},
 dashboard:{label:'Dashboard',family:'interface',secondary:'data',kind:'client',meaning:'Visualizes data or provides an administration interface'},
 registry:{label:'Registry / catalog',family:'data',secondary:'operations',kind:'storage',meaning:'Stores named packages, metadata or registered resources'},
 discovery:{label:'Service discovery',family:'operations',secondary:'interface',kind:'service',meaning:'Locates and tracks available targets or services'},
 click:{label:'Click / tap',family:'interface',secondary:'interface',kind:'client',meaning:'Explicit pointer or touch activation'},
 keyboard:{label:'Keyboard shortcut',family:'interface',secondary:'interface',kind:'client',meaning:'Keyboard input or shortcut action'},
 gesture:{label:'Gesture',family:'interface',secondary:'interface',kind:'client',meaning:'Swipe or drag interaction'},
 form:{label:'Form submission',family:'interface',secondary:'interface',kind:'client',meaning:'Submit structured user input'},
 navigation:{label:'Navigation',family:'interface',secondary:'interface',kind:'client',meaning:'Transition between pages or views'},
 tooltip:{label:'Contextual help',family:'interface',secondary:'interface',kind:'client',meaning:'Tooltip or contextual explanation'},
 state:{label:'UI state change',family:'interface',secondary:'interface',kind:'client',meaning:'Toggle or update interface state'},
 session:{label:'User session',family:'interface',secondary:'interface',kind:'client',meaning:'Active user session and its context'},
 search:{label:'Search input',family:'interface',secondary:'interface',kind:'client',meaning:'User enters a search; distinct from database query engine'},
 media:{label:'Media loading',family:'interface',secondary:'interface',kind:'client',meaning:'Image or media asset loading'},
 refresh:{label:'Refresh',family:'interface',secondary:'interface',kind:'client',meaning:'User refreshes a view or its data'},
 component:{label:'UI component',family:'interface',secondary:'interface',kind:'client',meaning:'Reusable interactive frontend component'},
 start:{label:'Start / trigger',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Explicit workflow entry or trigger'},
 step:{label:'Process step',family:'compute',secondary:'compute',kind:'pipeline',meaning:'One named action in a workflow'},
 decision:{label:'Decision',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Conditional choice between mutually exclusive routes'},
 parallel:{label:'Parallel split',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Start concurrent branches; not a conditional decision'},
 merge:{label:'Join / merge',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Synchronize or combine incoming branches'},
 approval:{label:'Human approval',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Human review gate before proceeding'},
 wait:{label:'Wait / delay',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Pause until a time or condition is met'},
 retry:{label:'Retry / correction',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Repeat a failed step or revise an output'},
 batch:{label:'Batch processing',family:'compute',secondary:'compute',kind:'pipeline',meaning:'Process multiple items together'},
 transform:{label:'Data transformation',family:'data',secondary:'data',kind:'pipeline',meaning:'Map or reshape data; distinct from code compilation'},
 encryption:{label:'Encryption',family:'data',secondary:'data',kind:'security',meaning:'Encrypt or decrypt data; distinct from identity checks'},
 complete:{label:'Completion',family:'operations',secondary:'operations',kind:'pipeline',meaning:'Terminal success or achieved milestone'},
 model:{label:'Model inference',family:'compute',secondary:'compute',kind:'service',meaning:'Call a language or other inference model'},
 retrieval:{label:'Knowledge retrieval',family:'data',secondary:'data',kind:'service',meaning:'Retrieve source material for a model'},
 plan:{label:'Task planning',family:'compute',secondary:'compute',kind:'service',meaning:'Explicit emitted plan or sequence; never hidden model reasoning'},
 decompose:{label:'Task decomposition',family:'compute',secondary:'compute',kind:'service',meaning:'Divide a task into smaller tasks'},
 tool:{label:'Tool invocation',family:'compute',secondary:'compute',kind:'service',meaning:'Agent invokes a capability; distinct from the installed plugin itself'},
 memory:{label:'Agent memory',family:'data',secondary:'data',kind:'storage',meaning:'Persist or retrieve agent memory'},
 observe:{label:'Observation',family:'operations',secondary:'operations',kind:'service',meaning:'Receive an environment observation or event'},
 safety:{label:'Safety check',family:'interface',secondary:'interface',kind:'security',meaning:'Evaluate or block unsafe input or output'},
 context:{label:'Context window',family:'data',secondary:'data',kind:'service',meaning:'Bounded context supplied to a model'},
 evaluate:{label:'Evaluation',family:'operations',secondary:'operations',kind:'service',meaning:'Score or compare output against criteria'},
 clarify:{label:'Clarification',family:'interface',secondary:'interface',kind:'client',meaning:'Request missing information or resolve ambiguity'},
 sink:{label:'Sink / egress',family:'data',secondary:'operations',kind:'storage',meaning:'Sends data out to a destination system; the counterpart to a collector, not where data is queried'},
 fanout:{label:'Fan-out',family:'operations',secondary:'compute',kind:'queue',meaning:'Distributes one stream to many consumers; not a conditional branch and not a workflow split'},
 probe:{label:'Health probe',family:'operations',secondary:'data',kind:'service',meaning:'Health, readiness or liveness check; not general metrics collection'},
 schema:{label:'Data model',family:'data',secondary:'interface',kind:'database',meaning:'A data model, record type or value shape; not the store that holds it'},
 builder:{label:'Builder',family:'compute',secondary:'operations',kind:'service',meaning:'Assembles or wires components together at startup; not a build pipeline and not code generation'},
 ingest:{label:'Ingest endpoint',family:'interface',secondary:'data',kind:'service',meaning:'Endpoint that accepts data pushed in from outside; not an API gateway routing requests'},
 compositor:{label:'Compositor',family:'interface',secondary:'compute',kind:'client',meaning:'Arranges panes, regions or layers on a surface; not a single reusable component'},
 learn:{label:'Model training',family:'compute',secondary:'compute',kind:'pipeline',meaning:'Explicit training or learning stage; not implied by inference'}
};
// Respect the supplied labels and colour families for every replacement.
const importedFamilies={blue:'interface',violet:'compute',teal:'data',amber:'operations'} as const;
for(const entry of isometryIndex){catalog[entry.id].label=entry.label;catalog[entry.id].family=importedFamilies[entry.family];catalog[entry.id].secondary=importedFamilies[entry.family];}
export function nodeIcon(n:Node):IconId{return n.icon&&iconIds.includes(n.icon)?n.icon:n.kind;}
export function iconColors(id:IconId,dark:boolean){const entry=catalog[id];return {primary:families[entry.family][dark?'dark':'color'],secondary:families[entry.secondary][dark?'dark':'color']};}

// Explicit membership: iconIds is append-only so that slice(0,30) keeps its historical
// meaning for the 8/30/66 granularity benchmarks, which these groups no longer track.
export const iconGroups = {"architecture": ["alert", "bridge", "builder", "cache", "cli", "client", "cluster", "collector", "compiler", "compositor", "container", "dashboard", "database", "discovery", "external", "fanout", "function", "gateway", "ingest", "library", "load_balancer", "pipeline", "plugin", "probe", "query", "queue", "registry", "runtime", "scheduler", "schema", "scraper", "security", "service", "sink", "storage", "timeseries", "worker"], "frontend": ["audio_output", "camera_input", "checkout", "click", "compare", "component", "diff", "download", "editor", "empty", "filter", "form", "gesture", "keyboard", "media", "mobile", "multimodal", "navigation", "preview", "refresh", "remote_control", "search", "session", "state", "tooltip", "undo", "upload", "voice", "wearable"], "process": ["approval", "batch", "cancel", "complete", "decision", "encryption", "merge", "parallel", "retry", "start", "step", "transform", "wait"], "ai": ["attach", "citation", "clarify", "context", "decompose", "evaluate", "handoff", "learn", "memory", "model", "observe", "plan", "retrieval", "safety", "stream", "tool"], "training": ["accelerator", "attention", "checkpoint", "dataset", "decoder", "distill", "embedding", "encoder", "experts", "fine_tune", "gradient", "rlhf", "tokenizer", "transformer"], "agentic": ["browser_use", "computer_use", "environment", "file_access", "goal", "orchestrator", "reflect", "sandbox", "screen_read", "self_improve", "spawn", "swarm"], "finance": ["budget", "cashflow", "debt", "expense", "forecast", "investment", "invoice", "ledger", "loan", "pricing", "profit", "reserve", "revenue", "subscription", "tax", "transfer"], "operations": ["air_freight", "assembly", "bottleneck", "capacity", "cross_dock", "first_mile", "inventory", "last_mile", "line_haul", "packaging", "quality", "returns", "sourcing", "storefront", "supplier", "tracking", "warehouse"], "growth": ["ab_test", "ad_spend", "brand", "campaign", "churn", "conversion", "customer", "deal", "funnel", "launch", "lead", "rating", "reach", "referral", "segment"], "org": ["compliance", "escalation", "gantt", "hiring", "kpi", "meeting", "payroll", "regulation", "risk", "strategy", "team"], "cognition": ["benchmark", "consolidation", "episodic", "forgetting", "long_context", "procedural", "reasoning", "search_tree", "semantic", "synthetic_data", "vector_store", "working_memory", "world_model"]} as const;
// Semantic decomposition used for classification, kept separate from the four render
// colours above. Measured to raise icon-choice confidence from 0.67 to 0.75 against a
// colour-family hierarchy; see deliverables/jev-evaluation. Each label states what the
// group excludes, because contrastive criteria are what make the first cut decisive.
export const functionalGroups: Record<string,{label:string;icons:readonly IconId[]}> = {
 finance:{label:"Money, billing, accounting and financial planning; checkout itself is a frontend interaction.",icons:iconGroups.finance},
 operations:{label:"Physical goods, manufacturing, inventory and delivery; not software containers or data storage.",icons:iconGroups.operations},
 growth:{label:"Marketing, sales, customers and experiments; not network traffic or code deployment.",icons:iconGroups.growth},
 org:{label:"Teams, hiring, compensation, governance and business planning.",icons:iconGroups.org},
 cognition:{label:"Explicit memory systems, simulation, search and evaluation; never private model reasoning.",icons:iconGroups.cognition},
 model_training:{label:'Model training and internals — explicit model architecture, training, optimization or hardware stages.',icons:iconGroups.training},
 agentic_actions:{label:'Agentic actions — explicit tools, agent coordination and environments, not private model reasoning.',icons:iconGroups.agentic},
 entry_and_access:{label:'Entry and access \u2014 where requests or people enter the system, and the surfaces they arrive through. Clients, command-line entry points, gateways and ingest endpoints. Not the code that then runs.',
  icons:['client','external','cli','gateway','load_balancer','dashboard','session','ingest']},
 code_execution:{label:'Code execution \u2014 a thing that runs program code as a process, task or inference call. Not a package that is merely imported, and not the orchestration that decides when to run it.',
  icons:['service','worker','function','runtime','container','cluster','step','batch','model','learn']},
 code_artifact:{label:'Code artifact \u2014 packaged, generated or adapted code rather than a running process. Libraries, crates, SDKs, plugins, code generation and build stages.',
  icons:['library','plugin','compiler','pipeline','bridge']},
 data_at_rest:{label:'Data at rest \u2014 something whose purpose is holding data so it can be read back later. Databases, caches, object stores, registries and the shapes of the records themselves. Not a component that merely passes data along.',
  icons:['database','storage','cache','timeseries','registry','memory','schema']},
 data_in_motion:{label:'Data in motion \u2014 carries, buffers, reshapes or forwards data between other components. Queues, collectors, exporters and sinks. Not where the data finally lives.',
  icons:['queue','transform','collector','scraper','retrieval','context','sink','fanout']},
 read_and_search:{label:'Read and search \u2014 answers questions over stored data. Not the store itself.',
  icons:['query','search']},
 control_and_orchestration:{label:'Control and orchestration \u2014 decides what happens next, when, whether, or how things are arranged. Coordination rather than the work itself.',
  icons:['scheduler','discovery','decision','parallel','merge','wait','retry','start','complete','approval','plan','decompose','tool','observe','evaluate','alert','probe','builder','compositor','handoff','cancel']},
 trust_and_safety:{label:'Trust and safety \u2014 authentication, authorization, encryption or content-safety enforcement. Not a component that is merely internal.',
  icons:['security','encryption','safety']},
 user_interaction:{label:'User interaction \u2014 one specific action a person takes in an interface, or a piece of interface they act on.',
  icons:['click','keyboard','gesture','form','navigation','tooltip','state','media','refresh','component','clarify','filter','compare','preview','upload','editor','checkout','empty','attach','voice','multimodal','stream','citation','diff','undo','mobile','camera_input','remote_control','wearable','audio_output','download']},
};
export const groupLabels = {"architecture": "Architecture", "frontend": "Frontend UX", "process": "Process flows", "ai": "AI workflows", "training": "Model training", "agentic": "Agentic actions", "finance": "Finance", "operations": "Operations & logistics", "growth": "Growth & sales", "org": "People & governance", "cognition": "Memory & cognition"};
