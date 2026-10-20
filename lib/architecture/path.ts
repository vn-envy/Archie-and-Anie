/** The routed path grammar (docs/strategy/p3-explain-anything-plan.md 3.5, D21, D34). A route is a move, then
 *  horizontal and vertical runs; WS-C adds one elliptical arc for a cycle's ring edges. */
export type Point={x:number;y:number};
export type Seg={kind:'line';from:Point;to:Point}|{kind:'arc';from:Point;to:Point;rx:number;ry:number;sweep:0|1;samples:Point[]};
const NUM=/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y,GAP=/[\s,]*/y;
/** The segments of a route: M, then H or V. Throws on any other command or on malformed data, so a measure built on
 *  it can never skip what it cannot read (diagram-lint's old reader silently dropped other commands). */
export function parsePath(d:string):Seg[]{
 let i=0,at:Point={x:0,y:0};const out:Seg[]=[];
 const gap=()=>{GAP.lastIndex=i;GAP.exec(d);i=GAP.lastIndex;};
 const num=()=>{gap();NUM.lastIndex=i;const m=NUM.exec(d);if(!m)throw new Error(`Expected a number at ${i} in route "${d.slice(0,60)}".`);i=NUM.lastIndex;return +m[0];};
 gap();if(d[i]!=='M')throw new Error(`A route starts with M: "${d.slice(0,60)}".`);
 i++;at={x:num(),y:num()};
 for(gap();i<d.length;gap()){
  const c=d[i++];
  if(c!=='H'&&c!=='V')throw new Error(`Unknown route command ${c} in "${d.slice(0,60)}".`);
  const v=num(),to=c==='H'?{x:v,y:at.y}:{x:at.x,y:v};out.push({kind:'line',from:at,to});at=to;
 }
 return out;
}
// Routed paths come back as M/H/V strings; read them back to place a label on the longest run.
export function pathPoints(d:string){const t=d.split(' ');const pts=[{x:parseFloat(t[0].slice(1)),y:parseFloat(t[1])}];
 for(let i=2;i<t.length;i++){const last=pts[pts.length-1],v=parseFloat(t[i].slice(1));pts.push(t[i][0]==='H'?{x:v,y:last.y}:{x:last.x,y:v});}return pts;}
