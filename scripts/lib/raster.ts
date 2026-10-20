import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {initWasm,Resvg} from '@resvg/resvg-wasm';
/** Rasters for the raster gates and the authoring views (docs/strategy/p3-explain-anything-plan.md, 3.11 and D33):
 *  resvg's wasm build, pinned at 2.4.0 as a devDependency, so a mask is the same bytes on every machine and no laptop
 *  path or native module is involved. Build and test time only, in Node; nothing under app, lib or components imports
 *  scripts/. A kit or library drawing is one `<g>` in the kit frame: FRAME units square, centred on the origin (the
 *  isogen layout's FRAME). resvg 2.4.0 loads no fonts, so the composed views draw their labels with `label` below. */
export const FRAME=122;
/** x, y, width and height in frame units. */
export type Box=[number,number,number,number];
export const FULL:Box=[-FRAME/2,-FRAME/2,FRAME,FRAME];
/** px × px premultiplied RGBA, transparent where nothing is drawn. */
export type Raster={px:number;rgba:Uint8Array};

await initWasm(readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')));

export const svgDoc=(inner:string,b:Box)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.join(' ')}">${inner}</svg>`;
function render(svg:string,width:number,background?:string){
 const r=new Resvg(svg,{fitTo:{mode:'width',value:width},...(background?{background}:{})});
 try{const img=r.render();try{return {w:img.width,h:img.height,pixels:img.pixels};}finally{img.free();}}finally{r.free();}
}
/** `markup` (one drawing in the kit frame) at px × px, over `background` or transparent; `crop` picks a square of the
 *  frame instead (the 4x and 8x views). */
export function rasterArt(markup:string,px:number,background?:string,crop:Box=FULL):Raster{
 if(crop[2]!==crop[3])throw new Error('rasterArt: a crop is square');
 const {w,h,pixels}=render(svgDoc(markup,crop),px,background);
 if(w!==px||h!==px)throw new Error(`rasterArt: drew ${w} × ${h}, not ${px} × ${px}`);
 return {px,rgba:pixels};
}
/** A whole SVG document as a PNG `width` px wide (the composed authoring views). */
export function pngOf(svg:string,width:number):Uint8Array{
 const r=new Resvg(svg,{fitTo:{mode:'width',value:width}});
 try{const img=r.render();try{return img.asPng();}finally{img.free();}}finally{r.free();}
}
/** 1 where the alpha is at least `cut`. */
export function mask(r:Raster,cut=0.5):Uint8Array{
 const n=r.px*r.px,m=new Uint8Array(n),a=Math.round(cut*255);
 for(let i=0;i<n;i++)m[i]=r.rgba[i*4+3]>=a?1:0;
 return m;
}
export const rgbOf=(hex:string):[number,number,number]=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as [number,number,number];
const lin=(c:number)=>{c/=255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;};
/** CIE L* / 100 (sRGB, D65) of each pixel drawn over `background`. */
export function lightness(r:Raster,background:string):Float32Array{
 const n=r.px*r.px,out=new Float32Array(n),bg=rgbOf(background);
 for(let i=0;i<n;i++){
  const a=r.rgba[i*4+3]/255,c=[0,1,2].map(k=>r.rgba[i*4+k]+bg[k]*(1-a));
  const y=0.2126*lin(c[0])+0.7152*lin(c[1])+0.0722*lin(c[2]);
  out[i]=(y>216/24389?116*Math.cbrt(y)-16:y*24389/27)/100;
 }
 return out;
}
/** The box of the pixels set in `m` (px × px), in frame units of `crop`, or null when none is set. */
export function maskBox(m:Uint8Array,px:number,crop:Box=FULL):Box|null{
 let x0=px,y0=px,x1=-1,y1=-1;
 for(let y=0;y<px;y++)for(let x=0;x<px;x++)if(m[y*px+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 if(x1<0)return null;
 const s=crop[2]/px;return [crop[0]+x0*s,crop[1]+y0*s,(x1-x0+1)*s,(y1-y0+1)*s];
}
/** 4-neighbour erosion (k = 1) or dilation (k = -1), once. */
export function morph(m:Uint8Array,px:number,k:1|-1):Uint8Array{
 const out=new Uint8Array(m.length),at=(x:number,y:number)=>x<0||y<0||x>=px||y>=px?0:m[y*px+x];
 for(let y=0;y<px;y++)for(let x=0;x<px;x++){
  const n=[at(x,y),at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1)];
  out[y*px+x]=k===1?(n.every(Boolean)?1:0):(n.some(Boolean)?1:0);
 }
 return out;
}

/** A 3 × 5 pixel font (one octal digit per row, the top row first) for the views' labels. */
const GLYPHS:Record<string,string>={'0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71111','8':'75757','9':'75717',
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',
 P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
 '-':'00700','.':'00002','/':'11244','+':'02720',':':'02020','#':'57575','(':'24442',')':'42224','_':'00007',',':'00012',' ':'00000'};
/** `text` in upper case at (x, y), its cells `s` units square; an unknown character draws as a space. */
export function label(text:string,x:number,y:number,s:number,fill:string):string{
 let out='';
 [...text.toUpperCase()].forEach((ch,i)=>{
  const g=GLYPHS[ch]??GLYPHS[' '];
  for(let row=0;row<5;row++){
   const bits=Number(g[row]);let col=0;
   while(col<3){if(!(bits&(4>>col))){col++;continue;}let end=col;while(end<3&&bits&(4>>end))end++;out+=`<rect x="${x+(i*4+col)*s}" y="${y+row*s}" width="${(end-col)*s}" height="${s}"/>`;col=end;}
  }
 });
 return out?`<g fill="${fill}">${out}</g>`:'';
}
export const labelWidth=(text:string,s:number)=>text.length*4*s-s;
