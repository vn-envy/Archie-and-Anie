import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flattenPath,flattenSvg,FLATTEN_BUDGET,type Point,type Poly} from './lib/flatten.ts';
import {kitArt,KIT_ART_IDS} from '../lib/architecture/kit-art.ts';
import {ART_STATES} from '../lib/shapes/types.ts';

/** scripts/lib/flatten.ts (docs/strategy/p3-explain-anything-plan.md 3.16; WS-0a, tag p3-0a-flatten), which
 *  diagram-lint (D34) and the screen gates (D31) measure with. Planted controls first, in this run: an unknown command
 *  throws, a <text> element throws, a Bézier past its budget throws, and the sag measure flags a chord that cuts an
 *  arc. Then every command's geometry, the sag of arcs and curves against their exact points, the element model, and
 *  every clean state of the kit art. Run: node --import tsx scripts/check-flatten.ts */
let checks=0;const ok=()=>checks++;
const T=.25;
const near=(p:Point,q:Point,e=1e-9)=>Math.abs(p.x-q.x)<=e&&Math.abs(p.y-q.y)<=e;
const segDist=(p:Point,a:Point,b:Point)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
/** The largest distance from `truth` (exact points of the curve) to the polyline. */
const sag=(truth:Point[],poly:Poly)=>{const ps=poly.closed?[...poly.points,poly.points[0]]:poly.points;let worst=0;
 for(const p of truth){let best=Infinity;for(let i=1;i<ps.length;i++)best=Math.min(best,segDist(p,ps[i-1],ps[i]));worst=Math.max(worst,best);}return worst;};
const pts=(d:string,tol=T)=>flattenPath(d,{tol}).map(p=>p.points.map(q=>[+q.x.toFixed(9),+q.y.toFixed(9)]));

// ---- Planted controls.
for(const bad of ['M0 0 B1 1','M0 0 R5','M0 0 X1 2','M0 0 L1 1 F2'])assert.throws(()=>flattenPath(bad,{tol:T}),/Unknown path command [BRXF]/,`an unknown command throws: ${bad}`);
assert.throws(()=>flattenPath('L1 1',{tol:T}),/starts with M/);assert.throws(()=>flattenPath('M0 0 L1',{tol:T}),/Expected a number/);
assert.throws(()=>flattenPath('M0 0 Z 4 4',{tol:T}),/Expected a command/);assert.throws(()=>flattenPath('M0 0 A5 5 0 2 1 9 9',{tol:T}),/arc flag/);
ok();
assert.throws(()=>flattenSvg('<g><text x="0" y="0">A</text></g>',{tol:T}),/<text> is not modelled/,'a <text> element throws');
for(const bad of ['<use href="#a"/>','<image href="x.png"/>','<g transform="translate(1 1)"><path d="M0 0H1"/></g>','<path style="fill:red" d="M0 0H1"/>','<path clip-path="url(#c)" d="M0 0H1"/>','<g><path d="M0 0H1"/>','<g></path>','<g>loose words</g>','<path d="M0 0H1"'])
 assert.throws(()=>flattenSvg(bad,{tol:T}),Error,`fails closed: ${bad}`);
ok();
const tight='M0 0 C1000000 0 -1000000 1000 0 1000';
assert.throws(()=>flattenPath(tight,{tol:1e-9,budget:64}),/ran out of its budget of 64/,'a Bézier past its budget throws');
assert.throws(()=>flattenPath(tight,{tol:1e-13}),new RegExp(`budget of ${FLATTEN_BUDGET}`),'and past the default budget');
assert.throws(()=>flattenPath('M0 0 A1000000 1000000 0 1 1 0 1',{tol:1e-9}),/budget/,'arc steps count against the budget');
assert.equal(flattenPath(tight,{tol:T}).length,1,'the same curve at a sane tolerance flattens');
ok();
// The sag measure itself: a semicircle drawn as its chord sags by its radius, so the measure must flag it.
const semi=Array.from({length:181},(_,i)=>({x:10*Math.cos(Math.PI*i/180),y:-10*Math.sin(Math.PI*i/180)}));
assert(sag(semi,{points:[{x:10,y:0},{x:-10,y:0}],closed:false})>9.99,'the sag measure flags a chord that cuts an arc');
assert.throws(()=>flattenPath('M0 0 H1',{tol:0}),/positive/);
ok();

// ---- Every command, absolute and relative, with implicit repeats and compact numbers.
assert.deepEqual(pts('M0 0 h10 v10 H0 Z'),[[[0,0],[10,0],[10,10],[0,10]]]);
assert.deepEqual(flattenPath('M0 0 h10 v10 H0 Z',{tol:T})[0].closed,true);
assert.deepEqual(pts('m1 1 2 0 0 2z m5 5 l1 0'),[[[1,1],[3,1],[3,3]],[[6,6],[7,6]]],'implicit l after m; m after z is relative to the subpath start');
assert.deepEqual(pts('M0,0L-.5.5 1e1-2'),[[[0,0],[-.5,.5],[10,-2]]],'compact numbers');
assert.deepEqual(pts('M0 0 L10 0 Z L0 10'),[[[0,0],[10,0]],[[0,0],[0,10]]],'a command after z starts a subpath at its start');
assert.deepEqual(pts('M0 0 V5 H3 v-5 h-3'),[[[0,0],[0,5],[3,5],[3,0],[0,0]]],'an open path that returns keeps its last point');
assert.deepEqual(pts('M0 0 L0 0 Z'),[[[0,0]]],'a closed path does not repeat its first point');
const cubic=pts('M0 0 C0 10 10 10 10 0 C10 -10 20 -10 20 0');
assert.deepEqual(pts('M0 0 C0 10 10 10 10 0 S20 -10 20 0'),cubic,'S reflects the last control point');
assert.deepEqual(pts('M0 0 c0 10 10 10 10 0 s10 -10 10 0'),cubic,'and relative c and s draw the same');
assert.deepEqual(pts('M0 0 Q5 10 10 0 T20 0'),pts('M0 0 Q5 10 10 0 Q15 -10 20 0'),'T reflects the last quadratic control');
assert.deepEqual(pts('M0 0 q5 10 10 0 t10 0'),pts('M0 0 Q5 10 10 0 T20 0'));
assert.deepEqual(pts('M0 0 L5 5 S10 0 10 0'),pts('M0 0 L5 5 C5 5 10 0 10 0'),'S after a line takes the current point');
assert.deepEqual(pts('M0 0 T10 0'),[[[0,0],[10,0]]],'T with no quadratic before it is a line');
assert.deepEqual(pts('M0 0 a5 5 0 0110 0'),pts('M0 0 A5 5 0 0 1 10 0'),'arc flags without separators');
assert.deepEqual(pts('M0 0 A0 5 0 0 1 10 0'),[[[0,0],[10,0]]],'a zero radius is a line');
assert.deepEqual(pts('M3 3 A5 5 0 0 1 3 3'),[[[3,3]]],'an arc to its own start draws nothing');
ok();

// ---- Sag: arcs and curves against their exact points, at two tolerances.
let sampled=0;
for(const tol of [T,.05]){
 // Circle arcs from (r,0) round the centre (0,0), every flag combination; and a rotated ellipse.
 for(const [r,large,sweep,end] of [[40,0,1,Math.PI/2],[40,1,1,3*Math.PI/2],[40,0,0,-Math.PI/2],[40,1,0,-3*Math.PI/2],[800,0,1,2.5],[3,1,1,4]] as const){
  const to={x:r*Math.cos(end),y:r*Math.sin(end)},[poly]=flattenPath(`M${r} 0 A${r} ${r} 0 ${large} ${sweep} ${to.x} ${to.y}`,{tol});
  const truth=Array.from({length:2001},(_,i)=>({x:r*Math.cos(end*i/2000),y:r*Math.sin(end*i/2000)}));
  assert(sag(truth,poly)<=tol+1e-9,`arc r=${r} ${large}${sweep} at tol ${tol}: sag ${sag(truth,poly)}`);
  assert(poly.points.every(p=>Math.abs(Math.hypot(p.x,p.y)-r)<1e-6),`arc r=${r}: every vertex on the circle`);
  assert(near(poly.points.at(-1)!,to),'ends exactly at its endpoint');
  assert(poly.points.length>=(r>=40?4:2),`arc r=${r} is sampled (${poly.points.length} points)`);sampled+=truth.length;
 }
 const phi=30*Math.PI/180,E=(t:number)=>({x:300+120*Math.cos(t)*Math.cos(phi)-50*Math.sin(t)*Math.sin(phi),y:200+120*Math.cos(t)*Math.sin(phi)+50*Math.sin(t)*Math.cos(phi)});
 const a=E(0),b=E(2),[ep]=flattenPath(`M${a.x} ${a.y} A120 50 30 0 1 ${b.x} ${b.y}`,{tol});
 assert(sag(Array.from({length:2001},(_,i)=>E(2*i/2000)),ep)<=tol+1e-9,`rotated ellipse arc at tol ${tol}`);
 // Radii too small for the endpoints are scaled up (SVG F.6.6): a half circle on the chord.
 const [up]=flattenPath('M0 0 A1 1 0 0 1 100 0',{tol});
 assert(sag(Array.from({length:2001},(_,i)=>({x:50-50*Math.cos(Math.PI*i/2000),y:-50*Math.sin(Math.PI*i/2000)})),up)<=tol+1e-9,'scaled-up radii');
 // Béziers: every control point within tol of its chord bounds the curve, so exact points stay within tol.
 const cub=(t:number,p:number[])=>{const u=1-t;return {x:u*u*u*p[0]+3*u*u*t*p[2]+3*u*t*t*p[4]+t*t*t*p[6],y:u*u*u*p[1]+3*u*u*t*p[3]+3*u*t*t*p[5]+t*t*t*p[7]};};
 for(const p of [[0,0,0,100,100,100,100,0],[0,0,300,-80,-200,80,90,10],[5,5,5,5,60,60,60,60]]){
  const [poly]=flattenPath(`M${p[0]} ${p[1]}C${p.slice(2).join(' ')}`,{tol});
  assert(sag(Array.from({length:2001},(_,i)=>cub(i/2000,p)),poly)<=tol+1e-9,`cubic ${p} at tol ${tol}`);sampled+=2001;
 }
 const [q]=flattenPath('M0 0 Q50 120 100 0',{tol});
 assert(sag(Array.from({length:2001},(_,i)=>{const t=i/2000,u=1-t;return {x:2*u*t*50+t*t*100,y:2*u*t*120};}),q)<=tol+1e-9,`quadratic at tol ${tol}`);
}
assert(flattenPath('M40 0 A40 40 0 1 1 0 -40',{tol:.05})[0].points.length>flattenPath('M40 0 A40 40 0 1 1 0 -40',{tol:T})[0].points.length,'a tighter tolerance samples more');
ok();

// ---- The element model.
const drawn=flattenSvg('<g fill="#112233" stroke="#445566" stroke-width="2"><title>t &amp; u</title><path d="M0 0H10"/><g fill="none"><circle cx="5" cy="5" r="2"/></g><rect x="0" y="0" width="10" height="4" stroke="none"/></g><ellipse cx="0" cy="0" rx="8" ry="3"/><line x1="1" y1="2" x2="3" y2="4"/><polyline points="0,0 1,1 2,0"/><polygon points="0 0 4 0 4 4"/><path d="M0 0H1"></path>',{tol:T});
assert.deepEqual(drawn.map(d=>[d.order,d.el,d.fill,d.stroke,d.width]),[[0,'path','#112233','#445566',2],[1,'circle',null,'#445566',2],[2,'rect','#112233',null,2],[3,'ellipse','#000000',null,1],[4,'line','#000000',null,1],[5,'polyline','#000000',null,1],[6,'polygon','#000000',null,1],[7,'path','#000000',null,1]],'paint order, inherited paint and SVG defaults');
assert.deepEqual(drawn.map(d=>d.polys.map(p=>p.closed)),[[false],[true],[true],[true],[false],[false],[true],[false]]);
assert.deepEqual(drawn[4].polys[0].points,[{x:1,y:2},{x:3,y:4}]);assert.equal(drawn[6].polys[0].points.length,3);
assert(drawn[1].polys[0].points.every(p=>Math.abs(Math.hypot(p.x-5,p.y-5)-2)<1e-9));
const round=flattenSvg('<rect x="10" y="20" width="60" height="30" rx="8"/>',{tol:T})[0].polys[0];
const corner=Array.from({length:501},(_,i)=>({x:62+8*Math.cos(-Math.PI/2+Math.PI/2*i/500),y:28+8*Math.sin(-Math.PI/2+Math.PI/2*i/500)}));
assert(sag(corner,round)<=T+1e-9&&round.closed,'a rounded rect corner is an arc within tol');
assert.deepEqual(flattenSvg('<rect x="0" y="0" width="0" height="5"/><circle r="0"/>',{tol:T}).map(d=>d.polys),[[],[]],'empty shapes draw nothing');
assert.throws(()=>flattenSvg('<polyline points="0 0 1"/>',{tol:T}),/odd number/);assert.throws(()=>flattenSvg('<circle r="x"/>',{tol:T}),/bad number/);
ok();

// ---- Every clean state of the kit art flattens (the animated states hold <animate>, which no gate reads).
const t0=performance.now();let elements=0,vertices=0,animated=0;
for(const id of KIT_ART_IDS)for(const s of ART_STATES){
 const art=kitArt(id)[s],out=flattenSvg(art.clean,{tol:T});
 assert.equal(out.length,[...art.clean.matchAll(/<(?:path|ellipse|circle|rect|line|polyline|polygon)\b/g)].length,`${id} ${s}: every drawing element`);
 assert(out.every(d=>d.polys.length&&d.polys.every(p=>p.points.length>=2)),`${id} ${s}: each outline has points`);
 elements+=out.length;vertices+=out.reduce((n,d)=>n+d.polys.reduce((m,p)=>m+p.points.length,0),0);
 if(/<animate/.test(art.animated)){animated++;assert.throws(()=>flattenSvg(art.animated,{tol:T}),/is not modelled/,`${id} ${s}: animated art is refused`);}
}
const ms=performance.now()-t0;
assert(KIT_ART_IDS.length===6&&elements>0&&vertices>elements&&animated>0,'the kit art sweep measured something');
assert.equal(readFileSync('scripts/lib/flatten.ts','utf8').match(/^import /m),null,'flatten.ts imports nothing');
ok();
console.log(`PASS: flatten: ${checks} checks; planted controls (unknown command, <text>, Bézier and arc budgets, the sag measure) all caught; ${sampled} exact curve points within tol; ${KIT_ART_IDS.length} kit shapes × ${ART_STATES.length} clean states, ${elements} elements and ${vertices} vertices in ${ms.toFixed(1)} ms.`);
