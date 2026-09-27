import {diffFiles,type Checklist,type Item} from '../facts/diff.ts';
import {extractFacts,roleOf} from '../facts/extract.ts';
import {OUTSIDE} from '../facts/repo.ts';
import type {Answer,ChangeBundle,Citation,Operation,SyncState} from './model.ts';

/** Fact-first sync: the code fact diff decides what changed, and only hard facts become graph
 *  operations. Everything goes through the existing engine (bindings, locks, changed-line
 *  citations, checkpoint), so a fact-backed update is held to the same proof as any other.
 *  - auto: additions proven by code, such as a new external host called, new storage bound, a
 *    new dependency between existing components, or a new entry point on a component
 *  - review: removals and behaviour changes. Nothing is deleted or re-narrated automatically. */
export type FactSync={answer:Answer;checklist:Checklist;review:{item:Item;why:string}[];notes:string[];state:SyncState;autoApplied:string[];outside:number};

const STORE=/^(DB|D1|DATABASE(_URL)?|POSTGRES\w*|MYSQL\w*|MONGO\w*|BUCKET|R2\w*|S3\w*|REDIS\w*|CACHE\w*|KV\w*|QUEUE\w*|KAFKA\w*|SQS\w*)$/;
const CALLS=/fetch\(|axios|request\(|requests\.|http\.(Get|Post|NewRequest)|reqwest|urlopen|ENDPOINT|BASE_URL|_URL\s*=|new URL\(/;
const idFor=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').replace(/^(?=[^a-z])/,'n_').slice(0,40);
const title=(s:string)=>s.replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());

/** New files join the component whose bound files share the longest directory with them, so the
 *  binding follows the code without a model. Returns the state with extended bindings. */
export function bindNewFiles(state:SyncState,b:ChangeBundle):SyncState{
 const next=structuredClone(state);
 const depth=(a:string,c:string)=>{const x=a.split('/').slice(0,-1),y=c.split('/').slice(0,-1);let i=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;return i;};
 const fresh=new Set(newModules(state,b).flatMap(m=>m.files));
 for(const f of b.files){
  if(f.status==='removed'||OUTSIDE.test(f.path)||fresh.has(f.path)||next.bindings.some(x=>x.paths.includes(f.path)))continue;
  if(f.status==='renamed'&&f.previousPath){const owner=next.bindings.find(x=>x.paths.includes(f.previousPath!));if(owner){owner.paths.push(f.path);continue;}}
  const scored=next.bindings.map(x=>({x,d:Math.max(0,...x.paths.map(p=>depth(p,f.path)))})).filter(s=>s.d>0).sort((p,q)=>q.d-p.d||q.x.paths.length-p.x.paths.length);
  // Only group-like components (many files) adopt new files; externals and stores stay exact.
  const owner=scored.find(s=>s.x.paths.length>1||!/^(ext_|database|object_storage|cache|queue)/.test(s.x.nodeId));
  if(owner&&owner.d>=Math.max(1,f.path.split('/').length-2))owner.x.paths.push(f.path);
 }
 return next;
}

/** A commit that adds a directory of code no component covers adds a module: a new component,
 *  not files quietly absorbed by a neighbour. Needs at least two new code files there. */
export function newModules(state:SyncState,b:ChangeBundle){
 const dirs=new Map<string,string[]>();
 for(const f of b.files){if(f.status!=='added'||OUTSIDE.test(f.path)||roleOf(f.path)!=='code')continue;const d=f.path.split('/').slice(0,-1).join('/');dirs.set(d,[...(dirs.get(d)??[]),f.path]);}
 const covered=(d:string)=>state.bindings.some(x=>x.paths.some(p=>p.split('/').slice(0,-1).join('/')===d));
 return [...dirs].filter(([d,files])=>d&&files.length>=2&&!covered(d)).map(([dir,files])=>({dir,files:files.sort()}));
}

export function factSync(base:SyncState,b:ChangeBundle):FactSync{
 const state=bindNewFiles(base,b),a=state.project.architecture;
 const checklist=diffFiles(b.files,{bindings:state.bindings,nodes:a.nodes});
 const ops:Operation[]=[],review:FactSync['review']=[],autoApplied:string[]=[],notes:string[]=[];
 // New modules first, so connections to and from them can be proven in the same proposal. The
 // component cites up to five of its files, which binds them; the rest join on the next check.
 const modules=newModules(state,b),moduleOf=new Map<string,string>();
 for(const m of modules){
  let id=idFor(m.dir.split('/').pop()!);for(let i=2;a.nodes.some(n=>n.id===id)||ops.some(o=>o.id===id);i++)id=idFor(`${m.dir.split('/').pop()}_${i}`);
  const evidence=m.files.slice(0,5).map(p=>{const text=b.files.find(f=>f.path===p)!.after.split('\n');const i=Math.max(0,text.findIndex(l=>/^\s*(export|pub|func|def|class)\b/.test(l)));return {path:p,side:'after' as const,line:i+1,quote:(text[i]??'').trim()};}).filter(c=>c.quote);
  if(!evidence.length)continue;
  const last=m.dir.split('/').pop()!;
  ops.push({op:'add-node',id,label:(last.length<3?last.toUpperCase():title(last)).slice(0,45),kind:'service',description:`New module: ${m.files.length} source files in ${m.dir}.`,evidence});
  for(const p of m.files)moduleOf.set(p,id);autoApplied.push(`new component ${m.dir} (${m.files.length} files)`);
 }

 const ownerOf=(path:string)=>moduleOf.get(path)??state.bindings.find(x=>x.paths.includes(path)&&x.paths.length>1)?.nodeId??state.bindings.find(x=>x.paths.includes(path))?.nodeId;
 const cite=(path:string,line:number):Citation=>({path,side:'after',line,quote:(b.files.find(f=>f.path===path)!.after.split('\n')[line-1]??'').trim()});
 const nodeIds=new Set([...a.nodes.map(n=>n.id),...moduleOf.values()]),edgeIds=new Set(a.edges.map(e=>e.id));
 let outside=0;
 const connected=(s:string,t:string)=>a.edges.some(e=>e.source===s&&e.target===t)||ops.some(o=>o.op==='add-edge'&&o.source===s&&o.target===t);
 const addEdge=(source:string,target:string,label:string,kind:'request'|'dependency'|'storage',evidence:Citation)=>{
  if(connected(source,target))return;
  let id=idFor(`e_${source}_${target}`);for(let i=2;edgeIds.has(id);i++)id=idFor(`e_${source}_${target}_${i}`);edgeIds.add(id);
  ops.push({op:'add-edge',id,source,target,label,kind,inferred:false,evidence:[evidence]});autoApplied.push(`${source} → ${target}: ${label}`);
 };
 for(const it of checklist.items){
  // Tooling, docs and assets are outside the drawn system; count them, do not review them.
  if(OUTSIDE.test(it.path)){outside++;continue;}
  const owner=ownerOf(it.path);
  if(it.kind==='dependency'&&it.change==='added'){review.push({item:it,why:`New package ${it.name}: drawn only if it is a runtime service.`});continue;}
  if(it.kind==='symbol'&&it.change==='added'&&moduleOf.has(it.path))continue;
  if(it.change==='removed'||it.kind==='symbol'&&it.change==='changed'||it.kind==='config'){
   review.push({item:it,why:it.change==='removed'?'Removal: confirm before deleting anything from the diagram.':it.kind==='config'?'Configuration changed.':'Behaviour changed: check the description and story of the bound component.'});continue;
  }
  if(!owner||!it.after){review.push({item:it,why:'Not bound to any component yet.'});continue;}
  const line=it.after.line,text=b.files.find(f=>f.path===it.path)!.after.split('\n')[line-1]??'';
  if(it.kind==='host'&&it.change==='added'){
   if(!CALLS.test(text)||/\.(local|test|internal|invalid|example)$/.test(it.name)){review.push({item:it,why:'Host appears in code but is not clearly called.'});continue;}
   const domain=it.name.split('.').slice(-2).join('.'),id=idFor(`ext_${domain}`);
   if(!nodeIds.has(id)){ops.push({op:'add-node',id,label:`${title(domain.split('.')[0])} API`.slice(0,45),kind:'external',description:`Called at ${domain}.`,evidence:[cite(it.path,line)]});nodeIds.add(id);autoApplied.push(`new external service ${domain}`);}
   addEdge(owner,id,'calls','request',cite(it.path,line));
  }else if(it.kind==='env'&&it.change==='added'&&STORE.test(it.name)){
   const store=a.nodes.find(n=>['database','storage','queue'].includes(n.kind)&&state.bindings.find(x=>x.nodeId===n.id)?.paths.some(p=>extractFactsSafe(b,p).some(f=>f.kind==='env'&&f.name===it.name)));
   if(store)addEdge(owner,store.id,'reads and writes','storage',cite(it.path,line));
   else review.push({item:it,why:`New storage binding ${it.name}: name the store before adding it.`});
  }else if(it.kind==='route'&&it.change==='added'){
   const client=a.nodes.find(n=>n.id==='client');
   if(client)addEdge(client.id,owner,'routes','request',cite(it.path,line));
   notes.push(`New entry point ${it.name} on ${a.nodes.find(n=>n.id===owner)?.label??owner}.`);
  }else if(it.kind==='import'&&it.change==='added'){
   const target=resolveImport(it.path,it.name,state,moduleOf);
   if(target&&target!==owner)addEdge(owner,target,'imports','dependency',cite(it.path,line));
  }else if(it.kind==='env'&&it.change==='added'){
   notes.push(`${a.nodes.find(n=>n.id===owner)?.label??owner} now reads configuration ${it.name}.`);
  }else if(it.kind==='symbol'&&(it.change==='added'||it.change==='moved')){
   // New declarations inside an existing component do not change the component graph.
  }else review.push({item:it,why:'Needs a reader.'});
 }
 const answer:Answer=ops.length?{decision:'propose',reason:`Fact-backed update: ${autoApplied.join('; ')}.`.slice(0,1200),operations:ops.slice(0,12)}
  :{decision:'unchanged',reason:checklist.items.length?`No structural change to the diagram; ${review.length} item(s) for review.`:'No architectural change.',operations:[]};
 if(ops.length>12)review.push({item:checklist.items[0],why:`${ops.length-12} further operations exceed one proposal; they carry over to the next check.`});
 return {answer,checklist,review,notes:[...new Set(notes)],state,autoApplied,outside};
}
function extractFactsSafe(b:ChangeBundle,path:string){const f=b.files.find(x=>x.path===path);return f?extractFacts(path,f.after).facts:[];}
function resolveImport(from:string,spec:string,state:SyncState,fresh:Map<string,string>){
 let base:string|null=null;
 if(spec.startsWith('.')){const parts=from.split('/').slice(0,-1);for(const s of spec.split('/')){if(s==='..')parts.pop();else if(s!=='.')parts.push(s);}base=parts.join('/');}
 else if(spec.startsWith('@/')||spec.startsWith('~/'))base=spec.slice(2);
 if(base===null)return null;base=base.replace(/\.(m?[jt]sx?)$/,'');
 const same=(p:string)=>p.replace(/\.(m?[jt]sx?)$/,'')===base||p.replace(/\.(m?[jt]sx?)$/,'').replace(/\/index$/,'')===base;
 // Modules created in this same change count too: code often adds a module and its first caller together.
 for(const [p,id] of fresh)if(same(p))return id;
 for(const x of state.bindings)for(const p of x.paths)if(same(p))return x.nodeId;
 return null;
}
