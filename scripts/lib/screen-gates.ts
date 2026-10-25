import {flattenSvg,type Drawn,type Point,type Poly} from './flatten.ts';
import type {CompileReport} from '../../lib/shapes/compile.ts';
import {contactPairs} from '../../lib/shapes/seat.ts';
import {ART_STATES,type ArtState,type IconArt,type ShapeIssue} from '../../lib/shapes/types.ts';
/** The shape gates that read the compiled SVG (docs/strategy/p3-explain-anything-plan.md, D31 and 3.16): G12, line
 *  ends, and G10 (e), crowding. Node only, over scripts/lib/flatten.ts, which throws on any path command or element it
 *  does not model, so neither gate can pass by not seeing something. build-shapes, shape-draft and check-shapes run them
 *  after validateShape. All distances are in layout units (the compiled art's own), and both gates read the 6 clean
 *  states: the states differ only in colour, so each distinct drawing is measured once and its findings are reported
 *  for every state that draws it.
 *
 *  G12: every end of every open stroke lands. An end lands when it lies within G12.land of another stroke painted at
 *  or after it (of that stroke's ink), on a dot (a small fill with no stroke, within G12.land), under a fill painted
 *  after it (inside it, or within G12.land), or on the outline of a face painted before it, from inside: its round cap
 *  reaches the outline within G12.land and does not cross it by more (a cap that crosses notches the outline, as kit
 *  1's gavel bands do). An end that runs on into the end of another open stroke of its width is no end: the line goes
 *  on (P13's chunks meet so), unless another part's fill painted between the two covers where they meet. A glyph's strokes are a mark's own drawing, free on its face, so they are not line
 *  ends.
 *
 *  G10 (e): no silhouette extreme, corner (a turn of more than CROWD.corner degrees) or line end of one part lies at
 *  CROWD.touch < d < 1.7 + 1 from the outline of another part it is not in contact with: it either touches it or
 *  keeps a clear gap. A feature under a fill painted after it is not seen, nor is a stretch of outline under one; an
 *  open line is measured from its ink. A part's own elements (a block's faces, a lathe's bands) meet by construction,
 *  and two parts in contact in the world (G10's seat tolerance, or a mark on its host: seat.ts's contactPairs) meet
 *  where they touch, so only the outlines of other parts, apart from it in the world, count: a near miss on the
 *  screen between things that do not touch is the accident this gate looks for. */

export const G12={land:0.5,tol:0.05} as const;
/** The largest fill with no stroke that counts as a dot (layout units across). */
const DOT=4;
export const CROWD={touch:0.5,gap:1.7+1,corner:45} as const;

type Pt=Point;
const segDist=(p:Pt,a:Pt,b:Pt)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/L)):0;return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};
/** The distance from p to a polyline, closed or not (`closed` overrides the poly's own flag). */
function polyDist(p:Pt,q:Poly,closed=q.closed):number{
 const P=q.points,n=P.length;if(n===1)return Math.hypot(p.x-P[0].x,p.y-P[0].y);
 let d=Infinity;for(let i=0;i<(closed?n:n-1);i++)d=Math.min(d,segDist(p,P[i],P[(i+1)%n]));return d;
}
/** Inside an element's fill (even-odd over its subpaths). SVG fills an open subpath as if it were closed, so every
 *  subpath counts: P13 draws a chunk of a tube cut by `behind` as an open path, so the cut is filled but not stroked. */
function insideOf(p:Pt,e:Drawn):boolean{
 if(!e.fill)return false;
 let inside=false;
 for(const q of e.polys){const P=q.points,n=P.length;if(n<3)continue;for(let i=0,j=n-1;i<n;j=i++)if((P[i].y>p.y)!==(P[j].y>p.y)&&p.x<(P[j].x-P[i].x)*(p.y-P[i].y)/(P[j].y-P[i].y)+P[i].x)inside=!inside;}
 return inside;
}
/** The signed distance from p to the edge of an element's fill (an open subpath closed): positive inside. */
const signed=(p:Pt,e:Drawn)=>{let d=Infinity;for(const q of e.polys)d=Math.min(d,polyDist(p,q,true));return insideOf(p,e)?d:-d;};
/** The signed distance from p to an element's stroked outline (each subpath as drawn, an open one left open):
 *  positive inside its fill. */
const inked=(p:Pt,e:Drawn)=>{let d=Infinity;for(const q of e.polys)d=Math.min(d,polyDist(p,q));return insideOf(p,e)?d:-d;};
const boxOf=(e:Drawn)=>{let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const q of e.polys)for(const p of q.points){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y);}return {x0,y0,x1,y1};};
const nearBox=(p:Pt,b:{x0:number;y0:number;x1:number;y1:number},m:number)=>p.x>=b.x0-m&&p.x<=b.x1+m&&p.y>=b.y0-m&&p.y<=b.y1+m;

/** The states grouped by the drawing they hold (their markup with every colour taken out). */
function drawings(art:IconArt):{states:ArtState[];svg:string}[]{
 const out:{states:ArtState[];svg:string;key:string}[]=[];
 for(const st of ART_STATES){
  const svg=art[st].clean,key=svg.replace(/\b(fill|stroke|stop-color)="(?!none")[^"]*"/g,'$1="c"');
  const hit=out.find(x=>x.key===key);if(hit)hit.states.push(st);else out.push({states:[st],svg,key});
 }
 return out;
}
type Named={drawn:Drawn[];part:(k:number)=>string|undefined;glyph:(k:number)=>boolean};
/** The last few drawings flattened (G12 and (e) read the same states, so each is flattened once). */
const FLAT=new Map<string,Drawn[]>();
function flat(svg:string):Drawn[]{
 let d=FLAT.get(svg);
 if(!d){d=flattenSvg(svg,{tol:G12.tol});if(FLAT.size>=8)FLAT.delete(FLAT.keys().next().value!);FLAT.set(svg,d);}
 return d;
}
function named(svg:string,r:CompileReport|null):Named{
 /* fail closed: a caller that leaves the report out (a stale one-argument call, say) would have every glyph stroke
    read as a line end; null is the explicit choice for art alone */
 if(r===undefined)throw new Error('The screen gates read the compile report that drew the art: pass it (or null, for art alone).');
 const drawn=flat(svg);
 if(r&&r.owners.length!==drawn.length)throw new Error(`The compile report names ${r.owners.length} elements, but the art draws ${drawn.length}.`);
 return {drawn,part:k=>r?r.plans[r.owners[k]].name:undefined,glyph:k=>!!r&&r.plans[r.owners[k]].kind==='glyph'};
}
const at=(p:Pt)=>`(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`;

export type LineEnd={part?:string;at:Pt;lands:boolean;on?:string};
/** G12 over one drawing: every open stroke's ends, and what each lands on. */
export function endsOf(svg:string,r:CompileReport|null):LineEnd[]{
 const {drawn,part,glyph}=named(svg,r),out:LineEnd[]=[];
 const boxes=drawn.map(boxOf),m=G12.land+3;
 drawn.forEach((e,k)=>{
  if(!e.stroke||!(e.width>0)||glyph(k))return;
  const hw=e.width/2;
  /* a fill of another part, painted between elements a and b, that covers p (by more than G12.land) */
  const coveredBetween=(p:Pt,a:number,b:number)=>{
   for(let g=Math.min(a,b)+1;g<Math.max(a,b);g++){
    const G=drawn[g],pg=part(g);
    if(!G.fill||pg!==undefined&&(pg===part(a)||pg===part(b))||!nearBox(p,boxes[g],0))continue;
    if(signed(p,G)>G12.land)return true;
   }
   return false;
  };
  for(const q of e.polys){
   if(q.closed||q.points.length<2)continue;
   for(const E of [q.points[0],q.points[q.points.length-1]]){
    let on:string|undefined;
    for(const [j,f] of drawn.entries()){
     if(!nearBox(E,boxes[j],m+f.width))continue;
     const what=part(j)??`element ${j}`;
     /* runs on into the end of another open stroke of its width: the line goes on, so it has no end here (P13's
        chunks meet so where a tube is cut by `behind`), unless another part's fill painted between the two covers
        where they meet: then the line that is seen stops there */
     if(f.stroke&&f.width===e.width&&f.polys.some(p=>p!==q&&!p.closed&&p.points.length>1&&
      (Math.hypot(E.x-p.points[0].x,E.y-p.points[0].y)<=G12.land||Math.hypot(E.x-p.points[p.points.length-1].x,E.y-p.points[p.points.length-1].y)<=G12.land))&&!coveredBetween(E,j,k)){on=`running on into ${what}'s line`;break;}
     /* under a fill painted after it */
     if(j>k&&f.fill&&signed(E,f)>=-G12.land){on=`under ${what}`;break;}
     /* on a stroke painted at or after it (its ink), not its own line */
     if(j>=k&&f.stroke&&f.width>0&&f.polys.some(p=>p!==q&&polyDist(E,p)<=G12.land+f.width/2)){on=`on ${what}'s line`;break;}
     /* on a dot: a small fill with no stroke */
     if(j!==k&&f.fill&&!f.stroke&&Math.max(boxes[j].x1-boxes[j].x0,boxes[j].y1-boxes[j].y0)<=DOT&&(insideOf(E,f)||f.polys.some(p=>polyDist(E,p,true)<=G12.land))){on=`on a dot of ${what}`;break;}
     /* on the outline of a face painted before it, from inside, its cap not crossing it */
     if(j<k&&f.fill&&f.stroke&&Math.abs(inked(E,f)-hw)<=G12.land){on=`on ${what}'s outline`;break;}
    }
    out.push({part:part(k),at:E,lands:on!==undefined,...(on?{on}:{})});
   }
  }
 });
 return out;
}
/** G12 on the 6 clean states, with the compile report of the spec that drew them: each end is named by its part, and
 *  a glyph's strokes are skipped. `null` reads art alone (a doctored copy, say): every open stroke then counts, a
 *  glyph's among them, so a gate run passes the report. */
export function lineEnds(art:IconArt,r:CompileReport|null):ShapeIssue[]{
 const out:ShapeIssue[]=[];
 for(const g of drawings(art))for(const e of endsOf(g.svg,r))if(!e.lands)for(const state of g.states)
  out.push({gate:'G12',state,...(e.part?{part:e.part}:{}),message:`a line end of ${e.part??'the drawing'} at ${at(e.at)} lands on nothing: no stroke painted at or after it, dot or fill painted after it within ${G12.land}, and no face outline it reaches from inside`});
 return out;
}

export type Crowd={part?:string;other?:string;at:Pt;d:number;what:string};
/** G10 (e) over one drawing. Distances run between outlines (the 1.7 + 1 rule is for two outlined faces); an open
 *  line's features are measured from its ink, so a band whose cap reaches an outline touches it. Only the outline a
 *  viewer sees counts: the stretches of it under a fill painted later are left out. */
export function crowdsOf(svg:string,r:CompileReport|null,level:'part'|'feature'='part'):Crowd[]{
 const contacts=r&&level==='part'?contactPairs(r):new Set<string>();
 const {drawn,part}=named(svg,r),boxes=drawn.map(boxOf),out:Crowd[]=[],seen=new Set<string>();
 const touching=(k:number,j:number)=>{if(!r)return false;const a=r.owners[k],b=r.owners[j];return a===b||contacts.has(a<b?`${a},${b}`:`${b},${a}`);};
 const cos=Math.cos(CROWD.corner*Math.PI/180);
 const covered=(p:Pt,k:number)=>drawn.some((o,j)=>j>k&&o.fill&&nearBox(p,boxes[j],0)&&insideOf(p,o));
 /* each element's visible outline: its segments whose middle no later fill covers */
 const visible=drawn.map((e,k)=>e.polys.flatMap(q=>{const P=q.points,n=P.length,segs:[Pt,Pt][]=[];
  if(n===1)return [[P[0],P[0]] as [Pt,Pt]];
  for(let i=0;i<(q.closed?n:n-1);i++){const a=P[i],b=P[(i+1)%n];if(!covered({x:(a.x+b.x)/2,y:(a.y+b.y)/2},k))segs.push([a,b]);}return segs;}));
 drawn.forEach((e,k)=>{
  const feats:{p:Pt;what:string}[]=[],line=!e.fill&&e.stroke?e.width/2:0;
  for(const q of e.polys){
   const P=q.points,n=P.length;if(!n)continue;
   if(!q.closed&&e.stroke)feats.push({p:P[0],what:'line end'},{p:P[n-1],what:'line end'});
   for(let i=q.closed?0:1;i<(q.closed?n:n-1);i++){
    const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n],ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y,m=Math.hypot(ux,uy)*Math.hypot(vx,vy);
    if(m>1e-12&&(ux*vx+uy*vy)/m<cos)feats.push({p:b,what:'corner'});
   }
  }
  const all=e.polys.flatMap(q=>q.points);
  if(all.length){
   let L=all[0],R=all[0],T=all[0],B=all[0];for(const p of all){if(p.x<L.x)L=p;if(p.x>R.x)R=p;if(p.y<T.y)T=p;if(p.y>B.y)B=p;}
   feats.push({p:L,what:'silhouette extreme'},{p:R,what:'silhouette extreme'},{p:T,what:'silhouette extreme'},{p:B,what:'silhouette extreme'});
  }
  for(const f of feats){
   /* a feature under a fill painted after it is not seen */
   if(covered(f.p,k))continue;
   for(let j=0;j<drawn.length;j++){
    if(j===k||!nearBox(f.p,boxes[j],CROWD.gap+line)||touching(k,j))continue;
    let d=Infinity;for(const [a,b] of visible[j])d=Math.min(d,segDist(f.p,a,b));
    d=Math.max(0,d-line);
    if(d>CROWD.touch&&d<CROWD.gap){
     const key=`${part(k)??k}|${part(j)??j}|${f.what}`;if(seen.has(key))continue;seen.add(key);
     out.push({part:part(k),other:part(j),at:f.p,d,what:f.what});
    }
   }
  }
 });
 return out;
}
/** G10 (e) on the 6 clean states, each crowded spot named by the two parts. */
/** `level`: 'part', as built and gated (two parts in contact anywhere in the world do not crowd each other: the
 *  integrator's call 1 of 23 Oct, morning, keeps it), or 'feature', reported beside it for the day-8 calibration (a
 *  feature is exempt only by touching the other outline itself on the screen; parts in contact elsewhere still count). */
export function crowding(art:IconArt,r:CompileReport,o:{level?:'part'|'feature'}={}):ShapeIssue[]{
 const out:ShapeIssue[]=[];
 for(const g of drawings(art))for(const c of crowdsOf(g.svg,r,o.level))for(const state of g.states)
  out.push({gate:'G10',state,...(c.part?{part:c.part}:{}),message:`(e) a ${c.what} of ${c.part} at ${at(c.at)} is ${c.d.toFixed(2)} from ${c.other}'s outline: it touches (within ${CROWD.touch}) or keeps ${CROWD.gap} clear`});
 return out;
}
