/** Polylines within `tol` units of what an SVG path or a compiled drawing really outlines, for diagram-lint's route
 *  measures (D34) and the shape screen gates (D31; docs/strategy/p3-explain-anything-plan.md 3.16). Node only: no file
 *  in app, lib or components may import it. It fails closed: a command, element or attribute it does not model throws
 *  rather than being dropped, so a gate built on it can never pass by not seeing something. */
export type Point={x:number;y:number};
export type Poly={points:Point[];closed:boolean};
export type Drawn={order:number;el:string;fill:string|null;stroke:string|null;width:number;polys:Poly[]};
/** Subdivisions (Bézier halvings and arc steps) one path may take before flattening gives up. */
export const FLATTEN_BUDGET=16384;
const ARGS:Record<string,number>={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};
const NUM=/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y,SEP=/[\s,]*/y;
const short=(d:string)=>d.length>60?d.slice(0,57)+'...':d;

/** Path data as [command, numbers] pairs, implicit repeats spelled out (after M they are L, after m they are l). */
function parse(d:string):[string,number[]][]{
 const out:[string,number[]][]=[];let i=0;
 const skip=()=>{SEP.lastIndex=i;SEP.exec(d);i=SEP.lastIndex;};
 const num=()=>{skip();NUM.lastIndex=i;const m=NUM.exec(d);if(!m)throw new Error(`Expected a number at ${i} in path "${short(d)}".`);i=NUM.lastIndex;return +m[0];};
 const flag=()=>{skip();const c=d[i];if(c!=='0'&&c!=='1')throw new Error(`Expected an arc flag at ${i} in path "${short(d)}".`);i++;return +c;};
 for(skip();i<d.length;skip()){
  const c=d[i],k=c.toUpperCase();
  if(!/[a-z]/i.test(c))throw new Error(`Expected a command at ${i} in path "${short(d)}".`);
  if(!(k in ARGS))throw new Error(`Unknown path command ${c} in "${short(d)}".`);
  if(!out.length&&k!=='M')throw new Error(`A path starts with M: "${short(d)}".`);
  i++;
  if(k==='Z'){out.push([c,[]]);continue;}
  let cmd=c;
  do{out.push([cmd,k==='A'?[num(),num(),num(),flag(),flag(),num(),num()]:Array.from({length:ARGS[k]},num)]);if(k==='M')cmd=c==='m'?'l':'L';skip();}
  while(i<d.length&&!/[a-z]/i.test(d[i]));
 }
 return out;
}
const dist=(p:Point,a:Point,b:Point)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
const mid=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
/** de Casteljau at t = 1/2, for a quadratic or a cubic. */
function halve(q:Point[]):[Point[],Point[]]{const l=[q[0]],r=[q[q.length-1]];let p=q;while(p.length>1){const m=p.slice(1).map((b,i)=>mid(p[i],b));l.push(m[0]);r.unshift(m[m.length-1]);p=m;}return [l,r];}

type Pen={to:(p:Point)=>void;spend:(n:number)=>void;tol:number};
function bezier(pen:Pen,q:Point[]){
 const stack=[q];
 while(stack.length){
  const c=stack.pop()!,a=c[0],b=c[c.length-1];
  if(c.slice(1,-1).every(p=>dist(p,a,b)<=pen.tol)){pen.to(b);continue;}
  pen.spend(1);const [l,r]=halve(c);stack.push(r,l);
 }
}
/** Steps for `sweep` radians of an ellipse whose larger radius is r, so no chord sags more than tol (r·(1−cos(step/2)),
 *  an upper bound for an ellipse because its points are a circle's under a map that stretches by at most r). */
const steps=(tol:number,r:number,sweep:number)=>Math.max(1,Math.ceil(Math.abs(sweep)/(tol>=r?Math.PI/2:Math.min(Math.PI/2,2*Math.acos(1-tol/r)))));
const onEllipse=(cx:number,cy:number,rx:number,ry:number,phi:number,t:number)=>({x:cx+rx*Math.cos(t)*Math.cos(phi)-ry*Math.sin(t)*Math.sin(phi),y:cy+rx*Math.cos(t)*Math.sin(phi)+ry*Math.sin(t)*Math.cos(phi)});
/** SVG's endpoint arc (SVG 1.1 F.6.5, radii scaled up when too small), from `from` to `to`, sampled to sag ≤ tol. */
function arc(pen:Pen,from:Point,[rx,ry,deg,large,sweep]:number[],to:Point){
 if(from.x===to.x&&from.y===to.y)return;
 rx=Math.abs(rx);ry=Math.abs(ry);
 if(!rx||!ry){pen.to(to);return;}
 const phi=deg*Math.PI/180,cos=Math.cos(phi),sin=Math.sin(phi),dx=(from.x-to.x)/2,dy=(from.y-to.y)/2;
 const x1=cos*dx+sin*dy,y1=-sin*dx+cos*dy,lam=x1*x1/(rx*rx)+y1*y1/(ry*ry);
 if(lam>1){rx*=Math.sqrt(lam);ry*=Math.sqrt(lam);}
 const den=rx*rx*y1*y1+ry*ry*x1*x1,k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-den)/den));
 const cxp=k*rx*y1/ry,cyp=-k*ry*x1/rx,cx=cos*cxp-sin*cyp+(from.x+to.x)/2,cy=sin*cxp+cos*cyp+(from.y+to.y)/2;
 const angle=(ux:number,uy:number,vx:number,vy:number)=>Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);
 const ux=(x1-cxp)/rx,uy=(y1-cyp)/ry,t1=angle(1,0,ux,uy);let dt=angle(ux,uy,(-x1-cxp)/rx,(-y1-cyp)/ry);
 if(!sweep&&dt>0)dt-=2*Math.PI;else if(sweep&&dt<0)dt+=2*Math.PI;
 const n=steps(pen.tol,Math.max(rx,ry),dt);pen.spend(n);
 for(let i=1;i<n;i++)pen.to(onEllipse(cx,cy,rx,ry,phi,t1+dt*i/n));
 pen.to(to);
}

/** Every subpath of `d` as a polyline within `o.tol` of the curve: M L H V C S Q T A Z, absolute and relative. A
 *  closed subpath does not repeat its first point. Throws on any other command, on malformed data, and when the
 *  budget (FLATTEN_BUDGET subdivisions by default) runs out. */
export function flattenPath(d:string,o:{tol:number;budget?:number}):Poly[]{
 if(!(o.tol>0))throw new Error('The flattening tolerance must be positive.');
 let left=o.budget??FLATTEN_BUDGET,cur:Poly|null=null,x=0,y=0,sx=0,sy=0,ctl:Point|null=null,prev='';
 const out:Poly[]=[];
 const pen:Pen={tol:o.tol,to:p=>{cur!.points.push(p);x=p.x;y=p.y;},spend:n=>{if((left-=n)<0)throw new Error(`Flattening "${short(d)}" ran out of its budget of ${o.budget??FLATTEN_BUDGET} subdivisions.`);}};
 for(const [c,a] of parse(d)){
  const k=c.toUpperCase(),ox=c===k?0:x,oy=c===k?0:y,at={x,y};
  if(k==='M'){x=a[0]+ox;y=a[1]+oy;sx=x;sy=y;cur={points:[{x,y}],closed:false};out.push(cur);prev=k;continue;}
  if(k==='Z'){if(cur){const f=cur.points[0],l=cur.points[cur.points.length-1];if(cur.points.length>1&&f.x===l.x&&f.y===l.y)cur.points.pop();cur.closed=true;}cur=null;x=sx;y=sy;prev=k;continue;}
  if(!cur){cur={points:[{x,y}],closed:false};out.push(cur);}
  const p=(i:number)=>({x:a[i]+ox,y:a[i+1]+oy}),mirror=(kinds:string)=>ctl&&kinds.includes(prev)?{x:2*x-ctl.x,y:2*y-ctl.y}:at;
  let next:Point|null=null;
  if(k==='L')pen.to(p(0));
  else if(k==='H')pen.to({x:a[0]+ox,y});
  else if(k==='V')pen.to({x,y:a[0]+oy});
  else if(k==='C'){next=p(2);bezier(pen,[at,p(0),next,p(4)]);}
  else if(k==='S'){next=p(0);bezier(pen,[at,mirror('CS'),next,p(2)]);}
  else if(k==='Q'){next=p(0);bezier(pen,[at,next,p(2)]);}
  else if(k==='T'){next=mirror('QT');bezier(pen,[at,next,p(0)]);}
  else arc(pen,at,a,p(5));
  ctl=next;prev=k;
 }
 return out;
}

const MODELLED=new Set(['path','circle','ellipse','line','polyline','polygon','rect']),PASS=new Set(['g','title','desc']);
/** Attributes that move or hide geometry in ways this module does not draw. */
const UNMODELLED=['transform','style','clip-path','mask','filter','marker-start','marker-mid','marker-end'];
const TOKEN=/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)|</g;
const decode=(v:string)=>v.replace(/&(amp|lt|gt|quot|apos);/g,(_,e:string)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e]!));
type Paint={fill:string|null;stroke:string|null;width:number};
/** The outlines of every drawing element of an SVG fragment (compiled art), in paint order, with the fill, stroke and
 *  stroke width each is painted with (g inherits them; SVG's defaults: a black fill, no stroke, width 1). path,
 *  circle, ellipse, line, polyline, polygon and rect are modelled; g, title and desc pass; any other element throws. */
export function flattenSvg(markup:string,o:{tol:number}):Drawn[]{
 const out:Drawn[]=[],stack:{el:string;paint:Paint}[]=[];
 for(const m of markup.matchAll(TOKEN)){
  const [all,close,el,attrs,self,text]=m;
  if(all.startsWith('<!--')||all.startsWith('<?'))continue;
  if(text!==undefined){if(text.trim()&&!stack.some(s=>s.el==='title'||s.el==='desc'))throw new Error(`Text outside title or desc: "${short(text.trim())}".`);continue;}
  if(!el)throw new Error(`Malformed markup at ${m.index}: "${short(markup.slice(m.index))}".`);
  if(close){const top=stack.pop();if(top?.el!==el)throw new Error(`</${el}> closes ${top?`<${top.el}>`:'nothing'}.`);continue;}
  if(!MODELLED.has(el)&&!PASS.has(el))throw new Error(`<${el}> is not modelled.`);
  const at=Object.fromEntries([...attrs.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([,k,v1,v2])=>[k,decode(v1??v2)]));
  const bad=UNMODELLED.find(k=>k in at);if(bad)throw new Error(`<${el} ${bad}> is not modelled.`);
  const up=stack.at(-1)?.paint??{fill:'#000000',stroke:null,width:1};
  const paint:Paint={fill:'fill' in at?at.fill==='none'?null:at.fill:up.fill,stroke:'stroke' in at?at.stroke==='none'?null:at.stroke:up.stroke,width:'stroke-width' in at?num(at['stroke-width'],el):up.width};
  if(MODELLED.has(el))out.push({order:out.length,el,...paint,polys:shape(el,at,o.tol)});
  if(!self)stack.push({el,paint});
 }
 if(stack.length)throw new Error(`<${stack.at(-1)!.el}> is never closed.`);
 return out;
}
function num(v:string|undefined,el:string,fallback?:number){if(v===undefined&&fallback!==undefined)return fallback;const n=Number(v);if(v===undefined||!v.trim()||!Number.isFinite(n))throw new Error(`<${el}> has a bad number: ${JSON.stringify(v)}.`);return n;}
function shape(el:string,at:Record<string,string>,tol:number):Poly[]{
 const n=(k:string,f?:number)=>num(at[k],el,f);
 if(el==='path')return flattenPath(at.d??'',{tol});
 if(el==='line')return [{points:[{x:n('x1',0),y:n('y1',0)},{x:n('x2',0),y:n('y2',0)}],closed:false}];
 if(el==='polyline'||el==='polygon'){const v=(at.points??'').trim().split(/[\s,]+/).filter(Boolean).map(s=>num(s,el));if(v.length%2)throw new Error(`<${el}> has an odd number of coordinates.`);
  return [{points:Array.from({length:v.length/2},(_,i)=>({x:v[2*i],y:v[2*i+1]})),closed:el==='polygon'}];}
 if(el==='circle'||el==='ellipse'){
  const cx=n('cx',0),cy=n('cy',0),rx=el==='circle'?n('r'):n('rx'),ry=el==='circle'?rx:n('ry');
  if(rx<0||ry<0)throw new Error(`<${el}> has a negative radius.`);if(!rx||!ry)return [];
  const k=steps(tol,Math.max(rx,ry),2*Math.PI);if(k>FLATTEN_BUDGET)throw new Error(`<${el}> needs ${k} steps, over the budget of ${FLATTEN_BUDGET}.`);
  return [{points:Array.from({length:k},(_,i)=>onEllipse(cx,cy,rx,ry,0,2*Math.PI*i/k)),closed:true}];
 }
 const x=n('x',0),y=n('y',0),w=n('width'),h=n('height');
 if(w<0||h<0)throw new Error('<rect> has a negative size.');if(!w||!h)return [];
 let rx='rx' in at?n('rx'):NaN,ry='ry' in at?n('ry'):NaN;if(Number.isNaN(rx))rx=Number.isNaN(ry)?0:ry;if(Number.isNaN(ry))ry=rx;
 rx=Math.min(Math.abs(rx),w/2);ry=Math.min(Math.abs(ry),h/2);
 if(!rx||!ry)return flattenPath(`M${x} ${y}H${x+w}V${y+h}H${x}Z`,{tol});
 const A=(ex:number,ey:number)=>`A${rx} ${ry} 0 0 1 ${ex} ${ey}`;
 return flattenPath(`M${x+rx} ${y}H${x+w-rx}${A(x+w,y+ry)}V${y+h-ry}${A(x+w-rx,y+h)}H${x+rx}${A(x,y+h-ry)}V${y+ry}${A(x+rx,y)}Z`,{tol});
}
