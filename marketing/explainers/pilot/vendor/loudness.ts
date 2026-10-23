/* Vendored for the scene pilot's gate (4) probe (split plan S11, S18 (1), C.5 'Export'). Copied VERBATIM from
 * lib/studio/loudness.ts at e19ccba (fix/export-launch, the owner's 22 Oct sign-off: the limiter). Never edited here. */
/** Soundtrack loudness for MP4 exports (S18 1). ITU-R BS.1770-4 integrated loudness and a 4x true-peak meter, and the
 *  export's normalisation: gain to -15 LUFS, then a 5 ms look-ahead true-peak limiter at -2 dBTP (about 50 ms release,
 *  its detector on the 4x signal), re-measured with one correction pass. -2 dBTP before encoding leaves room for the
 *  codec's overshoot (the kit's mix.mjs keeps the same ceiling); the MP4 itself is accepted at -15 ±1 LUFS and at most
 *  -1.0 dBTP. Pure and synchronous: scripts/check-loudness.ts runs it on synthetic buffers in Node, and video-export.ts
 *  runs it on the rendered soundtrack only, so sound in the studio and on share pages (story-sound.ts) is unchanged. */
export const TARGET_LUFS=-15,CEILING_DBTP=-2;
export type LoudnessMode='limit'|'gain';
/** The switch. 'limit' is the S18 design. 'gain' is its fallback: gain only, stopped at the -2 dBTP ceiling, so a
 *  peaky soundtrack lands under the target and nothing is limited (about -17 LUFS on the 16 Oct export; about -20.5 on
 *  the 22 Oct exports, whose peaks sit 18.5 dB over their loudness). */
export const LOUDNESS_MODE:LoudnessMode='limit';
/** `first` is the level after the first pass (before any correction), and `trim` the final safety trim in dB (0 when the
 *  limiter alone held the ceiling). */
export type LoudnessReport={mode:LoudnessMode|'none';before:{lufs:number;peak:number};after:{lufs:number;peak:number};gain:number;passes:number;first:number;trim:number};

const toDb=(x:number)=>20*Math.log10(x),fromDb=(d:number)=>10**(d/20);
type Biquad=[b0:number,b1:number,b2:number,a1:number,a2:number];
/** BS.1770-4's K-weighting, a high shelf then a high pass, derived for any sample rate as libebur128 derives it;
 *  at 48 kHz these are the standard's own coefficients. */
export function kWeighting(rate:number):[Biquad,Biquad]{
 let K=Math.tan(Math.PI*1681.974450955533/rate),Q=.7071752369554196,a0=1+K/Q+K*K;
 const Vh=10**(3.999843853973347/20),Vb=Vh**.4996667741545416;
 const shelf:Biquad=[(Vh+Vb*K/Q+K*K)/a0,2*(K*K-Vh)/a0,(Vh-Vb*K/Q+K*K)/a0,2*(K*K-1)/a0,(1-K/Q+K*K)/a0];
 K=Math.tan(Math.PI*38.13547087602444/rate);Q=.5003270373238773;a0=1+K/Q+K*K;
 return [shelf,[1,-2,1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]];
}
/** Integrated loudness in LUFS (every channel weighted 1): 400 ms blocks with 75% overlap, an absolute gate at -70 LUFS,
 *  then a relative gate 10 LU under the mean of the blocks left. -Infinity when every block is gated (silence). A buffer
 *  shorter than one block is measured as one block. */
export function loudness(channels:Float32Array[],rate:number):number{
 const n=channels[0]?.length??0,step=Math.round(rate/10),[[b0,b1,b2,a1,a2],[,,,c1,c2]]=kWeighting(rate);if(!n)return -Infinity;
 // 100 ms sums of the weighted signal's square (transposed direct form II): a block is four of them.
 const sums=new Float64Array(Math.ceil(n/step));let total=0;
 for(const x of channels){let w1=0,w2=0,u1=0,u2=0;
  for(let at=0,j=0;at<n;at+=step,j++){let acc=0;const end=Math.min(n,at+step);
   for(let i=at;i<end;i++){const v=x[i],y=b0*v+w1;w1=b1*v-a1*y+w2;w2=b2*v-a2*y;const z=y+u1;u1=-2*y-c1*z+u2;u2=y-c2*z;acc+=z*z;}
   sums[j]+=acc;
   // Flush states that have decayed into subnormal floats in a silent stretch: they cost ~10x per operation.
   if(Math.abs(w1)+Math.abs(w2)+Math.abs(u1)+Math.abs(u2)<1e-30)w1=w2=u1=u2=0;}}
 const lufs=(power:number)=>-.691+10*Math.log10(power),full=Math.floor(n/step),blocks:number[]=[];
 if(full<4){for(const v of sums)total+=v;blocks.push(total/n);}
 else for(let j=0;j+4<=full;j++)blocks.push((sums[j]+sums[j+1]+sums[j+2]+sums[j+3])/(4*step));
 const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length,loud=blocks.filter(p=>p>0&&lufs(p)>-70);
 if(!loud.length)return -Infinity;
 const gate=lufs(mean(loud))-10,kept=loud.filter(p=>lufs(p)>gate);
 return lufs(mean(kept));
}

// The 4x interpolator: a Kaiser-windowed sinc (beta 6), 16 taps per phase, each phase normalised to unity gain at DC and
// within 0.01 dB of flat up to 18 kHz at 48 kHz. Phase 0 is the sample itself; phases 1-3 sit a quarter, a half and three
// quarters of a sample after it.
const HALF=8,BETA=6;
function bessel0(x:number){let sum=1,term=1;for(let k=1;k<40;k++){term*=(x/(2*k))**2;sum+=term;if(term<1e-12*sum)break;}return sum;}
const PHASES=[.25,.5,.75].map(d=>{const taps=new Float64Array(2*HALF);let sum=0;
 for(let k=0;k<2*HALF;k++){const t=d-(k-HALF+1),u=t/HALF,sinc=Math.sin(Math.PI*t)/(Math.PI*t);taps[k]=sinc*bessel0(BETA*Math.sqrt(Math.max(0,1-u*u)))/bessel0(BETA);sum+=taps[k];}
 return taps.map(v=>v/sum);});
/** The largest gain from a window's largest sample to any of its interpolated values: a bound that lets quiet stretches skip the filter. */
const SPREAD=Math.max(1,...PHASES.map(p=>p.reduce((a,v)=>a+Math.abs(v),0))),BLOCK=64;
/** The 4x peak at sample i: the larger of |x[i]| and its three interpolated values up to the next sample. */
function peakAt(x:Float32Array,i:number){
 let m=Math.abs(x[i]);const lo=i-HALF+1,inside=lo>=0&&i+HALF<x.length;
 for(const taps of PHASES){let v=0;if(inside)for(let k=0;k<taps.length;k++)v+=x[lo+k]*taps[k];else for(let k=0;k<taps.length;k++){const j=lo+k;if(j>=0&&j<x.length)v+=x[j]*taps[k];}
  v=Math.abs(v);if(v>m)m=v;}
 return m;
}
/** Calls visit(i) for every sample whose 4x peak could exceed `floor`; the others are bounded under it by SPREAD. */
function loudSamples(x:Float32Array,floor:()=>number,visit:(i:number)=>void){
 for(let b=0;b<x.length;b+=BLOCK){let m=0;const end=Math.min(x.length,b+BLOCK);
  for(let j=Math.max(0,b-HALF);j<Math.min(x.length,end+HALF);j++){const v=Math.abs(x[j]);if(v>m)m=v;}
  if(m*SPREAD>floor())for(let i=b;i<end;i++)visit(i);}
}
/** True peak, linear: the largest absolute value of the 4x-oversampled signal over every channel. */
export function truePeak(channels:Float32Array[]):number{
 let best=0;for(const x of channels)for(let i=0;i<x.length;i++){const v=Math.abs(x[i]);if(v>best)best=v;}
 for(const x of channels)loudSamples(x,()=>best,i=>{const v=peakAt(x,i);if(v>best)best=v;});
 return best;
}
/** `gain`, then the limiter. Each sample's ceiling gain (ceiling / its and its neighbour's 4x peak, after `gain`) is held as
 *  the minimum over the 5 ms ahead, released at about 50 ms, then averaged over 5 ms: the gain ramps down before a peak,
 *  and every sample's gain stays at or under its own ceiling gain. */
function limited(channels:Float32Array[],rate:number,gain:number,ceiling:number):Float32Array[]{
 const n=channels[0].length,c=fromDb(ceiling)/gain,L=Math.max(1,Math.round(rate*.005)),peak=new Float32Array(n),g=new Float32Array(n).fill(1);
 for(const x of channels)loudSamples(x,()=>c,i=>{const v=peakAt(x,i);if(v>peak[i])peak[i]=v;});
 for(let i=0;i<n;i++){const p=Math.max(peak[i],i?peak[i-1]:0);if(p>c)g[i]=c/p;}
 // Look-ahead: hold the smallest gain of the next L samples (a monotonic queue, from the end backwards).
 const queue=new Int32Array(n),held=peak;let head=0,tail=0;
 for(let i=n-1;i>=0;i--){while(tail>head&&g[queue[tail-1]]>=g[i])tail--;queue[tail++]=i;while(queue[head]>i+L-1)head++;held[i]=g[queue[head]];}
 // Release: falls at once, recovers with a 50 ms time constant (never above the held gain).
 const a=Math.exp(-1/(rate*.05));let r=held[0];for(let i=0;i<n;i++){const v=held[i];r=v<r?v:v-(v-r)*a;held[i]=r;}
 // Attack: a 5 ms moving average, so the gain ramps over the look-ahead instead of stepping.
 let sum=held[0]*L;for(let i=0;i<n;i++){sum+=held[i]-(i>=L?held[i-L]:held[0]);g[i]=sum/L;}
 return channels.map(x=>{const y=new Float32Array(n);for(let i=0;i<n;i++)y[i]=x[i]*gain*Math.min(1,g[i]);return y;});
}
const scaled=(channels:Float32Array[],k:number)=>channels.map(x=>x.map(v=>v*k));
/** The export's normalisation of a whole soundtrack (new channels; the input is untouched). Silence gets no gain. */
export function normalize(channels:Float32Array[],rate:number,mode:LoudnessMode=LOUDNESS_MODE):{channels:Float32Array[];report:LoudnessReport}{
 const lufs=loudness(channels,rate),peak=truePeak(channels),ceiling=fromDb(CEILING_DBTP),before={lufs,peak:toDb(peak)};
 if(!Number.isFinite(lufs)||!(peak>0))return {channels:channels.map(x=>x.slice()),report:{mode:'none',before,after:before,gain:1,passes:0,first:lufs,trim:0}};
 let gain=fromDb(TARGET_LUFS-lufs),out:Float32Array[],passes=1,first:number;
 if(mode==='gain'){gain=Math.min(gain,ceiling/peak);out=scaled(channels,gain);first=lufs+toDb(gain);}
 else{
  out=limited(channels,rate,gain,CEILING_DBTP);
  // Limiting lowers the level a little; one correction pass if it moved more than 0.3 LU. The extra gain is limited too,
  // so the shortfall is scaled by how much of the limiting it came from (depth D dB of limiting lost `short` LU; the
  // extra gain e loses short*e/D more), at most doubled.
  first=loudness(out,rate);const short=TARGET_LUFS-first,depth=TARGET_LUFS-lufs-(CEILING_DBTP-toDb(peak));
  if(Math.abs(short)>.3){gain*=fromDb(short>0&&depth>0?short*depth/Math.max(depth-short,depth/2):short);out=limited(channels,rate,gain,CEILING_DBTP);passes=2;}
 }
 // The limiter's detector reads the signal before its own gain changes; any residue over the ceiling is a hair, trimmed here.
 const over=truePeak(out);let trim=0;if(over>ceiling){trim=toDb(ceiling/over);out=scaled(out,ceiling/over);gain*=ceiling/over;}
 return {channels:out,report:{mode,before,after:{lufs:loudness(out,rate),peak:toDb(Math.min(over,ceiling))},gain,passes,first,trim}};
}
/** Every sample a number (x*0 is 0 for each finite x, NaN otherwise): a plain loop, about 7 ms a channel for 70 s. */
const finite=(x:Float32Array)=>{let s=0;for(let i=0;i<x.length;i++)s+=x[i]*0;return s===0;};
/** video-export.ts, between soundtrack() and encodeAudio(): the rendered soundtrack, normalised in place. If normalising
 *  fails (say, memory runs out on a very long soundtrack), the export keeps the soundtrack as rendered rather than going
 *  out silent; the buffer is only written once a whole, finite result is in hand. */
export function normalizeSoundtrack(buffer:AudioBuffer):AudioBuffer{
 try{
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),out=normalize(channels,buffer.sampleRate).channels;
  if(!out.every((x,i)=>x.length===channels[i].length&&finite(x)))throw new Error('the normalised soundtrack does not fit its buffer');
  out.forEach((x,i)=>channels[i].set(x));
 }catch(e){console.warn('Video export: the soundtrack could not be normalised, so it is exported as rendered.',e);}
 return buffer;
}
