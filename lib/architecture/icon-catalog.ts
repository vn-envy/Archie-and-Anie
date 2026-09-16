import type {Kind,Node} from './model';
export const iconIds=['client','service','database','queue','storage','external','pipeline','security','gateway','load_balancer','cache','worker','scheduler','container','cluster','function','cli','library','compiler','plugin','runtime','bridge','collector','scraper','timeseries','query','alert','dashboard','registry','discovery'] as const;
export type IconId=typeof iconIds[number];
export type Family='interface'|'compute'|'data'|'operations';
export const families:Record<Family,{label:string;color:string;dark:string}>={interface:{label:'Interfaces & access',color:'#357ac9',dark:'#80b7f3'},compute:{label:'Execution & build',color:'#8060c9',dark:'#b49aef'},data:{label:'Data & persistence',color:'#208c8c',dark:'#6bc7c7'},operations:{label:'Coordination & operations',color:'#bd7d24',dark:'#e6b86f'}};
export const catalog:Record<IconId,{label:string;family:Family;secondary:Family;kind:Kind;meaning:string}>={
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
 discovery:{label:'Service discovery',family:'operations',secondary:'interface',kind:'service',meaning:'Locates and tracks available targets or services'}
};
export function nodeIcon(n:Node):IconId{return n.icon&&iconIds.includes(n.icon)?n.icon:n.kind;}
export function iconColors(id:IconId,dark:boolean){const entry=catalog[id];return {primary:families[entry.family][dark?'dark':'color'],secondary:families[entry.secondary][dark?'dark':'color']};}
