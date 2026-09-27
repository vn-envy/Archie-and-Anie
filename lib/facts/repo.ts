import {extractFacts,roleOf,type Fact} from './extract.ts';
import {emptyIr,slug,type IrDocument} from '../ir/model.ts';

/** A whole-repository baseline from code facts alone: components are directory groups, their
 *  connections are imports between groups, and the edges of the system are HTTP entry points,
 *  external hosts called from code and storage the code binds. No model, no execution.
 *  Every component carries the files it covers, which become sync bindings. */
export type RepoFile={path:string;text:string};
export type RepoBaseline={ir:IrDocument;bindings:{nodeId:string;paths:string[]}[];facts:Map<string,Fact[]>;groups:Map<string,string[]>;warnings:string[]};

/** Directories that hold tooling, content or assets rather than the running system. */
export const OUTSIDE=/^(scripts|tools|docs?|public|static|assets|examples?|vendor|build|dist|drizzle|migrations|fixtures|test|tests|e2e|\.github|\.vscode|node_modules)(\/|$)/;
const UI_PARENTS=/^(components|ui|pages|views|frontend|web|app\/components|src\/components)$/;
const MAX_COMPONENTS=14;

const titleCase=(s:string)=>s.replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase()).replace(/\b(\w{1,2})\b/g,w=>w.length<=2&&!/^(Of|To|In|On|By|An|As|Or)$/.test(w)?w.toUpperCase():w);
/** Storage and bindings named by environment variables, by conventional name. */
const STORES:[RegExp,string,'database'|'storage'|'queue','database'|'storage'|'queue'|'cache'][]=[
 [/^(DB|D1|DATABASE(_URL)?|POSTGRES\w*|PG\w*URL|MYSQL\w*|MONGO\w*)$/,'Database','database','database'],
 [/^(BUCKET|R2\w*|S3\w*|STORAGE\w*|BLOB\w*)$/,'Object storage','storage','storage'],
 [/^(REDIS\w*|CACHE\w*|KV\w*|MEMCACHE\w*)$/,'Cache','database','cache'],
 [/^(QUEUE\w*|KAFKA\w*|SQS\w*|RABBIT\w*|NATS\w*)$/,'Queue','queue','queue'],
];
/** An external host counts when code calls it, not when a docs link mentions it. */
const CALLS=/fetch\(|axios|request\(|requests\.|http\.(Get|Post|NewRequest)|reqwest|urlopen|ENDPOINT|BASE_URL|_URL\s*=|new URL\(/;

export function groupFiles(paths:string[]):Map<string,string[]>{
 // Build and tool configuration and type declarations are not parts of the running system.
 const code=paths.filter(p=>!OUTSIDE.test(p)&&roleOf(p)==='code'&&!/(^|\/)[^/]*\.config\.[mc]?[jt]s$|\.d\.ts$/.test(p));
 const dirOf=(p:string,depth:number)=>{const parts=p.split('/');return parts.length>depth?parts.slice(0,depth).join('/'):parts.slice(0,-1).join('/')||'(root)';};
 // Top-level directories first. A directory splits into its subdirectories when it is large and
 // at least two of them hold several files; route folders (one handler each) stay together.
 let groups=new Map<string,string[]>();for(const p of code){const k=dirOf(p,1);groups.set(k,[...(groups.get(k)??[]),p]);}
 for(const [depth,min] of [[2,8],[3,30]] as const){
  const next=new Map<string,string[]>();
  for(const [k,files] of groups){
   const counts=new Map<string,number>();for(const f of files){const d=dirOf(f,depth);if(d.split('/').length===depth&&d!==k)counts.set(d,(counts.get(d)??0)+1);}
   const split=k.split('/').length===depth-1&&files.length>=min&&[...counts.values()].filter(n=>n>=3).length>=2&&!/(^|\/)(api|routes|handlers|controllers)$/.test(k);
   if(!split){next.set(k,files);continue;}
   for(const f of files){const d=dirOf(f,depth);const key=d.split('/').length===depth&&(counts.get(d)??0)>=1?d:k;next.set(key,[...(next.get(key)??[]),f]);}
  }
  groups=next;
 }
 // Too many for one readable view: fold the smallest group into its parent directory's group,
 // else into the group sharing the longest path prefix.
 const common=(a:string,b:string)=>{const x=a.split('/'),y=b.split('/');let i=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;return i;};
 while(groups.size>MAX_COMPONENTS){
  const [k,files]=[...groups].sort((x,y)=>x[1].length-y[1].length||x[0].localeCompare(y[0]))[0];
  const parent=k.includes('/')?k.slice(0,k.lastIndexOf('/')):'';
  const target=groups.has(parent)&&parent!==k?parent:[...groups.keys()].filter(g=>g!==k).sort((a,b)=>common(b,k)-common(a,k)||groups.get(a)!.length-groups.get(b)!.length||a.localeCompare(b))[0];
  groups.delete(k);groups.set(target,[...(groups.get(target)??[]),...files]);
 }
 return new Map([...groups].sort((x,y)=>x[0].localeCompare(y[0])));
}

function labelFor(group:string,all:string[]){
 const parts=group.split('/'),last=parts[parts.length-1],parent=parts.slice(0,-1).join('/');
 if(group==='(root)')return 'Root modules';
 if(/(^|\/)api$/.test(group))return 'API routes';
 if(group==='app'||group==='src/app')return 'Web app';
 if(/^(lib|src|pkg|internal|shared|common|utils?)$/.test(group))return 'Shared modules';
 // Very short folder names read better as the path itself (app/s rather than "S").
 let label=last.length<3?group:titleCase(last);
 if(UI_PARENTS.test(parent)||/^(components|ui)$/.test(last))label=last==='ui'?'UI kit':`${label} UI`;
 const clash=all.filter(g=>g!==group&&g.split('/').pop()===last).length;
 return clash&&!label.endsWith(' UI')?`${label} (${parts[0]})`:label;
}

/** Resolve an import to a repository path: relative imports, and the common "@/" root alias. */
function resolve(from:string,spec:string,known:Set<string>){
 let base:string|null=null;
 if(spec.startsWith('.')){const parts=from.split('/').slice(0,-1);for(const s of spec.split('/')){if(s==='..')parts.pop();else if(s!=='.')parts.push(s);}base=parts.join('/');}
 else if(spec.startsWith('@/'))base=spec.slice(2);
 else if(spec.startsWith('~/'))base=spec.slice(2);
 if(base===null)return null;
 base=base.replace(/\.(m?[jt]sx?)$/,'');
 for(const ext of ['.ts','.tsx','.js','.jsx','.mjs','/index.ts','/index.tsx','/index.js'])if(known.has(base+ext))return base+ext;
 return null;
}

export function repoBaseline(files:RepoFile[],name='Repository'):RepoBaseline{
 const warnings:string[]=[],facts=new Map<string,Fact[]>(),text=new Map(files.map(f=>[f.path,f.text]));
 for(const f of files)if(!OUTSIDE.test(f.path))facts.set(f.path,extractFacts(f.path,f.text).facts);
 const groups=groupFiles(files.map(f=>f.path));
 const groupOf=new Map<string,string>();for(const [g,ps] of groups)for(const p of ps)groupOf.set(p,g);
 const known=new Set(files.map(f=>f.path)),ir=emptyIr(`${name} architecture`),taken=new Set<string>(),idOf=new Map<string,string>();
 ir.summary='Drawn from code facts: directory groups, imports between them, entry points, external calls and storage.';
 const bindings:RepoBaseline['bindings']=[];
 const firstLine=(paths:string[],test:(f:Fact)=>boolean)=>{for(const p of paths)for(const f of facts.get(p)??[])if(test(f))return (text.get(p)??'').split('\n')[f.line-1]?.trim()??'';return '';};
 for(const [g,paths] of groups){
  const label=labelFor(g,[...groups.keys()]),id=slug(label,taken);idOf.set(g,id);
  const routes=paths.flatMap(p=>(facts.get(p)??[]).filter(f=>f.kind==='route'));
  const ui=label.endsWith(' UI')||label==='UI kit'||label==='Web app';
  ir.concepts.push({id,label,kind:routes.length?'service':ui?'client':'service',...(routes.length?{icon:'gateway' as const}:ui?{icon:'client' as const}:{}),
   description:`${paths.length} source file${paths.length>1?'s':''} in ${g}${routes.length?`; ${routes.length} HTTP route${routes.length>1?'s':''}`:''}.`,
   evidence:firstLine(paths,f=>f.kind==='symbol'&&!!f.exported)||paths[0]});
  bindings.push({nodeId:id,paths:[...paths].sort()});
 }
 // Imports between groups: the importer depends on what it imports.
 const weights=new Map<string,{n:number;evidence:string}>();
 for(const [p,fs] of facts)for(const f of fs){
  if(f.kind!=='import')continue;const target=resolve(p,f.name,known);if(!target)continue;
  const a=groupOf.get(p),b=groupOf.get(target);if(!a||!b||a===b)continue;
  const k=`${a}\u0000${b}`,w=weights.get(k)??{n:0,evidence:(text.get(p)??'').split('\n')[f.line-1]?.trim()??''};w.n++;weights.set(k,w);
 }
 const edges=[...weights].sort((x,y)=>y[1].n-x[1].n||x[0].localeCompare(y[0])).slice(0,18);
 if(weights.size>edges.length)warnings.push(`${weights.size-edges.length} weaker import links between groups are omitted.`);
 for(const [k,w] of edges){const [a,b]=k.split('\u0000');ir.relations.push({from:idOf.get(a)!,to:idOf.get(b)!,type:'dependency',label:`${w.n} import${w.n>1?'s':''}`,evidence:w.evidence});}
 // Entry: a client reaching the groups that declare HTTP routes.
 const routed=[...groups].filter(([,ps])=>ps.some(p=>(facts.get(p)??[]).some(f=>f.kind==='route')));
 if(routed.length){
  const client=slug('client',taken);ir.concepts.unshift({id:client,label:'Client',kind:'external',icon:'customer',description:'Browsers and callers of the HTTP routes.',evidence:firstLine(routed[0][1],f=>f.kind==='route')});
  for(const [g,ps] of routed){const n=ps.flatMap(p=>(facts.get(p)??[]).filter(f=>f.kind==='route')).length;
   ir.relations.push({from:client,to:idOf.get(g)!,type:'request',label:`${n} route${n>1?'s':''}`,evidence:firstLine(ps,f=>f.kind==='route')});}
 }
 // External services called from code, one component per registrable domain.
 const hosts=new Map<string,{groups:Set<string>;paths:Set<string>;evidence:string}>();
 for(const [p,fs] of facts)for(const f of fs){
  if(f.kind!=='host'||!groupOf.has(p)||/\.(local|test|internal|invalid|example|localhost)$/.test(f.name))continue;const line=(text.get(p)??'').split('\n')[f.line-1]??'';if(!CALLS.test(line))continue;
  const domain=f.name.split('.').slice(-2).join('.');const h=hosts.get(domain)??{groups:new Set(),paths:new Set(),evidence:line.trim()};h.groups.add(groupOf.get(p)!);h.paths.add(p);hosts.set(domain,h);
 }
 for(const [domain,h] of [...hosts].sort((x,y)=>x[0].localeCompare(y[0])).slice(0,6)){
  const id=slug(`ext_${domain}`,taken);ir.concepts.push({id,label:`${titleCase(domain.split('.')[0])} API`,kind:'external',icon:'external',description:`Called at ${domain}.`,evidence:h.evidence});
  bindings.push({nodeId:id,paths:[...h.paths].sort()});
  for(const g of [...h.groups].sort())ir.relations.push({from:idOf.get(g)!,to:id,type:'request',label:'calls',evidence:h.evidence});
 }
 // Storage bound through configuration names (DB, BUCKET, REDIS_URL, …).
 const stores=new Map<string,{groups:Set<string>;paths:Set<string>;evidence:string;kind:'database'|'storage'|'queue';icon:'database'|'storage'|'queue'|'cache'}>();
 for(const [p,fs] of facts)for(const f of fs){
  if(f.kind!=='env'||!groupOf.has(p))continue;const m=STORES.find(([re])=>re.test(f.name));if(!m)continue;
  const s=stores.get(m[1])??{groups:new Set(),paths:new Set(),evidence:(text.get(p)??'').split('\n')[f.line-1]?.trim()??'',kind:m[2],icon:m[3]};s.groups.add(groupOf.get(p)!);s.paths.add(p);stores.set(m[1],s);
 }
 for(const [label,s] of stores){
  const id=slug(label,taken);ir.concepts.push({id,label,kind:s.kind,icon:s.icon,description:'Bound through configuration.',evidence:s.evidence});
  bindings.push({nodeId:id,paths:[...s.paths].sort()});
  for(const g of [...s.groups].sort())ir.relations.push({from:idOf.get(g)!,to:id,type:'storage',label:'reads and writes',evidence:s.evidence});
 }
 const outside=[...new Set(files.map(f=>f.path).filter(p=>OUTSIDE.test(p)).map(p=>p.split('/')[0]))];
 if(outside.length)ir.notes.push(`Tooling, content and assets are not drawn: ${outside.join(', ')}.`.slice(0,500));
 ir.notes.push('Connections are imports and calls found in code; runtime behaviour is not inferred.');
 return {ir,bindings,facts,groups,warnings};
}
