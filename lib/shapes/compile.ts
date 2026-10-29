import {createKit,type Anim,type Kit,type KitPalette,type Layout,type PaletteToken,type PathSeg,type Pt,type Shape} from './kit/isogen.ts';
import {AXIS_FRAME,AXIS_VEC,ISO_RX,STRONG,VIEW,add,archP,crossP,fitPath,leafP,loopBox,mul,polyP,primitives,rectP,sampleLoop,shiftLoop,stadiumP,tone,turnLoop,unit,
 type Capsule,type Frame,type Loop,type Primitives,type Solid,type ToneName,type TubeEnd,type UnionMemberGeom,type V2,type V3} from './kit/primitives.ts';
import {onFace,onOrIn} from './face.ts';
import {AXIS_FACE,COLLAR_W,PLANE_FACE,PROP_FRAME,RECESS_RIM,cylAxis,movingParts,parseShapeSpec,roleOf,type Axis,type Face,type KitShapeSpec,type Plane,type Profile,
 type PropFrame,type Role,type SpecPart} from './spec.ts';
import {KIT_SHAPES,shapeById} from './registry.ts';
import {ART_STATES,ShapeError,type ArtEntry,type CsId,type IconArt,type KitMajor,type ShapeSpec} from './types.ts';
/** The kit-shape compilers, one per kit major, dispatched on spec.kit (D5). Every major ever shipped stays here, so a
 *  stored spec always draws as it did; scripts/fixtures/shapes-golden.json pins the bytes of every registry id.
 *
 *  Major 1: spec → parts → primitives (lib/shapes/kit/primitives.ts) → kit shapes → the kit's own layout() (fit to
 *  `size` or 100, centred on the motion's extent, FRAME 122, at most one shrink pass) → emit, once per art state. An
 *  entry is `<g>` + emit + `</g>`: the same inner drawing an isometry-data.json entry holds after strip(), so
 *  artMarkup's speed regex and reduced-motion wrapper apply unchanged. Animated entries carry the kit's SMIL (dur 3.6s,
 *  ease .45 0 .25 1). Compiling is pure and deterministic (no Date, no Math.random), and no string from the spec ever
 *  reaches the output: the label is for nodeArt only.
 *
 *  Two kinds of shape depend on the layout scale, which is only known once the drawing exists: a fitted outline (a
 *  lathe's or a union's), whose tolerance is in layout units, and a tube, whose gauge is a width on screen. They are
 *  drawn first with probe geometry (the thinned dense polyline, the bare centreline), the scale is measured as
 *  layout's fit() measures it, and they are redrawn in place; the rest of the drawing is drawn once.
 *
 *  Cost (WS-C step 3; scripts/check-shapes.ts measures it cold, in fresh processes, and once the compiler has run): one
 *  kit per isolate; a registry spec is taken as it is (build-shapes parsed and gated it, check-shapes re-parses every
 *  one, and registry.ts freezes them), any other value is parsed first; union outlines are exact, so only lathes are
 *  fitted, and only their right half (mirrored); the drawing is emitted twice (clean and animated) against placeholder
 *  colours, and each state's palette is then filled in (emitStates). */

/** The curve tolerance after layout (WS-C step 1): fitted outlines stay within this of their dense polyline. */
export const CURVE_TOL=0.35;
/** Outlines are fitted 3% inside CURVE_TOL: the fit itself moves the drawing's extent, and so the scale, a little. */
const FIT_MARGIN=0.97;
const PLANE_AXES:Record<Plane,[V3,V3]>={uv:[[1,0,0],[0,1,0]],uw:[[1,0,0],[0,0,1]],vw:[[0,1,0],[0,0,1]]};
const PLANE_NORMAL:Record<Plane,V3>={uv:[0,0,1],uw:[0,1,0],vw:[1,0,0]};
/** A face's own axes for flat marks, chosen so a glyph reads the right way round (x to the right, y up). */
const FACE_FRAME:Record<Face,[V3,V3]>={top:[[1,0,0],[0,-1,0]],left:[[1,0,0],[0,0,1]],right:[[0,-1,0],[0,0,1]]};
const FACE_AXIS:Record<Face,Axis>={top:'w',left:'v',right:'u'};
/** Glyph stroke widths (G4's set). */
const GLYPH_W={check:3,minus:2.4,plus:2.4,arrow:2.4} as const;
const RING_W=2.2,BAND_W=1.6;
/** P12's collar when a spec leaves them out: its width along the axis, and how far it stands off the host (world). */
const COLLAR_LIFT=1.5;
/** P13: every bend is rounded with a 3D fillet of this many gauges (the tube's world diameter). */
const FILLET_GAUGES=2;
const UP:V3=[0,0,1];

export function profileLoop(p:Profile):Loop{
 const loop=((): Loop=>{switch(p.shape){
  case 'rect':return rectP(p.w,p.h);
  case 'stadium':return stadiumP(p.w,p.h);
  case 'arch':return archP(p.w,p.h);
  case 'cross':return crossP(p.w,p.t);
  case 'leaf':return leafP(p.w,p.h);
  case 'poly':return polyP(p.pts as V2[]);
 }})();
 return p.turn?turnLoop(loop,p.turn):loop;
}
/** The kit palette token a spec tone draws with. `mark` on a mark is the palette's detail token, which turns white on
 *  the light active face and near-black on the dark one, as the house's marks need; on anything else it is the
 *  family's strong colour in every state. */
export const tokenOf=(t:ToneName,role:Role):PaletteToken=>t==='mark'?(role==='mark'?'detail':'mark'):t;
const baseOf=(p:SpecPart):ToneName|undefined=>{const t='tone' in p?p.tone:undefined;return t===undefined||t==='auto'?undefined:t;};

/** What the compiler decided for one part: its role, its world extent, and the palette token on each of its faces
 *  (`body` for a one-silhouette part, `stroke` for a line or ring), for gates G2, G3 and G7. */
export type PartPlan={index:number;name:string;kind:SpecPart['p'];role:Role;box:[V3,V3];faces:Partial<Record<Face|'side'|'cap'|'body'|'stroke'|'prop',PaletteToken>>;
 /** the token of the part's up-facing surface: a box's top, an upright cylinder's end or a lying one's wall, a flat
  *  plate's cap or an upright one's upper edge, a lathe's cap (or its body when it ends in a point), a silhouette's body */
 top?:PaletteToken;
 /** a mark's host, and the host's top-face token, which G7 reads the mark against */
 host?:{index:number;token:PaletteToken};band?:boolean;
 /** the solid the part draws, for the geometry gates (G9 reads it; a glyph has none), and for a part drawn from pieces
  *  in a fixed paint order (a figure), each piece's solid in that order */
 solid?:Solid;pieces?:{name:string;solid:Solid}[];
 /** a figure's prop (its one mark, G1): its main token and the token of the piece it rests on (G7 reads every token
  *  it is drawn in against that), the piece, its solid, its own items in paint order and the pieces drawn again over
  *  it (G9), the pieces it covers (G10 (c) exempts them), and, for a mark drawn on its piece's surface, points on it
  *  (G10 (a)) */
 prop?:{token:PaletteToken;host:PaletteToken;tones:PaletteToken[];on:string;solid:Solid;items:{name:string;solid:Solid}[];over:string[];covers:string[];decal?:V3[]};
 /** a tube's run for the seating gate (G10 (d), (f)-(h)): its centreline in world units (P13's bends rounded), its
  *  radius (the band's half-width on screen, in world units), its gauge, and which ends are drawn flat */
 tube?:{line:V3[];r:number;gauge:number;flat:[boolean,boolean];
  /** a kit-2 tube's bends (P13): each one's point, the radius it is rounded at and the radius P13 asks for (both world
   *  units), which G10 (g) holds it to */
  bends?:{at:V3;r:number;want:number}[]};
 /** a tube's back chunks (P13's `behind`): each solid, and the part it is painted just before */
 chunks?:{solid:Solid;before:number}[];
 /** a recess (P14): the face it is cut into, that face's token (its floor's), and each wall's token (G7 reads them) */
 recess?:{face:Face;floor:PaletteToken;walls:PaletteToken[]}};
/** A fitted or union outline before layout: its part, its dense outline (a union's is made when read) and the curve
 *  drawn for it. */
export type FittedOutline={part:number;dense:Pt[];path:PathSeg[]};
/** `owners`: the part that draws each element of the clean art, in paint order (the screen gates name parts by it).
 *  `staticFit`: the still's larger extent after layout, a figure's prop left out (D5: people share one scale, so a
 *  figure is fitted without its prop, the integrator's call 4 of 23 Oct); `propFit`, when a prop is drawn, the same
 *  with it, and `propBox` the box the props' shapes take after layout (layout units, strokes left out: G6 (d) reads
 *  their shorter side). */
export type CompileReport={art:IconArt;plans:PartPlan[];scale:number;target:number;passes:number;staticFit:number;span:number;tol:number;fitted:FittedOutline[];
 owners:number[];propFit?:number;propBox?:[number,number,number,number]};

type Face3={centre:V3;e1:V3;e2:V3;dims:[number,number];axis:Axis};
/** A shape whose geometry waits for the layout scale (see the header): drawn with probe geometry, then redrawn in place. */
type Deferred={shape:Shape;kind:'fit'|'tube';part:number;segs:(scale:number)=>PathSeg[];dense?:Pt[];path?:PathSeg[]};
type Ctx={s:KitShapeSpec;kit:Kit;pr:Primitives;ids:Map<string,number>;plans:PartPlan[];deferred:Deferred[];outlines:FittedOutline[];
 /** shapes a later part paints just before an earlier one (P13's back chunks), by that part's index; and what waits
  *  until every part is drawn (a P13 tube's ends look for the face they sit on) */
 before:Map<number,Shape[]>;finish:(()=>void)[];partOf:Map<Shape,number>;
 /** each kit-2 tube's run for a layout scale, made once per scale */
 runs:Map<number,(scale:number)=>Run2>;
 /** each profiled part's loop and its extent, made once per compile */
 loops:Map<number,{loop:Loop;box:[number,number,number,number]}>;
 /** the shapes the figures' props draw, which the layout's fit leaves out; and the frame a planted control puts every
  *  prop on */
 props:Set<Shape>;propFrame?:PropFrame};
type Drawing={shapes:Shape[];plans:PartPlan[];grow?:Pt;deferred:Deferred[];outlines:FittedOutline[];
 /** the part each drawn shape belongs to */
 partOf:Map<Shape,number>;runs:Map<number,(scale:number)=>Run2>;
 /** the shapes the figures' props draw (Ctx.props) */
 props:Set<Shape>};
type Tones={role:Role;base?:ToneName;strong?:ToneName;tk:(t:ToneName)=>PaletteToken;own:(n:V3)=>PaletteToken;side:(n:V3)=>PaletteToken};

/** A tone colours the part's own face (a box's top, a cylinder's end, a plate's or an extrusion's cap); its other
 *  faces are shaded by P1, unless the tone is a strong one, which colours the whole part. */
function tonesOf(p:SpecPart):Tones{
 const role=roleOf(p),base=baseOf(p),strong=base&&STRONG.has(base)?base:undefined,tk=(t:ToneName)=>tokenOf(t,role);
 return {role,base,strong,tk,own:n=>tk(base??tone(n)),side:n=>tk(tone(n,strong))};
}
function profiled(c:Ctx,i:number,prof:Profile){
 let hit=c.loops.get(i);
 if(!hit){const loop=profileLoop(prof);hit={loop,box:loopBox(loop)};c.loops.set(i,hit);}
 return hit;
}
const hostOf=(c:Ctx,p:SpecPart)=>p.on===undefined?undefined:c.ids.get(p.on);
/** The face a glyph is drawn on, or a recess cut into: its centre, axes, size and the world axis it faces. */
function faceOf(c:Ctx,g:SpecPart):Face3|undefined{
 if(g.p!=='glyph'&&g.p!=='recess')return undefined;
 const h=hostOf(c,g);if(h===undefined)return undefined;
 const host=c.s.parts[h],[e1,e2]=FACE_FRAME[g.face],axis=FACE_AXIS[g.face];
 if(host.p==='box'){
  const [u,v,w]=host.at,[du,dv,dw]=host.size;
  const centre:Record<Face,V3>={top:[u+du/2,v+dv/2,w+dw],left:[u+du/2,v+dv,w+dw/2],right:[u+du,v+dv/2,w+dw/2]};
  const dims:Record<Face,[number,number]>={top:[du,dv],left:[du,dw],right:[dv,dw]};
  return {centre:centre[g.face],e1,e2,dims:dims[g.face],axis};
 }
 if(host.p==='plate'||host.p==='extrude'){
  const b=profiled(c,h,host.profile).box,[a1,a2]=PLANE_AXES[host.plane],n=PLANE_NORMAL[host.plane],d=host.p==='plate'?host.t:host.depth;
  return {centre:add(add(add(host.at as V3,mul(a1,(b[0]+b[2])/2)),mul(a2,(b[1]+b[3])/2)),mul(n,d)),e1,e2,dims:[b[2]-b[0],b[3]-b[1]],axis};
 }
 if(host.p==='cyl'){const k=['u','v','w'].indexOf(axis),near=host.from[k]>host.to[k]?host.from:host.to;return {centre:[...near] as V3,e1,e2,dims:[host.r*1.4,host.r*1.4],axis};}
 return undefined;
}
const glyphSize=(g:Extract<SpecPart,{p:'glyph'}>,f:Face3)=>g.size??Math.round(Math.min(f.dims[0],f.dims[1])*0.6*2)/2;
function worldBox(c:Ctx,p:SpecPart,i:number):[V3,V3]{
 const lo:V3=[Infinity,Infinity,Infinity],hi:V3=[-Infinity,-Infinity,-Infinity];
 const take=(q:readonly number[])=>{for(let k=0;k<3;k++){if(q[k]<lo[k])lo[k]=q[k];if(q[k]>hi[k])hi[k]=q[k];}};
 const onPlane=(o:readonly number[],pl:Plane,b:[number,number,number,number],d:number)=>{
  const [e1,e2]=PLANE_AXES[pl],n=PLANE_NORMAL[pl];
  for(const x of [b[0],b[2]])for(const y of [b[1],b[3]])for(const z of [0,d])take(add(add(add(o as V3,mul(e1,x)),mul(e2,y)),mul(n,z)));
 };
 const member=(m:UnionMemberGeom|SpecPart)=>{
  switch(m.p){
   case 'box':take(m.at);take(add(m.at as V3,m.size as V3));break;
   case 'cyl':{const a=cylAxis(m.from,m.to)??'w';for(const end of [m.from,m.to])for(const s of [-1,1])for(const t of [-1,1]){const q=[...end] as V3;let k=0;for(const ax of ['u','v','w'] as const)if(ax!==a){q['uvw'.indexOf(ax)]+=(k++?t:s)*m.r;}take(q);}break;}
   case 'convex':take(add(m.at as V3,mul(m.radii as V3,-1)));take(add(m.at as V3,m.radii as V3));break;
  }
 };
 switch(p.p){
  case 'box':case 'cyl':case 'convex':member(p);break;
  case 'extrude':onPlane(p.at,p.plane,profiled(c,i,p.profile).box,p.depth);break;
  case 'plate':onPlane(p.at,p.plane,profiled(c,i,p.profile).box,p.t);break;
  case 'lathe':{const r=Math.max(...p.profile.map(q=>q[0]));for(const [,h] of [p.profile[0],p.profile[p.profile.length-1]])for(const s of [-1,1])for(const t of [-1,1])take([p.at[0]+s*r,p.at[1]+t*r,p.at[2]+h]);break;}
  case 'union':for(const m of p.of)member(m as UnionMemberGeom);break;
  case 'tube':for(const q of p.path)take(q);break;
  case 'ring':{const [e1,e2]={w:PLANE_AXES.uv,v:PLANE_AXES.uw,u:PLANE_AXES.vw}[p.axis];for(const s of [-1,1])for(const t of [-1,1])take(add(add(p.at as V3,mul(e1,s*p.r)),mul(e2,t*p.r)));break;}
  case 'glyph':{const f=faceOf(c,p);if(f){const s=glyphSize(p,f);for(const a of [-1,1])for(const b of [-1,1])take(add(add(f.centre,mul(f.e1,a*s/2)),mul(f.e2,b*s/2)));}break;}
  /* a figure's box comes from its pose table, when it is drawn */
  case 'figure':take([0,0,0]);break;
  /* a recess: its opening on its face, and its floor, depth inside */
  case 'recess':{const f=faceOf(c,p);if(!f){take([0,0,0]);break;}const b=loopBox(recessOpening(p)),n=AXIS_VEC[f.axis];
   for(const x of [b[0],b[2]])for(const y of [b[1],b[3]])for(const z of [0,-p.depth])take(add(add(add(f.centre,mul(f.e1,x)),mul(f.e2,y)),mul(n,z)));break;}
 }
 return [lo,hi];
}

/* ---------- one drawer per part kind (only the kinds a spec uses are ever run) ---------- */
function drawBox(c:Ctx,p:Extract<SpecPart,{p:'box'}>,plan:PartPlan,T:Tones):Shape[]{
 const top=T.own(UP),left=T.side([0,1,0]),right=T.side([1,0,0]);
 plan.faces={top,left,right};plan.top=top;plan.solid={k:'box',lo:[...p.at] as V3,hi:add(p.at as V3,p.size as V3)};
 return c.kit.box(p.at[0],p.at[1],p.at[2],p.size[0],p.size[1],p.size[2],{top,left,right});
}
function drawCyl(c:Ctx,p:Extract<SpecPart,{p:'cyl'}>,plan:PartPlan,T:Tones):Shape[]{
 const a=cylAxis(p.from,p.to);if(!a)throw new ShapeError('A cylinder runs along u, v or w.',[{gate:'G2',part:plan.name,message:'a cylinder runs along u, v or w'}]);
 const av=AXIS_VEC[a],wall=T.side(unit(add(VIEW,mul(av,-1)))),cap=T.own(av);
 plan.faces={side:wall,cap,[AXIS_FACE[a]]:cap};plan.top=a==='w'?cap:wall;plan.solid={k:'cyl',from:[...p.from] as V3,to:[...p.to] as V3,r:p.r};
 /* P12: kit-2 collars on this cylinder split it into far body, collar and near body, painted far to near */
 const collars=c.s.kit===2&&p.id!==undefined?c.s.parts.flatMap((q,j)=>j>plan.index&&q.p==='ring'&&q.band==='collar'&&q.on===p.id?[q]:[]):[];
 if(!collars.length)return c.pr.cylAxis(p.from as V3,p.to as V3,p.r,wall as ToneName,cap as ToneName);
 const k='uvw'.indexOf(a),lo=Math.min(p.from[k],p.to[k]),hi=Math.max(p.from[k],p.to[k]),at=(x:number):V3=>{const q=[...p.from] as V3;q[k]=x;return q;};
 const out:Shape[]=[];let from=lo;
 for(const q of collars.slice().sort((x,y)=>x.at[k]-y.at[k])){
  const w=q.w??COLLAR_W,lift=q.lift??COLLAR_LIFT,Q=tonesOf(q),qwall=(Q.base?Q.side(unit(add(VIEW,mul(av,-1)))):wall),qcap=(Q.base?Q.own(av):cap);
  if(q.at[k]-w/2>from)out.push(...c.pr.cylAxis(at(from),at(q.at[k]-w/2),p.r,wall as ToneName,cap as ToneName));
  out.push(...c.pr.cylAxis(at(q.at[k]-w/2),at(q.at[k]+w/2),p.r+lift,qwall as ToneName,qcap as ToneName));
  from=q.at[k]+w/2;
 }
 if(hi>from)out.push(...c.pr.cylAxis(at(from),at(hi),p.r,wall as ToneName,cap as ToneName));
 return out;
}
function drawSlab(c:Ctx,p:Extract<SpecPart,{p:'extrude'|'plate'}>,plan:PartPlan,T:Tones):Shape[]{
 const [e1,e2]=PLANE_AXES[p.plane],n=PLANE_NORMAL[p.plane],f:Frame={o:p.at as V3,e1,e2},cap=T.own(n),loop=profiled(c,plan.index,p.profile).loop;
 plan.faces={cap,[PLANE_FACE[p.plane]]:cap};plan.top=p.plane==='uv'?cap:T.side(UP);
 plan.solid={k:'prism',o:[...p.at] as V3,e1,e2,n,depth:p.p==='plate'?p.t:p.depth,loop};
 const tones={cap:cap as ToneName,side:(nn:V3)=>T.side(nn) as ToneName};
 return p.p==='plate'?c.pr.plate3(loop,f,p.t,tones):c.pr.extrude(loop,f,mul(n,p.depth),tones);
}
/** A lathe: its outline is fitted in layout units, so it is drawn as its thinned dense polyline until the layout
 *  scale is known. */
function drawLathe(c:Ctx,p:Extract<SpecPart,{p:'lathe'}>,plan:PartPlan,T:Tones):Shape[]{
 const body=T.tk(T.strong??'mid'),cap=T.own(UP),capped=p.profile[p.profile.length-1][0]>0;
 plan.faces={body,...(capped?{cap,top:cap}:{})};plan.top=capped?cap:body;
 plan.solid={k:'lathe',at:[...p.at] as V3,rings:c.pr.latheProfile(p.profile as [number,number][])};
 const dense=c.pr.latheDense(p.at as V3,p.profile as [number,number][]),out=c.pr.lathe(p.at as V3,p.profile as [number,number][],body,cap,0,dense);
 c.deferred.push({shape:out[0],kind:'fit',part:plan.index,dense:dense.loop,segs:sc=>sc>0?c.pr.latheSegs(dense,CURVE_TOL*FIT_MARGIN/sc):fitPath(dense.loop,true,0)});
 return out;
}
/** P11, kit 2's lathe: one band per smooth run, each fitted in layout units once the scale is known, as P4's outline
 *  is; the cap, when the top has a radius. */
function drawLathe2(c:Ctx,p:Extract<SpecPart,{p:'lathe'}>,plan:PartPlan,T:Tones):Shape[]{
 const cap=T.own(UP),out=c.pr.lathe2(p.at as V3,p.profile as [number,number][],p.corners??[],{side:n=>T.side(n),cap});
 const tones=[...new Set(out.bands.map(b=>b.shape.fill as PaletteToken))];
 plan.faces={body:tones[0],...(tones[1]?{side:tones[1]}:{}),...(out.cap?{cap,top:cap}:{})};plan.top=out.cap?cap:out.bands[out.bands.length-1].shape.fill as PaletteToken;
 plan.solid={k:'lathe',at:[...p.at] as V3,rings:out.rings};
 for(const b of out.bands)c.deferred.push({shape:b.shape,kind:'fit',part:plan.index,dense:b.dense.loop,segs:sc=>sc>0?c.pr.latheSegs(b.dense,CURVE_TOL*FIT_MARGIN/sc):fitPath(b.dense.loop,true,0)});
 return [...out.bands.map(b=>b.shape),...(out.cap?[out.cap]:[])];
}
/** P10, the figure: its pose table's pieces in their fixed order, then its prop at its frame (PROP_FRAME; a compile
 *  option plants it on another frame, for check-shapes' control). Its torso and a lathe prop are fitted once the layout
 *  scale is known, as P11's bands are. Its solid holds its prop, so the gates between parts read the prop with it. */
function drawFigure(c:Ctx,p:Extract<SpecPart,{p:'figure'}>,plan:PartPlan,T:Tones):Shape[]{
 const at=p.at??[0,0],frame=p.prop===undefined?undefined:c.propFrame??PROP_FRAME[p.prop];
 const f=c.pr.figure({pose:p.pose,u:at[0],v:at[1],face:p.face??'right',prop:p.prop,frame,side:n=>T.side(n)});
 const tones=[...new Set(f.pieces.map(x=>x.tone as PaletteToken))],head=f.pieces.find(x=>x.name==='head')!.tone as PaletteToken;
 plan.faces={body:tones[0],...(tones[1]?{side:tones[1]}:{}),...(f.prop?{prop:f.prop.tone as PaletteToken}:{})};plan.top=head;plan.box=f.box;
 plan.pieces=f.pieces.map(({name,solid})=>({name,solid}));plan.solid={k:'group',of:[...f.pieces.map(x=>x.solid),...(f.prop?[f.prop.solid]:[])]};
 if(f.prop){
  const q=f.prop;
  plan.prop={token:q.tone as PaletteToken,host:f.pieces.find(x=>x.name===q.on)!.tone as PaletteToken,tones:q.tones as PaletteToken[],on:q.on,solid:q.solid,
   items:q.items,over:q.over,covers:q.covers,...(q.decal?{decal:q.decal}:{})};
  for(const x of f.propShapes)c.props.add(x);
 }
 for(const b of f.fits)c.deferred.push({shape:b.shape,kind:'fit',part:plan.index,dense:b.dense.loop,segs:sc=>sc>0?c.pr.latheSegs(b.dense,CURVE_TOL*FIT_MARGIN/sc):fitPath(b.dense.loop,true,0)});
 return f.shapes;
}
function memberSolid(m:UnionMemberGeom|Extract<SpecPart,{p:'box'|'cyl'|'convex'}>):Solid{
 return m.p==='box'?{k:'box',lo:[...m.at] as V3,hi:add(m.at as V3,m.size as V3)}:m.p==='cyl'?{k:'cyl',from:[...m.from] as V3,to:[...m.to] as V3,r:m.r}:{k:'ell',at:[...m.at] as V3,radii:[...m.radii] as V3};
}
/** The solids whose thickness is a width on screen, once the layout scale is known: a tube's run and a ring's circle
 *  (32 chords) as capsules whose screen width is the band's or the stroke's. */
function screenSolids(s:KitShapeSpec,plans:PartPlan[],scale:number,runs:Map<number,(scale:number)=>Run2>){
 const radius=(w:number)=>w/(2*scale*ISO_RX);
 for(const plan of plans){
  const p=s.parts[plan.index];
  if(p.p==='tube'&&s.kit===2){
   /* P13: the run as drawn, as rods (flat where the end is), split into the chunks it is painted in */
   const run=runs.get(plan.index)!(scale),line=run.line,rods=(k0:number,k1:number):Solid=>({k:'group',of:line.slice(k0,k1).map((a,k)=>({k:'rod' as const,a,b:line[k0+k+1],r:run.r,
    round:[!(k0+k===0&&run.ends[0].kind==='flat'),!(k0+k+1===line.length-1&&run.ends[1].kind==='flat')] as [boolean,boolean]}))});
   plan.solid=rods(0,line.length-1);
   plan.tube={line,r:run.r,gauge:p.gauge,flat:[run.ends[0].kind==='flat',run.ends[1].kind==='flat'],bends:run.bends};
   /* the chunks it is painted in, whenever one is painted away from its own place (a tube wholly behind its part is
      one chunk, painted before that part) */
   if(run.chunks.some(q=>q.before!==undefined))plan.chunks=run.chunks.map(q=>({solid:rods(q.k0,q.k1),before:q.before??plan.index}));
  }
  else if(p.p==='tube'){const r=radius(p.gauge),caps:Capsule[]=[];for(let k=1;k<p.path.length;k++)caps.push({a:[...p.path[k-1]] as V3,b:[...p.path[k]] as V3,r});plan.solid={k:'caps',caps};
   plan.tube={line:p.path.map(q=>[...q] as V3),r,gauge:p.gauge,flat:[false,false]};}
  else if(p.p==='ring'&&p.band==='collar')continue;
  else if(p.p==='ring'){
   const r=radius(plan.band?BAND_W:RING_W),[e1,e2]=AXIS_FRAME[p.axis],pt=(k:number):V3=>{const a=2*Math.PI*k/32;return add(add(p.at as V3,mul(e1,p.r*Math.cos(a))),mul(e2,p.r*Math.sin(a)));};
   plan.solid={k:'caps',caps:Array.from({length:32},(_,k)=>({a:pt(k),b:pt(k+1),r}))};
  }
 }
}
/** A union: its outline is exact (lines and Bézier arcs), so it is drawn once. */
function drawUnion(c:Ctx,p:Extract<SpecPart,{p:'union'}>,plan:PartPlan,T:Tones):Shape[]{
 const body=T.own(VIEW);plan.faces={body};plan.top=body;plan.solid={k:'group',of:p.of.map(memberSolid)};
 const members=p.of.map(m=>({...m})) as UnionMemberGeom[],outline=c.pr.unionDense(members);
 c.outlines.push({part:plan.index,path:outline.segs,get dense(){return outline.dense;}});
 return [c.pr.union(members,body,outline)];
}
function drawConvex(c:Ctx,p:Extract<SpecPart,{p:'convex'}>,plan:PartPlan,T:Tones):Shape[]{
 const body=T.own(VIEW);plan.faces={body};plan.top=body;plan.solid=memberSolid(p);
 return [c.pr.convex(p.at as V3,p.radii as V3,body)];
}
/** A tube: its band is `gauge` wide on screen, so it is drawn as its centreline until the layout scale is known. */
function drawTube(c:Ctx,p:Extract<SpecPart,{p:'tube'}>,plan:PartPlan,T:Tones):Shape[]{
 const body=T.tk(T.base??'mid');plan.faces={body,stroke:'stroke'};plan.top=body;
 const path=p.path as V3[],shape=c.pr.tube(path,0,body);
 c.deferred.push({shape,kind:'tube',part:plan.index,segs:sc=>c.pr.tubeSegs(path,sc>0?p.gauge/sc:0)});
 return [shape];
}
function drawRing(c:Ctx,p:Extract<SpecPart,{p:'ring'}>,plan:PartPlan,T:Tones):Shape[]{
 const stroke=T.tk(T.base??'mark'),h=hostOf(c,p),host=h===undefined?undefined:c.s.parts[h];
 const band=host?.p==='cyl'&&cylAxis(host.from,host.to)===p.axis;
 plan.faces={stroke};plan.top=stroke;plan.band=band;
 if(c.s.kit===2&&host?.p==='cyl'&&p.band==='collar'){
  /* P12: the collar is drawn by its host (drawCyl), in the host's place */
  const k='uvw'.indexOf(p.axis),w=p.w??COLLAR_W,lift=p.lift??COLLAR_LIFT,av=AXIS_VEC[p.axis],from=[...p.at] as V3,to=[...p.at] as V3;from[k]-=w/2;to[k]+=w/2;
  const H=tonesOf(host),side=(T.base?T:H).side(unit(add(VIEW,mul(av,-1)))),cap=(T.base?T:H).own(av);
  plan.faces={side,cap,[AXIS_FACE[p.axis]]:cap};plan.top=p.axis==='w'?cap:side;plan.solid={k:'cyl',from,to,r:host.r+lift};
  return [];
 }
 if(c.s.kit===2&&host?.p==='cyl'&&p.band==='flush'){
  /* P12: a flush band on the host's surface, its ends trimmed inside the silhouette once the scale is known */
  const shape=c.kit.path(c.pr.bandArc(p.at as V3,p.axis,host.r,0),'none',stroke,BAND_W);
  c.deferred.push({shape,kind:'tube',part:plan.index,segs:sc=>c.pr.bandArc(p.at as V3,p.axis,host.r,sc>0?BAND_W/sc:0)});
  return [shape];
 }
 return [band?c.pr.visibleArc(p.at as V3,p.axis,p.r,stroke,BAND_W):c.pr.ringAxis(p.at as V3,p.axis,p.r,stroke,RING_W)];
}
/** A kit-2 tube's run at one layout scale: its centreline with the bends rounded, its world radius, how each end is
 *  closed, and its chunks (index ranges of the line; a back chunk names the part it is painted before). */
type Run2={line:V3[];r:number;ends:[TubeEnd,TubeEnd];chunks:{k0:number;k1:number;before?:number}[];bends:{at:V3;r:number;want:number}[]};
/** P13. The band is drawn when the scale is known (its width is on the screen, its fillets two gauges in the world).
 *  An end on a u, v or w face of another part (onFace), whose leg runs square to that face, is flat: that plane's iso
 *  ellipse, drawn whole on top when it faces the eye. An end on or in another solid but on no such face (onOrIn: a
 *  round host's side, where call 5 of 21 Oct seats the rim at sqrt(R² − a²) with the disc inside) is flat too, the
 *  disc square to its leg, never drawn whole; the band closes on the disc's outer half, the seam. Any other end (in
 *  mid-air, or on a prism's side wall) is round. With `behind`, the run is cut where it
 *  crosses the depth of that part's centre (the plane square to the view through it), and the chunks behind it are
 *  painted just before it; the author declares it, and the compiler never decides an order. */
function drawTube2(c:Ctx,p:Extract<SpecPart,{p:'tube'}>,plan:PartPlan,T:Tones):Shape[]{
 const body=T.tk(T.base??'mid'),path=p.path as V3[],n=path.length;plan.faces={body,stroke:'stroke'};plan.top=body;
 const legAxis=(a:V3,b:V3)=>{const d=[0,1,2].filter(i=>a[i]!==b[i]);return d.length===1?(['u','v','w'] as const)[d[0]]:null;};
 const X=p.behind===undefined?undefined:c.ids.get(p.behind)!,depth=(q:V3)=>q[0]+q[1]+q[2];
 const mid=X===undefined?0:(()=>{const b=c.plans[X].box;return depth([(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2,(b[0][2]+b[1][2])/2]);})();
 /* which side of that depth each point is on (true: behind it). A point on the depth itself (within 1e-6) takes the side
    of the point before it, or, at the start, of the first point after it that has one (the front if none has), so a
    run that starts or ends on it is never cut there into a chunk of no length */
 const sideOf=(pts:readonly V3[])=>{const s=pts.map(q=>{const d=depth(q)-mid;return Math.abs(d)<1e-6?undefined:d<0;});let last=s.find(x=>x!==undefined)??false;return s.map(x=>x===undefined?last:(last=x));};
 /* the chunks as written: a new one wherever the path crosses the depth of the part it goes behind */
 const classes:boolean[]=[];if(X!==undefined){const s=sideOf(path);s.forEach((b,k)=>{if(!k||b!==s[k-1])classes.push(b);});}
 if(!classes.length)classes.push(false);
 const ends:[TubeEnd,TubeEnd]=[{kind:'round'},{kind:'round'}];
 /* a chunk cut at both ends (in the middle of the run) is filled alone and its sides stroked apart, so no cut is
    stroked (P13: the band runs on across a cut with no seam) */
 const middle=(i:number)=>i>0&&i<classes.length-1;
 const shapes=classes.map((_,i)=>middle(i)?c.kit.path(c.pr.tubeSegs(path,0),body,null):c.pr.tube(path,0,body));
 const sides=classes.map((_,i)=>middle(i)?c.kit.path(c.pr.tubeSegs(path,0),'none','stroke',1.7):undefined);
 const caps=[0,1].map(()=>Object.assign(c.pr.tube(path,0,'none'),{hidden:true}));
 /* the ends' faces, once every part is drawn */
 c.finish.push(()=>{
  for(const e of [0,1] as const){
   const q=path[e?n-1:0],o=path[e?n-2:1],ax=legAxis(o,q),out=add(q,mul(o,-1));
   if(ax)for(const other of c.plans){if(other.index===plan.index||!other.solid)continue;const f=onFace(q,other);if(f&&AXIS_FACE[ax]===f){ends[e]={kind:'flat',axis:ax,r:0};break;}}
   /* a flat end that faces the eye shows its whole disc, in its own tone */
   if(ends[e].kind==='flat'){if(out[0]+out[1]+out[2]>0){caps[e].hidden=false;caps[e].fill=T.own(unit(out));}continue;}
   /* an end on no face the eye sees, but on or in another solid (a round host's side, where the rim lands at
      sqrt(R² − a²) with the disc inside: call 5 of 21 Oct), is flat too, its leg along any direction that does not
      point at the eye; its disc is inside the host, so it is never drawn whole, and the band closes on the disc's
      outer half (the seam), where a round cap would be painted over the host */
   const d=unit(out);
   if(Math.abs(d[0]+d[1]+d[2])<0.999*Math.sqrt(3)&&c.plans.some(other=>other.index!==plan.index&&onOrIn(q,other)))ends[e]={kind:'flat',axis:ax??d,r:0};
  }
 });
 const memo=new Map<number,Run2>();
 const runAt=(sc:number):Run2=>{
  let hit=memo.get(sc);if(hit)return hit;
  const r=sc>0?p.gauge/(2*sc*ISO_RX):0,line=sc>0?c.pr.tube2Line(path,FILLET_GAUGES*2*r):path.map(q=>[...q] as V3);
  /* cut where the run crosses the depth of the part it goes behind (at the crossing itself): between two points on
     either side, at a point put in there; or at a point on the depth between them, with nothing put in */
  const chunks:Run2['chunks']=[];let k0=0;
  if(X!==undefined){const s=sideOf(line);for(let k=1;k<line.length;k++){
   if(s[k]===s[k-1])continue;
   const a=depth(line[k-1])-mid,b=depth(line[k])-mid;
   if(Math.abs(a)<1e-6){chunks.push({k0,k1:k-1});k0=k-1;continue;}
   const t=a/(a-b),q=add(line[k-1],mul(add(line[k],mul(line[k-1],-1)),t));line.splice(k,0,q);s.splice(k,0,s[k]);chunks.push({k0,k1:k});k0=k;k++;
  }}
  chunks.push({k0,k1:line.length-1});
  if(chunks.length!==classes.length)throw new ShapeError(`The tube ${plan.name} crosses ${p.behind}'s middle ${chunks.length-1} times once its bends are rounded, but ${classes.length-1} times as written; move a bend off it.`,
   [{gate:'G0',part:plan.name,message:`the tube's chunks behind ${p.behind} change when its bends are rounded`}]);
  chunks.forEach((q,i)=>{if(classes[i])q.before=X;});
  const want=FILLET_GAUGES*2*r,bends=sc>0?c.pr.tube2Fillets(path,want).map(b=>({...b,want})):[];
  hit={line,r,ends:[ends[0].kind==='flat'?{...ends[0],r}:ends[0],ends[1].kind==='flat'?{...ends[1],r}:ends[1]],chunks,bends};memo.set(sc,hit);return hit;
 };
 c.runs.set(plan.index,runAt);
 shapes.forEach((shape,i)=>c.deferred.push({shape,kind:'tube',part:plan.index,segs:sc=>{
  if(!(sc>0))return c.pr.tubeSegs(path,0);
  const run=runAt(sc),q=run.chunks[i],cut:TubeEnd={kind:'cut'};
  return c.pr.tube2Segs(run.line,q.k0,q.k1,p.gauge/sc,[q.k0===0?run.ends[0]:cut,q.k1===run.line.length-1?run.ends[1]:cut],CURVE_TOL*FIT_MARGIN/sc);
 }}));
 sides.forEach((shape,i)=>{if(shape)c.deferred.push({shape,kind:'tube',part:plan.index,segs:sc=>{
  if(!(sc>0))return c.pr.tubeSegs(path,0);
  const q=runAt(sc).chunks[i];return c.pr.tube2Sides(runAt(sc).line,q.k0,q.k1,p.gauge/sc,CURVE_TOL*FIT_MARGIN/sc);
 }});});
 caps.forEach((shape,e)=>c.deferred.push({shape,kind:'tube',part:plan.index,segs:sc=>{
  const run=runAt(sc),end=run.ends[e];if(!(sc>0)||end.kind!=='flat')return c.pr.tubeSegs(path,0);
  return c.pr.tube2Cap(run.line[e?run.line.length-1:0],end.axis,run.r);
 }}));
 /* paint order: each chunk with the cap of its end; a back chunk just before the part it goes behind */
 const own:Shape[]=[];
 classes.forEach((back,i)=>{const list=[shapes[i],...(sides[i]?[sides[i]!]:[]),...(i===0?[caps[0]]:[]),...(i===classes.length-1?[caps[1]]:[])];
  if(back){const b=c.before.get(X!)??[];b.push(...list);c.before.set(X!,b);for(const x of list)c.partOf.set(x,plan.index);}else own.push(...list);});
 return own;
}
function drawGlyph(c:Ctx,p:Extract<SpecPart,{p:'glyph'}>,plan:PartPlan,T:Tones):Shape[]{
 const f=faceOf(c,p);if(!f)throw new ShapeError('A glyph sits on a face of its host.',[{gate:'G0',part:plan.name,message:'a glyph sits on a face of its host'}]);
 const {kit,pr}=c,t=T.tk(T.base??'mark'),size=glyphSize(p,f),fr:Frame={o:f.centre,e1:f.e1,e2:f.e2},h2=size/2;
 const filled=p.glyph==='cross'||p.glyph==='bar'||p.glyph==='dot';
 plan.faces=filled?{body:t}:{stroke:t};plan.top=t;
 if(p.glyph==='cross')return [pr.onPlane(crossP(size,size/3),fr,t)];
 if(p.glyph==='bar')return [pr.onPlane(rectP(size,size/4),fr,t)];
 if(p.glyph==='dot')return [pr.discAxis(f.centre,f.axis,h2,t)];
 const pts:Record<'check'|'minus'|'plus'|'arrow',V2[][]>={check:[[[-h2,0],[-size/6,-size/3],[h2,size/3]]],minus:[[[-h2,0],[h2,0]]],
  plus:[[[-h2,0],[h2,0]],[[0,-h2],[0,h2]]],arrow:[[[-h2,0],[h2,0]],[[h2-size/3,size/4],[h2,0],[h2-size/3,-size/4]]]};
 const subs=pts[p.glyph].map(line=>pr.lineOn(line,fr));
 return [subs.length===1?kit.line(subs[0],t,GLYPH_W[p.glyph]):kit.path(subs.flatMap(l=>l.map((q,k)=>[k?'L':'M',q] as ['M'|'L',Pt])),'none',t,GLYPH_W[p.glyph])];
}
/** A recess's opening in its face's own axes, from the face's centre. */
const recessOpening=(p:Extract<SpecPart,{p:'recess'}>)=>shiftLoop(profileLoop({shape:p.shape,w:p.size[0],h:p.size[1]} as Profile),p.at as V2);
/** P14, a recess (D32): a cut `depth` into a face of its host (a box's three; a plate's, an extrusion's or a cylinder's
 *  face toward the eye), its opening `shape` (rect, stadium or arch, `size` across) at `at` in the face's own axes (as
 *  a glyph's) from the face's centre. Its floor takes the face's token, and each wall the host's P1 tone for the way it
 *  faces into the hole. It is a mark (G1) drawn on its face, as a glyph is, so it has no solid for G9 and G10; G0 keeps
 *  it straight after its host and no deeper than the host, and here, with the face's shape in hand, keeps a rim of
 *  RECESS_RIM round its opening inside the face. */
function drawRecess(c:Ctx,p:Extract<SpecPart,{p:'recess'}>,plan:PartPlan):Shape[]{
 const f=faceOf(c,p),h=hostOf(c,p),off=(why:string):never=>{throw new ShapeError(`The recess ${plan.name} ${why}.`,[{gate:'G0',part:plan.name,message:`the recess ${why}`}]);};
 if(!f||h===undefined)return off('is not on a face of its host');
 const host=c.s.parts[h],H=tonesOf(host),n=AXIS_VEC[f.axis],open=recessOpening(p),b=loopBox(open);
 /* the rim: the opening stays RECESS_RIM inside the face (exactly on a box's face and a cylinder's end; on a plate's
    or an extrusion's profile, against its edge at 48 points a curve) */
 const rim=`does not keep a rim of ${RECESS_RIM} inside ${host.id??`#${h}`}'s ${p.face} face`;
 if(host.p==='box'){if(b[0]<-f.dims[0]/2+RECESS_RIM-1e-9||b[2]>f.dims[0]/2-RECESS_RIM+1e-9||b[1]<-f.dims[1]/2+RECESS_RIM-1e-9||b[3]>f.dims[1]/2-RECESS_RIM+1e-9)off(rim);}
 else if(host.p==='cyl'){
  /* the farthest point of each line (an end) and arc (an end, or where it points away from the centre) */
  let far=0;for(const s of open){
   const ends=[s.k==='L'?s.a:s.k==='A'?[s.c[0]+s.r*Math.cos(s.a0),s.c[1]+s.r*Math.sin(s.a0)] as V2:s.p[0],s.k==='L'?s.b:s.k==='A'?[s.c[0]+s.r*Math.cos(s.a1),s.c[1]+s.r*Math.sin(s.a1)] as V2:s.p[3]];
   for(const q of ends)far=Math.max(far,Math.hypot(q[0],q[1]));
   if(s.k==='A'){const th=Math.atan2(s.c[1],s.c[0]),lo=Math.min(s.a0,s.a1),hi=Math.max(s.a0,s.a1);for(let k=-2;k<=2;k++){const a=th+2*Math.PI*k;if(a>=lo&&a<=hi)far=Math.max(far,Math.hypot(s.c[0],s.c[1])+s.r);}}
  }
  if(far>host.r-RECESS_RIM+1e-9)off(rim);
 }
 else if(host.p==='plate'||host.p==='extrude'){
  const [a1,a2]=PLANE_AXES[host.plane],poly=sampleLoop(profiled(c,h,host.profile).loop,48),inPlane=(q:V2):V2=>{const w=add(add(f.centre,mul(f.e1,q[0])),mul(f.e2,q[1]));const d:V3=[w[0]-host.at[0],w[1]-host.at[1],w[2]-host.at[2]];return [d[0]*a1[0]+d[1]*a1[1]+d[2]*a1[2],d[0]*a2[0]+d[1]*a2[1]+d[2]*a2[2]];};
  const inside=(q:V2)=>{let k=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++)if((poly[i][1]>q[1])!==(poly[j][1]>q[1])&&q[0]<(poly[j][0]-poly[i][0])*(q[1]-poly[i][1])/(poly[j][1]-poly[i][1])+poly[i][0])k=!k;return k;};
  const edge=(q:V2)=>{let d=Infinity;for(let i=0;i<poly.length;i++){const a=poly[i],e=poly[(i+1)%poly.length],ex=e[0]-a[0],ey=e[1]-a[1],L=ex*ex+ey*ey,t=L?Math.max(0,Math.min(1,((q[0]-a[0])*ex+(q[1]-a[1])*ey)/L)):0;d=Math.min(d,Math.hypot(q[0]-a[0]-ex*t,q[1]-a[1]-ey*t));}return d;};
  if(sampleLoop(open,48).map(inPlane).some(q=>!inside(q)||edge(q)<RECESS_RIM-1e-6))off(rim);
 }
 else off('is not on a face of its host');
 const floor=c.plans[h].faces[p.face]??H.own(n);
 const r=c.pr.recess(open,{o:f.centre,e1:f.e1,e2:f.e2},n,p.depth,{floor,side:m=>H.side(m)});
 plan.faces={[p.face]:floor,...(r.walls.length?{side:r.walls[0] as PaletteToken}:{})};plan.top=floor;
 plan.recess={face:p.face,floor,walls:r.walls as PaletteToken[]};
 return r.shapes;
}
function drawPart(c:Ctx,p:SpecPart,plan:PartPlan,T:Tones):Shape[]{
 switch(p.p){
  case 'box':return drawBox(c,p,plan,T);
  case 'cyl':return drawCyl(c,p,plan,T);
  case 'extrude':case 'plate':return drawSlab(c,p,plan,T);
  case 'lathe':return c.s.kit===2?drawLathe2(c,p,plan,T):drawLathe(c,p,plan,T);
  case 'union':return drawUnion(c,p,plan,T);
  case 'convex':return drawConvex(c,p,plan,T);
  case 'tube':return c.s.kit===2?drawTube2(c,p,plan,T):drawTube(c,p,plan,T);
  case 'ring':return drawRing(c,p,plan,T);
  case 'glyph':return drawGlyph(c,p,plan,T);
  case 'figure':return drawFigure(c,p,plan,T);
  case 'recess':return drawRecess(c,p,plan);
 }
}

/** The drawing of a parsed spec: the kit shapes in paint order (the motion group's class set), what was decided per
 *  part, and the shapes that wait for the layout scale. */
function draw(s:KitShapeSpec,kit:Kit,pr:Primitives,propFrame?:PropFrame):Drawing{
 const c:Ctx={s,kit,pr,ids:new Map(),plans:[],deferred:[],outlines:[],loops:new Map(),before:new Map(),finish:[],partOf:new Map(),runs:new Map(),props:new Set(),...(propFrame?{propFrame}:{})};
 s.parts.forEach((p,i)=>{if(p.id!==undefined)c.ids.set(p.id,i);});
 const shapes:Shape[][]=[];
 s.parts.forEach((p,i)=>{
  const T=tonesOf(p),plan:PartPlan={index:i,name:p.id??`#${i}`,kind:p.p,role:T.role,box:worldBox(c,p,i),faces:{}};
  const out=drawPart(c,p,plan,T),h=hostOf(c,p);
  kit.walk(out,x=>c.partOf.set(x,i));
  if(h!==undefined&&T.role==='mark'){const token=c.plans[h].top;if(token)plan.host={index:h,token};}
  c.plans.push(plan);shapes.push(out);
 });
 for(const f of c.finish)f();
 /* a later part's shapes painted just before an earlier one (P13's back chunks) */
 for(const [x,list] of c.before)shapes[x].unshift(...list);
 const partOf=c.partOf;
 /* the motion part and the parts riding on it, as one group (spec.ts keeps them consecutive) */
 const moving=movingParts(s),flat:Shape[]=[];let group:Shape[]|null=null,grow:Pt|undefined;
 shapes.forEach((sh,i)=>{
  if(!moving.has(i)){flat.push(...sh);return;}
  if(!group){group=[];const g=kit.G('m',group,s.motion!.verb==='pulse'?{center:true}:{});flat.push(g);
   if(s.motion!.verb==='grow'){const b=c.plans[i].box;grow=pr.P([(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2,b[0][2]]);g.path=[grow];}}
  /* kit.G copied the array it was given, so the group's children are appended to it directly */
  (flat[flat.length-1].ch as Shape[]).push(...sh);
 });
 return {shapes:flat,plans:c.plans,grow,deferred:c.deferred,outlines:c.outlines,partOf,runs:c.runs,props:c.props};
}
function motionAnim(kit:Kit,verb:string,amount:number|undefined):Anim[]{
 switch(verb){
  case 'drop_in':return kit.dropIn(amount??12);
  case 'lift':return kit.lift(amount??4);
  case 'press':return kit.press(amount??3);
  case 'blink':return kit.blink();
  case 'travel':return kit.travel([0,amount??12]);
  case 'pulse':return [kit.scA([1,1+(amount??8)/100,1],{k:[0,0.5,1]})];
  case 'grow':{const g=(amount??40)/100;return [kit.scA([g,1,1,g],{k:[0,0.45,0.85,1]})];}
 }
 throw new ShapeError(`Unknown motion ${verb}.`);
}
function redraw(kit:Kit,x:Deferred,scale:number){
 const segs=x.segs(scale),f=kit.path(segs,x.shape.fill,x.shape.stroke,x.shape.w);
 x.shape.cmd=f.cmd;x.shape.pts=f.pts;x.shape.arcs=f.arcs;if(x.kind==='fit')x.path=segs;
}
/** Redraws the deferred shapes for the scale layout() will give the drawing at `target` (fit(): the target over the
 *  drawing's larger extent, a figure's prop left out: compileReport hands layout() the target that gives that scale).
 *  Fitted outlines are redrawn only when `fits` is set, since a shrink pass only lowers the scale and with it their
 *  tolerance in layout units; tubes are redrawn until their width and the scale agree (each round changes the scale by
 *  about gauge / target of the last change). Returns the scale the outlines were fitted for, or 0. */
function settle(kit:Kit,d:Drawing,target:number,fits:boolean):number{
 if(!d.deferred.length)return 0;
 /* the extent of everything else is measured once; bbox() is a min and max over every shape, so it combines */
 const moving=new Set<Shape>(d.deferred.map(x=>x.shape)),still:Shape[]=[];
 kit.walk(d.shapes,x=>{if(!moving.has(x)&&!d.props.has(x))still.push(x);});
 const fixed=kit.bbox(still),deferred=d.props.size?[...moving].filter(x=>!d.props.has(x)):[...moving];
 const measure=()=>{const b=kit.bbox(deferred);return target/Math.max(Math.max(b[2],fixed[2])-Math.min(b[0],fixed[0]),Math.max(b[3],fixed[3])-Math.min(b[1],fixed[1]));};
 let sc=measure(),fitScale=0;
 if(fits)for(const x of d.deferred)if(x.kind==='fit'){redraw(kit,x,sc);fitScale=sc;}
 const tubes=d.deferred.filter(x=>x.kind==='tube');
 /* a tube's width on screen ends within a millionth of its gauge (the layout rounds to 0.01) */
 for(let k=0;k<8&&tubes.length;k++){
  for(const x of tubes)redraw(kit,x,sc);
  const next=measure();
  if(Math.abs(next-sc)<=1e-6*sc)break;
  sc=next;
 }
 return fitScale;
}
/** The part of each element the clean art holds, in paint order: the laid-out shapes mirror the drawn ones (layout
 *  works on a copy), and emit skips what is hidden or motion-only and writes a cylinder as two elements. */
function ownersOf(d:Drawing,laid:Shape[]):number[]{
 const out:number[]=[];
 const zip=(a:Shape[],b:Shape[])=>a.forEach((x,k)=>{
  const y=b[k];if(y.hidden||y.motionOnly)return;
  if(x.t==='g'){zip(x.ch!,y.ch!);return;}
  const i=d.partOf.get(x)!;out.push(i);if(x.t==='cyl')out.push(i);
 });
 zip(d.shapes,laid);return out;
}
const HOLE=/\u0001(\d+)\u0002/g;
/** The 6 states' entries. The laid-out drawing is emitted twice, clean and animated, against a palette of
 *  placeholders, and each state's colours are then filled in. That is emit's own output for every state: emit writes
 *  palette values only as attribute text, every state's palette has the same tokens, and only `none` is ever "none"
 *  (checked here; check-shapes also compares this with a direct emit per state for every registry shape). */
function emitStates(kit:Kit,L:Layout,family:string,direct:boolean):IconArt{
 const pals=ART_STATES.map(st=>kit.pal(family,st)),keys=Object.keys(pals[0]) as PaletteToken[],art={} as IconArt;
 const uniform=pals.every(p=>Object.keys(p).length===keys.length&&keys.every(t=>Object.hasOwn(p,t)&&typeof p[t]==='string'&&(p[t]==='none')===(t==='none')&&!p[t].includes('\u0001')));
 if(direct||!uniform){
  ART_STATES.forEach((st,i)=>{art[st]={clean:'<g>'+kit.emit(L.shapes,pals[i],false,L.scale)+'</g>',animated:'<g>'+kit.emit(L.shapes,pals[i],true,L.scale)+'</g>'};});
  return art;
 }
 const probe=Object.fromEntries(keys.map((t,i)=>[t,t==='none'?'none':`\u0001${i}\u0002`])) as KitPalette;
 const clean=kit.emit(L.shapes,probe,false,L.scale),animated=kit.emit(L.shapes,probe,true,L.scale);
 ART_STATES.forEach((st,i)=>{
  const p=pals[i],put=(text:string)=>'<g>'+text.replace(HOLE,(_,k:string)=>p[keys[Number(k)]])+'</g>';
  art[st]={clean:put(clean),animated:put(animated)};
 });
 return art;
}

/** Registry specs, which the compiler takes as they are (see the header); any other value is parsed first. */
const TRUSTED=new WeakSet<object>(Object.values(KIT_SHAPES));
/** One kit and one set of primitives per isolate. Both are pure functions over their arguments; the kit's only state is
 *  its ICONS and ANIM registries, which every compile sets for its one icon and clears again (compiles are
 *  synchronous, so they never overlap). */
let shared:{kit:Kit;pr:Primitives}|undefined;
const ICON='s';
/** The larger side of a box from bbox(). */
const extentOf=(b:number[])=>Math.max(b[2]-b[0],b[3]-b[1]);
/** The target layout() is handed so that its fit (the target over the whole drawing's larger extent) gives the scale
 *  `target` gives the drawing without its props: people share one scale, whatever prop they hold (D5; the integrator's
 *  call 4 of 23 Oct). With no prop it is the target itself. */
function fitTarget(kit:Kit,d:Drawing,target:number):number{
 if(!d.props.size)return target;
 const bare:Shape[]=[];kit.walk(d.shapes,x=>{if(!d.props.has(x))bare.push(x);});
 return target*extentOf(kit.bbox(d.shapes))/extentOf(kit.bbox(bare));
}
/** The laid-out leaves of the still (no motion-only group), with or without the props' shapes: layout works on a copy,
 *  so the laid-out shapes mirror the drawn ones. */
function stillLeaves(d:Drawing,laid:Shape[],props:boolean|'only'):Shape[]{
 const out:Shape[]=[];
 const zip=(a:Shape[],b:Shape[])=>a.forEach((x,k)=>{const y=b[k];if(y.motionOnly)return;if(x.t==='g'){zip(x.ch!,y.ch!);return;}
  if(props===true||(props==='only')===d.props.has(x))out.push(y);});
 zip(d.shapes,laid);return out;
}
/** Majors 1 and 2, with everything the gates read. Kit 2 draws every kit-1 kind with the same drawers, except where
 *  drawPart says otherwise. `directEmit` emits each state on its own (check-shapes compares); `propFrame` draws every
 *  figure's prop on that frame instead of its own (check-shapes' planted control: a hand prop on the head frame). */
export function compileReport(spec:ShapeSpec,opts:{directEmit?:boolean;propFrame?:PropFrame}={}):CompileReport{
 const s=(spec!==null&&typeof spec==='object'&&TRUSTED.has(spec)?spec:parseShapeSpec(spec)) as unknown as KitShapeSpec;
 if(s.kit!==1&&s.kit!==2)throw new ShapeError(`Kit major ${String(s.kit)} has no compiler.`);
 if(!shared){const kit=createKit();shared={kit,pr:primitives(kit)};}
 const {kit,pr}=shared,d=draw(s,kit,pr,opts.propFrame);
 try{
  let target=s.size??100,passes=0;
  const fitScale=settle(kit,d,target,true);
  kit.ICONS[ICON]={build:()=>structuredClone(d.shapes),family:s.family,size:s.size};
  if(s.motion){const anim=motionAnim(kit,s.motion.verb,s.motion.amount);kit.ANIM[ICON]=()=>({m:anim});}
  let L=kit.layout(ICON,fitTarget(kit,d,target));
  if(L.span>kit.FRAME){target=target*(kit.FRAME/L.span)*0.995;settle(kit,d,target,false);L=kit.layout(ICON,fitTarget(kit,d,target));passes=1;}
  if(d.grow)kit.walkG(L.shapes,g=>{if(g.cls==='m'&&g.path)g.origin=[g.path[0][0],g.path[0][1]];});
  const b=d.props.size?kit.bbox(stillLeaves(d,L.shapes,false)):kit.bbox(L.shapes.filter(x=>!x.motionOnly));
  screenSolids(s,d.plans,L.scale,d.runs);
  return {art:emitStates(kit,L,s.family,opts.directEmit===true),plans:d.plans,scale:L.scale,target,passes,staticFit:extentOf(b),span:L.span,
   tol:fitScale?CURVE_TOL*FIT_MARGIN*L.scale/fitScale:0,
   fitted:[...d.outlines,...d.deferred.filter(x=>x.kind==='fit').map(x=>({part:x.part,dense:x.dense!,path:x.path!}))].sort((a,b)=>a.part-b.part),
   owners:ownersOf(d,L.shapes),...(d.props.size?{propFit:extentOf(kit.bbox(stillLeaves(d,L.shapes,true))),propBox:kit.bbox(stillLeaves(d,L.shapes,'only')) as [number,number,number,number]}:{})};
 }finally{delete kit.ICONS[ICON];delete kit.ANIM[ICON];}
}
function compileV1(spec:ShapeSpec):IconArt{return compileReport(spec).art;}
function compileV2(spec:ShapeSpec):IconArt{return compileReport(spec).art;}

export const COMPILERS:{[K in KitMajor]:(spec:ShapeSpec)=>IconArt}={1:compileV1,2:compileV2};
/** COMPILERS[spec.kit]: pure and deterministic; check-shapes gates its cost. */
export function compileShape(spec:ShapeSpec):IconArt{
 const c=(COMPILERS as Record<number,((s:ShapeSpec)=>IconArt)|undefined>)[spec?.kit as number];
 if(!c)throw new ShapeError(`Kit major ${String(spec?.kit)} has no compiler.`);
 return c(spec);
}
const cache=new Map<string,IconArt>();
/** The six states of a registry shape, compiled once per isolate and kept; any other id throws ShapeError. Only
 *  registry ids reach the cache, so it cannot be filled from outside. */
export function shapeArt(id:CsId):IconArt{
 const hit=cache.get(id);if(hit)return hit;
 const spec=shapeById(id);
 if(!spec)throw new ShapeError('This shape is not in the kit.');
 const art=deepFreeze(compileShape(spec));cache.set(id,art);return art;
}
function deepFreeze(a:IconArt):IconArt{for(const st of ART_STATES)Object.freeze(a[st] as ArtEntry);return Object.freeze(a);}
