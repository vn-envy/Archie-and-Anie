/** Photosensitive flashes, WCAG 2.3.1 "Three Flashes or Below Threshold" (P3 plan D36 and 3.18). Node only: no runtime
 *  module imports it (check-startup j guards it out of every chunk). P4 reuses it for phenomena.
 *
 *  Frames arrive as a luminance grid, not RGBA: check-captions-browser computes the grid in the page from each frame it
 *  draws before encoding (lumaGrid, inlined as a string), so only about 16 KB a frame crosses Playwright.
 *  - General flash: a pair of opposing changes in relative luminance of at least 0.1 (10% of the maximum, 1.0), where
 *    the darker state is below 0.80.
 *  - Red flash: a pair of opposing transitions involving a saturated red. A state is saturated red when
 *    R / (R + G + B) >= 0.8 (linear R, G and B, as relative luminance uses them), and a transition counts when
 *    (R - G - B) x 320, set to 0 when negative, changes by more than 20 (WCAG 2.1's working definition, kept in 2.2's
 *    understanding document). The grid stores 0 for a state that is not saturated, so a change from saturated red to
 *    another colour is counted in full: a conservative reading.
 *  - Either kind counts only when it covers at least 25% of some 10-degree field: 341 x 256 px at 1024 x 768, scaled by
 *    the frame's short side (about 30 x 22 cells of 16 px at 1080 x 1920). Transitions of cells within 0.1 s of each
 *    other are concurrent.
 *  - More than 3 flashes of one kind in any 1 s fails. A flash is two transitions, so that is 8 or more transitions
 *    in a second. */

/** One frame as a grid of cells, row by row, each quantised to 0-255: `lum` its relative luminance, `red` its saturated
 *  red value, (R - G - B) x 320 scaled from 0-320 to 0-255, or 0 when the cell is not saturated red. */
export type LumaFrame={w:number;h:number;lum:Uint8Array;red:Uint8Array};

/** The grid of an RGBA frame (w x h pixels) in cells of step x step pixels; a cell at the right or bottom edge holds the
 *  pixels left. Each cell averages its pixels' linear R, G and B, then takes their relative luminance and saturated red.
 *  Self-contained, so the page can run it from its source text (String(lumaGrid)). */
export function lumaGrid(rgba:Uint8Array|Uint8ClampedArray,w:number,h:number,step:number):LumaFrame{
 const lin=new Float64Array(256);
 for(let i=0;i<256;i++){const c=i/255;lin[i]=c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);}
 const gw=Math.ceil(w/step),gh=Math.ceil(h/step),lum=new Uint8Array(gw*gh),red=new Uint8Array(gw*gh);
 for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){
  let r=0,g=0,b=0,n=0;
  const x1=Math.min(w,(gx+1)*step),y1=Math.min(h,(gy+1)*step);
  for(let y=gy*step;y<y1;y++)for(let x=gx*step,i=(y*w+x)*4;x<x1;x++,i+=4){r+=lin[rgba[i]];g+=lin[rgba[i+1]];b+=lin[rgba[i+2]];n++;}
  r/=n;g/=n;b/=n;
  const k=gy*gw+gx,L=0.2126*r+0.7152*g+0.0722*b,sum=r+g+b;
  lum[k]=Math.round(Math.min(1,L)*255);
  red[k]=sum>0&&r/sum>=0.8?Math.round(Math.min(320,Math.max(0,(r-g-b)*320))*255/320):0;
 }
 return {w:gw,h:gh,lum,red};
}

/** What one kind needs, on the 0-255 scale: a transition of at least `step`, and, for a general flash, a darker state
 *  below `dark`. */
const KINDS={general:{channel:'lum' as const,step:0.1*255,dark:0.8*255,strict:false},red:{channel:'red' as const,step:20*255/320,dark:Infinity,strict:true}};
type Kind=keyof typeof KINDS;

/** The flashes in a frame sequence at `fps`, each frame of `frame.w` x `frame.h` pixels. `general` and `red` hold the
 *  time in seconds of every transition that counts (a flash is two of them); `worst` is the 1 s window with the most
 *  flashes of one kind, from `at` seconds. */
export function flashes(frames:Iterable<LumaFrame>,fps:number,frame:{w:number;h:number}):{general:number[];red:number[];worst:{at:number;count:number;kind:Kind}}{
 const times:Record<Kind,number[]>={general:[],red:[]};
 const concurrent=Math.max(1,Math.round(fps/10));
 type Cells={last:Int8Array;hi:Float32Array;lo:Float32Array;seen:boolean;up:Int32Array;down:Int32Array;global:number};
 const state:Partial<Record<Kind,Cells>>={};
 let gw=0,gh=0,fw=0,fh=0,need=0,t=0;
 /** The most cells marked within `concurrent` frames of t in any fw x fh window (a summed-area table). */
 const area=(at:Int32Array)=>{
  const s=new Int32Array((gw+1)*(gh+1));
  for(let y=0;y<gh;y++)for(let x=0,row=0;x<gw;x++){row+=t-at[y*gw+x]<concurrent?1:0;s[(y+1)*(gw+1)+x+1]=s[y*(gw+1)+x+1]+row;}
  let best=0;
  for(let y=fh;y<=gh;y++)for(let x=fw;x<=gw;x++){const v=s[y*(gw+1)+x]-s[(y-fh)*(gw+1)+x]-s[y*(gw+1)+x-fw]+s[(y-fh)*(gw+1)+x-fw];if(v>best)best=v;}
  return best;
 };
 for(const f of frames){
  if(!gw){
   gw=f.w;gh=f.h;const cell=frame.w/gw,scale=Math.min(frame.w,frame.h)/768;
   fw=Math.max(1,Math.min(gw,Math.round(341*scale/cell)));fh=Math.max(1,Math.min(gh,Math.round(256*scale/cell)));need=0.25*fw*fh;
  }else if(f.w!==gw||f.h!==gh)throw new Error(`flash: frame ${t} is a ${f.w} x ${f.h} grid, not ${gw} x ${gh}.`);
  for(const kind of Object.keys(KINDS) as Kind[]){
   const K=KINDS[kind],v=f[K.channel],n=gw*gh;
   const c=state[kind]??=({last:new Int8Array(n),hi:new Float32Array(n),lo:new Float32Array(n),seen:false,up:new Int32Array(n).fill(-1e9),down:new Int32Array(n).fill(-1e9),global:0});
   const over=K.strict?(d:number)=>d>K.step:(d:number)=>d>=K.step;
   for(let i=0;i<n;i++){
    const x=v[i];
    if(!c.seen){c.hi[i]=c.lo[i]=x;continue;}
    if(c.last[i]!==1){c.lo[i]=Math.min(c.lo[i],x);if(over(x-c.lo[i])&&c.lo[i]<K.dark){c.last[i]=1;c.hi[i]=x;c.up[i]=t;continue;}}
    if(c.last[i]!==-1){c.hi[i]=Math.max(c.hi[i],x);if(over(c.hi[i]-x)&&x<K.dark){c.last[i]=-1;c.lo[i]=x;c.down[i]=t;}}
   }
   c.seen=true;
   // A transition of the whole sequence: enough cells of one 10-degree field changed the same way together.
   const order:[number,Int32Array][]=c.global===1?[[-1,c.down],[1,c.up]]:[[1,c.up],[-1,c.down]];
   for(const [dir,at] of order)if(c.global!==dir&&area(at)>=need){c.global=dir;times[kind].push(+(t/fps).toFixed(3));}
  }
  t++;
 }
 let worst={at:0,count:0,kind:'general' as Kind};
 for(const kind of Object.keys(KINDS) as Kind[]){
  const ts=times[kind];
  for(let i=0,j=0;i<ts.length;i++){while(j<ts.length&&ts[j]<ts[i]+1-1e-9)j++;const count=Math.floor((j-i)/2);if(count>worst.count)worst={at:ts[i],count,kind};}
 }
 return {general:times.general,red:times.red,worst};
}

/** '' when no 1 s window holds more than 3 flashes of one kind, else what failed: "4 general flashes in 1 s at 12.4 s". */
export function flashProblem(r:ReturnType<typeof flashes>):string{
 return r.worst.count>3?`${r.worst.count} ${r.worst.kind} flashes in 1 s at ${r.worst.at.toFixed(1)} s`:'';
}
