import {extractFacts,shortName,type Fact,type FactKind,type FileRole} from './extract.ts';
import {fnv,langOf,normalize,stripComments} from './scan.ts';

/** Fact diff: what a change did, deterministically, before any model reads it.
 *  - cosmetic: comments, whitespace, formatting or a pure rename; dropped, and free
 *  - noise: tests, docs, styles, copy, generated files and removal of unused code, when no
 *    component is bound to them. Changed tests are kept as supporting context
 *  - structural: imports, dependencies, routes, configuration, external hosts, and public
 *    declarations added, removed or re-signed. Hard facts, safe to act on
 *  - behavioural: a declaration's body changed. Real, but what it means needs a reader
 *  Every item cites exact line ranges on both sides: the whole changed declaration, which is the
 *  context a reviewer or model needs, rather than a fixed window around changed lines. */
export type ChangedFile={path:string;previousPath?:string;status:'added'|'removed'|'modified'|'renamed';patch?:string;before:string;after:string};
export type Severity='structural'|'behavioural'|'noise';
export type Span={line:number;end:number};
export type ItemKind=FactKind|'config';
export type Item={kind:ItemKind;change:'added'|'removed'|'changed'|'moved';name:string;path:string;severity:Severity;role:FileRole;
 before?:Span;after?:Span;changedLines:{before:number[];after:number[]};nodeIds:string[];detail?:string};
export type Checklist={decision:'unchanged'|'propose';items:Item[];supporting:Item[];cosmetic:string[];renames:{from:string;to:string}[];noise:number;bound:boolean;runtimeContext:boolean;
 stats:{files:number;facts:number;contextLines:number;hunkContextLines:number}};
export type Binding={nodeId:string;paths:string[]};

/** Changed line numbers per side, from unified-diff hunks or, without a patch, a line diff. */
export function changedLines(f:ChangedFile){
 const before=new Set<number>(),after=new Set<number>();
 if(f.status==='added'){f.after.split('\n').forEach((_,i)=>after.add(i+1));return {before,after};}
 if(f.status==='removed'){f.before.split('\n').forEach((_,i)=>before.add(i+1));return {before,after};}
 if(f.patch){
  let b=0,a=0;
  for(const line of f.patch.split('\n')){
   const h=/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);if(h){b=+h[1];a=+h[2];continue;}
   if(!b&&!a)continue;
   if(line.startsWith('-'))before.add(b++);else if(line.startsWith('+'))after.add(a++);else if(!line.startsWith('\\')){b++;a++;}
  }
  return {before,after};
 }
 // No patch: longest common subsequence on lines, bounded so a huge file cannot stall.
 const x=f.before.split('\n'),y=f.after.split('\n');
 if(x.length*y.length>4_000_000){x.forEach((_,i)=>before.add(i+1));y.forEach((_,i)=>after.add(i+1));return {before,after};}
 const dp=Array.from({length:x.length+1},()=>new Uint32Array(y.length+1));
 for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)dp[i][j]=x[i]===y[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
 let i=0,j=0;while(i<x.length&&j<y.length){if(x[i]===y[j]){i++;j++;}else if(dp[i+1][j]>=dp[i][j+1])before.add(++i);else after.add(++j);}
 while(i<x.length)before.add(++i);while(j<y.length)after.add(++j);
 return {before,after};
}

const key=(f:Fact)=>`${f.kind}\u0000${f.name}`;
const within=(lines:Set<number>,s:Span)=>[...lines].filter(n=>n>=s.line&&n<=s.end).sort((p,q)=>p-q);
const base=(name:string)=>name.replace(/#\d+$/,'');
const childOf=(child:string,parent:string)=>{const p=base(parent).replace(/^mod /,'').replace(/ as .*$/,'');return child!==parent&&(child.startsWith(`${p}.`)||child.startsWith(`${p}::`));};
const isContainer=(f:Fact,all:Fact[])=>f.kind==='symbol'&&all.some(o=>o.kind==='symbol'&&childOf(o.name,f.name));
const word=(n:string)=>new RegExp(`(?<![\\w$])${n.replace(/[$]/g,'\\$')}(?![\\w$])`,'g');
/** Manifests and deployment descriptors: a changed line there is a hard fact. */
const MANIFEST=/(^|\/)(package\.json|go\.mod|cargo\.toml|pyproject\.toml|requirements[^/]*\.txt|docker-compose[^/]*\.ya?ml|compose\.ya?ml|dockerfile|wrangler\.(toml|jsonc?)|serverless\.ya?ml)$|(^|\/)(k8s|kubernetes|helm|deploy|charts)\//i;

type Pair={item:Item;before?:Fact;after?:Fact;file:ChangedFile};
export function diffFiles(files:ChangedFile[],opts:{bindings?:Binding[];nodes?:{id:string;label:string;description:string;evidence:string}[]}={}):Checklist{
 const bindings=opts.bindings??[],pairs:Pair[]=[],cosmetic:string[]=[];let facts=0,hunkContextLines=0;
 const boundTo=(path:string,prev?:string)=>bindings.filter(b=>b.paths.includes(path)||(!!prev&&b.paths.includes(prev))).map(b=>b.nodeId);
 // A component also claims a declaration its label, description or evidence names outright.
 const mentions=(name:string)=>{const short=shortName(name);
  return short.length<4?[]:(opts.nodes??[]).filter(n=>word(short).test(`${n.label} ${n.description} ${n.evidence}`)).map(n=>n.id);};
 for(const f of files){
  const lines=changedLines(f);
  hunkContextLines+=lines.after.size+lines.before.size+16*Math.max(1,(f.patch?.match(/^@@ /gm)??[]).length);
  const b=f.status==='added'?null:extractFacts(f.previousPath??f.path,f.before),a=f.status==='removed'?null:extractFacts(f.path,f.after);
  const role=(a??b)!.role,nodeIds=boundTo(f.path,f.previousPath),bound=nodeIds.length>0;
  const bf=b?.facts??[],af=a?.facts??[];facts+=bf.length+af.length;
  const beforeBy=new Map(bf.map(x=>[key(x),x])),afterBy=new Map(af.map(x=>[key(x),x]));
  const severity=(fact:Fact,change:Item['change']):Severity=>{
   if(!bound&&role!=='code'&&role!=='config')return 'noise';
   if(!bound&&role==='test')return 'noise';
   if(fact.kind!=='symbol')return 'structural';
   if(change==='changed')return 'behavioural';
   return fact.exported?'structural':'behavioural';
  };
  const count=pairs.length;
  const push=(fact:Fact,change:Item['change'],before?:Fact,after?:Fact,detail?:string)=>pairs.push({file:f,before,after,item:{kind:fact.kind,change,name:fact.name,path:f.path,severity:severity(fact,change),role,
   ...(before?{before:{line:before.line,end:before.end}}:{}),...(after?{after:{line:after.line,end:after.end}}:{}),
   changedLines:{before:before?within(lines.before,before):[],after:after?within(lines.after,after):[]},
   nodeIds:[...new Set([...nodeIds,...(fact.kind==='symbol'?mentions(fact.name):[])])],...(detail?{detail}:{})}});
  for(const k of new Set([...beforeBy.keys(),...afterBy.keys()])){
   const x=beforeBy.get(k),y=afterBy.get(k),sample=(y??x)!;
   if(x&&!y)push(x,'removed',x,undefined,isContainer(x,bf)?'container':undefined);
   else if(!x&&y)push(y,'added',undefined,y,isContainer(y,af)?'container':undefined);
   else if(x&&y&&sample.kind==='symbol'&&x.hash!==y.hash){
    // A class or impl whose members already explain the change adds nothing of its own.
    if(isContainer(y,af)&&[...af,...bf].some(o=>o.kind==='symbol'&&childOf(o.name,y.name)&&beforeBy.get(key(o))?.hash!==afterBy.get(key(o))?.hash))continue;
    push(y,'changed',x,y,x.signature!==y.signature?`signature: ${x.signature} → ${y.signature}`:undefined);
   }
  }
  // Configuration and manifests: a changed line is a change even where no fact parser applies.
  // Schema and config descriptions are documentation, even inside a JSON or YAML file.
  const docsOnly=role==='config'&&[...[...lines.before].map(n=>f.before.split('\n')[n-1]),...[...lines.after].map(n=>f.after.split('\n')[n-1])].every(l=>/^\s*("?(description|markdownDescription|title|\$comment|summary)"?\s*:|#|\/\/|$)/.test(l??''));
  if(pairs.length===count&&role==='config'&&!docsOnly&&(lines.before.size||lines.after.size)){
   const runs=(set:Set<number>)=>{const out:Span[]=[];for(const n of [...set].sort((p,q)=>p-q)){const last=out[out.length-1];if(last&&n<=last.end+1)last.end=n;else out.push({line:n,end:n});}return out;};
   const afterRuns=runs(lines.after),beforeRuns=runs(lines.before);
   (afterRuns.length?afterRuns:beforeRuns).forEach((s,i)=>{const fact:Fact={kind:'dependency',path:f.path,name:`lines ${s.line}-${s.end}`,line:s.line,end:s.end};
    pairs.push({file:f,item:{kind:'config',change:'changed',name:fact.name,path:f.path,severity:bound||MANIFEST.test(f.path)?'structural':'behavioural',role,
     ...(afterRuns.length?{after:s}:{before:s}),...(beforeRuns[i]&&afterRuns.length?{before:beforeRuns[i]}:{}),
     changedLines:{before:beforeRuns[i]?within(lines.before,beforeRuns[i]):[],after:afterRuns.length?within(lines.after,s):[]},nodeIds}});});
  }
  // Exported signature changes are contract changes: structural, not just behavioural.
  for(const p of pairs.slice(count))if(p.item.kind==='symbol'&&p.item.change==='changed'&&p.after?.exported&&p.item.detail?.startsWith('signature:')&&p.item.severity!=='noise')p.item.severity='structural';
  if(pairs.length===count&&(lines.before.size||lines.after.size))cosmetic.push(f.path);
 }
 // Moves and renames: a declaration removed in one place and added with the same body elsewhere
 // or under another name did not change. Its callers then only differ by that name.
 const renames:{from:string;to:string}[]=[];
 for(const added of pairs.filter(p=>p.item.kind==='symbol'&&p.item.change==='added'&&p.after)){
  const twin=pairs.find(p=>p.item.kind==='symbol'&&p.item.change==='removed'&&p.before?.hash===added.after!.hash);
  if(!twin)continue;
  pairs.splice(pairs.indexOf(twin),1);added.item.change='moved';added.item.severity='noise';
  added.item.detail=`${twin.item.path===added.item.path?'renamed':'moved'} from ${twin.item.path===added.item.path?'':`${twin.item.path} `}${twin.item.name}`.trim();
  const from=shortName(twin.item.name),to=shortName(added.item.name);if(from!==to)renames.push({from,to});
 }
 // Chains of renames: a renamed declaration whose body also calls something renamed. Pair what
 // was removed with what was added in the same file when their token streams differ only by a
 // consistent one-to-one substitution of names; repeat while that finds new renames.
 // § stands for a declaration's own name in its body, so it takes part in substitutions too.
 const ident=/^[A-Za-z_$§][\w$]*$/,tokens=(b:string)=>b.split(/([A-Za-z_$§][\w$]*)/).filter(Boolean);
 // One old name can become several new ones (the same method renamed differently on two types),
 // so known renames are sets; a substitution returns only the renames it newly needs.
 const knownRenames=()=>{const m=new Map<string,Set<string>>();for(const r of renames)m.set(r.from,(m.get(r.from)??new Set()).add(r.to));return m;};
 const substitution=(x:string,y:string,known:Map<string,Set<string>>)=>{const a=tokens(x),b=tokens(y);if(a.length!==b.length)return null;const map=new Map<string,string>();
  for(let i=0;i<a.length;i++){if(a[i]===b[i]||known.get(a[i])?.has(b[i]))continue;if(!ident.test(a[i])||!ident.test(b[i]))return null;const was=map.get(a[i]);if(was!==undefined&&was!==b[i])return null;map.set(a[i],b[i]);}
  return map.size<=3?map:null;};
 for(let round=0;round<3;round++){
  const known=knownRenames();let found=false;
  for(const added of pairs.filter(p=>p.item.kind==='symbol'&&p.item.change==='added'&&p.after?.body)){
   const twin=pairs.find(p=>p.item.kind==='symbol'&&p.item.change==='removed'&&p.item.path===added.item.path&&p.before?.body&&substitution(p.before.body,added.after!.body!,known));
   if(!twin)continue;
   for(const [from,to] of substitution(twin.before!.body!,added.after!.body!,known)!)if(from!=='§')renames.push({from,to});
   const from=shortName(twin.item.name),to=shortName(added.item.name);if(from!==to&&!renames.some(r=>r.from===from&&r.to===to))renames.push({from,to});
   pairs.splice(pairs.indexOf(twin),1);added.item.change='moved';added.item.severity='noise';added.item.detail=`renamed from ${twin.item.name}`;found=true;
  }
  if(!found)break;
 }
 if(renames.length)for(const p of pairs.filter(p=>p.item.kind==='symbol'&&p.item.change==='changed'&&p.before?.body&&p.after?.body)){
  let body=p.before!.body!;for(const r of renames)body=body.replace(word(r.from),r.to);
  if(fnv(normalize(body))===p.after!.hash||substitution(p.before!.body!,p.after!.body!,knownRenames())?.size===0){p.item.severity='noise';p.item.detail='only follows a rename';}
 }
 // Removal of code nothing referenced: a private declaration whose name appears nowhere else in
 // the file before the change, and imports only that code used.
 for(const f of files){
  if(f.status==='added')continue;
  const text=stripComments(f.before,langOf(f.path)),rows=text.split('\n');
  const dead=pairs.filter(p=>p.file===f&&p.item.kind==='symbol'&&p.item.change==='removed'&&!p.before!.exported&&p.item.severity!=='noise');
  const outside=(name:string,skip:Span[])=>rows.some((r,i)=>!skip.some(s=>i+1>=s.line&&i+1<=s.end)&&word(name).test(r));
  const deadSpans:Span[]=[];
  for(const p of dead)if(!outside(shortName(p.item.name),[p.item.before!])){p.item.severity='noise';p.item.detail='unused code removed';deadSpans.push(p.item.before!);}
  if(!deadSpans.length)continue;
  for(const p of pairs.filter(p=>p.file===f&&p.item.kind==='import'&&p.item.change==='removed')){
   const row=rows[p.item.before!.line-1]??'',names=[shortName(p.item.name.replace(/[/.]/g,'::')),...(/import\s*\{([^}]*)\}|import\s+([\w,\s]+)$|\bimport\s+([\w\s,]+)/.exec(row)?.slice(1).filter(Boolean).join(',').split(',').map(s=>s.trim().split(/\s+as\s+/).pop()!).filter(Boolean)??[])];
   if(names.every(n=>!outside(n,[...deadSpans,p.item.before!]))){p.item.severity='noise';p.item.detail='used only by removed code';}
  }
 }
 const items=pairs.filter(p=>p.item.severity!=='noise').map(p=>p.item);
 const supporting=pairs.filter(p=>p.item.severity==='noise'&&p.item.role==='test').map(p=>p.item);
 const contextLines=items.reduce((t,it)=>t+(it.after?it.after.end-it.after.line+1:it.before?it.before.end-it.before.line+1:1),0);
 return {decision:items.length?'propose':'unchanged',items,supporting,cosmetic,renames,noise:pairs.length-items.length,bound:items.some(it=>it.nodeIds.length>0),
  runtimeContext:items.some(it=>it.kind==='env'||it.kind==='host'),stats:{files:files.length,facts,contextLines,hunkContextLines}};
}
