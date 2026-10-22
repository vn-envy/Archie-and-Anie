/** The routed path grammar (docs/strategy/p3-explain-anything-plan.md 3.5, D21, D34). A route is a move, then
 *  horizontal and vertical runs, and at most the one elliptical arc a cycle's ring edge is drawn with. */
export type Point={x:number;y:number};
export type Seg={kind:'line';from:Point;to:Point}|{kind:'arc';from:Point;to:Point;rx:number;ry:number;sweep:0|1;samples:Point[]};
/** An arc is sampled at most this many times, so a label search and the canvas bounds stay bounded (D21). The radii
 *  are the Worker's limits on a stored route (presentation.ts routesFor). */
export const MAX_ARC_SAMPLES=64,MAX_ARC_RX=1500,MAX_ARC_RY=900;
/** A stored route as the renderer writes it (presentation.ts routesFor): a move, then up to 60 horizontal runs, vertical
 *  runs or ring arcs, space-separated. It accepts every route the old M/H/V pattern accepted. */
export const ROUTE_PATH=/^M-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?(?: (?:[HV]-?\d+(?:\.\d+)?|A\d+(?:\.\d+)? \d+(?:\.\d+)? 0 0 [01] -?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)){0,60}$/;
/** Sample coordinates are kept to 1/100 of a unit, so engines whose Math.sin and Math.cos differ in the last bit
 *  still read the same points. */
export const r2=(v:number)=>Math.round(v*100)/100||0;
/** An arc's samples: SVG's endpoint arc (SVG 1.1 F.6.5) in centre form, at an even count of equal angle steps, so the
 *  middle sample is the arc's midpoint and the last is its end. Only the ring arcs of D21 are read: rotation 0, the
 *  small arc, radii that reach the end without SVG's silent scaling (within 0.1%), and a finite end. Anything else
 *  throws, so a measure built on these points can never be fed an arc it has not understood. */
function arcSamples(from:Point,to:Point,rx:number,ry:number,sweep:0|1,d:string):Point[]{
 const x1=(from.x-to.x)/2,y1=(from.y-to.y)/2,lam=x1*x1/(rx*rx)+y1*y1/(ry*ry);
 // Two positive finite radii, an end that is not the start, and radii that reach it (lam is NaN for zero radii).
 if(!(rx>0&&ry>0&&rx<Infinity&&ry<Infinity&&lam>0&&lam<=1.001))throw new Error(`An arc in route "${d.slice(0,60)}" needs positive radii that reach its end.`);
 const k=(sweep?1:-1)*Math.sqrt(Math.max(0,(1-lam)/lam)),cxp=k*rx*y1/ry,cyp=-k*ry*x1/rx;
 const cx=cxp+(from.x+to.x)/2,cy=cyp+(from.y+to.y)/2;
 const angle=(ux:number,uy:number)=>Math.atan2(uy,ux);
 const t1=angle((x1-cxp)/rx,(y1-cyp)/ry);let dt=angle((-x1-cxp)/rx,(-y1-cyp)/ry)-t1;
 if(sweep&&dt<0)dt+=2*Math.PI;if(!sweep&&dt>0)dt-=2*Math.PI;
 const n=Math.min(MAX_ARC_SAMPLES,Math.max(2,2*Math.ceil(Math.abs(dt)*Math.max(rx,ry)/48)));
 const out:Point[]=[];
 for(let i=1;i<n;i++){const t=t1+dt*i/n;out.push({x:r2(cx+rx*Math.cos(t)),y:r2(cy+ry*Math.sin(t))});}
 out.push(to);return out;
}
/** The segments of a route as the router, the engines and the Worker (ROUTE_PATH) write it: tokens split by single
 *  spaces, M<x> <y>, then H<x>, V<y> or the ring arc A<rx> <ry> 0 0 <sweep> <x> <y>. Throws on any other command, any
 *  token that is not a finite number and any other spacing, so a measure built on it can never skip what it cannot
 *  read (diagram-lint's old reader silently dropped other commands). */
export function parsePath(d:string):Seg[]{
 const t=d.split(' '),out:Seg[]=[];let i=0;
 const fail=()=>{throw new Error(`Route "${d.slice(0,60)}" is not M, then H, V or A<rx> <ry> 0 0 <0|1> <x> <y>.`);};
 const num=(s=t[i++])=>{const v=s?+s:NaN;return Number.isFinite(v)?v:fail();};
 if(t[0][0]!=='M')fail();
 let at:Point={x:num(t[i++].slice(1)),y:num()};
 while(i<t.length){
  const c=t[i][0],v=t[i++].slice(1);
  if(c==='A'){
   const rx=num(v),ry=num();if(num()!==0||num()!==0)fail();
   const sweep=num() as 0|1,to={x:num(),y:num()};if(sweep!==0&&sweep!==1)fail();
   out.push({kind:'arc',from:at,to,rx,ry,sweep,samples:arcSamples(at,to,rx,ry,sweep,d)});at=to;
  }else{
   if(c!=='H'&&c!=='V')fail();
   const to=c==='H'?{x:num(v),y:at.y}:{x:at.x,y:num(v)};out.push({kind:'line',from:at,to});at=to;
  }
 }
 return out;
}
// Routed paths come back as M/H/V strings; read them back to place a label on the longest run. A route without an
// arc is read exactly as before; an arc contributes its samples.
export function pathPoints(d:string):Point[]{
 if(d.includes('A')){const s=parsePath(d);return [s[0].from,...s.flatMap(x=>x.kind==='arc'?x.samples:[x.to])];}
 const t=d.split(' ');const pts=[{x:parseFloat(t[0].slice(1)),y:parseFloat(t[1])}];
 for(let i=2;i<t.length;i++){const last=pts[pts.length-1],v=parseFloat(t[i].slice(1));pts.push(t[i][0]==='H'?{x:v,y:last.y}:{x:last.x,y:v});}return pts;}
/** The drawn length of an arc segment: the sum of its sample chords. */
export const arcLength=(s:Extract<Seg,{kind:'arc'}>)=>s.samples.reduce((sum,p,i)=>{const q=i?s.samples[i-1]:s.from;return sum+Math.hypot(p.x-q.x,p.y-q.y);},0);
