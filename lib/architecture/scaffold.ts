import type {Point,Scaffold} from './layouts/types.ts';
import type {diagramPalette} from './palette.ts';
import type {Extent} from './layouts/shared.ts';
import {r2} from './path.ts';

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
const f=(v:number)=>String(r2(v));
/** A rail's centreline: each row's straight run, joined to the next by a U-turn of two quarter turns (radius TURN)
 *  and a straight drop, bulging out on the side the row ends. Points come in pairs per row: its start and its end. */
function rail(ps:readonly Point[]){
 let d=`M${f(ps[0].x)} ${f(ps[0].y)}H${f(ps[1].x)}`;
 turns(ps,TURN).forEach((u,j)=>{
  const at=ps[2*j+1],to=ps[2*j+2],s=u.x>at.x?1:0;
  d+=`A${TURN} ${TURN} 0 0 ${s} ${f(u.x)} ${f(at.y+TURN)}V${f(to.y-TURN)}A${TURN} ${TURN} 0 0 ${s} ${f(to.x)} ${f(to.y)}H${f(ps[2*j+3].x)}`;
 });
 return d;
}
/** Each U-turn of a rail, as the point `by` beyond the end of the row it leaves, out on that side: the drop's
 *  centreline at by = TURN, its outer edge at TURN + RAIL_WIDTH/2. */
export const turns=(ps:readonly Point[],by:number):Point[]=>ps.flatMap((p,i)=>i%2&&ps[i+1]?[{x:p.x+(p.x<ps[i-1].x?-by:by),y:p.y}]:[]);
/** Every scaffold's canvas extent, side copy included, for the engine's frame (shared.ts frame, which keeps only the
 *  outermost edges, so one box per scaffold frames exactly what its parts would): a ring's ellipse; a rail's rows,
 *  with each U-turn's outer edge TURN + RAIL_WIDTH/2 beyond the end of the row it leaves. */
export const scaffoldExtents=(ss:readonly Scaffold[]):Extent[]=>ss.map(s=>{
 const h=RAIL_WIDTH/2,r=s.kind==='ring'?s.r+s.width/2:0,ps=s.kind==='ring'?[{x:s.cx-RING_X*r,y:s.cy-RING_Y*r},{x:s.cx+RING_X*r,y:s.cy+RING_Y*r}]
  :[...s.points,...turns(s.points,TURN+h)],d=s.kind==='ring'?0:h;
 const xs=ps.map(p=>p.x),ys=ps.map(p=>p.y);
 return {x0:Math.min(...xs),y0:Math.min(...ys)-d,x1:Math.max(...xs)+SIDE.x,y1:Math.max(...ys)+d+SIDE.y};
});
const ellipse=(cx:number,cy:number,rx:number,ry:number)=>`M${f(cx-rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx+rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx-rx)} ${f(cy)}Z`;
/** The scaffold layer renderSvg draws on the dots and under the regions: one <g data-scaffold="ring|rail"> each. */
export function scaffoldMarkup(ss:readonly Scaffold[],tokens:ScaffoldTokens,o:{mono:boolean;esc:(s:string)=>string}):string{
 return ss.map(s=>{
  if(s.kind==='ring'){
   const band=(dx:number,dy:number)=>ellipse(s.cx+dx,s.cy+dy,RING_X*(s.r+s.width/2),RING_Y*(s.r+s.width/2))+ellipse(s.cx+dx,s.cy+dy,RING_X*(s.r-s.width/2),RING_Y*(s.r-s.width/2));
   return `<g data-scaffold="ring" pointer-events="none"><path d="${band(SIDE.x,SIDE.y)}" fill="${tokens.boundarySide}" fill-rule="evenodd"/><path d="${band(0,0)}" fill="${tokens.boundary}" fill-rule="evenodd" stroke="${tokens.boundaryLine}" stroke-width="2" stroke-opacity=".7"/></g>`;
  }
  const d=rail(s.points),line=(stroke:string,width:number,shift='')=>`<path d="${d}"${shift} fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
  return `<g data-scaffold="rail" pointer-events="none">${line(tokens.boundarySide,RAIL_WIDTH,` transform="translate(${SIDE.x} ${SIDE.y})"`)}${line(tokens.boundaryLine,RAIL_WIDTH+4)}${line(tokens.boundary,RAIL_WIDTH)}`+
   s.ticks.map(t=>`<path d="M${f(t.x)} ${f(t.y-RAIL_WIDTH/2)}v${RAIL_WIDTH}" stroke="${tokens.boundaryLine}" stroke-width="2"/>${t.label?`<text class="aa-mono" x="${f(t.x)}" y="${f(t.y+RAIL_WIDTH/2+18)}" text-anchor="middle" font-size="10" font-weight="600" letter-spacing="1.2" fill="${o.mono?tokens.boundaryLine:tokens.accent}">${o.esc(t.label)}</text>`:''}`).join('')+'</g>';
 }).join('');
}
