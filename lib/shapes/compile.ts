import {createKit,type Anim,type Kit,type PaletteToken,type Pt,type Shape} from './kit/isogen.ts';
import {AXIS_VEC,STRONG,VIEW,add,archP,crossP,leafP,loopBox,mul,polyP,primitives,rectP,stadiumP,tone,turnLoop,unit,type Frame,type Loop,
 type Primitives,type ToneName,type V2,type V3} from './kit/primitives.ts';
import {AXIS_FACE,PLANE_FACE,cylAxis,movingParts,parseShapeSpec,roleOf,type Axis,type Face,type KitShapeSpec,type Plane,type Profile,
 type Role,type SpecPart} from './spec.ts';
import {shapeById} from './registry.ts';
import {ART_STATES,ShapeError,type ArtEntry,type CsId,type IconArt,type KitMajor,type ShapeSpec} from './types.ts';
/** The kit-shape compilers, one per kit major, dispatched on spec.kit (D5). Every major ever shipped stays here, so a
 *  stored spec always draws as it did; scripts/fixtures/shapes-golden.json pins the bytes of every registry id.
 *
 *  Major 1: spec → parts → primitives (lib/shapes/kit/primitives.ts) → kit shapes → the kit's own layout() (fit to
 *  `size` or 100, centred on the motion's extent, FRAME 122, at most one shrink pass) → emit, once per art state. An
 *  entry is `<g>` + emit + `</g>`: the same inner drawing an isometry-data.json entry holds after strip(), so
 *  artMarkup's speed regex and reduced-motion wrapper apply unchanged. Animated entries carry the kit's SMIL (dur 3.6s,
 *  ease .45 0 .25 1). Compiling is pure and deterministic (no Date, no Math.random), and no string from the spec ever
 *  reaches the output: the label is for nodeArt only. */

/** The curve tolerance after layout (WS-C step 1): fitted outlines stay within this of their dense polyline. */
export const CURVE_TOL=0.35;
const PLANE_AXES:Record<Plane,[V3,V3]>={uv:[[1,0,0],[0,1,0]],uw:[[1,0,0],[0,0,1]],vw:[[0,1,0],[0,0,1]]};
const PLANE_NORMAL:Record<Plane,V3>={uv:[0,0,1],uw:[0,1,0],vw:[1,0,0]};
/** A face's own axes for flat marks, chosen so a glyph reads the right way round (x to the right, y up). */
const FACE_FRAME:Record<Face,[V3,V3]>={top:[[1,0,0],[0,-1,0]],left:[[1,0,0],[0,0,1]],right:[[0,-1,0],[0,0,1]]};
const FACE_AXIS:Record<Face,Axis>={top:'w',left:'v',right:'u'};
/** Glyph stroke widths (G4's set). */
const GLYPH_W={check:3,minus:2.4,plus:2.4,arrow:2.4} as const;
const RING_W=2.2,BAND_W=1.6;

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
const baseOf=(p:SpecPart):ToneName|undefined=>p.tone===undefined||p.tone==='auto'?undefined:p.tone;

/** What the compiler decided for one part: its role, its world extent, and the palette token on each of its faces
 *  (`body` for a one-silhouette part, `stroke` for a line or ring), for gates G2, G3 and G7. */
export type PartPlan={index:number;name:string;kind:SpecPart['p'];role:Role;box:[V3,V3];faces:Partial<Record<Face|'side'|'cap'|'body'|'stroke',PaletteToken>>;
 /** the face a mark sits on, and the host's token there */
 host?:{index:number;face:string;token:PaletteToken};band?:boolean};
export type CompileReport={art:IconArt;plans:PartPlan[];scale:number;target:number;passes:number;staticFit:number;span:number;tol:number};

type Face3={centre:V3;e1:V3;e2:V3;dims:[number,number];axis:Axis};
function worldBox(p:SpecPart,face:(p:SpecPart)=>Face3|undefined):[V3,V3]{
 const lo:V3=[Infinity,Infinity,Infinity],hi:V3=[-Infinity,-Infinity,-Infinity];
 const take=(q:readonly number[])=>{for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],q[i]);hi[i]=Math.max(hi[i],q[i]);}};
 const onPlane=(o:readonly number[],pl:Plane,prof:Profile,d:number)=>{
  const b=loopBox(profileLoop(prof)),[e1,e2]=PLANE_AXES[pl],n=PLANE_NORMAL[pl];
  for(const x of [b[0],b[2]])for(const y of [b[1],b[3]])for(const z of [0,d])take(add(add(add(o as V3,mul(e1,x)),mul(e2,y)),mul(n,z)));
 };
 switch(p.p){
  case 'box':take(p.at);take(add(p.at as V3,p.size as V3));break;
  case 'cyl':{const a=cylAxis(p.from,p.to)??'w';for(const end of [p.from,p.to])for(const s of [-1,1])for(const t of [-1,1]){const q=[...end] as V3;let k=0;for(const ax of ['u','v','w'] as const)if(ax!==a){q['uvw'.indexOf(ax)]+=(k++?t:s)*p.r;}take(q);}break;}
  case 'extrude':onPlane(p.at,p.plane,p.profile,p.depth);break;
  case 'plate':onPlane(p.at,p.plane,p.profile,p.t);break;
  case 'lathe':{const r=Math.max(...p.profile.map(q=>q[0]));for(const [,h] of [p.profile[0],p.profile[p.profile.length-1]])for(const s of [-1,1])for(const t of [-1,1])take([p.at[0]+s*r,p.at[1]+t*r,p.at[2]+h]);break;}
  case 'union':for(const m of p.of){const b=worldBox({...m} as SpecPart,face);take(b[0]);take(b[1]);}break;
  case 'tube':for(const q of p.path)take(q);break;
  case 'convex':take(add(p.at as V3,mul(p.radii as V3,-1)));take(add(p.at as V3,p.radii as V3));break;
  case 'ring':{const [e1,e2]={w:PLANE_AXES.uv,v:PLANE_AXES.uw,u:PLANE_AXES.vw}[p.axis];for(const s of [-1,1])for(const t of [-1,1])take(add(add(p.at as V3,mul(e1,s*p.r)),mul(e2,t*p.r)));break;}
  case 'glyph':{const f=face(p);if(f){const s=glyphSize(p,f);for(const a of [-1,1])for(const b of [-1,1])take(add(add(f.centre,mul(f.e1,a*s/2)),mul(f.e2,b*s/2)));}break;}
 }
 return [lo,hi];
}
const glyphSize=(g:Extract<SpecPart,{p:'glyph'}>,f:Face3)=>g.size??Math.round(Math.min(f.dims[0],f.dims[1])*0.6*2)/2;

/** One drawing of a parsed spec at a curve tolerance (pre-layout units): the kit shapes in paint order, the motion
 *  group's class, and what was decided per part. */
function draw(s:KitShapeSpec,kit:Kit,pr:Primitives,tol:number,dense:Map<number,Pt[]>):{shapes:Shape[];plans:PartPlan[];grow?:Pt}{
 /* dense outlines do not depend on the tolerance, so a compile computes each once */
 const denseOf=(i:number,make:()=>Pt[])=>{let d=dense.get(i);if(!d){d=make();dense.set(i,d);}return d;};
 const ids=new Map<string,number>();s.parts.forEach((p,i)=>{if(p.id!==undefined)ids.set(p.id,i);});
 const hostOf=(p:SpecPart)=>p.on===undefined?undefined:ids.get(p.on);
 /** The face a glyph (or a cap face) is drawn on: its centre, axes, size and the world axis it faces. */
 const faceOf=(g:SpecPart):Face3|undefined=>{
  if(g.p!=='glyph')return undefined;
  const h=hostOf(g);if(h===undefined)return undefined;
  const host=s.parts[h],[e1,e2]=FACE_FRAME[g.face],axis=FACE_AXIS[g.face];
  if(host.p==='box'){
   const [u,v,w]=host.at,[du,dv,dw]=host.size;
   const centre:Record<Face,V3>={top:[u+du/2,v+dv/2,w+dw],left:[u+du/2,v+dv,w+dw/2],right:[u+du,v+dv/2,w+dw/2]};
   const dims:Record<Face,[number,number]>={top:[du,dv],left:[du,dw],right:[dv,dw]};
   return {centre:centre[g.face],e1,e2,dims:dims[g.face],axis};
  }
  if(host.p==='plate'||host.p==='extrude'){
   const b=loopBox(profileLoop(host.profile)),[a1,a2]=PLANE_AXES[host.plane],n=PLANE_NORMAL[host.plane],d=host.p==='plate'?host.t:host.depth;
   return {centre:add(add(add(host.at as V3,mul(a1,(b[0]+b[2])/2)),mul(a2,(b[1]+b[3])/2)),mul(n,d)),e1,e2,dims:[b[2]-b[0],b[3]-b[1]],axis};
  }
  if(host.p==='cyl'){const near=host.from[['u','v','w'].indexOf(axis)]>host.to[['u','v','w'].indexOf(axis)]?host.from:host.to;return {centre:[...near] as V3,e1,e2,dims:[host.r*1.4,host.r*1.4],axis};}
  return undefined;
 };
 const plans:PartPlan[]=[],shapes:Shape[][]=[];
 s.parts.forEach((p,i)=>{
  const role=roleOf(p),base=baseOf(p),tk=(t:ToneName)=>tokenOf(t,role);
  /* a tone colours the part's own face (a box's top, a cylinder's end, a plate's or an extrusion's cap); its other
     faces are shaded by P1, unless the tone is a strong one, which colours the whole part */
  const strong=base&&STRONG.has(base)?base:undefined,own=(n:V3)=>tk(base??tone(n)),side=(n:V3)=>tk(tone(n,strong));
  const plan:PartPlan={index:i,name:p.id??`#${i}`,kind:p.p,role,box:worldBox(p,faceOf),faces:{}};
  const out:Shape[]=[];
  switch(p.p){
   case 'box':{
    const top=own([0,0,1]),left=side([0,1,0]),right=side([1,0,0]);
    plan.faces={top,left,right};
    out.push(...kit.box(p.at[0],p.at[1],p.at[2],p.size[0],p.size[1],p.size[2],{top,left,right}));break;
   }
   case 'cyl':{
    const a=cylAxis(p.from,p.to);if(!a)throw new ShapeError('A cylinder runs along u, v or w.',[{gate:'G2',part:plan.name,message:'a cylinder runs along u, v or w'}]);
    const av=AXIS_VEC[a],wall=side(unit(add(VIEW,mul(av,-1)))),cap=own(av);
    plan.faces={side:wall,cap,[AXIS_FACE[a]]:cap};
    out.push(...pr.cylAxis(p.from as V3,p.to as V3,p.r,wall as ToneName,cap as ToneName));break;
   }
   case 'extrude':case 'plate':{
    const [e1,e2]=PLANE_AXES[p.plane],n=PLANE_NORMAL[p.plane],f:Frame={o:p.at as V3,e1,e2},cap=own(n);
    plan.faces={cap,[PLANE_FACE[p.plane]]:cap};
    const tones={cap:cap as ToneName,side:(nn:V3)=>side(nn) as ToneName};
    out.push(...(p.p==='plate'?pr.plate3(profileLoop(p.profile),f,p.t,tones):pr.extrude(profileLoop(p.profile),f,mul(n,p.depth),tones)));break;
   }
   case 'lathe':{
    const body=tk(strong??'mid'),cap=own([0,0,1]);
    plan.faces={body,...(p.profile[p.profile.length-1][0]>0?{cap,top:cap}:{})};
    out.push(...pr.lathe(p.at as V3,p.profile as [number,number][],body,cap,tol,denseOf(i,()=>pr.latheDense(p.at as V3,p.profile as [number,number][]))));break;
   }
   case 'union':{
    const body=own(VIEW);plan.faces={body};
    const members=p.of.map(m=>({...m})) as Parameters<Primitives['union']>[0];
    out.push(pr.union(members,body,tol,denseOf(i,()=>pr.unionDense(members))));break;
   }
   case 'convex':{const body=own(VIEW);plan.faces={body};out.push(pr.convex(p.at as V3,p.radii as V3,body));break;}
   case 'tube':{const body=tk(base??'mid');plan.faces={body,stroke:'stroke'};out.push(...pr.tube(p.path as V3[],p.gauge,body));break;}
   case 'ring':{
    const stroke=tk(base??'mark'),h=hostOf(p),host=h===undefined?undefined:s.parts[h];
    const band=host?.p==='cyl'&&cylAxis(host.from,host.to)===p.axis;
    plan.faces={stroke};plan.band=band;
    out.push(band?pr.visibleArc(p.at as V3,p.axis,p.r,stroke,BAND_W):pr.ringAxis(p.at as V3,p.axis,p.r,stroke,RING_W));break;
   }
   case 'glyph':{
    const f=faceOf(p);if(!f)throw new ShapeError('A glyph sits on a face of its host.',[{gate:'G0',part:plan.name,message:'a glyph sits on a face of its host'}]);
    const t=tk(base??'mark'),size=glyphSize(p,f),fr:Frame={o:f.centre,e1:f.e1,e2:f.e2},h2=size/2;
    const filled=p.glyph==='cross'||p.glyph==='bar'||p.glyph==='dot';
    plan.faces=filled?{body:t}:{stroke:t};
    if(p.glyph==='cross')out.push(pr.onPlane(crossP(size,size/3),fr,t));
    else if(p.glyph==='bar')out.push(pr.onPlane(rectP(size,size/4),fr,t));
    else if(p.glyph==='dot')out.push(pr.discAxis(f.centre,f.axis,h2,t));
    else{
     const pts:Record<'check'|'minus'|'plus'|'arrow',V2[][]>={check:[[[-h2,0],[-size/6,-size/3],[h2,size/3]]],minus:[[[-h2,0],[h2,0]]],
      plus:[[[-h2,0],[h2,0]],[[0,-h2],[0,h2]]],arrow:[[[-h2,0],[h2,0]],[[h2-size/3,size/4],[h2,0],[h2-size/3,-size/4]]]};
     const subs=pts[p.glyph].map(line=>pr.lineOn(line,fr));
     out.push(subs.length===1?kit.line(subs[0],t,GLYPH_W[p.glyph]):kit.path(subs.flatMap(l=>l.map((q,k)=>[k?'L':'M',q] as ['M'|'L',Pt])),'none',t,GLYPH_W[p.glyph]));
    }
    break;
   }
  }
  const h=hostOf(p);
  if(h!==undefined&&role==='mark'){
   const host=plans[h],faceName=markFace(p,s.parts[h],plan.band);
   const token=host.faces[faceName as keyof PartPlan['faces']]??host.faces.body??host.faces.cap??host.faces.side??host.faces.top;
   if(token)plan.host={index:h,face:faceName,token};
  }
  plans.push(plan);shapes.push(out);
 });
 /* the motion part and the parts riding on it, as one group (spec.ts keeps them consecutive) */
 const moving=movingParts(s),flat:Shape[]=[];let group:Shape[]|null=null,grow:Pt|undefined;
 shapes.forEach((sh,i)=>{
  if(!moving.has(i)){flat.push(...sh);return;}
  if(!group){group=[];const g=kit.G('m',group,s.motion!.verb==='pulse'?{center:true}:{});flat.push(g);
   if(s.motion!.verb==='grow'){const b=plans[i].box;grow=pr.P([(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2,b[0][2]]);g.path=[grow];}}
  /* kit.G copied the array it was given, so the group's children are appended to it directly */
  (flat[flat.length-1].ch as Shape[]).push(...sh);
 });
 return {shapes:flat,plans,grow};
}
/** Which face of its host a mark lies on: a glyph's own face; a band's side; otherwise the host face its plane or
 *  axis faces, or the top. */
function markFace(p:SpecPart,host:SpecPart,band?:boolean):string{
 if(p.p==='glyph')return p.face;
 if(band)return 'side';
 if(p.p==='ring')return host.p==='box'?AXIS_FACE[p.axis]:'cap';
 if(p.p==='plate'||p.p==='extrude')return host.p==='box'?PLANE_FACE[p.plane]:'cap';
 return host.p==='box'?'top':'body';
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

/** Major 1, with everything the gates read. */
export function compileReport(spec:ShapeSpec):CompileReport{
 const s=parseShapeSpec(spec) as unknown as KitShapeSpec;
 if(s.kit!==1)throw new ShapeError(`Kit major ${s.kit} has no compiler.`);
 const dense=new Map<number,Pt[]>();
 const run=(tol:number)=>{
  const kit=createKit(),pr=primitives(kit);let last:ReturnType<typeof draw>|undefined;
  kit.ICONS.s={build:()=>{last=draw(s,kit,pr,tol,dense);return last.shapes;},family:s.family,size:s.size};
  if(s.motion){const anim=motionAnim(kit,s.motion.verb,s.motion.amount);kit.ANIM.s=()=>({m:anim});}
  let target=s.size??100,L=kit.layout('s',target),passes=0;
  if(L.span>kit.FRAME){target=target*(kit.FRAME/L.span)*0.995;L=kit.layout('s',target);passes=1;}
  kit.walkG(L.shapes,g=>{if(g.cls==='m'&&last?.grow&&g.path)g.origin=[g.path[0][0],g.path[0][1]];});
  const b=kit.bbox(L.shapes.filter(x=>!x.motionOnly));
  return {kit,L,target,passes,plans:last!.plans,staticFit:Math.max(b[2]-b[0],b[3]-b[1])};
 };
 /* fitted outlines (lathes and unions) are fitted in layout units: the layout scale is the target over the drawing's
    extent (kit fit()), and drawing them as their plain polylines measures that extent, so a probe draw learns it.
    A shrink pass only makes the scale smaller, and the tolerance with it. Everything else is exact. */
 const fitted=s.parts.some(p=>p.p==='lathe'||p.p==='union');
 let probeScale=0;
 if(fitted){const kit=createKit(),b=kit.bbox(draw(s,kit,primitives(kit),0,dense).shapes);probeScale=(s.size??100)/Math.max(b[2]-b[0],b[3]-b[1]);}
 const r=run(fitted?CURVE_TOL*0.97/probeScale:0);
 const art={} as IconArt;
 for(const st of ART_STATES){
  const p=r.kit.pal(s.family,st);
  art[st]={clean:'<g>'+r.kit.emit(r.L.shapes,p,false,r.L.scale)+'</g>',animated:'<g>'+r.kit.emit(r.L.shapes,p,true,r.L.scale)+'</g>'};
 }
 return {art,plans:r.plans,scale:r.L.scale,target:r.target,passes:r.passes,staticFit:r.staticFit,span:r.L.span,tol:fitted?CURVE_TOL*0.97*r.L.scale/probeScale:0};
}
function compileV1(spec:ShapeSpec):IconArt{return compileReport(spec).art;}

export const COMPILERS:{[K in KitMajor]:(spec:ShapeSpec)=>IconArt}={1:compileV1};
/** COMPILERS[spec.kit]: pure, deterministic, at most 5 ms per spec. */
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
