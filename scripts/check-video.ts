// Contract for video export's pure math (sizes, timing, layout, wrapping) and its bundle boundary.
// Run: node --import tsx scripts/check-video.ts
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {parseProject} from '../lib/studio/project.ts';
import {VIDEO_PRESETS,videoSize,timeline,frameCount,frameAt,cardAlpha,frameAlpha,gifDelay,decodeOffsets,videoLayout,wrapText,videoName,videoDefaults,gifPlan,GIF_LIMIT} from '../lib/studio/video-layout.ts';
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
let checks=0;const ok=(v:unknown,msg:string)=>{assert.ok(v,msg);checks++;};const eq=(a:unknown,b:unknown,msg:string)=>{assert.deepEqual(a,b,msg);checks++;};

// Sizes: platform-native 1080-class frames, always even (H.264 4:2:0).
eq(VIDEO_PRESETS.map(p=>videoSize(p,1080)),[{width:1920,height:1080},{width:1080,height:1080},{width:1080,height:1350},{width:1080,height:1920}],'1080p preset sizes');
for(const p of VIDEO_PRESETS)for(const s of [240,480,481,719,720,1080]){const z=videoSize(p,s);ok(z.width%2===0&&z.height%2===0,`${p}@${s} even`);ok(Math.abs(Math.min(z.width,z.height)-s)<=1,`${p}@${s} short side`);}
eq(videoDefaults.mp4,{short:1080,fps:30},'MP4 default');ok(videoDefaults.gif.short<=720&&videoDefaults.gif.fps<=15,'GIF stays modest');
// GIF size follows the story's length: short stories keep 480p/12 fps, long ones shrink to stay under ~8 MB (VID-2).
eq(gifPlan('16:9',12),{short:480,fps:12},'a short story keeps the default GIF');
const gifBytes=(p:Parameters<typeof gifPlan>[0],s:number)=>{const g=gifPlan(p,s),z=videoSize(p,g.short);return .8*z.width*z.height*s*g.fps/12;};
ok(gifBytes('16:9',32.4)<8e6&&gifPlan('16:9',32.4).short<480,'the audit\'s 32 s story (10.7 MB at 480p) is drawn smaller');
for(const p of VIDEO_PRESETS)for(const s of [10,30,60,90])ok(gifBytes(p,s)<GIF_LIMIT||gifPlan(p,s).short===270,`${p} ${s}s GIF planned under the 10 MB limit`);
eq(GIF_LIMIT,10*1048576,'GitHub image limit');

// Timeline: title → story → hold → end, contiguous; a diagram without a tour skips the story segment.
const line=timeline(25.45);
eq(line.segments.map(s=>s.kind),['title','story','hold','end'],'segment order');
line.segments.forEach((s,i)=>{ok(s.end>s.start,`${s.kind} positive`);if(i)ok(s.start===line.segments[i-1].end,`${s.kind} contiguous`);});
ok(Math.abs(line.total-32.45)<1e-9,'total = 2.5 + story + 1.5 + 3');
eq(timeline(0).segments.map(s=>s.kind),['title','hold','end'],'no story segment without a tour');
eq(frameCount(line.total,30),974,'frame count');eq(frameCount(0,30),1,'at least one frame');

// Frame i is exactly t=i/fps; story time clamps to [0, story length].
const fps=30,n=frameCount(line.total,fps);
eq(frameAt(0,fps,line).kind,'title','first frame is the title card');eq(frameAt(0,fps,line).storyTime,0,'story waits during the title');
eq(frameAt(n-1,fps,line).kind,'end','last frame is the end card');
ok(Math.abs(frameAt(n-1,fps,line).storyTime-25.45)<1e-9,'story time clamps at its end');
eq(frameAt(Math.round(2.5*fps),fps,line).kind,'story','story starts after the title');
ok(Math.abs(frameAt(3*fps,fps,line).storyTime-.5)<1e-9,'story time is t - title');
eq(Array.from({length:n},(_,i)=>frameAt(i,fps,line)),Array.from({length:n},(_,i)=>frameAt(i,fps,line)),'frame timing is pure');
let last=-1;for(let i=0;i<n;i++){const s=frameAt(i,fps,line).storyTime;ok(s>=last,'story time never goes backwards');last=s;}

// Card fades: opaque title that dissolves into the story; end card rises from the held diagram.
eq(cardAlpha({kind:'title',local:0,length:2.5}),1,'title opaque at start');eq(cardAlpha({kind:'title',local:2.5,length:2.5}),0,'title gone at its end');
eq(cardAlpha({kind:'end',local:0,length:3}),0,'end card starts clear');eq(cardAlpha({kind:'end',local:3,length:3}),1,'end card opaque');
eq(cardAlpha({kind:'story',local:1,length:9}),0,'no card during the story');eq(cardAlpha({kind:'hold',local:1,length:1.5}),0,'no card during the hold');
let prev=2;for(let t=0;t<=2.5;t+=.05){const a=cardAlpha({kind:'title',local:t,length:2.5});ok(a<=prev+1e-12,'title fade is monotone');prev=a;}
// The end card is a dip (S18 2): draw() paints the frame at frameAlpha over the card's ground colour, then the card at
// cardAlpha over both, so the frame shows at frameAlpha × (1 - card) and the card at card. Never both above 5%, at any
// frame rate or story length; the segments keep their lengths. (The title card still dissolves into the story.)
const overlaps:string[]=[];
for(const rate of [30,60,24,12,8])for(const story of [0,4.2,25.45,61]){const tl=timeline(story);for(let i=0;i<frameCount(tl.total,rate);i++){const f=frameAt(i,rate,tl);if(f.kind!=='hold'&&f.kind!=='end')continue;
 const card=cardAlpha(f),frame=frameAlpha(f)*(1-card);if(frame>.05&&card>.05)overlaps.push(`${rate} fps, ${story} s story, ${f.kind} +${f.local.toFixed(3)} s: frame ${frame.toFixed(2)}, card ${card.toFixed(2)}`);}}
eq(overlaps.slice(0,3),[],'the frame and the end card are never both above 5% opacity');
eq(timeline(25.45).segments.map(s=>+(s.end-s.start).toFixed(6)),[2.5,25.45,1.5,3],'the dip keeps every segment\'s length');
ok(frameAlpha({kind:'hold',local:1.5})===1&&frameAlpha({kind:'end',local:0})===1&&frameAlpha({kind:'end',local:.45})===0,'the frame is whole through the hold and gone before the card');
ok(cardAlpha({kind:'end',local:.45,length:3})===0&&cardAlpha({kind:'end',local:.9,length:3})===1,'the end card then fades in, opaque by 0.9 s');
prev=2;for(let t=0;t<=3;t+=.05){const a=frameAlpha({kind:'end',local:t});ok(a<=prev+1e-12,'the frame fade is monotone');prev=a;}

// GIF delays: centiseconds that never drift from the true timeline.
for(const f of [10,12,15,24]){let sum=0;for(let i=0;i<f*7;i++)sum+=gifDelay(i,f);eq(sum,7000,`${f} fps GIF delays sum to 7 s`);}
eq(gifDelay(0,12,5),420,'merged frames carry their whole span');

// Layout: bands stack top-to-bottom inside the frame; vertical presets keep captions readable on a phone.
for(const p of VIDEO_PRESETS)for(const s of [480,1080]){
 const L=videoLayout(p,s),bands=[L.header,L.diagram,...(L.footer?[L.footer]:[]),L.progress];
 bands.forEach(b=>ok(b.x>=0&&b.y>=0&&b.w>0&&b.h>0&&b.x+b.w<=L.width&&b.y+b.h<=L.height,`${p}@${s} band inside frame`));
 for(let i=1;i<bands.length;i++)ok(bands[i].y>=bands[i-1].y+bands[i-1].h-1e-9,`${p}@${s} bands do not overlap`);
 ok(L.diagram.h>=L.height*.45,`${p}@${s} diagram keeps at least 45% of the height`);
 // At a 390 pt phone width, the in-diagram caption's body text (13 px × textScale) in points:
 const pt=13*L.textScale/L.width*390;
 if(p==='9:16'||p==='4:5')ok(pt>=11.5,`${p} caption ≥11.5 pt on a phone (got ${pt.toFixed(1)})`);
 if(p==='1:1')ok(pt>=11,`1:1 caption ≥11 pt on a phone (got ${pt.toFixed(1)})`);
}
ok(videoLayout('9:16').footer&&videoLayout('4:5').footer&&!videoLayout('16:9').footer&&!videoLayout('1:1').footer,'portrait presets carry the brand in a footer');

// Wrapping: respects the width, the line cap, and ellipsises what does not fit.
const mono=(s:string)=>s.length*10;
eq(wrapText('one two three four',100,mono,2),['one two','three four'],'wraps on words');
const cut=wrapText('alpha beta gamma delta epsilon zeta eta theta',100,mono,2);
eq(cut.length,2,'caps lines');ok(cut[1].endsWith('…')&&mono(cut[1])<=100,'last line ellipsised within width');
eq(wrapText('   ',100,mono,2),[],'blank text has no lines');
ok(mono(wrapText('supercalifragilistic',80,mono,1)[0])<=80,'overlong single word is ellipsised');
eq(videoName('Deno: CLI → V8!','9:16','mp4'),'deno-cli-v8-9x16.mp4','safe file name');eq(videoName('','1:1','gif'),'architecture-1x1.gif','fallback file name');

// Decode order. Firefox's H.264 encoder (libx264 on Linux) uses B-frames, so its chunks arrive in decode order with
// presentation times out of order: I0 P4 B2 b1 b3 P8 ... The muxer refused them, which failed every MP4 export in
// Firefox ("DTS went from 133333 to 66667" at 30 fps). exportVideo now gives each chunk decodeOffsets' composition
// offset and, when frames were reordered, one time base for both tracks; in-order chunks (Chromium) mux as before.
{
 const fps=30,step=1e6/fps,grid=(n:number)=>Array.from({length:n},(_,i)=>Math.round(i*step));
 // libx264's default (3 B-frames, pyramid) over 30 frames: each mini-GOP is P, then the middle B, then the outer two.
 const reordered:number[]=[0];for(let p=4;p<30;p+=4)reordered.push(p,p-2,p-3,p-1);reordered.push(29);
 const pts=reordered.map(i=>Math.round(i*step));
 eq(decodeOffsets(grid(30)),{shift:0,offsets:Array(30).fill(0)},'in-order chunks: no shift, every offset 0');
 const o=decodeOffsets(pts),dts=pts.map((p,k)=>p-o.offsets[k]);
 ok(o.offsets.every(x=>x>=0),'B-frame order: no composition offset is negative (MP4 ctts version 0)');
 ok(dts.every((d,k)=>!k||d>dts[k-1]),'B-frame order: decode times rise');
 eq(o.shift,Math.round(2*step),'B-frame order: the shift is the deepest reordering, 2 frames');
 eq([...dts].map(d=>d+o.shift),grid(30),'B-frame order: chunk k decodes at the k-th frame time');
 /** Muxes `pts` (decode order) as exportVideo does, with 20 AAC packets; returns the file, or the muxer's error. */
 const mux=(times:number[],offsets?:number[],behaviour:'offset'|'cross-track-offset'='offset')=>{const now=Date.now;Date.now=()=>0;try{
  const m=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:64,height:64,frameRate:fps},audio:{codec:'aac',numberOfChannels:2,sampleRate:48000},fastStart:'in-memory',firstTimestampBehavior:behaviour});
  const avc={decoderConfig:{codec:'avc1.640028',codedWidth:64,codedHeight:64,description:new Uint8Array([1,100,0,40,255,225,0,0,1,0,0])}},aac={decoderConfig:{codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,description:new Uint8Array([0x11,0x90])}};
  times.forEach((t,k)=>m.addVideoChunkRaw(new Uint8Array([k]),k?'delta':'key',t,Math.round(step),k?undefined:avc,offsets?.[k]));
  for(let i=0;i<20;i++)m.addAudioChunkRaw(new Uint8Array([i]),'key',Math.round(i*1024/48*1e3),Math.round(1024/48*1e3),i?undefined:aac);
  m.finalize();return Buffer.from(m.target.buffer);}catch(e){return (e as Error).message;}finally{Date.now=now;}};
 /** Each track's sample times in its own timescale: decode times from stts, plus ctts offsets when present. */
 const tracks=(b:Buffer)=>{const out:{scale:number;dts:number[];cts:number[]}[]=[];let at=-1;
  while((at=b.indexOf('mdhd',at+1,'latin1'))>=0){const end=b.indexOf('mdhd',at+1,'latin1'),stts=b.indexOf('stts',at,'latin1'),ctts=b.indexOf('ctts',at,'latin1'),own=(i:number)=>i>=0&&(end<0||i<end);
   const scale=b.readUInt32BE(at+16),dts:number[]=[];let t=0;for(let e=0,n=b.readUInt32BE(stts+8);e<n;e++){const count=b.readUInt32BE(stts+12+e*8),delta=b.readUInt32BE(stts+16+e*8);for(let i=0;i<count;i++){dts.push(t);t+=delta;}}
   const off:number[]=[];if(own(ctts))for(let e=0,n=b.readUInt32BE(ctts+8);e<n;e++){const count=b.readUInt32BE(ctts+12+e*8),v=b.readUInt32BE(ctts+16+e*8);for(let i=0;i<count;i++)off.push(v);}
   out.push({scale,dts,cts:dts.map((d,i)=>d+(off[i]??0))});}
  return out;};
 eq(mux(pts),'Timestamps must be monotonically increasing (DTS went from 133333 to 66667).','the B-frame order without offsets fails as it did in Firefox');
 const fixed=mux(pts,o.offsets,'cross-track-offset');ok(Buffer.isBuffer(fixed),`the B-frame order muxes with decodeOffsets: ${Buffer.isBuffer(fixed)?'ok':fixed}`);
 if(Buffer.isBuffer(fixed)){const [video,audio]=tracks(fixed);
  eq(video.scale,fps,'video timescale is the frame rate');eq(video.dts,grid(30).map((_,i)=>i),'video decode times are one frame apart');
  eq(video.cts,reordered.map(i=>i+2),'every frame shows at its own time, after a 2-frame shift');
  eq(audio.dts.slice(1,4),[1,2,3].map(i=>i*1024+3200),'the sound moves with the picture: from packet 1 on it starts 2 frames (3200 samples) late');}
 const plain=mux(grid(30)),zero=mux(grid(30),Array(30).fill(0));ok(Buffer.isBuffer(plain)&&Buffer.isBuffer(zero)&&plain.equals(zero),'in-order chunks with offsets of 0 make the same file as without them');
 // The exporter muxes this way (the rows above model its call).
 const exporter=readFileSync(path.join(import.meta.dirname,'../lib/studio/video-export.ts'),'utf8');
 ok(exporter.includes("firstTimestampBehavior:order.shift?'cross-track-offset':'offset'")&&exporter.includes('muxer.addVideoChunk(c.chunk,c.meta,undefined,order.offsets[k])')&&exporter.includes('decodeOffsets(videoChunks.map(c=>c.chunk.timestamp))'),'exportVideo gives the muxer decodeOffsets\' offsets and, after reordering, one time base');
}

// Bundle boundary: the encoder module (muxer, GIF encoder) is only ever loaded with import(), never statically,
// so it cannot reach the Worker bundle (3 MB limit).
const root=path.resolve(import.meta.dirname,'..'),offenders:string[]=[];
const walk=(d:string)=>{for(const n of readdirSync(d)){if(['node_modules','.git','dist','.next','.wrangler','.claude'].includes(n))continue;const f=path.join(d,n);if(statSync(f).isDirectory())walk(f);else if(/\.(tsx?|mjs|js)$/.test(n)&&!f.includes(`${path.sep}scripts${path.sep}`)){const src=readFileSync(f,'utf8');if(/^\s*import\s[^'"]*from\s*['"][^'"]*(video-export|mp4-muxer|gifenc)['"]/m.test(src)&&!f.endsWith('video-export.ts'))offenders.push(path.relative(root,f));}}};
walk(root);eq(offenders,[],'no static imports of the video encoder module');
ok(/import\('@\/lib\/studio\/video-export'\)/.test(readFileSync(path.join(root,'components/studio/video-dialog.tsx'),'utf8')),'the dialog loads the exporter on demand');
ok(/import\.meta\.env\.SSR/.test(readFileSync(path.join(root,'components/studio/video-dialog.tsx'),'utf8')),'SSR build folds the import away');
// The wide-chain fixture (the stored 20 Oct volcano lesson through this code's Paste path, saved as the studio saves
// it): loudness acceptance and the 9:16 lens probe export it, so it must keep opening here.
const wide=parseProject(readFileSync(path.join(root,'scripts/fixtures/video/wide-chain.archie.json'),'utf8'));
eq([wide.architecture.nodes.length,wide.architecture.flows.find(f=>f.id===wide.flowId)?.edgeIds.length],[13,11],'the wide-chain fixture opens: 13 components, a tour over 11 connections');
console.log(`video contract: ${checks} checks passed`);
