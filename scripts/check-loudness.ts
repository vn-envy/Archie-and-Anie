// Contract for the export soundtrack's loudness (lib/studio/loudness.ts, S18 1 and split plan App D.2): the BS.1770-4
// meter, the 4x true-peak meter and the -15 LUFS / -2 dBTP normalisation, on synthetic buffers.
// Run: node --import tsx scripts/check-loudness.ts
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {loudness,truePeak,kWeighting,normalize,TARGET_LUFS,CEILING_DBTP,LOUDNESS_MODE} from '../lib/studio/loudness.ts';
let checks=0;const ok=(v:unknown,msg:string)=>{assert.ok(v,msg);checks++;};
const near=(a:number,b:number,tol:number,msg:string)=>ok(Math.abs(a-b)<=tol,`${msg} (got ${a.toFixed(3)}, want ${b} ±${tol})`);
const R=48000,dB=(x:number)=>20*Math.log10(x),amp=(d:number)=>10**(d/20);
const sine=(f:number,level:number,seconds:number,o:{phase?:number;rate?:number;fade?:number}={})=>{const rate=o.rate??R,n=Math.round(seconds*rate),a=amp(level),F=Math.round((o.fade??0)*rate),x=new Float32Array(n);
 for(let i=0;i<n;i++){const w=F&&i<F?.5-.5*Math.cos(Math.PI*i/F):F&&i>n-F?.5-.5*Math.cos(Math.PI*(n-i)/F):1;x[i]=w*a*Math.sin(2*Math.PI*f*i/rate+(o.phase??0));}return x;};
const join=(...xs:Float32Array[])=>{const y=new Float32Array(xs.reduce((s,x)=>s+x.length,0));let at=0;for(const x of xs){y.set(x,at);at+=x.length;}return y;};
const stereo=(x:Float32Array)=>[x,x.slice()];
const finite=(chs:Float32Array[])=>chs.every(x=>x.every(Number.isFinite));
const samplePeak=(chs:Float32Array[])=>Math.max(...chs.map(x=>x.reduce((m,v)=>Math.max(m,Math.abs(v)),0)));
const ceiling=amp(CEILING_DBTP)*(1+1e-6);

// The meter. K-weighting at 48 kHz is BS.1770-4's own table; at other rates it is derived for that rate.
const [shelf,pass]=kWeighting(48000);
[1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585].forEach((v,i)=>near(shelf[i],v,1e-12,`K-weighting stage 1 coefficient ${i}`));
[1,-2,1,-1.99004745483398,.99007225036621].forEach((v,i)=>near(pass[i],v,1e-12,`K-weighting stage 2 coefficient ${i}`));
// EBU Tech 3341 cases 1 and 2: a 1 kHz stereo sine at -23 and -33 dBFS.
near(loudness(stereo(sine(1000,-23,20)),R),-23,.1,'EBU 3341 case 1: 1 kHz at -23 dBFS reads -23.0 LUFS');
near(loudness(stereo(sine(1000,-33,20)),R),-33,.1,'EBU 3341 case 2: 1 kHz at -33 dBFS reads -33.0 LUFS');
// Cases 3 and 4 exercise the gates: quiet and silent stretches around the -23 dBFS tone leave the reading at -23.
near(loudness(stereo(join(sine(1000,-36,10),sine(1000,-23,60),sine(1000,-36,10))),R),-23,.1,'EBU 3341 case 3: relative gate');
near(loudness(stereo(join(sine(1000,-72,10),sine(1000,-36,10),sine(1000,-23,60),sine(1000,-36,10),sine(1000,-72,10))),R),-23,.1,'EBU 3341 case 4: absolute and relative gates');
near(loudness(stereo(sine(1000,-23,20,{rate:44100})),44100),-23,.1,'the meter filters at the buffer\'s own rate (44.1 kHz)');
ok(loudness(stereo(new Float32Array(R*5)),R)===-Infinity,'silence reads -Infinity LUFS');

// True peak: 4x polyphase. A 12 kHz sine starting at 45° has every sample 3.01 dB under its peak.
const tp12=stereo(sine(12000,-6,2,{phase:Math.PI/4}));
near(dB(samplePeak(tp12))-(-6),-3.01,.01,'12 kHz at 45°: the sample peak is 3.01 dB under the true peak');
near(dB(truePeak(tp12)),-6,.3,'12 kHz at 45°: the true-peak meter reads the true peak');
for(const f of [100,997,5000,9000,14000])for(const phase of [0,.4,1.1])near(dB(truePeak([sine(f,-6,.5,{phase,fade:.01})])),-6,.05,`${f} Hz sine reads its peak`);
ok(truePeak([new Float32Array(1000)])===0,'silence has no peak');

// Sparse bursts like the export's cues (soft keys, a pop, a chime, a landing accent): a peak-to-loudness ratio of
// 15 dB, the 16 Oct export's 15.1 dB, with the accent's level found by bisection.
function bursts(seconds:number,accent:number){
 const n=Math.round(seconds*R),L=new Float32Array(n),Rt=new Float32Array(n);let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
 const add=(at:number,f:number,a:number,decay:number,len:number,pan=0)=>{for(let i=0,i0=Math.round(at*R);i<len*R&&i0+i<n;i++){const t=i/R,v=a*Math.sin(2*Math.PI*f*t)*Math.exp(-t/decay)*Math.min(1,t/.002);L[i0+i]+=v*(1-pan);Rt[i0+i]+=v*(1+pan);}};
 for(let t=.6;t<seconds-1;t+=1.9){for(let k=0;k<8;k++)add(t+k*.07,2600+rnd()*900,.05,.012,.05,rnd()*.4-.2);add(t+.7,1320,.12,.08,.3);add(t+.78,1760,.09,.1,.35);if(Math.round(t/1.9)%3===0)add(t+1.2,1046.5,.07,.4,1.1,.1);add(t+1.5,760,accent,.05,.2,-.1);}
 return [L,Rt];
}
const plr=(chs:Float32Array[])=>dB(truePeak(chs))-loudness(chs,R);
let lo=.01,hi=1.5;for(let k=0;k<40;k++){const mid=(lo+hi)/2;if(plr(bursts(30,mid))<15)lo=mid;else hi=mid;}
const sparse=bursts(30,(lo+hi)/2),sparseIn=sparse.map(x=>x.slice());
near(plr(sparse),15,.05,'the burst vector has a 15 dB peak-to-loudness ratio');
const t0=performance.now(),norm=normalize(sparse,R,'limit'),ms=performance.now()-t0;
near(loudness(norm.channels,R),TARGET_LUFS,.5,'15 dB PLR bursts come out at -15 LUFS');
ok(truePeak(norm.channels)<=ceiling,`no 4x-oversampled sample above -2 dBTP (got ${dB(truePeak(norm.channels)).toFixed(3)} dBTP)`);
ok(finite(norm.channels)&&samplePeak(norm.channels)<1,'the bursts are not clipped');
ok(norm.report.mode==='limit'&&norm.report.passes>=1&&norm.report.passes<=2,'the limiter ran, with at most one correction pass');
near(norm.report.after.lufs,loudness(norm.channels,R),1e-9,'the report reads the output');
ok(sparse.every((x,i)=>x.every((v,j)=>v===sparseIn[i][j])),'normalize leaves its input untouched');
ok(JSON.stringify(normalize(sparse,R,'limit').report)===JSON.stringify(norm.report),'normalize is deterministic');
// The fallback (LOUDNESS_MODE 'gain'): gain only, stopped at the ceiling, so 15 dB PLR lands at -17 LUFS.
const fallback=normalize(sparse,R,'gain');
near(dB(truePeak(fallback.channels)),CEILING_DBTP,.01,'the fallback stops at -2 dBTP');
near(loudness(fallback.channels,R),CEILING_DBTP-15,.1,'the fallback reaches -17 LUFS on 15 dB PLR');
ok(LOUDNESS_MODE==='limit','exports use the limiter (the switch: \'gain\' is the D.2 fallback; every other row tests both modes as named)');

// The limiter's shape: an isolated accent over a steady tone. It looks 5 ms ahead and recovers in about 50 ms.
{const bed=sine(440,-30,3),click=sine(3000,-3,.004,{fade:.002}),x=bed.slice(),at=R*1.5;for(let i=0;i<click.length;i++)x[at+i]+=click[i];
 const out=normalize([x,x.slice()],R,'limit'),k=out.report.gain,red=(t:number)=>{const i=Math.round(at+t*R);return dB(Math.abs(out.channels[0][i])/(Math.abs(x[i])*k));};
 const near0=(t:number)=>{let w=0;for(let d=-20;d<=20;d++){const i=Math.round(at+t*R)+d;if(Math.abs(x[i])>amp(-40))w=Math.max(w,Math.abs(dB(Math.abs(out.channels[0][i])/(Math.abs(x[i])*k))));}return w;};
 ok(truePeak(out.channels)<=ceiling,'an isolated accent is held under -2 dBTP');
 ok(near0(-.012)<.01,`no gain change 12 ms before the accent (got ${near0(-.012).toFixed(4)} dB)`);
 ok(red(.0005)<-1,`the accent itself is limited (got ${red(.0005).toFixed(2)} dB)`);
 ok(near0(.3)<.1,`recovered within 0.1 dB 300 ms after (got ${near0(.3).toFixed(3)} dB)`);
 ok(near0(.05)>.2,`still recovering 50 ms after (got ${near0(.05).toFixed(3)} dB)`);}

// Silence gets no gain and no NaN; so does a buffer under the absolute gate.
for(const quiet of [new Float32Array(R*4),sine(1000,-90,4)]){const r=normalize(stereo(quiet),R);
 ok(r.report.gain===1&&r.report.mode==='none'&&finite(r.channels)&&r.channels[0].every((v,i)=>v===quiet[i]),'silence: no gain and no NaN');}
// Buffers of 2 s or less: no NaN, no clipping, under the ceiling, the target where a block fits.
for(const [name,chs] of [['2 s of bursts',bursts(2,.9)],['a 0.25 s pop',stereo(sine(1320,-1,.25,{fade:.01}))],['a 5 ms click',stereo(sine(3000,0,.005))],['one sample',[new Float32Array([.9]),new Float32Array([-.9])]],['an empty buffer',[new Float32Array(0),new Float32Array(0)]]] as [string,Float32Array[]][]){
 for(const mode of ['limit','gain'] as const){const r=normalize(chs,R,mode);ok(finite(r.channels)&&samplePeak(r.channels)<=1,`${name} (${mode}): no NaN, no clipping`);ok(truePeak(r.channels)<=ceiling,`${name} (${mode}): under the ceiling`);}}
near(loudness(normalize(bursts(2,.9),R,'limit').channels,R),TARGET_LUFS,.5,'2 s of bursts reaches -15 LUFS');

// Time: the longest soundtrack expected (70 s, the volcano lesson) must not stall the end of an export.
const long=bursts(70,(lo+hi)/2),t1=performance.now();normalize(long,R,'limit');const longMs=performance.now()-t1;
ok(longMs<5000,`70 s stereo processed in ${Math.round(longMs)} ms`);

// Wiring: the export path alone. The studio's and share pages' sound (story-sound.ts) never passes through it.
const root=path.resolve(import.meta.dirname,'..'),src=(f:string)=>readFileSync(path.join(root,f),'utf8');
ok(/await soundtrack\([^\n]*\)\.then\(b=>b&&encodeAudio\(normalizeSoundtrack\(b\),/.test(src('lib/studio/video-export.ts')),'the export normalises the soundtrack between soundtrack() and encodeAudio()');
ok(!/loudness/.test(src('lib/studio/story-sound.ts')),'story-sound.ts (studio and share pages) is untouched');
const users:string[]=[];const walk=(d:string)=>{for(const n of readdirSync(d)){if(['node_modules','.git','dist','.next','.wrangler','.claude','scripts'].includes(n))continue;const f=path.join(d,n);if(statSync(f).isDirectory())walk(f);else if(/\.(tsx?|mjs|js)$/.test(n)&&/from\s*['"][^'"]*\/loudness['"]/.test(readFileSync(f,'utf8')))users.push(path.relative(root,f));}};
walk(root);assert.deepEqual(users,['lib/studio/video-export.ts'],'only the exporter imports loudness.ts');checks++;
console.log(`loudness contract: ${checks} checks passed (15 dB PLR bursts: ${loudness(norm.channels,R).toFixed(2)} LUFS, ${dB(truePeak(norm.channels)).toFixed(2)} dBTP, ${norm.report.passes} pass${norm.report.passes>1?'es':''}, ${Math.round(ms)} ms for 30 s; 70 s in ${Math.round(longMs)} ms)`);
