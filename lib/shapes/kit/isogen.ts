import {ART_STATES,type Family} from '../types.ts';
import {MONO,isMonoState} from './mono.ts';
/** A faithful TypeScript port of the house isometric generator, assets/isometry/source/isogen.js (v7 core). Artwork
 *  is authored in isometric space (u, v, w), projected at 30°, fitted and flattened into one coordinate space, and
 *  emitted as SVG with SMIL motion. docs/strategy/p2-explain-foundation-plan.md, WS-B.
 *
 *  createKit() returns a fresh object holding every global isogen.js defines, including the ICONS and ANIM registries
 *  (isogen.js:280), so the JavaScript definition files in assets/isometry/source run against it unchanged when it is
 *  the global object of a vm context (scripts/check-kit-golden.ts). WS-C's primitives build on the same object.
 *
 *  The arithmetic is the JavaScript's, operation for operation: the same order of operations and sums, round() as
 *  Math.round(n*100)/100, no toFixed, and numbers turned into text by plain concatenation. The shipped library
 *  carries the float artefacts this produces (d=-8.909999999999998 in runtime.svg, begin="0.30000000000000004" in
 *  collector.svg), and check-kit-golden requires this port to equal isogen.js for all 193 sourced icons in all 12
 *  variants. Do not tidy the arithmetic or the output.
 *
 *  Additions to isogen.js, all outside what the 193 icons use:
 *  - STATES has the six art states: the four colour states, then mono-light and mono-dark (there is no mono-active).
 *  - pal(family, 'mono-light' | 'mono-dark') returns a copy of the MONO tokens (./mono.ts), the same for every family.
 *  - Curves for WS-C's arcs and Béziers: a {t:'path'} shape, made by path(segments, fill, stroke, w, o) with the
 *    defaults poly() has. Its geometry stays numeric, so layout() fits, centres and shrinks it with the rest of the
 *    shape: `pts` holds every point in order (each segment's control points, then its end point), `cmd` one letter
 *    per segment (M, L, Q, C, A or Z; absolute only), and `arcs` one [rx, ry, rotation, large-arc, sweep] per A, in
 *    the same units as pts. bbox() measures the drawn curve exactly (end points plus Bézier and arc extrema, never
 *    control points); fit() and shiftAll() move pts as they move a poly's, and fit() scales and rounds arc radii as it
 *    does a ring's. emit builds `d` from those numbers with pathD's formatting, so no caller string reaches the
 *    output. A path is written like a poly when filled and like a line when its fill is `none`; inside a morph group
 *    its `d` is animated as a poly's is. A malformed path throws instead of emitting: an unknown command or tone, a
 *    point or arc count that does not match cmd, a number that is not finite, an unfilled path with no stroke, a
 *    stroke with no width, a `measure`, or a `d` string. (The plan's first sketch, {t:'path', d, ...} with `d`
 *    passed through untouched, could not be fitted or shrunk with the rest of a shape, so it was replaced before
 *    WS-C merged p2-B1.)
 *  - So createKit() holds every global isogen.js defines plus `path`.
 *
 *  Late binding differs from isogen.js. The JavaScript resolves its globals when a function runs, so patching pal or
 *  poly there changes every caller. Here the functions call each other through closures bound when createKit() runs:
 *  assigning kit.pal or kit.poly changes what a definition file sees when it names that global, but not what
 *  buildIcon, box, emit and the rest call (scripts/check-kit-golden.ts pins this). Extend the kit by composing its
 *  functions, as WS-C's lib/shapes/kit/primitives.ts will, never by patching its properties.
 *
 *  No eval, Function or node:vm here: the port runs on request paths. */

export type Pt=[number,number];
export type V3=[number,number,number];
/** A 3-D transform applied to a corner before projection (rotU, rotW, or a definition's own). */
export type Transform3=(u:number,v:number,w:number)=>number[];
export type PaletteToken='face'|'mid'|'shade'|'stroke'|'detail'|'mark'|'plate'|'none'|'white'|'ink'|'card'|'hot'|'go'|'gold'|'goldEdge';
/** What pal() returns: a colour (or `none`) for every tone a shape can name. */
export type KitPalette=Record<PaletteToken,string>;
export type FamilyTones={face:string;mid:string;shade:string;stroke:string;detail:string;active:string};
/** Timing a motion (or a morph group) may carry; read by timing(). */
export type Timing={dur?:string;begin?:string|number;linear?:boolean};
export interface AnimOpts extends Timing{k?:number[];raw?:boolean;[key:string]:unknown}
/** translate, in world units (or px when raw) */
export interface AnimT extends AnimOpts{t:'T';v:number[][]}
/** scale about the group's origin */
export interface AnimS extends AnimOpts{t:'S';v:number[]}
/** any other attribute (opacity) */
export interface AnimA extends AnimOpts{t:'A';attr:string;v:(number|string)[]}
export type Anim=AnimT|AnimS|AnimA;
export type ShapeKind='poly'|'line'|'circ'|'ring'|'cyl'|'g'|'path';
/** One drawable, or a group of them. A single open record, as in isogen.js: which fields matter depends on `t`, and
 *  definitions may attach their own. */
export interface Shape extends Timing{
 t:ShapeKind;
 /** poly, line */
 pts?:Pt[];
 /** palette tokens */
 fill?:string;stroke?:string|null;w?:number;dashed?:boolean;
 /** line: draw with a dash array as long as the line (a stroke that draws itself), recorded under this name */
 measure?:string;
 /** circ, ring */
 c?:Pt;r?:number;rx?:number;ry?:number;
 /** cyl */
 top?:Pt;bot?:Pt;side?:string;face?:string;
 /** path (with pts): one letter per segment, M L Q C A Z, absolute; and one [rx, ry, rotation, large, sweep] per A */
 cmd?:string;arcs?:number[][];
 /** g */
 cls?:string;ch?:Shape[];alts?:Shape[][];mk?:number[];anim?:Anim[];origin?:Pt;center?:boolean;path?:Pt[];
 hidden?:boolean;motionOnly?:boolean;
 [key:string]:unknown;
}
export type ShapeOpts=Partial<Shape>;
/** One segment of path(), in absolute coordinates: a move, a line, a quadratic or cubic Bézier (control points, then
 *  the end point), an elliptical arc (SVG's rx, ry, x-axis rotation in degrees, large-arc and sweep flags, end point),
 *  or a close. */
export type PathSeg=['M',Pt]|['L',Pt]|['Q',Pt,Pt]|['C',Pt,Pt,Pt]|['A',number,number,number,0|1,0|1,Pt]|['Z'];
export type BoxOpts={left?:string;right?:string;top?:string;stroke?:string|null;w?:number};
export type Profile=number[][];
/** What layout() hands an ANIM function. */
export type AnimContext={scale:number;m:Record<string,number>;find:(cls:string)=>Shape|null};
export type IconDef={build:()=>Shape[];family:Family|string;label?:string;group?:string;size?:number;[key:string]:unknown};
export type AnimDef=(x:AnimContext)=>Record<string,Anim[]>;
export type Layout={shapes:Shape[];scale:number;span:number};

export function createKit(){
 /* isogen.js:7-9 */
 const C=Math.cos(Math.PI/6);
 function P(u:number,v:number,w?:number):Pt{w=w||0;return [(u-v)*C,(u+v)/2-w];}
 function round(n:number){return Math.round(n*100)/100;}

 /* ---------- palette (isogen.js:11-35) ---------- */
 const FAM:Record<Family,{l:FamilyTones;d:FamilyTones}>={
  blue:  {l:{face:'#f3f7fc',mid:'#dbe8f7',shade:'#b0cbea',stroke:'#3c76b9',detail:'#357ac9',active:'#4d8acf'},
          d:{face:'#313f55',mid:'#3e5271',shade:'#4c688c',stroke:'#8bbaee',detail:'#80b7f3',active:'#75a6dd'}},
  violet:{l:{face:'#f7f5fc',mid:'#e9e4f6',shade:'#cdc1ea',stroke:'#7861b9',detail:'#8060c9',active:'#8f73cf'},
          d:{face:'#393a54',mid:'#4e4a6f',shade:'#645b8a',stroke:'#b5a3eb',detail:'#b49aef',active:'#a38dd9'}},
  teal:  {l:{face:'#f2f8f8',mid:'#d9ebeb',shade:'#a8d2d2',stroke:'#2b8588',detail:'#208c8c',active:'#3b9a9a'},
          d:{face:'#2e414e',mid:'#385862',shade:'#437078',stroke:'#7ac7cb',detail:'#6bc7c7',active:'#62b4b6'}},
  amber: {l:{face:'#fbf7f2',mid:'#f0e3cd',shade:'#e5ccaa',stroke:'#a97935',detail:'#bd7d24',active:'#c58d3e'},
          d:{face:'#413f40',mid:'#5d5448',shade:'#7a6950',stroke:'#ddbb85',detail:'#e6b86f',active:'#cfa768'}},
 };
 /** The six art states (lib/shapes/types.ts ART_STATES); isogen.js had the first four. */
 const STATES:string[]=[...ART_STATES];
 function pal(family:string,state:string):KitPalette{
  if(isMonoState(state))return Object.assign({},MONO[state]);
  const isDark=state.indexOf('dark')===0,act=state.indexOf('active')>-1;
  const b=FAM[family as Family][isDark?'d':'l'];
  return {face:act?b.active:b.face,mid:b.mid,shade:b.shade,stroke:b.stroke,
   detail:act?(isDark?'#111722':'#ffffff'):b.detail,mark:b.detail,plate:b.face,
   none:'none',white:isDark?'#e8edf5':'#ffffff',ink:isDark?'#0b0f16':'#2a3442',
   /* card: a moving sheet / dial / paper. Light = the face tint; dark = a light tint so it
      never sinks into the body it moves against. */
   card:isDark?(act?'#e8edf5':({blue:'#c9dbf1',violet:'#d8cff3',teal:'#c5e3e3',amber:'#efdcbc'} as Record<string,string>)[family]):b.face,
   hot:isDark?'#ef8a70':'#c4462d',go:isDark?'#74c78d':'#378a52',
   /* gold: money. Only coins use it, in every family, so cash reads the same everywhere. */
   gold:isDark?'#e9c05a':'#dcae3c',goldEdge:isDark?'#b8893a':'#a97d22'};
 }

 /* ---------- primitives (isogen.js:37-93) ---------- */
 function poly(pts:Pt[],fill?:string|null,stroke?:string|null,w?:number,o?:ShapeOpts):Shape{return Object.assign({t:'poly' as const,pts:pts,fill:fill||'face',stroke:stroke===undefined?'stroke':stroke,w:w||1.7},o||{});}
 function line(pts:Pt[],stroke?:string|null,w?:number,o?:ShapeOpts):Shape{return Object.assign({t:'line' as const,pts:pts,stroke:stroke||'detail',w:w||2.2},o||{});}
 function dot(p:Pt,r:number,fill?:string|null,o?:ShapeOpts):Shape{return Object.assign({t:'circ' as const,c:p,r:r,fill:fill||'detail',stroke:null,w:0},o||{});}
 function circ(p:Pt,r:number,fill?:string|null,stroke?:string|null,w?:number,o?:ShapeOpts):Shape{return Object.assign({t:'circ' as const,c:p,r:r,fill:fill||'none',stroke:stroke||'detail',w:w||2.4},o||{});}
 function ring(p:Pt,r:number,stroke?:string|null,w?:number,o?:ShapeOpts):Shape{return Object.assign({t:'ring' as const,c:p,rx:1.2247*r,ry:0.7071*r,stroke:stroke||'detail',w:w||2.2},o||{});}
 /* WS-B addition: a curve whose geometry layout() can move (the header says how it is stored, measured and drawn). */
 function path(segs:PathSeg[],fill?:string|null,stroke?:string|null,w?:number,o?:ShapeOpts):Shape{
  const pts:Pt[]=[],arcs:number[][]=[];let cmd='';
  segs.forEach(function(g){
   cmd+=g[0];
   if(g[0]==='A'){arcs.push([g[1],g[2],g[3],g[4],g[5]]);pts.push(g[6]);}
   else for(let i=1;i<g.length;i++)pts.push(g[i] as Pt);
  });
  return Object.assign({t:'path' as const,pts:pts,cmd:cmd,arcs:arcs,fill:fill||'face',stroke:stroke===undefined?'stroke':stroke,w:w||1.7},o||{});
 }
 function G(cls:string|undefined,ch:Shape|Shape[],o?:ShapeOpts):Shape{return Object.assign({t:'g' as const,cls:cls,ch:([] as Shape[]).concat(ch)},o||{});}
 function cyl(u:number,v:number,w0:number,r:number,h:number,o?:ShapeOpts):Shape{
  return Object.assign({t:'cyl' as const,top:P(u,v,w0+h),bot:P(u,v,w0),rx:1.2247*r,ry:0.7071*r,side:'mid',face:'face'},o||{});
 }
 /* a box whose corners may pass through a 3-D transform before projection (tilting arms, beams) */
 function boxT(u0:number,v0:number,w0:number,du:number,dv:number,dw:number,tf:Transform3|null|undefined,o?:BoxOpts):Shape[]{
  o=o||{};const u1=u0+du,v1=v0+dv,w1=w0+dw;
  function Q(u:number,v:number,w:number){const q=tf?tf(u,v,w):[u,v,w];return P(q[0],q[1],q[2]);}
  return [
   poly([Q(u0,v1,w1),Q(u1,v1,w1),Q(u1,v1,w0),Q(u0,v1,w0)],o.left||'mid',o.stroke,o.w),
   poly([Q(u1,v0,w1),Q(u1,v1,w1),Q(u1,v1,w0),Q(u1,v0,w0)],o.right||'shade',o.stroke,o.w),
   poly([Q(u0,v0,w1),Q(u1,v0,w1),Q(u1,v1,w1),Q(u0,v1,w1)],o.top||'face',o.stroke,o.w),
  ];
 }
 function box(u0:number,v0:number,w0:number,du:number,dv:number,dw:number,o?:BoxOpts){return boxT(u0,v0,w0,du,dv,dw,null,o);}
 /* a box under a LARGE rotation: all six faces are emitted in a fixed order so poses can morph;
    faces turned away from the viewer collapse to a point (butt caps: nothing renders). */
 function boxR(u0:number,v0:number,w0:number,du:number,dv:number,dw:number,tf:Transform3,o?:BoxOpts):Shape[]{
  o=o||{};const u1=u0+du,v1=v0+dv,w1=w0+dw,o3=tf(0,0,0);
  const F:[number[],number[][],string][]=[
   [[0,1,0], [[u0,v1,w1],[u1,v1,w1],[u1,v1,w0],[u0,v1,w0]],o.left||'mid'],
   [[1,0,0], [[u1,v0,w1],[u1,v1,w1],[u1,v1,w0],[u1,v0,w0]],o.right||'shade'],
   [[0,0,1], [[u0,v0,w1],[u1,v0,w1],[u1,v1,w1],[u0,v1,w1]],o.top||'face'],
   [[0,-1,0],[[u0,v0,w1],[u1,v0,w1],[u1,v0,w0],[u0,v0,w0]],o.left||'mid'],
   [[-1,0,0],[[u0,v0,w1],[u0,v1,w1],[u0,v1,w0],[u0,v0,w0]],o.right||'shade'],
   [[0,0,-1],[[u0,v0,w0],[u1,v0,w0],[u1,v1,w0],[u0,v1,w0]],o.top||'face']];
  const ob=o;
  return F.map(function(f){
   let n=tf(f[0][0],f[0][1],f[0][2]);n=[n[0]-o3[0],n[1]-o3[1],n[2]-o3[2]];
   let q=f[1].map(function(p){const t=tf(p[0],p[1],p[2]);return P(t[0],t[1],t[2]);});
   if(n[0]+n[1]+n[2]<=0.02){const cx=(q[0][0]+q[2][0])/2,cy=(q[0][1]+q[2][1])/2;q=[[cx,cy],[cx,cy],[cx,cy],[cx,cy]];}
   return poly(q,f[2],ob.stroke,ob.w);
  });
 }
 /* the part of a box that lies outside a body, along one axis: what is still visible while the
    box enters (or leaves) a volume through that face. Collapses to a point when fully inside. */
 function clipBox(u0:number,v0:number,w0:number,du:number,dv:number,dw:number,axis:'u'|'v'|'w',lo:number,hi:number,o?:BoxOpts){
  const s:Record<'u'|'v'|'w',number[]>={u:[u0,du],v:[v0,dv],w:[w0,dw]},r=s[axis],a=Math.max(r[0],lo),b=Math.min(r[0]+r[1],hi);
  if(b-a<0.05){const p=Math.min(Math.max(r[0],lo),hi);s[axis]=[p,0];s.u=[s.u[0],axis==='u'?0:0];s.v=[s.v[0],0];s.w=[s.w[0],0];s[axis]=[p,0];}
  else s[axis]=[a,b-a];
  return box(s.u[0],s.v[0],s.w[0],s.u[1],s.v[1],s.w[1],o);
 }
 /* a rect on the +u face clipped to w >= lo (marks riding on a box that is entering a slot) */
 function clipRectU(v0:number,v1:number,w0:number,w1:number,lo:number,u:number,fill?:string|null){const a=Math.max(w0,lo),b=Math.max(w1,lo);return onU([[v0,a],[v1,a],[v1,b],[v0,b]],u,fill);}
 function cube(u:number,v:number,w0:number,s:number,h?:number,o?:BoxOpts){return box(u,v,w0,s,s,h===undefined?s:h,o);}
 function solid(c:string):BoxOpts{return {top:c,left:c,right:c};}          // one-colour box (tokens, marks)
 function stepU(n:number):Pt{return [n*C,n/2];}
 function stepV(n:number):Pt{return [-n*C,n/2];}
 function rotU(cv:number,cw:number,deg:number):Transform3{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return function(u,v,w){const dv=v-cv,dw=w-cw;return [u,cv+dv*c-dw*s,cw+dv*s+dw*c];};}
 function rotW(cu:number,cv:number,deg:number):Transform3{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return function(u,v,w){const du=u-cu,dv=v-cv;return [cu+du*c-dv*s,cv+du*s+dv*c,w];};}

 /* ---------- flat marks on a plane (isogen.js:95-104) ----------
    profiles are 2-D; onU puts a (v,w) profile on the plane u = const (the right-hand face),
    onV a (u,w) profile on v = const (the left-hand face), onW a (u,v) profile on w = const (top). */
 function onU(pr:Profile,u:number,fill?:string|null,stroke?:string|null,w?:number){return poly(pr.map(function(p){return P(u,p[0],p[1]);}),fill,stroke===undefined?null:stroke,w);}
 function onV(pr:Profile,v:number,fill?:string|null,stroke?:string|null,w?:number){return poly(pr.map(function(p){return P(p[0],v,p[1]);}),fill,stroke===undefined?null:stroke,w);}
 function onW(pr:Profile,w0:number,fill?:string|null,stroke?:string|null,w?:number){return poly(pr.map(function(p){return P(p[0],p[1],w0);}),fill,stroke===undefined?null:stroke,w);}
 /* thin upright plate facing +u: back copy in shade, front in fill */
 function plateU(pr:Profile,u:number,d:number,fill?:string|null){return [onU(pr,u-d,'shade','stroke'),onU(pr,u,fill,'stroke')];}
 /* thin flat plate lying on the ground */
 function plateW(pr:Profile,w0:number,t:number,fill?:string|null){return [onW(pr,w0,'shade','stroke'),onW(pr,w0+t,fill,'stroke')];}

 /* ---------- extruded profile lying flat (hex nut, wedge) (isogen.js:106-121) ---------- */
 function polyArea(pts:Profile){let a=0;for(let i=0;i<pts.length;i++){const b=pts[(i+1)%pts.length];a+=pts[i][0]*b[1]-b[0]*pts[i][1];}return a/2;}
 function prism(profile:Profile,w0:number,h:number,o?:BoxOpts){
  o=o||{};
  const pr=polyArea(profile)<0?profile.slice().reverse():profile.slice(),out:Shape[]=[],w1=w0+h,walls:{quad:Pt[];depth:number;fill:string}[]=[];
  for(let i=0;i<pr.length;i++){
   const A=pr[i],B=pr[(i+1)%pr.length],nu=B[1]-A[1],nv=-(B[0]-A[0]);
   if(nu+nv<=0)continue;
   walls.push({quad:[P(A[0],A[1],w1),P(B[0],B[1],w1),P(B[0],B[1],w0),P(A[0],A[1],w0)],
    depth:(A[0]+A[1]+B[0]+B[1])/4,fill:nv>nu?(o.left||'mid'):(o.right||'shade')});
  }
  walls.sort(function(a,b){return a.depth-b.depth;});
  walls.forEach(function(w){out.push(poly(w.quad,w.fill));});
  out.push(poly(pr.map(function(p){return P(p[0],p[1],w1);}),o.top||'face'));
  return out;
 }

 /* ---------- 2-D profiles, centred on origin (isogen.js:123-146) ---------- */
 function circleP(r:number,n?:number,cx?:number,cy?:number){n=n||24;cx=cx||0;cy=cy||0;const p:Pt[]=[];
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}return p;}
 function rectP(w:number,h:number,cx?:number,cy?:number):Pt[]{cx=cx||0;cy=cy||0;return [[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]];}
 function hexP(r:number){return circleP(r,6);}
 function gearP(r:number,teeth:number,depth:number){const p:Pt[]=[],n=teeth*4;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=Math.floor(i/2)%2,rr=r+(k?depth:-depth);p.push([rr*Math.cos(a),rr*Math.sin(a)]);}return p;}
 function arrowP(len:number,shaft:number,head:number,headLen:number):Pt[]{const t=len/2,s=shaft/2,hh=head/2;
  return [[-t,-s],[t-headLen,-s],[t-headLen,-hh],[t,0],[t-headLen,hh],[t-headLen,s],[-t,s]];}
 function rot2(pr:Profile,deg:number,cx?:number,cy?:number){const ox=cx||0,oy=cy||0,a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return pr.map(function(p):Pt{const x=p[0]-ox,y=p[1]-oy;return [ox+x*c-y*s,oy+x*s+y*c];});}
 function shift2(pr:Profile,dx:number,dy:number){return pr.map(function(p):Pt{return [p[0]+dx,p[1]+dy];});}
 function thickPath(pts:Profile,t:number){
  const h=t/2,L:Pt[]=[],Rt:Pt[]=[];
  function nrm(a:number[],b:number[]){const dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1;return [dx/m,dy/m];}
  for(let i=0;i<pts.length;i++){
   const d0=i>0?nrm(pts[i-1],pts[i]):null,d1=i<pts.length-1?nrm(pts[i],pts[i+1]):null;let n:number[],k=1;
   if(!d0)n=[-d1![1],d1![0]];else if(!d1)n=[-d0[1],d0[0]];
   else{const mx=d0[0]+d1[0],my=d0[1]+d1[1],mm=Math.hypot(mx,my)||1;n=[-my/mm,mx/mm];
    const c=n[0]*(-d1[1])+n[1]*d1[0];k=Math.min(3,1/Math.max(0.35,Math.abs(c)));}
   L.push([pts[i][0]+n[0]*h*k,pts[i][1]+n[1]*h*k]);Rt.push([pts[i][0]-n[0]*h*k,pts[i][1]-n[1]*h*k]);
  }
  return L.concat(Rt.reverse());
 }

 /* ---------- morph: a group whose geometry is re-drawn per pose (isogen.js:148-154) ----------
    fn(param) must return a FLAT list of poly / line / circ with identical structure for every
    param. Pose 0 is the still. k are keyTimes for the poses. */
 function morph<T>(cls:string,fn:(param:T)=>Shape[],params:T[],k:number[],o?:ShapeOpts):Shape{
  const poses=params.map(fn);
  return Object.assign(G(cls,poses[0]),{alts:poses.slice(1),mk:k},o||{});
 }

 /* ---------- fit to one flat coordinate space (isogen.js:156-207) ---------- */
 function walk(sh:Shape[],fn:(s:Shape)=>void):void{sh.forEach(function(s){if(s.t==='g'){walk(s.ch!,fn);(s.alts||[]).forEach(function(a){walk(a,fn);});}else fn(s);});}
 function walkG(sh:Shape[],fn:(g:Shape)=>void):void{sh.forEach(function(s){if(s.t==='g'){fn(s);walkG(s.ch!,fn);}});}
 function countShapes(shapes:Shape[]):number{let n=0;shapes.forEach(function(s){if(s.t==='g')n+=countShapes(s.ch!);else if(!s.hidden)n++;});return n;}
 function bbox(shapes:Shape[]){
  const b=[1e9,1e9,-1e9,-1e9];
  function add(x:number,y:number){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;}
  walk(shapes,function(s){
   if(s.t==='path'){pathExtent(s,add);return;}   // WS-B addition: the drawn curve, not its control points
   if(s.pts)s.pts.forEach(function(p){add(p[0],p[1]);});
   if(s.t==='cyl'){add(s.top![0]-s.rx!,s.top![1]-s.ry!);add(s.top![0]+s.rx!,s.bot![1]+s.ry!);}
   if(s.t==='ring'){add(s.c![0]-s.rx!,s.c![1]-s.ry!);add(s.c![0]+s.rx!,s.c![1]+s.ry!);}
   if(s.t==='circ'){add(s.c![0]-s.r!,s.c![1]-s.r!);add(s.c![0]+s.r!,s.c![1]+s.r!);}
  });
  return b;
 }
 function fit(shapes:Shape[],target:number){
  const b=bbox(shapes),s=target/Math.max(b[2]-b[0],b[3]-b[1]);
  const dx=-(b[0]+b[2])/2*s,dy=-(b[1]+b[3])/2*s,T=function(p:Pt):Pt{return [round(p[0]*s+dx),round(p[1]*s+dy)];};
  walk(shapes,function(o){
   if(o.pts)o.pts=o.pts.map(T);
   if(o.t==='cyl'){o.top=T(o.top!);o.bot=T(o.bot!);o.rx=round(o.rx!*s);o.ry=round(o.ry!*s);}
   if(o.t==='ring'){o.c=T(o.c!);o.rx=round(o.rx!*s);o.ry=round(o.ry!*s);}
   if(o.t==='circ'){o.c=T(o.c!);o.r=round(o.r!*s);}
   /* WS-B addition: a path's pts moved above; its arc radii scale and round as a ring's do. Rotation and the flags
      do not change under a uniform scale. */
   if(o.t==='path')o.arcs=o.arcs!.map(function(a){return [round(a[0]*s),round(a[1]*s),a[2],a[3],a[4]];});
  });
  walkG(shapes,function(g){if(g.path)g.path=g.path.map(T);});
  return s;
 }
 function shiftAll(shapes:Shape[],dx:number,dy:number){
  const T=function(p:Pt):Pt{return [round(p[0]+dx),round(p[1]+dy)];};
  walk(shapes,function(o){
   if(o.pts)o.pts=o.pts.map(T);
   if(o.t==='cyl'){o.top=T(o.top!);o.bot=T(o.bot!);}
   if(o.t==='ring'||o.t==='circ')o.c=T(o.c!);
  });
  walkG(shapes,function(g){if(g.path)g.path=g.path.map(T);});
 }
 function motionBBox(shapes:Shape[],S:number){
  const b=bbox(shapes).slice();
  function acc(x0:number,y0:number,x1:number,y1:number){if(x0<b[0])b[0]=x0;if(y0<b[1])b[1]=y0;if(x1>b[2])b[2]=x1;if(y1>b[3])b[3]=y1;}
  walkG(shapes,function(g){
   if(!g.anim)return;
   const gb=bbox([g]);
   g.anim.forEach(function(a){
    if(a.t==='T')a.v.forEach(function(v){const dx=a.raw?v[0]:v[0]*S,dy=a.raw?v[1]:v[1]*S;acc(gb[0]+dx,gb[1]+dy,gb[2]+dx,gb[3]+dy);});
    if(a.t==='S'){const m=Math.max.apply(null,a.v),cx=(gb[0]+gb[2])/2,cy=(gb[1]+gb[3])/2;
     acc(cx+(gb[0]-cx)*m,cy+(gb[1]-cy)*m,cx+(gb[2]-cx)*m,cy+(gb[3]-cy)*m);}
   });
  });
  return b;
 }
 function pathD(pts:number[][],close?:boolean){return pts.map(function(p,i){return (i?'L':'M')+p[0]+' '+p[1];}).join('')+(close?'Z':'');}
 function plen(pts:number[][]){let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return round(L);}

 /* ---------- WS-B addition: what a path needs (none of this is in isogen.js) ---------- */
 /** How many entries of pts each command takes: its control points, then its end point. */
 const PATH_POINTS:Record<string,number>={M:1,L:1,Q:2,C:3,A:1,Z:0};
 function pathFail(why:string):never{throw new Error('kit path: '+why);}
 function finite(n:unknown):n is number{return typeof n==='number'&&isFinite(n);}
 /** Throws unless s is a well-formed path: cmd from the closed set, counts that match it, finite numbers, 0/1 flags. */
 function pathCheck(s:Shape):void{
  if(s.d!==undefined)pathFail('a d string is not accepted; give the geometry as numbers through path()');
  if(s.measure!==undefined)pathFail('measure is for line()');
  const cmd=s.cmd,pts=s.pts,arcs=s.arcs;
  if(typeof cmd!=='string'||!/^M[MLQCAZ]*$/.test(cmd))pathFail('cmd is M followed by M, L, Q, C, A or Z');
  if(!Array.isArray(pts)||!Array.isArray(arcs))pathFail('pts and arcs are arrays');
  let n=0,a=0;for(const c of cmd){n+=PATH_POINTS[c];if(c==='A')a++;}
  if(pts.length!==n)pathFail(cmd+' takes '+n+' points, not '+pts.length);
  if(arcs.length!==a)pathFail(cmd+' takes '+a+' arcs, not '+arcs.length);
  pts.forEach(function(p){if(!Array.isArray(p)||!finite(p[0])||!finite(p[1]))pathFail('every point is two finite numbers');});
  arcs.forEach(function(r){if(!Array.isArray(r)||r.length!==5||!finite(r[0])||!finite(r[1])||r[0]<0||r[1]<0||!finite(r[2])||(r[3]!==0&&r[3]!==1)||(r[4]!==0&&r[4]!==1))
   pathFail('every arc is [rx, ry, rotation, large, sweep] with finite radii that are not negative and flags of 0 or 1');});
 }
 /** A path's d, built from its numbers and formatted as pathD formats a poly's (and cyl its arcs). */
 function pathData(s:Shape):string{
  pathCheck(s);
  const pts=s.pts!,arcs=s.arcs!;let i=0,a=0,d='';
  for(const c of s.cmd!){
   d+=c;
   if(c==='A'){const r=arcs[a++];d+=r[0]+' '+r[1]+' '+r[2]+' '+r[3]+' '+r[4]+' ';}
   for(let k=0;k<PATH_POINTS[c];k++){const p=pts[i++];d+=(k?' ':'')+p[0]+' '+p[1];}
  }
  return d;
 }
 /** Adds the drawn extent of a path to a bbox: every end point, and the extrema of each Bézier and arc. */
 function pathExtent(s:Shape,add:(x:number,y:number)=>void){
  pathCheck(s);
  const pts=s.pts!,arcs=s.arcs!;let i=0,a=0,cur:Pt=pts[0],start:Pt=pts[0];
  for(const c of s.cmd!){
   if(c==='Z'){cur=start;continue;}
   const q=pts.slice(i,i+PATH_POINTS[c]),end=q[q.length-1];i+=q.length;
   if(c==='M')start=end;
   else if(c==='Q'||c==='C')bezierExtrema([cur].concat(q),add);
   else if(c==='A')arcExtrema(cur,arcs[a++],end,add);
   add(end[0],end[1]);cur=end;
  }
 }
 /** The points where a quadratic (3 points) or cubic (4 points) Bézier turns in x or in y. */
 function bezierExtrema(b:Pt[],add:(x:number,y:number)=>void){
  const at=function(t:number):Pt{const m=1-t;
   return b.length===3?[m*m*b[0][0]+2*m*t*b[1][0]+t*t*b[2][0],m*m*b[0][1]+2*m*t*b[1][1]+t*t*b[2][1]]
    :[m*m*m*b[0][0]+3*m*m*t*b[1][0]+3*m*t*t*b[2][0]+t*t*t*b[3][0],m*m*m*b[0][1]+3*m*m*t*b[1][1]+3*m*t*t*b[2][1]+t*t*t*b[3][1]];};
  for(let k=0;k<2;k++){
   const ts:number[]=[];
   if(b.length===3){const den=b[0][k]-2*b[1][k]+b[2][k];if(den!==0)ts.push((b[0][k]-b[1][k])/den);}
   else{
    /* B'(t)/3 = A t^2 + B t + C over the differences of the control points; the stable form of the roots */
    const p=b[1][k]-b[0][k],q=b[2][k]-b[1][k],r=b[3][k]-b[2][k],A=p-2*q+r,B=2*(q-p),Cq=p;
    if(A===0){if(B!==0)ts.push(-Cq/B);}
    else{const disc=B*B-4*A*Cq;if(disc>=0){const h=-0.5*(B+(B<0?-1:1)*Math.sqrt(disc));if(h!==0)ts.push(h/A,Cq/h);}}
   }
   ts.forEach(function(t){if(t>0&&t<1){const e=at(t);add(e[0],e[1]);}});
  }
 }
 /** The points where an SVG arc from p to e turns in x or in y: its centre form (SVG 1.1 implementation notes F.6.5,
  *  with the radius correction of F.6.6), then the ellipse's four extreme angles that lie inside the sweep. */
 function arcExtrema(p:Pt,r:number[],e:Pt,add:(x:number,y:number)=>void){
  let rx=r[0],ry=r[1];
  if(rx===0||ry===0||(p[0]===e[0]&&p[1]===e[1]))return;          // drawn as a straight line, or not drawn
  const phi=r[2]*Math.PI/180,cs=Math.cos(phi),sn=Math.sin(phi);
  const hx=(p[0]-e[0])/2,hy=(p[1]-e[1])/2,x1=cs*hx+sn*hy,y1=-sn*hx+cs*hy;
  const lam=x1*x1/(rx*rx)+y1*y1/(ry*ry);if(lam>1){const m=Math.sqrt(lam);rx*=m;ry*=m;}
  const num=rx*rx*ry*ry-rx*rx*y1*y1-ry*ry*x1*x1,den=rx*rx*y1*y1+ry*ry*x1*x1;
  const f=(r[3]===r[4]?-1:1)*Math.sqrt(Math.max(0,num/den)),cxp=f*rx*y1/ry,cyp=-f*ry*x1/rx;
  const cx=cs*cxp-sn*cyp+(p[0]+e[0])/2,cy=sn*cxp+cs*cyp+(p[1]+e[1])/2;
  const ux=(x1-cxp)/rx,uy=(y1-cyp)/ry,vx=(-x1-cxp)/rx,vy=(-y1-cyp)/ry,TAU=2*Math.PI;
  const t1=Math.atan2(uy,ux);let dt=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);
  if(r[4]===0&&dt>0)dt-=TAU;else if(r[4]===1&&dt<0)dt+=TAU;
  const tx=Math.atan2(-ry*sn,rx*cs),ty=Math.atan2(ry*cs,rx*sn);
  [tx,tx+Math.PI,ty,ty+Math.PI].forEach(function(t){
   const off=dt>=0?t-t1:t1-t;
   if(((off%TAU)+TAU)%TAU<=Math.abs(dt))add(cx+rx*cs*Math.cos(t)-ry*sn*Math.sin(t),cy+rx*sn*Math.cos(t)+ry*cs*Math.sin(t));
  });
 }
 /** A tone of the palette, or a throw: a path never writes `undefined` into the output. */
 function pathTone(p:Record<string,string>,token:unknown):string{
  const v=typeof token==='string'&&Object.prototype.hasOwnProperty.call(p,token)?p[token]:undefined;
  return typeof v==='string'?v:pathFail('unknown tone '+JSON.stringify(token));
 }
 function pathWidth(s:Shape):number{return finite(s.w)&&s.w>0?s.w:pathFail('a stroked path needs a stroke width above 0');}

 /* ---------- motion vocabulary, SMIL (isogen.js:209-234) ---------- */
 const DUR='3.6s',EASE='.45 0 .25 1';
 function tr(v:number[][],o?:AnimOpts):AnimT{return Object.assign({t:'T' as const,v:v},o||{});}          // translate, world units
 function trr(v:number[][],o?:AnimOpts):AnimT{return Object.assign({t:'T' as const,v:v,raw:true},o||{});} // translate, px
 function op(v:(number|string)[],o?:AnimOpts):AnimA{return Object.assign({t:'A' as const,attr:'opacity',v:v},o||{});}
 function scA(v:number[],o?:AnimOpts):AnimS{return Object.assign({t:'S' as const,v:v},o||{});}
 const BEAT=[0.3,1,0.45,0.3],BEATK=[0,0.45,0.72,1];
 function timing(a:Timing,k?:number[]){
  return ' dur="'+(a.dur||DUR)+'" repeatCount="indefinite"'+(a.begin?' begin="'+a.begin+'"':'')+
   (k?' keyTimes="'+k.join(';')+'"':'')+
   (k?(a.linear?' calcMode="linear"':' calcMode="spline" keySplines="'+k.slice(1).map(function(){return EASE;}).join(';')+'"'):'');
 }
 function animEl(a:Anim,S:number){
  const common=timing(a,a.k);
  if(a.t==='T')return '<animateTransform attributeName="transform" type="translate" values="'+
   a.v.map(function(v){return a.raw?(round(v[0])+' '+round(v[1])):(round(v[0]*S)+' '+round(v[1]*S));}).join(';')+'"'+common+'/>';
  if(a.t==='S')return '<animateTransform attributeName="transform" type="scale" values="'+a.v.join(';')+'"'+common+'/>';
  return '<animate attributeName="'+a.attr+'" values="'+a.v.join(';')+'"'+common+'/>';
 }
 /* shared moves */
 function travel(vec:number[],o?:AnimOpts){o=o||{};return [tr([[0,0],vec],Object.assign({k:[0,1]},o)),op([0,1,1,0],Object.assign({k:[0,0.12,0.8,1],linear:true},o))];}
 function lift(dy:number,k?:number[]|null,o?:AnimOpts){return [tr([[0,0],[0,-dy],[0,-dy],[0,0],[0,0]],Object.assign({k:k||[0,0.25,0.55,0.8,1]},o||{}))];}
 function press(dy:number,k?:number[]|null,o?:AnimOpts){return [tr([[0,0],[0,0],[0,dy],[0,0],[0,0]],Object.assign({k:k||[0,0.3,0.4,0.55,1]},o||{}))];}
 function dropIn(h:number,k?:number[]|null,o?:AnimOpts){const kk=k||[0,0.4,0.8,1],oo=o||{};
  return [tr([[0,-h],[0,0],[0,0],[0,0]],Object.assign({k:kk},oo)),op([0,1,1,0],Object.assign({k:kk,linear:true},oo))];}
 function blink(o?:AnimOpts){return [op(BEAT,Object.assign({k:BEATK},o||{}))];}

 /* ---------- emit (isogen.js:236-277) ---------- */
 function dash(s:Shape){return s.dashed?' stroke-dasharray="5 4"':'';}
 function morphEl(s:Shape,alts:Shape[],g:Shape){
  const all=[s].concat(alts),common=timing(g,g.mk);
  if(s.t==='poly'||s.t==='line')return '<animate attributeName="d" values="'+all.map(function(a){return pathD(a.pts!,s.t==='poly');}).join(';')+'"'+common+'/>';
  if(s.t==='circ')return ['cx','cy','r'].map(function(att,i){
   return '<animate attributeName="'+att+'" values="'+all.map(function(a){return i===2?a.r:a.c![i];}).join(';')+'"'+common+'/>';}).join('');
  /* WS-B addition: a path morphs like a poly; SMIL interpolates d only between the same commands */
  if(s.t==='path'){all.forEach(function(a){if(a.t!=='path'||a.cmd!==s.cmd)pathFail('every pose of a morph draws the same cmd');});
   return '<animate attributeName="d" values="'+all.map(pathData).join(';')+'"'+common+'/>';}
  return '';
 }
 function one(s:Shape,p:KitPalette,inner?:string){
  const tone=p as Record<string,string>;
  inner=inner||'';
  const close=function(tag:string){return inner?'>'+inner+'</'+tag+'>':'/>';};
  if(s.t==='poly')return '<path d="'+pathD(s.pts!,true)+'" fill="'+tone[s.fill!]+'"'+
   (s.stroke?' stroke="'+tone[s.stroke]+'" stroke-width="'+s.w+'"':'')+' stroke-linejoin="round"'+dash(s)+close('path');
  if(s.t==='line')return '<path d="'+pathD(s.pts!,false)+'" fill="none" stroke="'+tone[s.stroke!]+'" stroke-width="'+s.w+
   '" stroke-linecap="round" stroke-linejoin="round"'+(s.measure?' stroke-dasharray="'+plen(s.pts!)+'"':dash(s))+close('path');
  if(s.t==='circ')return '<circle cx="'+s.c![0]+'" cy="'+s.c![1]+'" r="'+s.r+'" fill="'+tone[s.fill!]+'"'+
   (s.stroke?' stroke="'+tone[s.stroke]+'" stroke-width="'+s.w+'"':'')+close('circle');
  if(s.t==='ring')return '<ellipse cx="'+s.c![0]+'" cy="'+s.c![1]+'" rx="'+s.rx+'" ry="'+s.ry+'" fill="none" stroke="'+tone[s.stroke!]+'" stroke-width="'+s.w+'"'+dash(s)+close('ellipse');
  if(s.t==='cyl'){
   const tx=s.top![0],ty=s.top![1],bx=s.bot![0],by=s.bot![1];
   const side='M'+(tx-s.rx!)+' '+ty+'A'+s.rx+' '+s.ry+' 0 0 0 '+(tx+s.rx!)+' '+ty+'L'+(bx+s.rx!)+' '+by+'A'+s.rx+' '+s.ry+' 0 0 1 '+(bx-s.rx!)+' '+by+'Z';
   return '<path d="'+side+'" fill="'+tone[s.side!]+'" stroke="'+p.stroke+'" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<ellipse cx="'+tx+'" cy="'+ty+'" rx="'+s.rx+'" ry="'+s.ry+'" fill="'+tone[s.face!]+'" stroke="'+p.stroke+'" stroke-width="1.7"/>';
  }
  /* WS-B addition: a path's d is built from its numbers; filled, it is written like a poly, unfilled like a line. */
  if(s.t==='path'){
   const d=pathData(s),fill=pathTone(tone,s.fill);
   if(fill==='none'){
    if(!s.stroke)pathFail('an unfilled path needs a stroke');
    return '<path d="'+d+'" fill="none" stroke="'+pathTone(tone,s.stroke)+'" stroke-width="'+pathWidth(s)+
     '" stroke-linecap="round" stroke-linejoin="round"'+dash(s)+close('path');
   }
   return '<path d="'+d+'" fill="'+fill+'"'+
    (s.stroke?' stroke="'+pathTone(tone,s.stroke)+'" stroke-width="'+pathWidth(s)+'"':'')+' stroke-linejoin="round"'+dash(s)+close('path');
  }
  return '';
 }
 function emit(shapes:Shape[],p:KitPalette,animated:boolean,S:number):string{
  return shapes.filter(function(s){return !s.hidden&&(animated||!s.motionOnly);}).map(function(s){
   if(s.t!=='g')return one(s,p);
   const kids=(animated&&s.alts)
    ?s.ch!.map(function(c,i){return one(c,p,morphEl(c,s.alts!.map(function(a){return a[i];}),s));}).join('')
    :emit(s.ch!,p,animated,S);
   if(!animated||!s.anim)return '<g>'+kids+'</g>';
   const sc=s.anim.filter(function(a){return a.t==='S';}),rest=s.anim.filter(function(a){return a.t!=='S';});let inner=kids;
   if(sc.length&&s.origin){
    inner='<g transform="translate('+s.origin[0]+' '+s.origin[1]+')"><g>'+sc.map(function(a){return animEl(a,S);}).join('')+
     '<g transform="translate('+(-s.origin[0])+' '+(-s.origin[1])+')">'+kids+'</g></g></g>';
   }
   return '<g>'+rest.map(function(a){return animEl(a,S);}).join('')+inner+'</g>';
  }).join('');
 }

 /* ---------- build (isogen.js:279-320) ---------- */
 const ICONS:Record<string,IconDef>={},ANIM:Record<string,AnimDef>={};
 const FRAME=122;
 function layout(id:string,target:number):Layout{
  const def=ICONS[id],shapes=def.build(),measures:Record<string,number>={};
  const scale=fit(shapes,target);
  walk(shapes,function(s){if(s.measure)measures[s.measure]=plen(s.pts!);});
  const x:AnimContext={scale:scale,m:measures,find:function(c){let r:Shape|null=null;walkG(shapes,function(g){if(g.cls===c)r=g;});return r;}};
  if(ANIM[id]){
   const map=ANIM[id](x);
   walkG(shapes,function(g){if(g.cls&&map[g.cls])g.anim=map[g.cls];});
   const groups:Shape[]=[];
   walkG(shapes,function(g){if(g.anim)groups.push(g);});
   /* unfilled pulse rings are motion, not substance: keep them out of the still */
   const motion=groups.filter(function(g){
    const only:Shape[]=[];(function k(list:Shape[]){list.forEach(function(s){if(s.t==='g')k(s.ch!);else if(!s.hidden)only.push(s);});})(g.ch!);
    return only.length>0&&only.every(function(s){return s.t==='ring';});
   });
   let stripped=0;motion.forEach(function(g){stripped+=countShapes(g.ch!);});
   if(countShapes(shapes)-stripped>=2)motion.forEach(function(g){g.motionOnly=true;});
  }
  const mb=motionBBox(shapes,scale);
  shiftAll(shapes,-(mb[0]+mb[2])/2,-(mb[1]+mb[3])/2);
  walkG(shapes,function(g){if(g.center){const b=bbox([g]);g.origin=[round((b[0]+b[2])/2),round((b[1]+b[3])/2)];}});
  return {shapes:shapes,scale:scale,span:Math.max(mb[2]-mb[0],mb[3]-mb[1])};
 }
 function buildIcon(id:string,state:string,animated:boolean){
  const def=ICONS[id],p=pal(def.family,state);let target=def.size||100,L=layout(id,target);
  for(let i=0;i<4&&L.span>FRAME;i++){target=target*(FRAME/L.span)*0.995;L=layout(id,target);}
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-65 -65 130 130" width="256" height="256" role="img" aria-label="'+def.label+'">'+
   '<title>'+def.label+'</title><g>'+emit(L.shapes,p,animated,L.scale)+'</g></svg>';
 }
 function buildAll(states?:readonly string[]|null){
  const out:Record<string,string>={};
  Object.keys(ICONS).forEach(function(id){
   (states||STATES).forEach(function(st){
    out['icons/clean/'+st+'/'+id+'.svg']=buildIcon(id,st,false);
    out['icons/animated/'+st+'/'+id+'.svg']=buildIcon(id,st,true);
   });
  });
  return out;
 }

 return {C,P,round,FAM,STATES,pal,
  poly,line,dot,circ,ring,path,G,cyl,boxT,box,boxR,clipBox,clipRectU,cube,solid,stepU,stepV,rotU,rotW,
  onU,onV,onW,plateU,plateW,polyArea,prism,
  circleP,rectP,hexP,gearP,arrowP,rot2,shift2,thickPath,
  morph,walk,walkG,countShapes,bbox,fit,shiftAll,motionBBox,pathD,plen,
  DUR,EASE,tr,trr,op,scA,BEAT,BEATK,timing,animEl,travel,lift,press,dropIn,blink,
  dash,morphEl,one,emit,
  ICONS,ANIM,FRAME,layout,buildIcon,buildAll};
}
export type Kit=ReturnType<typeof createKit>;
