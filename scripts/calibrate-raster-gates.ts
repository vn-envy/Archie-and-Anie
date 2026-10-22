import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import './lib/raster.ts';
import {COMPONENT,DUPLICATE,G6_GATED,G6_RULES,LEVEL_SHARE,RASTER_DIR,g6,g6Stats,libraryLabels,libraryRasters,similarity,type G6Rules,type G6Stat} from './lib/gates-raster.ts';
import {loadMotifs,motifFlags} from './lib/motifs.ts';
import {rasterArt} from './lib/raster.ts';
import {artFor} from '../lib/art/source.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import {compileShape} from '../lib/shapes/compile.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';

/** Calibrates the raster gates (docs/strategy/p3-explain-anything-plan.md, D6, 3.11 and Q25) over the 385 library
 *  icons and the six P2 shapes, and writes RASTER_DIR/calibration.json:
 *  - G6: each rule's failures over the library under the plan's values, the library's distributions, and the rules
 *    proposed by D6's rule: any rule that more than 10% of the library fails moves to the library's 5th or 95th
 *    percentile (the worst value of each icon over the sizes and states the rule reads);
 *  - G8: every library icon's nearest library neighbour, and T, the 95th percentile of those similarities rounded up
 *    to 0.01;
 *  - the motif check over the library at T: every icon that reaches a reference icon, marked legitimate when its
 *    label and catalogue group match the motif's `allowed`, the way a sidecar's object and useWhen are read, and the
 *    5 nearest icons whatever their similarity (the margin under a motif threshold); the structural detectors need
 *    a spec, so they run on the P2 six only;
 *  - the six P2 shapes, reported: G6 with its stats, their 3 nearest neighbours and their motif flags.
 *  Nothing here is adopted: the integrator records the thresholds in RASTER_DIR/thresholds.json and README.md, and
 *  the owner approves only the motif list (Q5). The output has no clock in it, so a rerun on the same tree is
 *  byte-identical. Run: node --import tsx scripts/calibrate-raster-gates.ts [--check] */
const r4=(x:number)=>Math.round(x*1e4)/1e4;
const pct=(a:number[],p:number)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.max(0,Math.ceil(p*s.length)-1))];};
export function calibrate(){
 const index=JSON.parse(readFileSync('assets/isometry/index.json','utf8')) as {icons:{id:IconId;label:string;group:string}[]};
 const lib=libraryRasters(),ids=[...lib.keys()];
 // ---- G6 over the library.
 const worst=(st:G6Stat[],k:'components'|'coverage'|'levels',f:(a:number[])=>number,gated:boolean)=>f(st.filter(s=>!gated||G6_GATED.includes(s.px)).map(s=>s[k]));
 const rows=index.icons.map(i=>{const st=g6Stats(artFor(i.id));return {id:i.id,
  comps:worst(st,'components',a=>Math.max(...a),true),compsMin:worst(st,'components',a=>Math.min(...a),true),
  covMin:worst(st,'coverage',a=>Math.min(...a),false),covMax:worst(st,'coverage',a=>Math.max(...a),false),levels:worst(st,'levels',a=>Math.min(...a),true)};});
 const fails={a:rows.filter(r=>r.compsMin<1||r.comps>G6_RULES.components),bMin:rows.filter(r=>r.covMin<G6_RULES.coverage[0]),
  bMax:rows.filter(r=>r.covMax>G6_RULES.coverage[1]),c:rows.filter(r=>r.levels<G6_RULES.levels)};
 const over=(x:unknown[])=>x.length/rows.length>0.1;
 const proposed:G6Rules={components:over(fails.a)?pct(rows.map(r=>r.comps),0.95):G6_RULES.components,
  coverage:[over(fails.bMin)?r4(pct(rows.map(r=>r.covMin),0.05)):G6_RULES.coverage[0],over(fails.bMax)?r4(pct(rows.map(r=>r.covMax),0.95)):G6_RULES.coverage[1]],
  levels:over(fails.c)?pct(rows.map(r=>r.levels),0.05):G6_RULES.levels,mark:G6_RULES.mark};
 const dist=(a:number[])=>({p5:r4(pct(a,0.05)),p50:r4(pct(a,0.5)),p95:r4(pct(a,0.95)),min:r4(Math.min(...a)),max:r4(Math.max(...a))});
 // ---- G8: nearest library neighbours (each pair once).
 const best=new Map<string,{id:string;sim:number}>();
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const s=similarity(lib.get(ids[i])!,lib.get(ids[j])!).sim;
  for(const [a,b] of [[ids[i],ids[j]],[ids[j],ids[i]]])if(!best.has(a)||s>best.get(a)!.sim||s===best.get(a)!.sim&&b<best.get(a)!.id)best.set(a,{id:b,sim:s});
 }
 const nn=ids.map(id=>({id,nearest:best.get(id)!.id,sim:r4(best.get(id)!.sim)})).sort((x,y)=>y.sim-x.sim||(x.id<y.id?-1:1));
 const p95=pct(nn.map(x=>x.sim),0.95),T=Math.ceil(p95*100-1e-9)/100;
 // ---- The motif check over the library.
 const motifs=loadMotifs(),group=new Map(index.icons.map(i=>[i.id,i.group]));
 const motifRows=Object.fromEntries(motifs.map(m=>{
  type Hit={id:string;label:string;ref:string;sim:number;legit:boolean};
  const t=T,all:Hit[]=[];
  if(m.references.length)for(const id of ids){
   if((m.references as string[]).includes(id))continue;
   let top={ref:'',sim:-1};for(const ref of m.references){const s=similarity(lib.get(id)!,lib.get(ref)!).sim;if(s>top.sim)top={ref,sim:s};}
   const label=libraryLabels().get(id)!;all.push({id,label,ref:top.ref,sim:r4(top.sim),legit:new RegExp(m.allowed,'i').test(`${label} ${group.get(id as IconId)}`)});
  }
  all.sort((x,y)=>y.sim-x.sim||(x.id<y.id?-1:1));
  const hits=all.filter(h=>h.sim>=t);
  /* nearest: the 5 closest library icons whatever their similarity, so a motif threshold can be set with its margin in view */
  return [m.id,{threshold:m.references.length?t:null,detector:m.detect,hits,flags:hits.filter(h=>!h.legit).length,nearest:all.slice(0,5)}];
 }));
 // ---- The six P2 shapes, reported.
 const pool=new Map(lib);
 for(const [name,id] of Object.entries(KIT_SHAPE_NAMES))pool.set(`shape:${name}`,rasterArt(compileShape(KIT_SHAPES[id]).light.clean,64));
 const p2=Object.fromEntries(Object.entries(KIT_SHAPE_NAMES).sort().map(([name,id])=>{
  const spec=KIT_SHAPES[id],art=compileShape(spec),r=g6(art,spec),key=`shape:${name}`;
  const near=[...pool].filter(([k])=>k!==key).map(([k,q])=>({id:k,sim:r4(similarity(pool.get(key)!,q).sim)})).sort((x,y)=>y.sim-x.sim||(x.id<y.id?-1:1)).slice(0,3);
  const flags=motifFlags(spec,{object:spec.label,useWhen:'',distinguish:''},pool.get(key)!,lib,{motifs,T});
  return [name,{g6:r.issues.map(i=>`${i.state?`${i.state} `:''}${i.message}`),mark:r.mark.extent===undefined?r.mark:{part:r.mark.part,extent:r4(r.mark.extent)},
   stats:r.stats.map(s=>`${s.state} ${s.px}: ${s.components} silhouettes, coverage ${s.coverage.toFixed(3)}, ${s.levels} levels`),nearest:near,motifs:flags}];
 }));
 return {
  $comment:'Generated by scripts/calibrate-raster-gates.ts (docs/strategy/p3-explain-anything-plan.md, D6 and Q25). Proposals only: the integrator adopts thresholds in thresholds.json and records them in README.md.',
  renderer:'@resvg/resvg-wasm 2.4.0',
  plan:{g6:G6_RULES,component:COMPONENT,levelShare:LEVEL_SHARE,duplicate:DUPLICATE,gatedSizes:G6_GATED},
  library:{icons:rows.length,
   g6:{failing:{a:fails.a.map(r=>r.id),bMin:fails.bMin.map(r=>r.id),bMax:fails.bMax.map(r=>r.id),c:fails.c.map(r=>r.id)},
    share:Object.fromEntries(Object.entries(fails).map(([k,v])=>[k,r4(v.length/rows.length)])),
    distributions:{components:dist(rows.map(r=>r.comps)),coverageMin:dist(rows.map(r=>r.covMin)),coverageMax:dist(rows.map(r=>r.covMax)),levels:dist(rows.map(r=>r.levels))},
    proposed}},
  g8:{T,p95:r4(p95),nearest:nn},
  motifs:motifRows,
  p2,
 };
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const t0=performance.now(),c=calibrate(),text=JSON.stringify(c,null,1)+'\n',file=join(RASTER_DIR,'calibration.json');
 if(process.argv.includes('--check')){if(readFileSync(file,'utf8')!==text){console.error(`calibrate-raster-gates: ${file} is not current`);process.exit(1);}}
 else{mkdirSync(RASTER_DIR,{recursive:true});writeFileSync(file,text);}
 const s=c.library.g6.share;
 console.log(`calibrate-raster-gates: ${c.library.icons} library icons in ${(performance.now()-t0).toFixed(0)} ms → ${file}`);
 console.log(`  G6 under the plan's rules: (a) ${(s.a*100).toFixed(1)}%, (b) below ${G6_RULES.coverage[0]} ${(s.bMin*100).toFixed(1)}%, above ${G6_RULES.coverage[1]} ${(s.bMax*100).toFixed(1)}%, (c) ${(s.c*100).toFixed(1)}% of the library fail; proposed ${JSON.stringify(c.library.g6.proposed)}`);
 console.log(`  G8: T = ${c.g8.T} (the library's nearest-neighbour p95 is ${c.g8.p95}); near-duplicates at T + ${DUPLICATE}`);
 for(const [id,m] of Object.entries(c.motifs))console.log(`  motif ${id}: ${m.threshold===null?`structural (${m.detector}) only`:`${m.hits.length} library icons at ${m.threshold} or above, ${m.flags} of them not ${id} by label`}`);
 for(const [name,p] of Object.entries(c.p2))console.log(`  ${name}: G6 ${p.g6.length?p.g6.join('; '):'pass'}; nearest ${p.nearest.map(n=>`${n.id} ${n.sim}`).join(', ')}${p.motifs.length?`; motifs ${p.motifs.map(f=>f.reason).join('; ')}`:''}`);
}
