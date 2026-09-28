import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const R=new URL('../../',import.meta.url).pathname;
const {importSource}=await import(R+'lib/import/index.ts');
const {serializeIr}=await import(R+'lib/ir/text.ts');
const {layout,renderSvg}=await import(R+'lib/architecture/render.ts');
const {routeEdges}=await import(R+'lib/architecture/routing.ts');
const {repoBaseline}=await import(R+'lib/facts/repo.ts');
const {compileIr}=await import(R+'lib/ir/compile.ts');
const {project}=await import(R+'lib/studio/project.ts');
const {accept,propose}=await import(R+'lib/sync/engine.ts');
const {factSync}=await import(R+'lib/sync/fact-sync.ts');

function geo(a:any){const g=layout(a);const routes=routeEdges(a,g.points);
 return {nodes:a.nodes.map((n:any)=>({id:n.id,label:n.label,kind:n.kind,icon:n.icon,...g.points.get(n.id)})),
  edges:a.edges.map((e:any)=>({id:e.id,s:e.source,t:e.target,label:e.label,kind:e.kind,d:routes.get(e.id)})),
  boxes:g.boxes.map((b:any)=>({id:b.id,label:b.label,x:b.x,y:b.y,w:b.w,h:b.h})),
  flows:(a.flows||[]).map((f:any)=>({id:f.id,name:f.name??f.label,edgeIds:f.edgeIds})),minX:g.minX,minY:g.minY,width:g.width,height:g.height,svg:renderSvg(a,{dark:true})};}

const F=R+'scripts/fixtures/import/';
const imports=['support.mmd','n8n-starter.compose.yml','guestbook.k8s.yaml','rds-complete-postgres.main.tf','swagger-petstore.openapi.yaml','vite-ci.workflow.yml','n8n-starter.workflow.json'].map(f=>{
 const text=readFileSync(F+f,'utf8');const t0=performance.now();const r=importSource(text,f);const ms=performance.now()-t0;
 return {file:f,format:r.format,ms:+ms.toFixed(1),source:text.split('\n').filter((l:string)=>l.trim()&&!l.trim().startsWith('#')).slice(0,18),ir:serializeIr(r.ir).split('\n').slice(0,16),geo:geo(r.architecture)};});

// Self-history, same as scripts/sync/self-history.ts
process.chdir(R);
const git=(...a:string[])=>execFileSync('git',a,{encoding:'utf8',maxBuffer:64*1024*1024});
const CODE=/\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs)$|(^|\/)(package\.json|go\.mod|Cargo\.toml|pyproject\.toml|wrangler\.(toml|jsonc?))$/;
const show=(ref:string,p:string)=>{try{return git('show',`${ref}:${p}`);}catch{return '';}};
const snap=(ref:string)=>git('ls-tree','-r','--name-only',ref).trim().split('\n').filter(p=>CODE.test(p)).map(path=>({path,text:show(ref,path)})).filter(f=>f.text.length<600000);
function bundle(base:string,head:string){const files:any[]=[];
 for(const row of git('diff','--name-status','-M',base,head).trim().split('\n').filter(Boolean)){
  const [code,a,b]=row.split('\t'),status=code.startsWith('A')?'added':code.startsWith('D')?'removed':code.startsWith('R')?'renamed':'modified';
  const path=status==='renamed'?b:a,previousPath=status==='renamed'?a:undefined;
  const before=status==='added'?'':show(base,previousPath??path),after=status==='removed'?'':show(head,path);
  if(before.includes('\0')||after.includes('\0')||before.length+after.length>400000)continue;
  const raw=git('diff','--no-color','-U3',base,head,'--',...(previousPath?[previousPath,path]:[path]));
  files.push({path,...(previousPath?{previousPath}:{}),status,patch:raw.includes('@@')?raw.slice(raw.indexOf('@@')).replace(/\n$/,''):'',before,after});}
 return {repository:'vn-envy/Archie-and-Anie',base,head,complete:true,ancestor:true,files};}
const base=git('rev-parse','0a508ea').trim(),commits=git('rev-list','--reverse','--first-parent','0a508ea..dcbf4eb').trim().split('\n');
const bl=repoBaseline(snap(base),'Archie & Anie');
let state:any={version:1,repository:'vn-envy/Archie-and-Anie',branch:'develop',checkpoint:base,revision:0,project:project(compileIr(bl.ir).architecture,'dark'),bindings:bl.bindings,lockedNodeIds:[],lockedEdgeIds:[],scope:'System'};
const history:any[]=[{commit:base.slice(0,7),title:'Baseline drawn from code facts',geo:geo(state.project.architecture),applied:[],review:0,files:0}];
for(const c of commits){const b=bundle(state.checkpoint,c);const t0=performance.now();const run=factSync(state,b);const p=propose(run.state,b,run.answer);
 let outcome='held';if(p.status!=='review'){state=accept(run.state,b,p,{proposalId:p.id,revision:run.state.revision});outcome=p.status==='proposed'?'applied':'unchanged';}
 history.push({commit:c.slice(0,7),title:git('log','-1','--format=%s',c).trim(),outcome,ms:+(performance.now()-t0).toFixed(0),files:b.files.length,applied:outcome==='applied'?run.autoApplied:[],review:run.review.length,notes:run.notes,geo:geo(state.project.architecture)});}
const {sample}=await import(R+'lib/architecture/sample.ts');
const sg:any=geo(sample);sg.title=sample.title;sg.flows=sample.flows.map((f:any)=>({...f}));sg.nodesFull=sample.nodes.map((n:any)=>({id:n.id,label:n.label,description:n.description}));
sg.palettes=Object.fromEntries([['mono-dark',true],['dark',true],['light',false],['mono-light',false]].map(([p,d]:any)=>[p,renderSvg(sample,{dark:d,componentPalette:p})]));
writeFileSync(new URL('./data.json',import.meta.url),JSON.stringify({imports,history,sample:sg}));
console.log(imports.map(i=>`${i.file} ${i.format} ${i.geo.nodes.length}n ${i.geo.edges.length}e ${i.ms}ms`).join('\n'));
console.log(history.map(h=>`${h.commit} ${h.outcome} ${h.geo.nodes.length}n ${h.geo.edges.length}e ${h.applied.join(' | ')}`).join('\n'));
console.log(JSON.stringify(history[0].geo.edges[0]),JSON.stringify(history[0].geo.nodes.slice(0,3)));
