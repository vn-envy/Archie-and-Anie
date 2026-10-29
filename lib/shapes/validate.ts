import {createKit} from './kit/isogen.ts';
import {pchipRuns,slopeTurns} from './kit/primitives.ts';
import {compileReport,type CompileReport,type PartPlan} from './compile.ts';
import {depthOrder} from './depth.ts';
import {seated,type Float} from './seat.ts';
import {MAX_PARTS,cylAxis,grammarIssues,roleOf,type KitShapeSpec} from './spec.ts';
import {ART_STATES,type ArtState,type IconArt,type ShapeIssue,type ShapeSpec} from './types.ts';
/** Gates G0–G5 and G7 (docs/strategy/p2-explain-foundation-plan.md, WS-C step 4), and for kit 2 G9, G10 and G13
 *  (docs/strategy/p3-explain-anything-plan.md, D31). Build and test time only:
 *  scripts/build-shapes.ts and scripts/check-shapes.ts run them over the registry, and no request path calls this.
 *  [] means the spec passes. The constants are binding for P2.
 *  - G0 grammar: lib/shapes/spec.ts (strict schema, closed vocabularies, unique ids, motion part, marks on hosts,
 *    finite numbers, sizes and radii above 0, at most 12 parts).
 *  - G1 budget: at most 4 solids (a union is 1 with up to 3 members, otherwise its member count), 3 marks, 1 glyph and
 *    1 motion. Only tubes and rings may be details; every body kind counts as a solid unless it is a mark. Kit 2 (D5,
 *    D32): a figure is 1 solid and its prop 1 mark, with at most 2 figures; and up to 4 solids may be details, each
 *    at most a fifth of the shape's span (its largest world extent), outside the 4-solid budget.
 *  - G2 projection: every number is a multiple of 0.5; every coordinate (of every corner a part reaches) is within
 *    ±60; solid extents are at least 6 (a plate's thickness at least 2); a mark's extents are at least 3 both ways
 *    across it (its two largest; a flat mark has no third); cylinders run along u, v or w; every emitted ellipse and
 *    arc is an iso ellipse (ry/rx = 0.5774 ± 0.002); no rotate( or skew.
 *  - G3 palette closure: per state, every fill, stroke and stop-color is a value of pal(family, state) or none; hot,
 *    go and gold appear only when `accents` declares them (for their own reasons, spec.ts), and a declared accent is
 *    used.
 *  - G4 strokes: every stroke-width is one of 0.7, 1, 1.2, 1.4, 1.6, 1.7, 2, 2.2, 2.4 and 3, printed exactly, on every
 *    element; every stroked filled face is exactly 1.7; tube gauges are 4, 6 or 8 (spec.ts), and a tube is drawn as a
 *    filled band outlined at 1.7, never as a stroke its gauge wide.
 *  - G5 frame: after layout the still is size (or 100) ± 0.5 across, the motion's extent is at most 122 (FRAME), and
 *    at most one shrink pass ran. A figure is fitted without its prop (people share one scale, D5), so the still is
 *    measured without it too; the motion's extent holds the prop.
 *  - G7 contrast: every mark differs from its `on` host's top-face tone (the token of the host's up-facing surface,
 *    PartPlan.top) by at least 0.12 in WCAG 2.x relative luminance (sRGB linearised) of the resolved hex, in all 6
 *    states; a figure's prop, in every tone it is drawn in, from the piece it rests on; a recess's walls from the face
 *    it is cut into (another token, and 0.12 in the three light states).
 *  - G9 depth order (kit 2; reported for kit 1 by check-shapes): lib/shapes/depth.ts.
 *  - G10 seated, (a)-(d) and (f)-(i) (kit 2; reported for kit 1 by check-shapes): lib/shapes/seat.ts. (e) and G12 read
 *    the compiled SVG, so scripts/lib/screen-gates.ts has them; build-shapes, shape-draft and check-shapes run them.
 *  - G13 wobble (kit 2): a lathe's smooth run (between its hard knots) whose radius turns from growing to shrinking,
 *    or back, more than once fails. Kit 1's Catmull-Rom lathes are reported only (check-shapes). */

export const STROKES=[0.7,1,1.2,1.4,1.6,1.7,2,2.2,2.4,3] as const;
export const ISO_RATIO=0.5774,ISO_TOL=0.002;
export const CONTRAST=0.12;
export const LIMITS={solids:4,marks:3,glyphs:1,motions:1,coordinate:60,solidExtent:6,plateT:2,markExtent:3,grid:0.5,fit:0.5,frame:122,passes:1,
 figures:2,details:4,detailSpan:1/5};

/** WCAG 2.x relative luminance of #rrggbb. */
export function luminance(hex:string):number{
 const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
 return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];
}
const ACCENT_TOKENS=['hot','go','gold'] as const;

/** `floats`: the intended floats of this shape (assets/shapes/floats.json's entries for its id), which G10 exempts. */
export function validateShape(spec:ShapeSpec,art?:IconArt,o:{floats?:readonly Float[]}={}):ShapeIssue[]{
 const g0=grammarIssues(spec);
 if(!g0.spec)return g0.issues;
 const s=g0.spec,out:ShapeIssue[]=[];
 const issue=(gate:ShapeIssue['gate'],message:string,part?:string,state?:ArtState)=>out.push({gate,...(state?{state}:{}),...(part?{part}:{}),message});
 budget(s,issue);
 grid(s,issue);
 let report:CompileReport|undefined;
 try{report=compileReport(spec);}catch(e){issue('G2',`it does not compile: ${(e as Error).message}`);return out;}
 const drawn=art??report.art;
 if(s.kit===2){details(report.plans,issue);out.push(...depthOrder(spec,report).issues,...seated(spec,report,o.floats));wobble(s,issue);}
 extents(report.plans,issue);
 output(s,drawn,issue);
 palette(s,report.plans,drawn,issue);
 frame(s,report,issue);
 contrast(s,report.plans,issue);
 return out;
}
type Issue=(gate:ShapeIssue['gate'],message:string,part?:string,state?:ArtState)=>void;

function budget(s:KitShapeSpec,issue:Issue){
 let solids=0,marks=0,glyphs=0,figures=0;
 s.parts.forEach((p,i)=>{
  const role=roleOf(p),name=p.id??`#${i}`;
  if(role==='detail'&&p.p!=='tube'&&p.p!=='ring'&&s.kit===1)issue('G1',`a ${p.p} is not a detail: only tubes and rings are`,name);
  if(p.p==='glyph'&&role!=='mark')issue('G1','a glyph is a mark',name);
  if(role==='solid')solids+=p.p==='union'&&p.of.length>3?p.of.length:1;
  if(role==='mark')marks++;
  if(p.p==='glyph')glyphs++;
  if(p.p==='figure'){figures++;if(p.prop)marks++;}
 });
 if(solids>LIMITS.solids)issue('G1',`${solids} solids; at most ${LIMITS.solids}`);
 if(figures>LIMITS.figures)issue('G1',`${figures} figures; at most ${LIMITS.figures}`);
 if(marks>LIMITS.marks)issue('G1',`${marks} marks; at most ${LIMITS.marks}`);
 if(glyphs>LIMITS.glyphs)issue('G1',`${glyphs} glyphs; at most ${LIMITS.glyphs}`);
 if(s.parts.length>MAX_PARTS)issue('G1',`${s.parts.length} parts; at most ${MAX_PARTS}`);
}
/** Kit 2's details: at most 4 solids given role detail (tubes and rings are details by kind), each at most a fifth of
 *  the shape's span. */
function details(plans:PartPlan[],issue:Issue){
 const ext=(b:PartPlan['box'])=>Math.max(...[0,1,2].map(i=>b[1][i]-b[0][i]));
 const lo=[0,1,2].map(i=>Math.min(...plans.map(p=>p.box[0][i]))),hi=[0,1,2].map(i=>Math.max(...plans.map(p=>p.box[1][i])));
 const span=Math.max(...[0,1,2].map(i=>hi[i]-lo[i])),bodies=plans.filter(p=>p.role==='detail'&&p.kind!=='tube'&&p.kind!=='ring');
 if(bodies.length>LIMITS.details)issue('G1',`${bodies.length} solids are details; at most ${LIMITS.details}`);
 for(const p of bodies)if(ext(p.box)>span*LIMITS.detailSpan+1e-9)issue('G1',`a detail is ${ext(p.box)} across, more than a fifth of the shape's span (${span})`,p.name);
}
/** G13 on its own, for the geometry-gate time (check-shapes; D31 times G9 + G10 + G12 + G13). */
export function wobbleIssues(spec:ShapeSpec):ShapeIssue[]{
 const g0=grammarIssues(spec),out:ShapeIssue[]=[];
 if(g0.spec)wobble(g0.spec,(gate,message,part)=>out.push({gate,...(part?{part}:{}),message}));
 return out;
}
function wobble(s:KitShapeSpec,issue:Issue){
 s.parts.forEach((p,i)=>{
  if(p.p!=='lathe')return;
  pchipRuns(p.profile as [number,number][],p.corners??[]).forEach((run,k)=>{
   const turns=slopeTurns(run.samples);
   if(turns>1)issue('G13',`smooth run ${k+1} of the profile turns ${turns} times (at most once; a corner splits it)`,p.id??`#${i}`);
  });
 });
}
function grid(s:KitShapeSpec,issue:Issue){
 const walk=(v:unknown,at:string):void=>{
  if(typeof v==='number'){if(at!=='kit'&&!Number.isInteger(v/LIMITS.grid))issue('G2',`${at} = ${v} is not a multiple of ${LIMITS.grid}`);return;}
  if(Array.isArray(v)){v.forEach((x,i)=>walk(x,`${at}[${i}]`));return;}
  if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))walk(x,at?`${at}.${k}`:k);
 };
 walk(s,'');
 s.parts.forEach((p,i)=>{if(p.p==='cyl'&&!cylAxis(p.from,p.to))issue('G2','a cylinder runs along u, v or w',p.id??`#${i}`);
  if(p.p==='plate'&&p.t<LIMITS.plateT)issue('G2',`a plate is at least ${LIMITS.plateT} thick`,p.id??`#${i}`);
  if(p.p==='union')p.of.forEach(m=>{if(m.p==='cyl'&&!cylAxis(m.from,m.to))issue('G2','a cylinder runs along u, v or w',p.id??`#${i}`);});});
}
function extents(plans:PartPlan[],issue:Issue){
 for(const p of plans){
  const [lo,hi]=p.box,size=[0,1,2].map(i=>hi[i]-lo[i]);
  if([...lo,...hi].some(x=>Math.abs(x)>LIMITS.coordinate+1e-9))issue('G2',`it reaches past ±${LIMITS.coordinate}`,p.name);
  if(p.role==='solid'){
   /* a plate is thin on purpose: its thickness is gated on its own, and its other extents as a solid's */
   const thin=p.kind==='plate'?size.slice().sort((a,b)=>a-b).slice(1):size;
   if(thin.some(x=>x<LIMITS.solidExtent-1e-9))issue('G2',`a solid is at least ${LIMITS.solidExtent} across every way`,p.name);
  }
  if(p.role==='mark'&&size.slice().sort((a,b)=>b-a).slice(0,2).some(x=>x<LIMITS.markExtent-1e-9))issue('G2',`a mark is at least ${LIMITS.markExtent} across both ways`,p.name);
 }
}
/** G2 on the output: iso ellipses and no screen rotation; G4: strokes. */
function output(s:KitShapeSpec,art:IconArt,issue:Issue){
 const allowed=new Set<string>(STROKES.map(String));
 for(const st of ART_STATES)for(const variant of ['clean','animated'] as const){
  const svg=art[st][variant];
  if(/rotate\(|skew/i.test(svg))issue('G2','the output turns or skews the drawing',undefined,st);
  for(const m of svg.matchAll(/<ellipse\b[^>]*?\brx="([^"]+)" ry="([^"]+)"/g))isoRatio(Number(m[1]),Number(m[2]),st,issue);
  for(const m of svg.matchAll(/\bd="([^"]*)"/g))for(const a of m[1].split(';'))for(const arc of a.matchAll(/A(-?[\d.e-]+) (-?[\d.e-]+) /g))isoRatio(Number(arc[1]),Number(arc[2]),st,issue);
  for(const el of svg.matchAll(/<(path|ellipse|circle)\b([^>]*)>/g)){
   const attrs=el[2],w=/\bstroke-width="([^"]*)"/.exec(attrs)?.[1],fill=/\bfill="([^"]*)"/.exec(attrs)?.[1];
   if(w===undefined)continue;
   if(!allowed.has(w))issue('G4',`stroke-width ${w} is not a house stroke`,undefined,st);
   else if(fill!==undefined&&fill!=='none'&&w!=='1.7')issue('G4',`a filled face is outlined at ${w}, not 1.7`,undefined,st);
  }
 }
}
function isoRatio(rx:number,ry:number,st:ArtState,issue:Issue){
 if(!(rx>0)||Math.abs(ry/rx-ISO_RATIO)>ISO_TOL)issue('G2',`an ellipse of ${rx} by ${ry} is not an iso ellipse`,undefined,st);
}
function palette(s:KitShapeSpec,plans:PartPlan[],art:IconArt,issue:Issue){
 const kit=createKit(),declared=new Set(Object.keys(s.accents??{}));
 const used=new Set<string>();
 for(const p of plans)for(const t of Object.values(p.faces))if(t&&(ACCENT_TOKENS as readonly string[]).includes(t)){used.add(t);if(!declared.has(t))issue('G3',`${t} is used but not declared in accents`,p.name);}
 for(const a of declared)if(!used.has(a))issue('G3',`the ${a} accent is declared but not used`);
 for(const st of ART_STATES){
  const pal=kit.pal(s.family,st),values=new Set(Object.values(pal));
  /* in the colour states the accent colours are their own, so the output can be checked for them too */
  const accentHex=new Map<string,string>();
  if(!st.startsWith('mono'))for(const a of ACCENT_TOKENS){const others=Object.entries(pal).filter(([k])=>k!==a&&!(a==='gold'&&k==='goldEdge')).map(([,v])=>v);if(!others.includes(pal[a]))accentHex.set(pal[a],a);}
  for(const variant of ['clean','animated'] as const)for(const m of art[st][variant].matchAll(/\b(fill|stroke|stop-color)="([^"]*)"/g)){
   const c=m[2];
   if(c!=='none'&&!values.has(c))issue('G3',`${m[1]} ${c} is not in the ${st} palette`,undefined,st);
   const a=accentHex.get(c);if(a&&!declared.has(a))issue('G3',`${a} (${c}) appears but is not declared in accents`,undefined,st);
  }
 }
}
function frame(s:KitShapeSpec,r:CompileReport,issue:Issue){
 const want=s.size??100;
 if(r.passes>LIMITS.passes)issue('G5',`${r.passes} shrink passes; at most ${LIMITS.passes}`);
 if(Math.abs(r.staticFit-want)>LIMITS.fit)issue('G5',`the still is ${r.staticFit} across after layout, not ${want} ± ${LIMITS.fit}${r.passes?' (its motion needed a shrink pass)':''}`);
 if(r.span>LIMITS.frame+1e-9)issue('G5',`the motion reaches ${r.span} across; the frame is ${LIMITS.frame}`);
}
function contrast(s:KitShapeSpec,plans:PartPlan[],issue:Issue){
 const kit=createKit();
 for(const p of plans){
  /* a figure's prop is its one mark, read against the piece it rests on, in every tone it is drawn in */
  if(p.prop)for(const st of ART_STATES)for(const t of p.prop.tones){
   const pal=kit.pal(s.family,st),d=Math.abs(luminance(pal[t])-luminance(pal[p.prop.host]));
   if(d<CONTRAST)issue('G7',`the prop (${t}) against the ${p.prop.host} it rests on differs by ${d.toFixed(3)} in luminance; at least ${CONTRAST}`,p.name,st);
  }
  /* a recess (P14) reads by its walls against the face it is cut into, its floor's tone: each wall's tone is another
     token in every state, and differs by at least 0.12 in luminance in the light ones (in the dark ones a block's own
     faces are nearer than that, and they and a recess's walls read by their outlines) */
  if(p.recess){
   const r=p.recess;
   for(const w of r.walls){
    if(w===r.floor){issue('G7',`a wall of the recess takes its face's own tone (${w}), so the hole does not read`,p.name);continue;}
    for(const st of ['light','light-active','mono-light'] as const){
     const pal=kit.pal(s.family,st),d=Math.abs(luminance(pal[w])-luminance(pal[r.floor]));
     if(d<CONTRAST)issue('G7',`a wall of the recess (${w}) against its face (${r.floor}) differs by ${d.toFixed(3)} in luminance; at least ${CONTRAST}`,p.name,st);
    }
   }
   continue;
  }
  if(p.role!=='mark')continue;
  if(!p.host){issue('G7','a mark has no host top face to read against',p.name);continue;}
  const mine=p.faces.body??p.faces.stroke??p.faces.cap??p.faces.top;
  if(!mine)continue;
  for(const st of ART_STATES){
   const pal=kit.pal(s.family,st),a=luminance(pal[mine]),b=luminance(pal[p.host.token]);
   if(Math.abs(a-b)<CONTRAST)issue('G7',`${mine} against its host's top face (${p.host.token}) differs by ${Math.abs(a-b).toFixed(3)} in luminance; at least ${CONTRAST}`,p.name,st);
  }
 }
}
