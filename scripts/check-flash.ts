import assert from 'node:assert/strict';
import {flashes,flashProblem,lumaGrid,type LumaFrame} from './lib/flash.ts';

/** The flash check's controls (P3 plan D36 and 3.18; WS-E step 13). scripts/lib/flash.ts judges frames as a luminance
 *  grid; check-captions-browser (WS-D) runs it on every template's pre-encode frames. Here it must fail a 5 Hz
 *  full-frame strobe, pass a 2 Hz one, and fail a 5 Hz red flash, as the plan plants them, and keep to WCAG 2.3.1's
 *  edges: the 25% of a 10-degree field, the 0.1 step, the darker state below 0.80, and 3 flashes in 1 s as the limit.
 *  lumaGrid is checked on real pixels and from its own source text, as the page runs it.
 *    node --import tsx scripts/check-flash.ts */
const W=1080,H=1920,STEP=16,FPS=30;
const GW=Math.ceil(W/STEP),GH=Math.ceil(H/STEP);
const frame={w:W,h:H};
/** A grid with every cell at `lum`, its `red` 0, then `rect` (in cells) at `inner`. */
const grid=(lum:number,inner?:{lum:number;x:number;y:number;w:number;h:number}):LumaFrame=>{
 const l=new Uint8Array(GW*GH).fill(Math.round(lum*255));
 if(inner)for(let y=inner.y;y<inner.y+inner.h;y++)for(let x=inner.x;x<inner.x+inner.w;x++)l[y*GW+x]=Math.round(inner.lum*255);
 return {w:GW,h:GH,lum:l,red:new Uint8Array(GW*GH)};
};
/** `seconds` of frames alternating between a and b, each held for half a period of `hz`. */
function* strobe(a:LumaFrame,b:LumaFrame,hz:number,seconds:number){const half=FPS/hz/2;for(let i=0;i<seconds*FPS;i++)yield Math.floor(i/half)%2?b:a;}
const results:string[]=[],wrong:string[]=[];
const expect=(what:string,frames:Iterable<LumaFrame>,fails:boolean,kind?:'general'|'red')=>{
 const r=flashes(frames,FPS,frame),problem=flashProblem(r);
 if(!!problem!==fails||(fails&&kind&&r.worst.kind!==kind))wrong.push(`${what}: ${problem||'passed'} (worst ${r.worst.count} ${r.worst.kind} at ${r.worst.at} s)`);
 results.push(`${what}: ${problem||`passes (worst ${r.worst.count} ${r.worst.kind} in 1 s)`}`);
 return r;
};

// --- the plan's three controls ---------------------------------------------------------------------------------------
const black=grid(0),white=grid(1);
expect('a 5 Hz full-frame strobe',strobe(black,white,5,2),true,'general');
expect('a 2 Hz full-frame strobe',strobe(black,white,2,3),false);
// Saturated red against a grey of the same luminance, so only the red rule can see it: drawn as pixels and gridded.
const rgba=(r:number,g:number,b:number)=>{const p=new Uint8Array(W*H*4);for(let i=0;i<p.length;i+=4){p[i]=r;p[i+1]=g;p[i+2]=b;p[i+3]=255;}return p;};
const red=lumaGrid(rgba(255,0,0),W,H,STEP),grey=lumaGrid(rgba(128,128,128),W,H,STEP);
assert.ok(Math.abs(red.lum[0]-grey.lum[0])<=1,`red and grey have the same luminance (${red.lum[0]} and ${grey.lum[0]})`);
const r5=expect('a 5 Hz red flash at equal luminance',strobe(grey,red,5,2),true,'red');
assert.equal(r5.general.length,0,'with no general flash');

// --- WCAG's edges ----------------------------------------------------------------------------------------------------
// The 10-degree field at 1080 x 1920: 341 x 256 px at 1024 x 768, scaled by the short side, in 16 px cells.
const cell=W/GW,scale=Math.min(W,H)/768,fw=Math.round(341*scale/cell),fh=Math.round(256*scale/cell);
const patch=(share:number)=>{const w=Math.round(fw*Math.sqrt(share)),h=Math.round(fh*Math.sqrt(share));return {a:grid(0),b:grid(0,{lum:1,x:20,y:40,w,h}),cells:w*h};};
const p20=patch(0.2),p30=patch(0.3);
expect(`a 5 Hz strobe on ${p20.cells} cells, ${(p20.cells/(fw*fh)*100).toFixed(0)}% of a ${fw} x ${fh} field (a caption plate's glow)`,strobe(p20.a,p20.b,5,2),false);
expect(`a 5 Hz strobe on ${p30.cells} cells, ${(p30.cells/(fw*fh)*100).toFixed(0)}% of the field`,strobe(p30.a,p30.b,5,2),true,'general');
expect('0.85 to 1.0 at 5 Hz (the darker state is not below 0.80)',strobe(grid(0.85),grid(1),5,2),false);
expect('0.70 to 1.0 at 5 Hz (it is)',strobe(grid(0.7),grid(1),5,2),true,'general');
expect('a 0.05 flicker at 10 Hz (under the 0.1 step)',strobe(grid(0.3),grid(0.35),10,2),false);
expect('a 0.12 swing at 5 Hz (over it)',strobe(grid(0.3),grid(0.42),5,2),true,'general');
expect('3 Hz full-frame: 3 flashes in 1 s, the limit',strobe(black,white,3,3),false);
expect('4 Hz full-frame: 4 flashes',strobe(black,white,4,3),true,'general');
expect('a fade from white to black and back over 2 s',(function*(){for(let i=0;i<2*FPS;i++){const x=Math.abs(1-i/FPS);yield grid(x);}})(),false);
// A frame of another size is refused, not misread.
assert.throws(()=>flashes([grid(0),{w:GW-1,h:GH,lum:new Uint8Array((GW-1)*GH),red:new Uint8Array((GW-1)*GH)}],FPS,frame),/grid/);

// --- lumaGrid on pixels, and from its own source, as the page runs it ----------------------------------------------
{
 // A 40 x 20 frame in 16 px cells: 3 x 2 cells, the last column and row partial. Left half white, right half black.
 const w=40,h=20,p=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=x<20?255:0;p[i]=p[i+1]=p[i+2]=v;p[i+3]=255;}
 const g=lumaGrid(p,w,h,16);assert.deepEqual([g.w,g.h],[3,2]);
 // Cell 0 is all white; cell 1 holds 4 white columns of 16 (0.25); cell 2 is black.
 assert.deepEqual([...g.lum.slice(0,3)],[255,64,0],'luminance averages linear light per cell');
 const orange=lumaGrid(new Uint8Array([255,128,0,255]),1,1,16),mid=lumaGrid(new Uint8Array([128,128,128,255]),1,1,16);
 assert.equal(red.red[0],255,'saturated red is 255');assert.equal(mid.red[0],0,'grey is not red');
 assert.ok(orange.red[0]>150&&orange.red[0]<255,`orange (R/(R+G+B) 0.82) is saturated red, ${orange.red[0]}`);
 assert.equal(lumaGrid(new Uint8Array([255,200,200,255]),1,1,16).red[0],0,'pink (R/(R+G+B) under 0.8) is not');
 // The page runs it from String(lumaGrid): it must close over nothing.
 const again=new Function(`return (${String(lumaGrid)})`)() as typeof lumaGrid,b=again(p,w,h,16);
 assert.deepEqual([...b.lum,...b.red],[...g.lum,...g.red],'its source text alone gives the same grid');
 results.push(`lumaGrid: linear-light averages per 16 px cell (partial edge cells too), saturated red at R/(R+G+B) >= 0.8, and the same grid from its source text`);
}

// --- cost: a 60 s 9:16 template ---------------------------------------------------------------------------------------
{
 const t=performance.now();const r=flashes((function*(){for(let i=0;i<60*FPS;i++)yield i%90<3?white:black;})(),FPS,frame);const ms=performance.now()-t;
 results.push(`a 60 s 9:16 template (1,800 frames of ${GW} x ${GH} cells): judged in ${(ms/1000).toFixed(2)} s, ${r.general.length} transitions`);
}

if(wrong.length){console.error(`FAIL: ${wrong.length} flash control(s) misjudged:\n  ${wrong.join('\n  ')}`);process.exit(1);}
console.log(`PASS: ${results.length} flash checks (WCAG 2.3.1 through scripts/lib/flash.ts, ${GW} x ${GH} cells at ${W} x ${H}, a ${fw} x ${fh}-cell 10-degree field):\n  ${results.join('\n  ')}`);
