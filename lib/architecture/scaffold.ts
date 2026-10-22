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
/** The band, as parts a test can measure: a screen rectangle, or an annulus r0..r1 in plan units about (cx, cy) with
 *  axis scales sx, sy (the ring's ellipse, or a rail turn's circle), clipped to `clip`. Each comes with its side copy. */
export type BandPart={kind:'rect';x0:number;y0:number;x1:number;y1:number}|{kind:'ring';cx:number;cy:number;sx:number;sy:number;r0:number;r1:number;clip?:Extent};
const f=(v:number)=>String(Math.round(v*100)/100||0),XML:Record<string,string>={'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'};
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
export function bandParts(s:Scaffold):BandPart[]{
 const parts:BandPart[]=[],h=RAIL_WIDTH/2;
 if(s.kind==='ring')parts.push({kind:'ring',cx:s.cx,cy:s.cy,sx:RING_X,sy:RING_Y,r0:s.r-s.width/2,r1:s.r+s.width/2});
 else{
  for(let i=0;i+1<s.points.length;i+=2){const a=s.points[i],b=s.points[i+1];parts.push({kind:'rect',x0:Math.min(a.x,b.x),y0:a.y-h,x1:Math.max(a.x,b.x),y1:a.y+h});}
  for(const {at,to,out} of rail(s.points).turns){
   const x=at.x+out*TURN,lo=Math.min(at.x,x+out*h),hi=Math.max(at.x,x+out*h);
   parts.push({kind:'ring',cx:at.x,cy:at.y+TURN,sx:1,sy:1,r0:TURN-h,r1:TURN+h,clip:{x0:lo,y0:at.y-h,x1:hi,y1:at.y+TURN}},
    {kind:'rect',x0:x-h,y0:at.y+TURN,x1:x+h,y1:to.y-TURN},
    {kind:'ring',cx:to.x,cy:to.y-TURN,sx:1,sy:1,r0:TURN-h,r1:TURN+h,clip:{x0:lo,y0:to.y-TURN,x1:hi,y1:to.y+h}});
  }
 }
 return [...parts,...parts.map(p=>p.kind==='rect'?{...p,x0:p.x0+SIDE.x,y0:p.y0+SIDE.y,x1:p.x1+SIDE.x,y1:p.y1+SIDE.y}:{...p,cx:p.cx+SIDE.x,cy:p.cy+SIDE.y,...(p.clip?{clip:{x0:p.clip.x0+SIDE.x,y0:p.clip.y0+SIDE.y,x1:p.clip.x1+SIDE.x,y1:p.clip.y1+SIDE.y}}:{})})];
}
/** Where a band part reaches on the canvas. */
export function partExtent(p:BandPart):Extent{
 if(p.kind==='rect')return p;
 const e={x0:p.cx-p.sx*p.r1,y0:p.cy-p.sy*p.r1,x1:p.cx+p.sx*p.r1,y1:p.cy+p.sy*p.r1};
 return p.clip?{x0:Math.max(e.x0,p.clip.x0),y0:Math.max(e.y0,p.clip.y0),x1:Math.min(e.x1,p.clip.x1),y1:Math.min(e.y1,p.clip.y1)}:e;
}
/** Whether a screen rectangle meets a band part: for an annulus, whether the rectangle's range of plan radius (its
 *  nearest and farthest points, after clipping) meets r0..r1. */
export function partMeets(p:BandPart,b:Extent):boolean{
 if(p.kind==='rect')return b.x0<p.x1&&b.x1>p.x0&&b.y0<p.y1&&b.y1>p.y0;
 const c=p.clip?{x0:Math.max(b.x0,p.clip.x0),y0:Math.max(b.y0,p.clip.y0),x1:Math.min(b.x1,p.clip.x1),y1:Math.min(b.y1,p.clip.y1)}:b;
 if(c.x0>=c.x1||c.y0>=c.y1)return false;
 const u0=(c.x0-p.cx)/p.sx,u1=(c.x1-p.cx)/p.sx,v0=(c.y0-p.cy)/p.sy,v1=(c.y1-p.cy)/p.sy;
 const near=Math.hypot(u0>0?u0:u1<0?u1:0,v0>0?v0:v1<0?v1:0),far=Math.hypot(Math.max(-u0,u1),Math.max(-v0,v1));
 return near<p.r1&&far>p.r0;
}
/** Every scaffold's canvas extent, for the engine's frame. */
export const scaffoldExtents=(ss:readonly Scaffold[])=>ss.flatMap(s=>bandParts(s).map(partExtent));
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
   s.ticks.map(t=>`<path d="M${f(t.x)} ${f(t.y-RAIL_WIDTH/2)}v${RAIL_WIDTH}" stroke="${tokens.boundaryLine}" stroke-width="2"/>${t.label?`<text class="aa-mono" x="${f(t.x)}" y="${f(t.y+RAIL_WIDTH/2+18)}" text-anchor="middle" font-size="10" font-weight="600" letter-spacing="1.2" fill="${o.mono?tokens.boundaryLine:tokens.accent}">${t.label.replace(/[<>&"']/g,c=>XML[c])}</text>`:''}`).join('')+'</g>';
 }).join('');
}
