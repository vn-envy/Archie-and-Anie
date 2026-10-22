import type {Point,Scaffold} from './layouts/types.ts';
import type {diagramPalette} from './palette.ts';
import type {Extent} from './layouts/shared.ts';

/** The scaffold a kinded view lies on (plan 3.6): a cycle's ring track, a timeline's rail. It does its own geometry and
 *  imports no kit code: `createKit` (lib/shapes/kit/isogen.ts) is one closure that would land in every render chunk.
 *
 *  The house projection takes plan (u, v) and height w to P(u,v,w) = [(u−v)·cos30°, (u+v)/2 − w]. A plan circle of
 *  radius r about the origin therefore projects to the screen ellipse rx = √2·cos30°·r ≈ 1.2247r, ry = r/√2 ≈ 0.7071r,
 *  and plan angle ψ lands at (1.2247r·cos ψ, 0.7071r·sin ψ). The track is the annulus r ± width/2 on that plan,
 *  projected; the rail is a flat band along its centreline. Both are drawn as region boxes are: a side band offset
 *  (+6, +4) under a top face. */
export const RING_X=1.2247,RING_Y=0.7071,SIDE={x:6,y:4},RAIL_WIDTH=56,TURN=150;
export type ScaffoldTokens=Pick<ReturnType<typeof diagramPalette>,'boundary'|'boundarySide'|'boundaryLine'|'accent'>;
const f=(v:number)=>String(Math.round(v*100)/100||0);
/** A rail's centreline: each row's straight run, joined to the next by a U-turn of two quarter turns (radius TURN)
 *  and a straight drop, bulging out on the side the row ends. Points come in pairs per row: its start and its end. */
function rail(points:readonly Point[]){
 let d=`M${f(points[0].x)} ${f(points[0].y)}H${f(points[1].x)}`;const turns:{at:Point;to:Point;out:1|-1}[]=[];
 for(let i=1;i+1<points.length;i+=2){
  const at=points[i],to=points[i+1],out=at.x>=points[i-1].x?1:-1,s=out>0?1:0;turns.push({at,to,out});
  d+=`A${TURN} ${TURN} 0 0 ${s} ${f(at.x+out*TURN)} ${f(at.y+TURN)}V${f(to.y-TURN)}A${TURN} ${TURN} 0 0 ${s} ${f(to.x)} ${f(to.y)}H${f(points[i+2].x)}`;
 }
 return {d,turns};
}
/** Whether a screen rectangle meets a ring's track or its side copy: the rectangle's nearest and farthest plan radius
 *  about each centre against r ± width/2. The cycle engine keeps off-ring components off it. */
export function ringMeets(s:Extract<Scaffold,{kind:'ring'}>,b:Extent):boolean{
 return [[0,0],[SIDE.x,SIDE.y]].some(([dx,dy])=>{
  const u0=(b.x0-s.cx-dx)/RING_X,u1=(b.x1-s.cx-dx)/RING_X,v0=(b.y0-s.cy-dy)/RING_Y,v1=(b.y1-s.cy-dy)/RING_Y;
  const near=Math.hypot(u0>0?u0:u1<0?u1:0,v0>0?v0:v1<0?v1:0),far=Math.hypot(Math.max(-u0,u1),Math.max(-v0,v1));
  return near<s.r+s.width/2&&far>s.r-s.width/2;});
}
/** Every scaffold's canvas extent, side copy included, for the engine's frame: a ring's ellipse, and a rail's rows and
 *  U-turns as boxes. */
export const scaffoldExtents=(ss:readonly Scaffold[]):Extent[]=>ss.flatMap(s=>{
 const h=RAIL_WIDTH/2,boxes:Extent[]=[];
 if(s.kind==='ring'){const r=s.r+s.width/2;boxes.push({x0:s.cx-RING_X*r,y0:s.cy-RING_Y*r,x1:s.cx+RING_X*r,y1:s.cy+RING_Y*r});}
 else{
  for(let i=0;i+1<s.points.length;i+=2){const a=s.points[i],b=s.points[i+1];boxes.push({x0:Math.min(a.x,b.x),y0:a.y-h,x1:Math.max(a.x,b.x),y1:a.y+h});}
  for(const {at,to,out} of rail(s.points).turns){const x=at.x+out*(TURN+h);boxes.push({x0:Math.min(at.x,x),y0:at.y-h,x1:Math.max(at.x,x),y1:to.y+h});}
 }
 return boxes.map(b=>({...b,x1:b.x1+SIDE.x,y1:b.y1+SIDE.y}));
});
const ellipse=(cx:number,cy:number,rx:number,ry:number)=>`M${f(cx-rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx+rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx-rx)} ${f(cy)}Z`;
/** The scaffold layer renderSvg draws on the dots and under the regions: one <g data-scaffold="ring|rail"> each. */
export function scaffoldMarkup(ss:readonly Scaffold[],tokens:ScaffoldTokens,o:{mono:boolean}):string{
 return ss.map(s=>{
  if(s.kind==='ring'){
   const band=(dx:number,dy:number)=>ellipse(s.cx+dx,s.cy+dy,RING_X*(s.r+s.width/2),RING_Y*(s.r+s.width/2))+ellipse(s.cx+dx,s.cy+dy,RING_X*(s.r-s.width/2),RING_Y*(s.r-s.width/2));
   return `<g data-scaffold="ring" pointer-events="none"><path d="${band(SIDE.x,SIDE.y)}" fill="${tokens.boundarySide}" fill-rule="evenodd"/><path d="${band(0,0)}" fill="${tokens.boundary}" fill-rule="evenodd" stroke="${tokens.boundaryLine}" stroke-width="2" stroke-opacity=".7"/></g>`;
  }
  const {d}=rail(s.points),line=(stroke:string,width:number,shift='')=>`<path d="${d}"${shift} fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
  return `<g data-scaffold="rail" pointer-events="none">${line(tokens.boundarySide,RAIL_WIDTH,` transform="translate(${SIDE.x} ${SIDE.y})"`)}${line(tokens.boundaryLine,RAIL_WIDTH+4)}${line(tokens.boundary,RAIL_WIDTH)}`+
   s.ticks.map(t=>`<path d="M${f(t.x)} ${f(t.y-RAIL_WIDTH/2)}v${RAIL_WIDTH}" stroke="${tokens.boundaryLine}" stroke-width="2"/>${t.label?`<text class="aa-mono" x="${f(t.x)}" y="${f(t.y+RAIL_WIDTH/2+18)}" text-anchor="middle" font-size="10" font-weight="600" letter-spacing="1.2" fill="${o.mono?tokens.boundaryLine:tokens.accent}">${t.label.replace(/[<>&"']/g,c=>`&#${c.charCodeAt(0)};`)}</text>`:''}`).join('')+'</g>';
 }).join('');
}
