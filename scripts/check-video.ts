// Contract for video export's pure math (sizes, timing, layout, wrapping) and its bundle boundary.
// Run: node --import tsx scripts/check-video.ts
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {VIDEO_PRESETS,videoSize,timeline,frameCount,frameAt,cardAlpha,gifDelay,videoLayout,wrapText,videoName,videoDefaults,gifPlan,GIF_LIMIT} from '../lib/studio/video-layout.ts';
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

// P3 (plan 3.8, D11, split plan S20): a narrated 9:16 export lays its words inside the platforms' text-safe box. Every
// other layout, and 9:16 without narration, is today's (the assertions above stay as they are).
import {safeArea,TEXT_SAFE_9X16} from '../lib/studio/video-layout.ts';
{
 // The box is the explainer kit's, pinned to marketing/explainers/kit/src/frame.ts: the documented line 10 and the data.
 const frame=readFileSync(path.join(import.meta.dirname,'..','marketing/explainers/kit/src/frame.ts'),'utf8').split('\n');
 const doc=frame[9].match(/x (\d+)\.\.(\d+), y (\d+)\.\.(\d+)/),data=frame.find(l=>l.includes("'9x16': {"))?.match(/safe: \{ x0: (\d+), y0: (\d+), x1: (\d+), y1: (\d+) \}/);
 ok(doc&&data,'frame.ts line 10 documents the 9:16 safe box and ASPECTS holds it');
 eq([+doc![1],+doc![3],+doc![2],+doc![4]],[TEXT_SAFE_9X16.x0,TEXT_SAFE_9X16.y0,TEXT_SAFE_9X16.x1,TEXT_SAFE_9X16.y1],'TEXT_SAFE_9X16 is frame.ts:10 (x 54..950, y 231..1497)');
 eq(data!.slice(1).map(Number),[TEXT_SAFE_9X16.x0,TEXT_SAFE_9X16.y0,TEXT_SAFE_9X16.x1,TEXT_SAFE_9X16.y1],'and the kit\'s ASPECTS 9x16 safe box');
 eq(safeArea('9:16'),{x:54,y:231,w:896,h:1266},'9:16 at 1080×1920: x 54..950, y 231..1497');
 for(const p of VIDEO_PRESETS)if(p!=='9:16')eq(safeArea(p),null,`${p} has no safe area in P3`);
 const inside=(r:{x:number;y:number;w:number;h:number},S:{x:number;y:number;w:number;h:number})=>r.x>=S.x&&r.y>=S.y&&r.x+r.w<=S.x+S.w&&r.y+r.h<=S.y+S.h;
 for(const s of [270,480,720,1080,1440]){
  for(const p of VIDEO_PRESETS){
   eq(JSON.stringify(videoLayout(p,s,{})),JSON.stringify(videoLayout(p,s)),`${p}@${s}: no options, today's layout`);
   eq(JSON.stringify(videoLayout(p,s,{safe:false})),JSON.stringify(videoLayout(p,s)),`${p}@${s}: safe off, today's layout`);
   if(p!=='9:16')eq(JSON.stringify(videoLayout(p,s,{safe:true})),JSON.stringify(videoLayout(p,s)),`${p}@${s}: a preset without a safe area keeps today's layout narrated`);
  }
  const S=safeArea('9:16',s)!,L=videoLayout('9:16',s,{safe:true}),plain=videoLayout('9:16',s),k=s/1080;
  ok(Math.abs(S.x-54*k)<=.5&&Math.abs(S.y-231*k)<=.5&&Math.abs(S.x+S.w-950*k)<=1&&Math.abs(S.y+S.h-1497*k)<=1,`9:16@${s}: the box scales with the short side`);
  eq(L.safe,S,`9:16@${s}: the narrated layout names its box`);
  ok(inside(L.header,S)&&inside(L.diagram,S)&&!!L.footer&&inside(L.footer,S),`9:16@${s}: title, diagram and footer inside the safe box`);
  ok(L.header.y+L.header.h<=L.diagram.y&&L.diagram.y+L.diagram.h<=L.footer!.y,`9:16@${s}: header, diagram and footer stack without overlap`);
  eq([L.header.h,L.footer!.h,L.header.w,L.diagram.w,L.footer!.w],[plain.header.h,plain.footer!.h,S.w,S.w,S.w],`9:16@${s}: the bands keep their heights and take the box's width`);
  eq([L.progress,L.type,L.textScale,L.titleLines,L.width,L.height],[plain.progress,plain.type,plain.textScale,plain.titleLines,plain.width,plain.height],`9:16@${s}: the progress bar keeps its place, and type sizes are unchanged`);
  ok(L.header.x+L.header.w/2===S.x+S.w/2&&plain.header.x+plain.header.w/2===plain.width/2,`9:16@${s}: the title centres on its own band (today's at the frame's centre)`);
  ok(L.diagram.h>=L.width*.4,`9:16@${s}: the narrated diagram keeps a usable height`);
 }
 // The kit's minimum text size on a 1080×1920 frame is 26 px: the caption body (13 px × textScale) clears it.
 ok(13*videoLayout('9:16',1080,{safe:true}).textScale>=26,'the narrated 9:16 caption body is at least 26 px');
 // The caption box fits the safe diagram's width with the player's 10 px margins (story-player.ts: W 272, m 10).
 {const L=videoLayout('9:16',1080,{safe:true});ok((272+20)*L.textScale<=L.diagram.w,'a full-width caption fits the narrated 9:16 diagram');}
}

// Wrapping: respects the width, the line cap, and ellipsises what does not fit.
const mono=(s:string)=>s.length*10;
eq(wrapText('one two three four',100,mono,2),['one two','three four'],'wraps on words');
const cut=wrapText('alpha beta gamma delta epsilon zeta eta theta',100,mono,2);
eq(cut.length,2,'caps lines');ok(cut[1].endsWith('…')&&mono(cut[1])<=100,'last line ellipsised within width');
eq(wrapText('   ',100,mono,2),[],'blank text has no lines');
ok(mono(wrapText('supercalifragilistic',80,mono,1)[0])<=80,'overlong single word is ellipsised');
// strict (a narrated export's words, D11): a lone word wider than the line is cut too, on any line, so no line passes it.
eq(wrapText('supercalifragilistic word',80,mono,2),['supercalifragilistic','word'],'not strict: a lone word on an earlier line keeps today\'s width');
{const w=wrapText('supercalifragilistic word',80,mono,2,true);eq(w.length,2,'strict keeps the lines');ok(w.every(l=>mono(l)<=80)&&w[0].endsWith('…'),'strict: every line within the width');}
eq(wrapText('one two three four',100,mono,2,true),['one two','three four'],'strict: text that fits is unchanged');
eq(videoName('Deno: CLI → V8!','9:16','mp4'),'deno-cli-v8-9x16.mp4','safe file name');eq(videoName('','1:1','gif'),'architecture-1x1.gif','fallback file name');

// Bundle boundary: the encoder module (muxer, GIF encoder) is only ever loaded with import(), never statically,
// so it cannot reach the Worker bundle (3 MB limit).
const root=path.resolve(import.meta.dirname,'..'),offenders:string[]=[];
const walk=(d:string)=>{for(const n of readdirSync(d)){if(['node_modules','.git','dist','.next','.wrangler','.claude'].includes(n))continue;const f=path.join(d,n);if(statSync(f).isDirectory())walk(f);else if(/\.(tsx?|mjs|js)$/.test(n)&&!f.includes(`${path.sep}scripts${path.sep}`)){const src=readFileSync(f,'utf8');if(/^\s*import\s[^'"]*from\s*['"][^'"]*(video-export|mp4-muxer|gifenc)['"]/m.test(src)&&!f.endsWith('video-export.ts'))offenders.push(path.relative(root,f));}}};
walk(root);eq(offenders,[],'no static imports of the video encoder module');
ok(/import\('@\/lib\/studio\/video-export'\)/.test(readFileSync(path.join(root,'components/studio/video-dialog.tsx'),'utf8')),'the dialog loads the exporter on demand');
ok(/import\.meta\.env\.SSR/.test(readFileSync(path.join(root,'components/studio/video-dialog.tsx'),'utf8')),'SSR build folds the import away');
console.log(`video contract: ${checks} checks passed`);
