import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {APPROVALS_FILE,BRIEFS_DIR,DRAFTS_DIR,DRAFTS_OUT,ITEMS_FILE,NAMEIT_OUT,READING_FROM,REVIEWS_DIR,adjudicationProblems,artSha256,briefSchema,capOf,craftRows,critiqued,draftProblems,fold,hits,jsonSha256,
 nameItHit,nameItRender,needsReading,readApprovals,readJson,readLists,readLogDates,readingProblems,recordProblems,reviewSchema,roundTag,specSha256,synonymsOf,type Adjudication,type ShapeBrief,type ShapeReview,
 type DraftLists,type JunctionRef,type ReviewRound,type Technique} from './lib/authoring.ts';
import {RASTER_GATES,g6,g8,gating,libraryLabels,libraryRasters,partLayers,similarity,statusLine,thresholds,type Neighbour,type RasterGate,type RasterIssue,type SidecarText,
 type Thresholds} from './lib/gates-raster.ts';
import {loadMotifs,motifFlags,motifGate} from './lib/motifs.ts';
import {FRAME,FULL,label,labelWidth,mask,morph,pngOf,rasterArt,type Box} from './lib/raster.ts';
import {crowding,lineEnds} from './lib/screen-gates.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {artFor} from '../lib/art/source.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import {compileReport,compileShape,type CompileReport} from '../lib/shapes/compile.ts';
import {depthOrder} from '../lib/shapes/depth.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {parseShapeMeta} from '../lib/shapes/meta.ts';
import {FLOATS_FILE,floatsIssues,type Float,type Floats} from '../lib/shapes/seat.ts';
import {parseShapeSpec,type SpecPart} from '../lib/shapes/spec.ts';
import {validateShape} from '../lib/shapes/validate.ts';
import {ART_STATES,type ArtState,type IconArt,type ShapeSpec} from '../lib/shapes/types.ts';

/** One round of the shape-authoring loop (docs/strategy/p3-explain-anything-plan.md, D33 and 3.17), run by the
 *  shape-author skill (.claude/skills/shape-author/SKILL.md). No script calls a model: the builder's own session reads
 *  the PNGs this writes and records its reading with --critique.
 *
 *  node --import tsx scripts/shape-draft.ts <batch>/<name> --round N [--open redraw|floor|stuck --batch B --note "…"] [--dry]
 *    compiles assets/shapes/drafts/<batch>/<name>.json against its brief (assets/shapes/briefs/<name>.json) and its
 *    sidecar (<name>.meta.json beside the draft, whose object is the brief's), runs every gate the tree has (G0-G5, G7,
 *    and G9, G10 (a)-(d), (f)-(i) and G13 through validateShape, with the draft's intended floats from
 *    assets/shapes/floats.json; G10 (e) and G12 from scripts/lib/screen-gates.ts, with the compile report; G6, G8 and
 *    the motif check, M and Mr), and writes, in outputs/p3-drafts/<name>/ (r<N>, or c<C>-r<N> after
 *    cycle 1):
 *    - r<N>.png: the 6 states at 128, 64, 32 and 24 px beside the 3 nearest neighbours by G8, and the motion's poses;
 *    - r<N>-crops.png: every contact pair (a part and its host, or two solids whose boxes meet) and every open line
 *      end, at 4x and 8x, light and dark, numbered as in the report (none when the parts cannot be told apart);
 *    - r<N>-256.png: the 6 states at 256 px, in one column;
 *    - r<N>-vs-<previous>.png: this round beside the round before it;
 *    - r<N>.json: the gate report, G9's wanted order, the nearest neighbours, the 2 nearest approved exemplars and
 *      the junctions; r<N>.art.json: the spec and its art, for the next round's comparison;
 *    - outputs/p3-nameit/<hex>.png: the 24, 32 and 64 px light renders alone, for the name-it pre-screen;
 *    and appends round N to assets/shapes/reviews/<name>.json, with the brief's sha256 and the name-it render's path
 *    (tokens and minutes null until a critique gives measured ones). --open starts a new review cycle first; --dry
 *    writes the same views as dry-* (overwriting the last dry run's) and leaves the record alone. From READING_FROM
 *    (29 Oct 2026) it refuses a new round while the round before it has no critique with a sound reading.
 *  ... --critique <file.json>  {findings, improved, regressed, tokens, minutes, reading?, correction?} for the last
 *                              round. `reading` is the critic's note on each view (authoring.ts, readingProblems): each
 *                              exemplar, each crop of r<N>-crops.png by its number, and each state of r<N>-256.png; a
 *                              critique from READING_FROM needs one, held to the round's own junctions (the draft on disk
 *                              must still be the round's drawing). A critique that replaces one already recorded needs
 *                              `correction` (why), and the record keeps the one it replaces in the round's corrections
 *  ... --name-it <file.json>   {render, px24, px32, px64}: the pre-screen's guesses of the last round's name-it render
 *                              (its path), scored against the draft synonym list; the pre-screen before it moves to
 *                              earlierNameIt, with its ruling
 *  ... --adjudicate <file.json> [--replace]
 *                              {render, by, at, source, px, verdict, guesses, head?, rule, note?}: the integrator's (or
 *                              the owner's) ruling on the pre-screen of the round whose name-it render is `render`
 *                              (authoring.ts, adjudicationProblems); `by` is "the integrator" or "the owner", and
 *                              `source` cites an integrator-log entry by date, or the owner's batch in approvals.json;
 *                              --replace overwrites a ruling already recorded
 *  ... --stage | --stuck       the outcome: staged needs a 64 px name-it hit on the last round, the exact score or a
 *                              sound ruling of a hit at 64 px (nameItHit); stuck needs the cycle at its cap
 *  node --import tsx scripts/shape-draft.ts --name-it-pack <P> <batch>/<name> [...]
 *    the renders for pre-screen P, for whoever runs it (the integrator): each draft's last-round name-it render (the 24,
 *    32 and 64 px light renders alone) copied to outputs/p3-nameit/prescreen-<P>/ under a neutral name (ps<P>-01.png,
 *    ...), in an order shuffled from P, and outputs/p3-nameit/prescreen-<P>.map.json beside that folder, never in it,
 *    mapping each neutral file to its shape, its round and the render its record names (the `render` --name-it and
 *    --adjudicate take). A helper is given a copy of one PNG and nothing else.
 *  node --import tsx scripts/shape-draft.ts --model-check-pack <out> <batch>-c<check> <batch>/<name> [...]
 *    the renders for the model check that stands in for blind naming (docs/strategy/p3-fast-track.md, 1.2), for the
 *    integrator, who runs it: <out>/<batch>-c<check>/64/ and 32/ hold each draft's last round alone at that size,
 *    light, named 01.png, 02.png, ... in a shuffled order; mapping.json and synonyms.json sit beside the two folders
 *    (modelCheckPack). c1 is the batch's first model check, c2 the check of its one redraw. The builder never names
 *    the renders and starts no helper. */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const today=()=>new Date().toISOString().slice(0,10);
const write=(f:string,data:string|Uint8Array)=>{mkdirSync(dirname(f),{recursive:true});writeFileSync(f,data);};
const pretty=(v:unknown)=>JSON.stringify(v,null,1)+'\n';
export {nameItRender,roundTag};
/** The batch a draft folder counts in: the preview's figures are approved in batch 2 (D7). */
const batchOf=(b:string):number|'R'=>b==='R'?'R':b==='P'?2:Number(b);

/** The intended floats of a draft (D31): assets/shapes/floats.json's entries for the draft's cs_ id, which G10 exempts.
 *  The file is WS-Ba's and lands ({}) at the wave-1 merge; a missing file reads as no floats, as in check-shapes. */
export function floatsOf(spec:ShapeSpec,file=FLOATS_FILE):Float[]{
 if(!existsSync(file))return [];
 const all=JSON.parse(readFileSync(file,'utf8')) as unknown,bad=floatsIssues(all);
 if(bad.length)throw new Error(`shape-draft: ${file} does not read: ${bad.join('; ')}`);
 return (all as Floats)[csIdOf(canonicalJson(spec),nodeSha256)]??[];
}

// ---- Techniques and exemplars.
export function techniquesOf(spec:ShapeSpec):Set<Technique>{
 const out=new Set<Technique>(),parts=spec.parts as SpecPart[];
 for(const p of parts){
  const k=p.p as string;
  if(['lathe','tube','union','extrude','plate','figure','recess'].includes(k))out.add(k as Technique);
  if(p.p==='ring'&&p.on!==undefined)out.add('band');
 }
 return out;
}
/** The 2 nearest approved specs: most shared techniques first, then G8 similarity. */
export function exemplars(name:string,techniques:readonly Technique[],sim:(n:string)=>number){
 return Object.keys(KIT_SHAPE_NAMES).filter(n=>n!==name).map(n=>{const t=techniquesOf(KIT_SHAPES[KIT_SHAPE_NAMES[n]]);return {name:n,shared:techniques.filter(x=>t.has(x)),sim:sim(n)};})
  .sort((a,b)=>b.shared.length-a.shared.length||b.sim-a.sim||(a.name<b.name?-1:1)).slice(0,2);
}

// ---- Junctions: where the critic zooms in.
export type Junction={k:number;kind:'contact'|'end';parts:string[];at:[number,number];note?:string};
/** Each subpath's ends of an open (fill="none") path, in frame units. */
export function openEnds(d:string):[number,number][]{
 const tok=d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g)??[],out:[number,number][]=[];
 let i=0,cmd='',start:[number,number]|null=null,cur:[number,number]=[0,0],closed=false;
 const num=()=>Number(tok[i++]);
 const flush=()=>{if(start&&!closed&&(start[0]!==cur[0]||start[1]!==cur[1]))out.push(start,cur);};
 while(i<tok.length){
  if(/[A-Za-z]/.test(tok[i]))cmd=tok[i++];
  switch(cmd){
   case 'M':flush();cur=[num(),num()];start=cur;closed=false;cmd='L';break;
   case 'L':cur=[num(),num()];break;
   case 'H':cur=[num(),cur[1]];break;
   case 'V':cur=[cur[0],num()];break;
   case 'C':i+=4;cur=[num(),num()];break;
   case 'Q':i+=2;cur=[num(),num()];break;
   case 'A':i+=5;cur=[num(),num()];break;
   case 'Z':closed=true;if(start)cur=start;break;
   default:throw new Error(`openEnds: the kit writes no ${cmd} command`);
  }
 }
 flush();
 return out;
}
const PX=FRAME*2;
const toFrame=(i:number):[number,number]=>[-FRAME/2+((i%PX)+0.5)/2,-FRAME/2+(Math.floor(i/PX)+0.5)/2];
const centroid=(idx:number[]):[number,number]=>{let x=0,y=0;for(const i of idx){const p=toFrame(i);x+=p[0];y+=p[1];}return [Math.round(x/idx.length*10)/10,Math.round(y/idx.length*10)/10];};
/** The seam pixel nearest the seam's centroid. A part drawn wholly inside its host (a panel on a face) has a closed
 *  seam whose centroid is in the middle of the part, where an 8x crop would show only a flat fill. */
const onSeam=(idx:number[]):[number,number]=>{
 const c=centroid(idx);let best=idx[0],d=Infinity;
 for(const i of idx){const p=toFrame(i),e=Math.hypot(p[0]-c[0],p[1]-c[1]);if(e<d){d=e;best=i;}}
 const p=toFrame(best);return [Math.round(p[0]*10)/10,Math.round(p[1]*10)/10];
};
/** Every contact pair (a part and its `on` host, or two solids whose world boxes meet within 0.5) at the seam where
 *  one's outline meets the other as drawn (the seam pixel nearest its centroid), and every open line end, contacts
 *  first. Throws when partLayers cannot tell the parts apart. */
export function junctions(spec:ShapeSpec,report:CompileReport):Junction[]{
 const parts=spec.parts as SpecPart[],layers=partLayers(spec),name=(i:number)=>parts[i].id??`#${i}`;
 const masks=layers.map(l=>l?mask(rasterArt(l,PX)):new Uint8Array(PX*PX));
 const edge=masks.map(m=>{const e=morph(m,PX,1);return m.map((v,i)=>v&&!e[i]?1:0);}),grown=masks.map(m=>morph(morph(m,PX,-1),PX,-1));
 const ids=new Map(parts.map((p,i)=>[p.id,i]));
 const pairs:[number,number][]=[];
 parts.forEach((p,i)=>{const h=p.on===undefined?undefined:ids.get(p.on);if(h!==undefined)pairs.push([i,h]);});
 const meet=(a:number,b:number)=>{const [la,ha]=report.plans[a].box,[lb,hb]=report.plans[b].box;return [0,1,2].every(k=>la[k]<=hb[k]+0.5&&lb[k]<=ha[k]+0.5);};
 for(let a=0;a<parts.length;a++)for(let b=0;b<a;b++)
  if(report.plans[a].role!=='mark'&&report.plans[b].role!=='mark'&&!pairs.some(([x,y])=>x===a&&y===b||x===b&&y===a)&&meet(a,b))pairs.push([a,b]);
 const out:Junction[]=[];
 for(const [a,b] of pairs){
  const seam=(x:number,y:number)=>{const idx:number[]=[];for(let i=0;i<edge[x].length;i++)if(edge[x][i]&&grown[y][i])idx.push(i);return idx;};
  let idx=seam(a,b);if(!idx.length)idx=seam(b,a);
  const own=[...masks[a].keys()].filter(i=>masks[a][i]);
  out.push(idx.length?{k:0,kind:'contact',parts:[name(a),name(b)],at:onSeam(idx)}:
   {k:0,kind:'contact',parts:[name(a),name(b)],at:own.length?centroid(own):[0,0],note:'they do not meet on screen'});
 }
 layers.forEach((l,i)=>{
  for(const m of l.matchAll(/<path\b[^>]*?\bd="([^"]*)"[^>]*?\bfill="none"/g))for(const at of openEnds(m[1]))out.push({k:0,kind:'end',parts:[name(i)],at:[Math.round(at[0]*10)/10,Math.round(at[1]*10)/10]});
 });
 return out.map((j,k)=>({...j,k:k+1}));
}

// ---- The views. Every cell is drawn by resvg at its own size, so a 24 px cell is the 24 px raster.
const BG:Record<ArtState,{bg:string;fg:string}>={light:{bg:'#f8f9fc',fg:'#5c657c'},dark:{bg:'#171923',fg:'#bac3d7'},'light-active':{bg:'#f8f9fc',fg:'#5c657c'},
 'dark-active':{bg:'#171923',fg:'#bac3d7'},'mono-light':{bg:'#f8f9fb',fg:'#545a64'},'mono-dark':{bg:'#15181e',fg:'#c9cdd3'}};
const INK='#1f2430',RULE='#e3e6ee';
const cell=(markup:string,x:number,y:number,px:number,bg:string,crop:Box=FULL)=>`<rect x="${x}" y="${y}" width="${px}" height="${px}" fill="${bg}"/><svg x="${x}" y="${y}" width="${px}" height="${px}" viewBox="${crop.join(' ')}">${markup}</svg>`;
const page=(w:number,h:number,body:string)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#ffffff"/>${body}</svg>`;
const png=(w:number,h:number,body:string)=>pngOf(page(w,h,body),w);
/** The still drawings of an animated entry at each keyframe time of its animations (translate, scale, opacity, and a
 *  morph's d, cx, cy and r), linear between keyframes. */
export function poses(animated:string):{t:number;markup:string}[]{
 const attr=(a:string,k:string)=>new RegExp(`\\b${k}="([^"]*)"`).exec(a)?.[1];
 const times=new Set<number>([0]);
 for(const m of animated.matchAll(/<animate(?:Transform)?\b([^>]*)\/>/g)){const k=attr(m[1],'keyTimes');if(k)for(const t of k.split(';'))if(Number(t)<1)times.add(Number(t));}
 const at=(a:string,t:number):string=>{
  const v=attr(a,'values')!.split(';'),k=attr(a,'keyTimes')?.split(';').map(Number)??v.map((_,i)=>i/Math.max(1,v.length-1));
  let i=0;while(i<k.length-2&&t>=k[i+1])i++;
  const f=k[i+1]>k[i]?Math.min(1,Math.max(0,(t-k[i])/(k[i+1]-k[i]))):0,x=v[i].match(/-?[\d.]+(?:e-?\d+)?/g)??[],y=v[i+1]?.match(/-?[\d.]+(?:e-?\d+)?/g)??[];
  if(!v[i+1]||x.length!==y.length)return v[f<1?i:i+1];
  let n=0;return v[i].replace(/-?[\d.]+(?:e-?\d+)?/g,()=>{const r=Number(x[n])+(Number(y[n])-Number(x[n]))*f;n++;return String(Math.round(r*100)/100);});
 };
 return [...times].sort((a,b)=>a-b).map(t=>({t,markup:animated
  .replace(/<g>((?:<animate(?:Transform)?\b[^>]*\/>)+)/g,(_,anims:string)=>{
   const tf:string[]=[];let op='';
   for(const m of anims.matchAll(/<animate(Transform)?\b([^>]*)\/>/g)){
    if(m[1])tf.push(`${attr(m[2],'type')}(${at(m[2],t)})`);else if(attr(m[2],'attributeName')==='opacity')op=at(m[2],t);
   }
   return `<g${tf.length?` transform="${tf.join(' ')}"`:''}${op?` opacity="${op}"`:''}>`;
  })
  .replace(/<(path|circle|ellipse)\b([^>]*)>((?:<animate\b[^>]*\/>)+)<\/\1>/g,(_,tag:string,attrs:string,anims:string)=>{
   for(const m of anims.matchAll(/<animate\b([^>]*)\/>/g)){const k=attr(m[1],'attributeName')!;attrs=attrs.replace(new RegExp(`\\b${k}="[^"]*"`),`${k}="${at(m[1],t)}"`);}
   return `<${tag}${attrs}/>`;
  })}));
}
const SIZES=[128,64,32,24];
type Shown={id:string;art:IconArt};
/** The sheet views: the 6 states at 128, 64, 32 and 24 px, the neighbours at 64, 32 and 24, and the motion's poses. */
export function sheetPng(title:string,art:IconArt,neighbours:Shown[]):Uint8Array{
 const L=104,G=8,newW=SIZES.reduce((a,b)=>a+b+G,0),nbW=64+32+24+2*G,W=12+L+newW+neighbours.length*(nbW+16)+12,row=128+G;
 const frames=poses(art.light.animated);
 let y=12,b=label(title,12,y,2,INK);y+=24;
 const head=(t:string,x:number,w:number)=>label(t,x,y,labelWidth(t,2)<=w?2:1,INK);
 b+=head('NEW',12+L,newW);neighbours.forEach((n,k)=>{b+=head(n.id,12+L+newW+16+k*(nbW+16),nbW);});y+=16;
 for(const st of ART_STATES){
  const {bg,fg}=BG[st];b+=`<rect x="12" y="${y}" width="${W-24}" height="${row}" fill="${bg}"/>`+label(st,18,y+6,2,fg);
  let x=12+L;for(const px of SIZES){b+=cell(art[st].clean,x,y+(128-px),px,bg);x+=px+G;}
  neighbours.forEach((n,k)=>{let nx=12+L+newW+16+k*(nbW+16);for(const px of [64,32,24]){b+=cell(n.art[st].clean,nx,y+(128-px),px,bg);nx+=px+G;}});
  y+=row+4;
 }
 b+=label(`MOTION, LIGHT: ${frames.length} POSES`,12,y+4,2,INK);y+=20;
 frames.forEach((f,k)=>{b+=cell(f.markup,12+k*(128+G),y,128,BG.light.bg)+label(`T ${f.t}`,16+k*(128+G),y+4,2,BG.light.fg);});
 return png(Math.max(W,24+frames.length*(128+G)),y+128+12,`<rect x="12" y="34" width="${W-24}" height="1" fill="${RULE}"/>`+b);
}
/** Every junction at 4x and 8x of the 128 px view, light and dark, two junctions a row. */
export function cropsPng(title:string,art:IconArt,js:Junction[],none='NO CONTACTS OR OPEN LINE ENDS'):Uint8Array{
 const C=160,G=8,unit=(k:number)=>C/(k*128/FRAME),block=4*(C+G),W=12+2*block+16+12;
 let y=12,b=label(title,12,y,2,INK);y+=26;
 if(!js.length)b+=label(none,12,y,1,INK);
 js.forEach((j,i)=>{
  const x0=12+(i%2)*(block+16),y0=y+Math.floor(i/2)*(C+28);
  b+=label(`#${j.k} ${j.kind} ${j.parts.join(' ON ')}${j.note?' - NOT TOUCHING':''}`,x0,y0,2,INK);
  [['light',4],['dark',4],['light',8],['dark',8]].forEach(([st,k],c)=>{
   const w=unit(k as number),crop:Box=[j.at[0]-w/2,j.at[1]-w/2,w,w];
   b+=cell(art[st as ArtState].clean,x0+c*(C+G),y0+14,C,BG[st as ArtState].bg,crop)+label(`${k}X`,x0+c*(C+G)+4,y0+18,2,BG[st as ArtState].fg);
  });
 });
 return png(W,y+Math.ceil(Math.max(1,js.length)/2)*(C+28)+12,b);
}
export function column256Png(title:string,art:IconArt):Uint8Array{
 let y=12,b=label(title,12,y,2,INK);y+=26;
 for(const st of ART_STATES){b+=cell(art[st].clean,12,y,256,BG[st].bg)+label(st,18,y+6,2,BG[st].fg);y+=256+8;}
 return png(280,y+4,b);
}
export function versusPng(prev:{tag:string;art:IconArt},cur:{tag:string;art:IconArt}):Uint8Array{
 const colW=128+64+32+24+4*8,W=12+2*(colW+16)+12;
 let b='';
 [prev,cur].forEach((r,c)=>{
  const x0=12+c*(colW+16);let y=12;b+=label(r.tag,x0,y,2,INK);y+=24;
  for(const st of ['light','dark','mono-light'] as const){let x=x0;for(const px of SIZES){b+=cell(r.art[st].clean,x,y+(128-px),px,BG[st].bg);x+=px+8;}y+=136;}
 });
 return png(W,12+24+3*136+8,b);
}
export function nameItPng(art:IconArt):Uint8Array{
 let x=16,b=`<rect x="0" y="0" width="184" height="96" fill="${BG.light.bg}"/>`;
 for(const px of [24,32,64]){b+=cell(art.light.clean,x,80-px,px,BG.light.bg);x+=px+16;}
 return pngOf(page(184,96,b),184);
}
/** The model check's stimulus (D7's, kept by the fast track): the light state, still, on the house background, the
 *  shape alone, px × px pixels and nothing else in the image. */
export function modelCheckPng(art:IconArt,px:number):Uint8Array{
 return pngOf(page(px,px,cell(art.light.clean,0,0,px,BG.light.bg)),px);
}

// ---- Every gate the tree has, on one draft (shape-draft's rounds and shape-sheet's readouts).
export type GateIssue={gate:string;state?:string;part?:string;message:string};
export async function runGates(name:string,spec:ShapeSpec,art:IconArt,report:CompileReport,meta:SidecarText){
 const ran=['G0','G1','G2','G3','G4','G5','G7','G9','G10','G12','G13','G6','G8','M','Mr'],floats=floatsOf(spec);
 const th=thresholds(),motifs=loadMotifs(),lib=libraryRasters(),pool=new Map(lib),key=`shape:${name}`;
 for(const [n,id] of Object.entries(KIT_SHAPE_NAMES))if(n!==name)pool.set(`shape:${n}`,rasterArt(compileShape(KIT_SHAPES[id]).light.clean,64));
 pool.set(key,rasterArt(art.light.clean,64));
 const six=g6(art,spec,meta.mark,th.g6),eight=th.T===null?{issues:[] as RasterIssue[],nearest:[] as Neighbour[]}:g8(key,meta,pool,th.T);
 const flags=motifFlags(spec,meta,pool.get(key)!,lib,{motifs,T:th.T,thresholds:th.motifs});
 const issues:GateIssue[]=[...validateShape(spec,undefined,{floats}),...lineEnds(art,report),...crowding(art,report),
  ...six.issues,...eight.issues,...flags.map(f=>({gate:motifGate(f),message:f.reason}))];
 const order=depthOrder(spec,report);
 return {ran,issues,six,eight,flags,order,floats,pool,key,th};
}
/** Each gate that ran, or that an issue names: pass, and its issue count. */
export const issuesByGate=(all:{gate:string}[],ran:string[])=>Object.fromEntries([...new Set([...ran,...all.map(i=>i.gate)])].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
 .map(g=>[g,{pass:!all.some(i=>i.gate===g),issues:all.filter(i=>i.gate===g).length}]));

// ---- One round.
type Paths={spec:string;meta:string;brief:string;record:string;dir:string};
const pathsOf=(batch:string,name:string):Paths=>({spec:join(DRAFTS_DIR,batch,`${name}.json`),meta:join(DRAFTS_DIR,batch,`${name}.meta.json`),
 brief:join(BRIEFS_DIR,`${name}.json`),record:join(REVIEWS_DIR,`${name}.json`),dir:join(DRAFTS_OUT,name)});
export async function draftRound(batch:string,name:string,o:{round:number;dry?:boolean;open?:{opened:'redraw'|'floor'|'stuck';batch:number|'R';note?:string}}){
 const p=pathsOf(batch,name);
 for(const f of [p.brief,p.spec,p.meta])if(!existsSync(f))throw new Error(`shape-draft: ${f} is missing (the brief comes first, then the draft and its sidecar)`);
 /* the same check as check-shapes' drafts sweep: the sidecar schema, the names, the brief's object, the mark */
 const problems=draftProblems(name,{spec:readJson(p.spec),meta:readJson(p.meta),brief:readJson(p.brief)});
 if(problems.length)throw new Error(`shape-draft: ${batch}/${name} is not ready for a round:\n  ${problems.join('\n  ')}`);
 const brief:ShapeBrief=briefSchema.parse(readJson(p.brief)),meta:SidecarText=parseShapeMeta(readJson(p.meta)).meta!;
 const spec=parseShapeSpec(readJson(p.spec)),art=compileShape(spec),report=compileReport(spec);
 const notes:string[]=[];
 const ids=new Set((spec.parts as SpecPart[]).flatMap(q=>q.id?[q.id]:[])),briefIds=new Set(brief.parts.map(q=>q.id));
 for(const id of ids)if(!briefIds.has(id))notes.push(`the spec's part ${id} has no job in the brief`);
 for(const id of briefIds)if(!ids.has(id))notes.push(`the brief's part ${id} is not in the spec`);
 // gates
 const {ran,issues,six,eight,order,floats,pool,key,th}=await runGates(name,spec,art,report,meta);
 if(th.T===null)notes.push('G8 has no T yet (run scripts/calibrate-raster-gates.ts)');
 // exemplars, junctions, views
 const sim=(n:string)=>{const q=pool.get(`shape:${n}`);return q?similarity(pool.get(key)!,q).sim:0;};
 const ex=exemplars(name,brief.techniques,sim).map(e=>({...e,spec:join('assets/shapes',`${e.name}.json`),sheet:exemplarSheet(e.name)}));
 let js:Junction[]=[],jsFailed=false;
 try{js=junctions(spec,report);}catch(e){jsFailed=true;notes.push(`no junction crops: ${(e as Error).message}`);}
 const record:ShapeReview=existsSync(p.record)?reviewSchema.parse(readJson(p.record)):{name,briefSha256:jsonSha256(brief),exemplars:[],cycles:[{cycle:1,opened:'first'}],rounds:[]};
 if(o.open&&!o.dry){
  if(!record.rounds.length)throw new Error('shape-draft: --open starts a later cycle; cycle 1 has no rounds yet');
  record.cycles.push({cycle:record.cycles.length+1,opened:o.open.opened,batch:o.open.batch,...(o.open.note?{note:o.open.note}:{})});delete record.outcome;
  /* the opening is checked before anything is drawn */
  const problems=recordProblems(name,record,{approvals:readApprovals(),rows:craftRows(),lists:readLists(),logDates:readLogDates()});
  if(problems.length)throw new Error(`shape-draft: the new cycle would not pass check-shapes:\n  ${problems.join('\n  ')}`);
 }
 const cycle=record.cycles[record.cycles.length-1].cycle,done=record.rounds.filter(x=>x.cycle===cycle).length;
 const prev=record.rounds[record.rounds.length-1];
 if(!o.dry){
  if(o.round!==done+1)throw new Error(`shape-draft: cycle ${cycle} has ${done} round${done===1?'':'s'}, so this is round ${done+1}, not ${o.round}`);
  if(o.round>capOf(cycle))throw new Error(`shape-draft: cycle ${cycle} is at its cap of ${capOf(cycle)} rounds; mark it stuck (--stuck) for the owner`);
  /* the round before is read, view by view, before the next is drawn (D33 item 4) */
  if(prev&&prev.at>=READING_FROM){
   if(!critiqued(prev))throw new Error(`shape-draft: round ${prev.cycle}.${prev.n} has no critique yet; read its views and record them with --critique before round ${cycle}.${o.round}`);
   const bad=readingProblems(prev,{exemplars:record.exemplars});
   if(bad.length)throw new Error(`shape-draft: round ${prev.cycle}.${prev.n}'s reading does not hold, so round ${cycle}.${o.round} waits:\n  ${bad.join('\n  ')}`);
  }
 }
 const tag=o.dry?'dry':roundTag(cycle,o.round),base=join(p.dir,tag);
 const neighbours=eight.nearest.map(n=>({id:n.id,art:n.id.startsWith('shape:')?compileShape(KIT_SHAPES[KIT_SHAPE_NAMES[n.id.slice(6)]]):artFor(n.id as IconId)}));
 const failing=Object.entries(issuesByGate(issues,ran)).filter(([,v])=>!v.pass).map(([g])=>g);
 const title=`${name} ${tag} ${failing.length?`fails ${failing.join(' ')}`:'gates pass'}`;
 const views={sheet:`${base}.png`,crops:`${base}-crops.png`,col256:`${base}-256.png`,
  vs:prev?`${base}-vs-${roundTag(prev.cycle,prev.n)}.png`:null,nameIt:nameItRender(name,tag,specSha256(spec))};
 write(views.sheet,sheetPng(title,art,neighbours));
 write(views.crops,cropsPng(`${name} ${tag} junctions`,art,js,jsFailed?'THE PARTS ARE NOT PAINTED IN PART ORDER, SO THEY CANNOT BE TOLD APART: SEE THE NOTES':undefined));
 write(views.col256,column256Png(`${name} ${tag}`,art));
 write(views.nameIt,nameItPng(art));
 if(prev&&views.vs){
  const f=join(p.dir,`${roundTag(prev.cycle,prev.n)}.art.json`);
  if(existsSync(f))write(views.vs,versusPng({tag:roundTag(prev.cycle,prev.n),art:(readJson(f) as {art:IconArt}).art},{tag,art}));
  else{notes.push(`${f} is gone, so there is no comparison with the round before`);views.vs=null;}
 }
 const gateReport={name,batch,cycle,round:o.dry?null:o.round,tag,specSha256:specSha256(spec),artSha256:artSha256(art),
  gates:Object.fromEntries(Object.entries(issuesByGate(issues,ran)).map(([g,v])=>[g,{...v,messages:issues.filter(i=>i.gate===g).map(i=>`${i.state?`${i.state} `:''}${i.part?`${i.part}: `:''}${i.message}`)}])),
  rasterGates:`${statusLine(th)} (${th.source})`,order:{wanted:order.wanted,cycles:order.cycles},floats,
  g6:{mark:six.mark,stats:six.stats},nearest:eight.nearest,exemplars:ex,junctions:js,
  bytes:{clean:ART_STATES.map(s=>art[s].clean.length),animated:ART_STATES.map(s=>art[s].animated.length)},views,notes};
 write(`${base}.json`,pretty(gateReport));
 write(`${base}.art.json`,pretty({spec,art}));
 if(!o.dry){
  record.briefSha256=jsonSha256(brief);record.exemplars=ex.map(e=>e.name);delete record.outcome;
  record.rounds.push({cycle,n:o.round,at:today(),specSha256:gateReport.specSha256,artSha256:gateReport.artSha256,briefSha256:record.briefSha256,
   gates:issuesByGate(issues,ran),sheet:views.sheet,crops:views.crops,nameItRender:views.nameIt,findings:[],improved:[],regressed:[],tokens:null,minutes:null});
  saveRecord(name,p.record,record);
 }
 return {report:gateReport,title};
}
/** An approved spec's sheet views, drawn once into outputs/p3-drafts/_exemplars/. */
function exemplarSheet(n:string):string{
 const f=join(DRAFTS_OUT,'_exemplars',`${n}.png`);
 if(!existsSync(f))write(f,sheetPng(`${n} (approved)`,compileShape(KIT_SHAPES[KIT_SHAPE_NAMES[n]]),[]));
 return f;
}
function saveRecord(name:string,file:string,r:ShapeReview,junctions?:readonly JunctionRef[]){
 const problems=recordProblems(name,r,{approvals:readApprovals(),rows:craftRows(),lists:readLists(),logDates:readLogDates(),...(junctions?{junctions}:{})});
 if(problems.length)throw new Error(`shape-draft: the record would not pass check-shapes:\n  ${problems.join('\n  ')}`);
 write(file,pretty(r));
}
function loadRecord(name:string):{file:string;r:ShapeReview}{
 const file=join(REVIEWS_DIR,`${name}.json`);
 if(!existsSync(file))throw new Error(`shape-draft: ${file} does not exist; run a round first`);
 return {file,r:reviewSchema.parse(readJson(file))};
}
/** The junctions of round `last`'s drawing, numbered as its crops are (junctions), when the draft on disk
 *  (assets/shapes/drafts/<batch>/<name>.json) is still that drawing; undefined when it is not there or has changed
 *  since. [] when the parts cannot be told apart, as the round's crops then show none. check-shapes, --critique and
 *  --model-check-pack hold a reading's crop notes to them. */
export function lastRoundJunctions(batch:string,name:string,last:Pick<ReviewRound,'specSha256'>):JunctionRef[]|undefined{
 const f=pathsOf(batch,name).spec;if(!existsSync(f))return undefined;
 const spec=parseShapeSpec(readJson(f));
 if(specSha256(spec)!==last.specSha256)return undefined;
 try{return junctions(spec,compileReport(spec)).map(({k,kind,parts})=>({k,kind,parts}));}catch{return [];}
}
export function critique(name:string,f:string,batch?:string){
 const {file,r}=loadRecord(name),last=r.rounds[r.rounds.length-1];
 const c=readJson(f) as Partial<Pick<ReviewRound,'findings'|'improved'|'regressed'|'tokens'|'minutes'|'reading'>>&{correction?:string};
 if(!last)throw new Error('shape-draft: no round to critique');
 const text=['findings','improved','regressed'] as const;
 /* a critique that replaces one already recorded says why, and the record keeps the one it replaces */
 if((critiqued(last)&&text.some(k=>c[k]!==undefined))||(last.reading&&c.reading!==undefined)){
  if(!c.correction)throw new Error(`shape-draft: round ${last.cycle}.${last.n} already has a critique; give "correction" (why it is replaced), and the record keeps the old one in the round's corrections`);
  last.corrections=[...(last.corrections??[]),{at:today(),why:c.correction,was:{findings:last.findings,improved:last.improved,regressed:last.regressed,...(last.reading?{reading:last.reading}:{})}}];
 }else if(c.correction)throw new Error(`shape-draft: "correction" replaces a critique, and round ${last.cycle}.${last.n} has none to replace`);
 for(const k of [...text,'tokens','minutes','reading'] as const)if(c[k]!==undefined)(last as Record<string,unknown>)[k]=c[k];
 const parsed=reviewSchema.parse(r),at=parsed.rounds[parsed.rounds.length-1];
 /* from READING_FROM, a critique carries its reading, held to the round's own crops: the draft must still be its drawing */
 let js:JunctionRef[]|undefined;
 if(needsReading(at)){
  if(!batch)throw new Error(`shape-draft: a critique from ${READING_FROM} needs the draft's <batch>/<name>, to hold its reading to the round's crops`);
  js=lastRoundJunctions(batch,name,at);
  if(!js)throw new Error(`shape-draft: ${pathsOf(batch,name).spec} is not round ${at.cycle}.${at.n}'s drawing (it changed, or is gone), so its reading cannot be held to the round's crops`);
 }
 saveRecord(name,file,parsed,js);
 return at;
}
export function nameIt(name:string,f:string){
 const {file,r}=loadRecord(name),g=readJson(f) as {render?:string;px24:string[];px32:string[];px64:string[]},last=r.rounds[r.rounds.length-1];
 if(!last)throw new Error('shape-draft: no round to pre-screen');
 const want=last.nameItRender??nameItRender(name,roundTag(last.cycle,last.n),last.specSha256);
 if(g.render!==want)throw new Error(`shape-draft: ${f} gives guesses of ${g.render===undefined?'no render':g.render}; the last round's (${last.cycle}.${last.n}) name-it render is ${want}`);
 const synonyms=synonymsOf(name);
 if(!synonyms)throw new Error(`shape-draft: ${ITEMS_FILE} holds no draft synonym list for ${name}; draft it (D7) before the pre-screen`);
 const words=new Map<string,string>();
 for(const [id,l] of libraryLabels())for(const w of [id.replace(/_/g,' '),...l.split('/')])words.set(fold(w),id);
 for(const n of Object.keys(KIT_SHAPE_NAMES))if(n!==name)words.set(fold(n.replace(/_/g,' ')),`shape:${n}`);
 const collisions=[...new Set([...g.px24,...g.px32,...g.px64].flatMap(x=>{const id=words.get(fold(x));return id?[`${x} → ${id}`]:[];}))];
 /* the pre-screen before this one is kept, with its ruling */
 if(r.nameIt)r.earlierNameIt=[...(r.earlierNameIt??[]),r.nameIt];
 r.nameIt={at:today(),cycle:last.cycle,n:last.n,artSha256:last.artSha256,px24:g.px24,px32:g.px32,px64:g.px64,hit64:hits(g.px64,synonyms),collisions};
 saveRecord(name,file,reviewSchema.parse(r));
 return r.nameIt;
}
/** Records a ruling on the pre-screen of the round whose name-it render the file names (the latest pre-screen or an
 *  earlier one). It refuses a ruling that does not hold (adjudicationProblems), and one over a ruling already recorded
 *  unless `replace`. */
export function adjudicate(name:string,f:string,replace=false){
 const {file,r}=loadRecord(name),{render,...a}=readJson(f) as Adjudication&{render?:string};
 const runs=[...(r.earlierNameIt??[]),...(r.nameIt?[r.nameIt]:[])];
 const run=runs.filter(x=>{const on=r.rounds.find(y=>y.cycle===x.cycle&&y.n===x.n);return on&&(on.nameItRender??nameItRender(name,roundTag(on.cycle,on.n),on.specSha256))===render;}).pop();
 if(!run)throw new Error(`shape-draft: no pre-screen of ${name} saw ${render===undefined?'(no render given)':render}; give the render of the round the ruling is about`);
 if(run.adjudication&&!replace)throw new Error(`shape-draft: round ${run.cycle}.${run.n}'s pre-screen already has a ruling (${run.adjudication.by}, ${run.adjudication.at}: ${run.adjudication.verdict}); pass --replace to overwrite it`);
 run.adjudication=a;
 /* the ruling's own schema first, then whether it holds */
 reviewSchema.parse(r);
 const bad=adjudicationProblems(name,run,readLists(),readLogDates());
 if(bad.length)throw new Error(`shape-draft: the ruling does not hold:\n  ${bad.join('\n  ')}`);
 saveRecord(name,file,reviewSchema.parse(r));
 return {run,verdict:nameItHit(name,run,readLists(),readLogDates())};
}
export function outcome(name:string,to:'staged'|'stuck',batch:string){
 const {file,r}=loadRecord(name),cur=r.cycles[r.cycles.length-1].cycle,used=r.rounds.filter(x=>x.cycle===cur).length;
 if(!used)throw new Error(`shape-draft: cycle ${cur} has no round`);
 if(to==='staged'){
  const last=r.rounds[r.rounds.length-1],ni=r.nameIt;
  if(!ni)throw new Error('shape-draft: staging needs a 64 px name-it hit (D33 item 7); run the pre-screen, or mark it stuck at the cap');
  /* the exact score is the tool's: hit64 must be what the 64 px guesses score against the draft list now */
  const syn=synonymsOf(name);
  if(!syn&&ni.hit64||syn&&hits(ni.px64,syn)!==ni.hit64)throw new Error(`shape-draft: the pre-screen's hit64 (${ni.hit64}) is not what its 64 px guesses score against ${name}'s draft synonym list; run --name-it again`);
  const h=nameItHit(name,ni,readLists(),readLogDates());
  if(!h.hit)throw new Error(`shape-draft: staging needs a 64 px name-it hit (D33 item 7): ${h.why}`);
  if(ni.cycle!==last.cycle||ni.n!==last.n)throw new Error(`shape-draft: the name-it hit is of round ${ni.cycle}.${ni.n}; pre-screen the last round, ${last.cycle}.${last.n}`);
  /* G6, G8 and the motif check block only where the integrator's thresholds say gate (D6) */
  const th=thresholds(),raster=(g:string)=>(RASTER_GATES as readonly string[]).includes(g);
  const hard=Object.entries(last.gates).filter(([g,v])=>!v.pass&&(!raster(g)||gating(th,g as RasterGate,batchOf(batch)))).map(([g])=>g);
  if(hard.length)throw new Error(`shape-draft: the last round fails ${hard.join(', ')}`);
 }
 r.outcome=to;
 saveRecord(name,file,reviewSchema.parse(r));
 return r;
}

export type PackEntry={name:string;batch:string;cycle:number;n:number;round:string;render:string;artSha256:string};
/** The renders and the mapping of pre-screen `p` (see the header). Refuses a draft with no round, a last round with no
 *  render on disk, and a name given twice. */
export function nameItPack(p:string,targets:readonly string[]){
 if(!/^[1-9]\d{0,2}$/.test(p))throw new Error(`shape-draft: the pre-screen number is 1 to 999, not ${p}`);
 const items=targets.map(t=>{
  const m=/^(\d+|R)\/([a-z][a-z0-9_]*)$/.exec(t);if(!m)throw new Error(`shape-draft: ${t} is not <batch>/<name>`);
  const {r}=loadRecord(m[2]),last=r.rounds[r.rounds.length-1];
  if(!last)throw new Error(`shape-draft: ${m[2]} has no round`);
  const render=last.nameItRender??nameItRender(m[2],roundTag(last.cycle,last.n),last.specSha256);
  if(!existsSync(render))throw new Error(`shape-draft: ${render}, ${m[2]}'s round ${last.cycle}.${last.n} name-it render, is not on disk; draw the round again or restore it`);
  return {name:m[2],batch:m[1],cycle:last.cycle,n:last.n,round:roundTag(last.cycle,last.n),render,artSha256:last.artSha256};
 });
 if(new Set(items.map(i=>i.name)).size!==items.length)throw new Error('shape-draft: a name is given twice');
 const dir=join(NAMEIT_OUT,`prescreen-${p}`),order=[...items].sort((a,b)=>{const ka=nodeSha256(`${p}\u0000${a.name}`),kb=nodeSha256(`${p}\u0000${b.name}`);return ka<kb?-1:ka>kb?1:0;});
 mkdirSync(dir,{recursive:true});
 const files:Record<string,PackEntry>={};
 order.forEach((it,k)=>{const f=`ps${p}-${String(k+1).padStart(2,'0')}.png`;copyFileSync(it.render,join(dir,f));files[f]=it;});
 const map={prescreen:Number(p),at:today(),folder:dir,
  note:'Give each helper a copy of one PNG from the folder and the skill\'s prompt, nothing else. Record its answer with shape-draft --name-it, with "render" set to the entry\'s render.',files};
 write(join(NAMEIT_OUT,`prescreen-${p}.map.json`),pretty(map));
 return map;
}

export const MODEL_CHECK_SIZES=[64,32] as const;
export type ModelCheckEntry={name:string;batch:string;cycle:number;n:number;round:string;specSha256:string;artSha256:string;outcome:'staged'|'stuck'|null};
const modelCheckPrompt=(px:number)=>`Each image in this folder shows one small icon, ${px} pixels square. For each image, give up to 3 guesses of the `+
 'object it shows, each under 40 characters, or "don\'t know". Answer only with JSON, keyed by the file\'s number: {"01": [...], "02": [...], ...}';
/** Why a draft's last round cannot go in a model-check pack, undefined when it can: it has no round; the draft on disk
 *  is not that round's drawing (`drawn`: the sha256 of the spec and art on disk); the round fails a blocking gate; a
 *  round from READING_FROM has no critique, or no sound reading of its views (held to `junctions`, the crops of the
 *  draft on disk); or the item has no draft synonym list. modelCheckPack refuses on it, and check-shapes plants each. */
export function packRefusal(name:string,batch:string,r:ShapeReview,drawn:{specSha256:string;artSha256:string},
 o:{th:Pick<Thresholds,'status'|'g6ReportOnly'>;lists:DraftLists;junctions?:readonly JunctionRef[]}):string|undefined{
 const last=r.rounds[r.rounds.length-1],raster=(g:string)=>(RASTER_GATES as readonly string[]).includes(g);
 if(!last)return `${name} has no round`;
 const tag=`${name}'s round ${last.cycle}.${last.n}`;
 if(drawn.specSha256!==last.specSha256||drawn.artSha256!==last.artSha256)
  return `${batch}/${name} is not round ${last.cycle}.${last.n}'s drawing (it changed after its last round); draw a round first`;
 const hard=Object.entries(last.gates).filter(([g,v])=>!v.pass&&(!raster(g)||gating(o.th,g as RasterGate,batchOf(batch)))).map(([g])=>g);
 if(hard.length)return `${tag} fails ${hard.join(', ')}`;
 /* a round from READING_FROM goes to the check only once its views are read, crop by crop (D33 item 4) */
 if(last.at>=READING_FROM){
  if(!critiqued(last))return `${tag} has no critique yet`;
  const bad=readingProblems(last,{exemplars:r.exemplars,junctions:o.junctions});
  if(bad.length)return `${tag} is not read yet:\n  ${bad.join('\n  ')}`;
 }
 const synonyms=Object.hasOwn(o.lists.items,name)?o.lists.items[name].synonyms:undefined;
 if(!synonyms?.length)return `${ITEMS_FILE} holds no draft synonym list for ${name}`;
 return undefined;
}
/** The renders of model-check pack `label` (`<batch>-c<check>`: the batch, and which of its model checks this is: c1
 *  the first, c2 the check of the one redraw that an item under the floor at c1 gets; fast track 1.2 retires an item
 *  under the floor at c2, so there is no c3). Under `out`/`label`/, `64/` and `32/` hold each draft's last round alone
 *  at that size (modelCheckPng), named only by a number, in an order shuffled from the label and the size, so the two
 *  sizes are numbered apart. `mapping.json` (which check this is, and each number to its shape and drawing round) and
 *  `synonyms.json` (the items' draft lists from items.json) sit beside the two folders, never in them. Refuses a pack
 *  folder that is already there, a draft of another batch than the pack's, a name given twice, and any draft
 *  packRefusal refuses. */
export function modelCheckPack(out:string,label:string,targets:readonly string[]){
 const lm=/^([1-7]|R)-c([12])$/.exec(label);
 if(!lm)throw new Error(`shape-draft: a model-check pack is named <batch>-c<check>: c1 for the batch's first model check, c2 for the check of its one redraw (fast track 1.2); not ${label}`);
 const [,packBatch,check]=lm,dir=join(out,label);
 if(existsSync(dir))throw new Error(`shape-draft: ${dir} is already there; move it away first, so no stale render stays in the pack`);
 const parsed=targets.map(t=>{
  const m=/^(\d+|R)\/([a-z][a-z0-9_]*)$/.exec(t);if(!m)throw new Error(`shape-draft: ${t} is not <batch>/<name>`);
  if(m[1]!==packBatch)throw new Error(`shape-draft: ${t} is in batch ${m[1]}, not the pack's batch ${packBatch}`);
  return {batch:m[1],name:m[2]};
 });
 if(!parsed.length)throw new Error('shape-draft: a model-check pack needs at least one <batch>/<name>');
 if(new Set(parsed.map(p=>p.name)).size!==parsed.length)throw new Error('shape-draft: a name is given twice');
 const lists=readLists();
 if(!lists)throw new Error(`shape-draft: ${ITEMS_FILE} is missing; the pack carries the items' draft lists`);
 const th=thresholds();
 const items=parsed.map(({batch,name})=>{
  const {r}=loadRecord(name),last=r.rounds[r.rounds.length-1];
  if(!last)throw new Error(`shape-draft: ${name} has no round`);
  const spec=parseShapeSpec(readJson(pathsOf(batch,name).spec)),art=compileShape(spec);
  const no=packRefusal(name,batch,r,{specSha256:specSha256(spec),artSha256:artSha256(art)},{th,lists,junctions:lastRoundJunctions(batch,name,last)});
  if(no)throw new Error(`shape-draft: ${no}`);
  const synonyms=lists.items[name].synonyms!;
  const entry:ModelCheckEntry={name,batch,cycle:last.cycle,n:last.n,round:roundTag(last.cycle,last.n),specSha256:last.specSha256,artSha256:last.artSha256,outcome:r.outcome??null};
  return {entry,art,synonyms};
 });
 const sizes:Record<string,Record<string,ModelCheckEntry>>={};
 for(const px of MODEL_CHECK_SIZES){
  const key=(n:string)=>nodeSha256(`${label}\u0000${px}\u0000${n}`);
  const order=[...items].sort((a,b)=>{const ka=key(a.entry.name),kb=key(b.entry.name);return ka<kb?-1:ka>kb?1:0;});
  sizes[px]={};
  order.forEach((it,k)=>{const f=`${String(k+1).padStart(2,'0')}.png`;write(join(dir,String(px),f),modelCheckPng(it.art,px));sizes[px][f]=it.entry;});
 }
 const map={pack:label,batch:packBatch,check:Number(check),at:today(),folder:dir,
  checkMeans:check==='1'?`Batch ${packBatch}'s first model check (fast track 1.2). An item under the floor here (fewer than 2 of 5 helpers name it at 64 px) gets its one redraw, which is checked in ${packBatch}-c2.`:
   `Batch ${packBatch}'s second model check: the items redrawn after ${packBatch}-c1. An item under the floor here is retired and keeps its library icon.`,
  note:'The model check of docs/strategy/p3-fast-track.md, 1.2: give 5 fresh-context helpers the 64/ folder and 5 others the 32/ folder, '+
   'nothing else (no label, spec, sheet or this file). The integrator scores each guess against synonyms.json and adjudicates. '+
   'The order of each size is shuffled from the pack name and the size: sha256 of "<pack>\\0<px>\\0<name>", ascending. '+
   'Each entry\'s round is the drawing round its render comes from.',
  prompt:Object.fromEntries(MODEL_CHECK_SIZES.map(px=>[px,modelCheckPrompt(px)])),
  sizes};
 write(join(dir,'mapping.json'),pretty(map));
 write(join(dir,'synonyms.json'),pretty({source:ITEMS_FILE,sharedClass:lists.sharedClass,items:Object.fromEntries(items.map(i=>[i.entry.name,{synonyms:i.synonyms}]))}));
 return map;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href&&process.argv[2]==='--name-it-pack'){
 try{const m=nameItPack(process.argv[3]??'',process.argv.slice(4));console.log(`shape-draft: pre-screen ${m.prescreen}: ${Object.keys(m.files).length} renders in ${m.folder}/, mapping in ${join(NAMEIT_OUT,`prescreen-${m.prescreen}.map.json`)}`);}
 catch(e){console.error((e as Error).message);process.exit(1);}
}else if(import.meta.url===pathToFileURL(process.argv[1]??'').href&&process.argv[2]==='--model-check-pack'){
 try{
  const m=modelCheckPack(process.argv[3]??'',process.argv[4]??'',process.argv.slice(5));
  console.log(`shape-draft: model-check pack ${m.pack}: ${Object.keys(m.sizes[64]).length} shapes at ${MODEL_CHECK_SIZES.join(' and ')} px in ${m.folder}/{${MODEL_CHECK_SIZES.join(',')}}/, mapping.json and synonyms.json beside them`);
 }catch(e){console.error((e as Error).message);process.exit(1);}
}else if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const target=process.argv[2]??'',m=/^(\d+|P|R)\/([a-z][a-z0-9_]*)$/.exec(target);
 if(!m){console.error('usage: node --import tsx scripts/shape-draft.ts <batch>/<name> --round N [--open redraw|floor|stuck --batch B --note "…"] [--dry]\n'+
  '       ... --critique <file.json> | --name-it <file.json> | --adjudicate <file.json> [--replace] | --stage | --stuck');process.exit(2);}
 const [,batch,name]=m;
 try{
  if(arg('--critique')){const r=critique(name,arg('--critique')!,batch);console.log(`shape-draft: round ${r.cycle}.${r.n} of ${name}: ${r.findings.length} findings, ${r.improved.length} improved, ${r.regressed.length} regressed`);}
  else if(arg('--name-it')){const r=nameIt(name,arg('--name-it')!);console.log(`shape-draft: name-it for ${name}: ${r.hit64?'a hit':'no hit'} at 64 px${r.collisions.length?`; collision candidates ${r.collisions.join(', ')}`:''}`);}
  else if(arg('--adjudicate')){const {run,verdict}=adjudicate(name,arg('--adjudicate')!,process.argv.includes('--replace'));console.log(`shape-draft: the ruling on round ${run.cycle}.${run.n}'s pre-screen of ${name} is recorded: ${verdict.hit?'it stages':'it does not stage'} (${verdict.why})`);}
  else if(process.argv.includes('--stage')||process.argv.includes('--stuck')){const r=outcome(name,process.argv.includes('--stage')?'staged':'stuck',batch);console.log(`shape-draft: ${name} is ${r.outcome}`);}
  else{
   const round=Number(arg('--round')),open=arg('--open'),dry=process.argv.includes('--dry');
   if(!dry&&!(round>=1))throw new Error('shape-draft: --round N (or --dry)');
   if(open&&!['redraw','floor','stuck'].includes(open))throw new Error('shape-draft: --open redraw|floor|stuck');
   const b=arg('--batch');
   const {report,title}=await draftRound(batch,name,{round:dry?0:round,dry,...(open?{open:{opened:open as 'redraw',batch:b==='R'?'R':Number(b),...(arg('--note')?{note:arg('--note')!}:{})}}:{})});
   console.log(`shape-draft: ${title}`);
   for(const [g,v] of Object.entries(report.gates))if(!v.pass)console.log(`  ${g}: ${v.messages.join('; ')}`);
   console.log(`  views: ${Object.values(report.views).filter(Boolean).join(', ')}`);
   console.log(`  report: ${join(DRAFTS_OUT,name,`${report.tag}.json`)}; exemplars ${report.exemplars.map(e=>`${e.name} (${e.spec}, ${e.sheet})`).join(', ')}`);
   console.log(`  junctions: ${report.junctions.length}; raster gates ${report.rasterGates}${report.notes.length?`\n  notes: ${report.notes.join('; ')}`:''}`);
   if(!dry)console.log(`  recorded as round ${report.cycle}.${report.round} in ${join(REVIEWS_DIR,`${name}.json`)} (${APPROVALS_FILE} holds the verdicts)`);
  }
 }catch(e){console.error((e as Error).message);process.exit(1);}
}
