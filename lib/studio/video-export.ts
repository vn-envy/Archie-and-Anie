/** Client-only MP4/GIF export. Load it with `import()` from the UI: the muxer and encoders must stay out of the Worker bundle. */
import type {Project} from './project';
import type {ComponentPalette} from '../architecture/render';
import {captionCues,captionProblem,narratedProject,toSrt,toVtt,type Cue} from './captions';
import {storySchedule} from './story-schedule';
import type {Rect} from './video-layout';
import {renderSvg} from '../architecture/render';
import {diagramPalette} from '../architecture/palette';
import {surfaceCopy} from './copy';
import {mountStory,playerConfig} from './story-player';
import {soundtrack,REVEAL_OPEN,type CueEvent} from './story-sound';
import {videoLayout,timeline,frameCount,frameAt,cardAlpha,gifDelay,wrapText,videoName,videoDefaults,gifPlan,type VideoFormat,type VideoPreset,type VideoLayout} from './video-layout';
export type {VideoFormat,VideoPreset} from './video-layout';
export type VideoExportOptions={
 format:VideoFormat;preset:VideoPreset;
 /** Shorter side in px: 1080 ⇒ 1920×1080 or 1080×1920. Defaults: 1080 for MP4, 480 for GIF. */
 height?:number;fps?:number;dark?:boolean;
 /** Shown on the end card; defaults to location.origin. */
 link?:string;
 /** false on Latte and Affogato: no Archie & Anie mark in the frame and a title card at the end. */
 badge?:boolean;
 onProgress?:(progress:number)=>void;signal?:AbortSignal;
 /** Inspection hook (benchmarks, tests): sees each composed frame before it is encoded. */
 onFrame?:(index:number,ctx:CanvasRenderingContext2D,frames:number)=>void|Promise<void>;
 /** Exit 4's video proof (docs/strategy/p2-explain-foundation-plan.md, D11): the FNV-1a hash of every composed frame's
  *  pixels, in order, before the frame is encoded (WebCodecs MP4 and GIF; the real-time MediaRecorder path has no
  *  frame order to report). Encoder output may differ between runs; these hashes may not. Unset, no pixel is read back. */
 frameProbe?:(index:number,fnv:number)=>void;
 /** Skip WebCodecs and record in real time (what browsers without VideoEncoder get). */
 realtime?:boolean;
 /** MP4 only: a soundtrack voiced from the story's own moments (default on). GIFs are always silent. */
 sound?:boolean;
 /** MP4 only: SRT and VTT sidecars from the same schedule as the burned-in captions (P3 plan 3.8, D12). It makes the
  *  export narrated: a 9:16 one lays its words inside the text-safe box (D11). Refused without component pop-ups, below
  *  0.6×, and where the browser cannot encode frame by frame. */
 captions?:boolean;
 /** The typed caption lines of each frame, in frame pixels, taken from the snapshot the frame is drawn from: the story
  *  step whose caption shows at least one typed character, or null; the caption body's font size in pixels. */
 captionProbe?:(index:number,s:{step:number|null;text:Rect[];fontPx:number})=>void;
};
export type VideoExportResult={blob:Blob;mime:string;filename:string;frames:number;ms:number;duration:number;width:number;height:number;fps:number;codec:string;realtime:boolean;
 /** Diagnostics: distinct diagram rasters, main-thread render time and time spent waiting on the encoder (MP4 only). */
 stats:{snapshots:number;setupMs?:number;renderMs?:number;encodeWaitMs?:number};
 /** The audio codec in the file, when it has sound. */
 audio?:string;
 /** With `captions`: the cues on the video clock, as SRT and as VTT. */
 captions?:{srt:string;vtt:string;cues:Cue[]}};

const FRAME_BY_FRAME='Captions need a browser that encodes video frame by frame (Chrome, Edge or Safari). This one records in real time.';
const FONT="'IBM Plex Sans',Inter,Arial,sans-serif",BRAND={deep:'#15111f',mid:'#2a2050',accent:'#b49aef',ink:'#f3f0fb',muted:'#b9b2cf'};
// Paint the "current step" emphasis inside the snapshot: the live player gets it from page CSS, which an SVG image cannot see.
const SNAPSHOT_CSS='.journey-current>.node-hit{stroke:var(--node-accent,#9278dc);stroke-width:2;fill:color-mix(in srgb,var(--node-accent,#9278dc) 7%,transparent)}.journey-current{filter:drop-shadow(0 0 8px color-mix(in srgb,var(--node-accent,#9278dc) 28%,transparent))}';
const aborted=()=>new DOMException('Video export cancelled.','AbortError');
// MessageChannel yields without the 4 ms clamp nested timers get; the UI still paints between frames.
const yieldToLoop=()=>new Promise<void>(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r();};c.port2.postMessage(0);});
async function image(src:string){const img=new Image();img.decoding='sync';img.src=src;await img.decode();return img;}
async function svgImage(svg:string){const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{return await image(url);}finally{URL.revokeObjectURL(url);}}
const theme=(p:ComponentPalette,dark:boolean)=>p.replace(/light$|dark$/,dark?'dark':'light') as ComponentPalette;

function fit(ctx:CanvasRenderingContext2D,text:string,font:string,max:number,lines:number,strict=false){ctx.font=font;return wrapText(text,max,s=>ctx.measureText(s).width,lines,strict);}

/** What a video is drawn from (P3 plan 3.7; P4's FrameSource generalises it): the story's length in player seconds, its
 *  caption cues at a speed, a paint at player time t (camera eased by dt), the svg as the snapshot draws it, and the
 *  typed caption lines in the host's pixels. */
export type ExportSource={duration:number;cues(speed:number):Cue[];renderAt(t:number,dt:number):void;snapshot():string;captionLines():{step:number|null;text:Rect[];fontPx:number}};
/** The story player mounted on `host` (whose svg is the diagram), as the exporter drives it. `safe` is the caption safe
 *  box as a fraction of the host; the player clamps captions to it. With `guard`, the player's length must be the
 *  schedule's, so the captions and the video can never come from different timelines. */
function storySource(project:Project,host:HTMLElement,o:{textScale:number;safe?:{x0:number;y0:number;x1:number;y1:number};guard:boolean;onCue:(cue:CueEvent['cue'],at:number,n:number)=>void}){
 const config={...playerConfig(project,'story'),textScale:o.textScale,...(o.safe?{safe:o.safe}:{})},svg=host.querySelector('svg')!,serializer=new XMLSerializer();
 const player=mountStory(host,config,undefined,o.onCue);
 if(!player){host.remove();throw new Error('This diagram cannot be played. Add components first.');}
 player.setMode('story');
 const duration=player.renderAt(0).duration;
 if(o.guard&&Math.abs(storySchedule(config).total-duration)>1e-6){player.dispose();host.remove();throw new Error('The captions and the video disagree on the story\'s length. Nothing was exported.');}
 const source:ExportSource={duration,cues:speed=>captionCues(project,{speed}),renderAt:(t,dt)=>{player.renderAt(t,dt);},snapshot:()=>serializer.serializeToString(svg),
  captionLines(){
   // D12's "visible": the caption group of a step holds at least one typed character at non-zero opacity. The eyebrow
   // ("NN / MM") is a separate text and is not counted.
   const cap=svg.querySelector<SVGGElement>('.journey-caption'),body=cap?.querySelector<SVGTextElement>('text[fill]:not([letter-spacing])')??null,box=svg.getBoundingClientRect();
   const lines=body?[...body.querySelectorAll('tspan')].filter(t=>t.textContent):[];
   const shown=!!cap&&cap.getAttribute('opacity')!=='0'&&Number(body?.getAttribute('opacity')??1)>0&&lines.length>0;
   const ctm=body?.getScreenCTM(),fontPx=ctm?13*Math.hypot(ctm.a,ctm.b):0;
   if(!shown)return {step:null,text:[],fontPx};
   // A narrated story stamps its caption with the step; an un-narrated one numbers it in the eyebrow ("03 / 07").
   const at=cap!.getAttribute('data-caption-step'),eyebrow=parseInt(cap!.querySelector('text[letter-spacing]')?.textContent||'',10);
   const step=at!==null?Number(at):Number.isFinite(eyebrow)?eyebrow-1:null;
   return {step,fontPx,text:lines.map(t=>{const r=t.getBoundingClientRect();return {x:r.left-box.left,y:r.top-box.top,w:r.width,h:r.height};})};
  }};
 return {source,player,config};
}

/** Renders frame i of a project deterministically: the player clock is set to i/fps, never read from wall time. */
async function frameRenderer(input:Project,o:VideoExportOptions,L:VideoLayout,fps:number){
 const dark=o.dark??input.dark,p:Project={...input,dark,componentPalette:theme(input.componentPalette,dark),nodePalettes:Object.fromEntries(Object.entries(input.nodePalettes).map(([k,v])=>[k,theme(v,dark)]))};
 const a=p.architecture,words=surfaceCopy(a.subject),colors=diagramPalette(dark,p.componentPalette),D=L.diagram,link=(o.link||location.origin).replace(/\/$/,''),host=document.createElement('div');
 // Offscreen but laid out: the player frames its camera from the host's box and reads edge geometry from the live SVG.
 host.style.cssText=`position:fixed;left:-${D.w+4000}px;top:0;width:${D.w}px;height:${D.h}px;overflow:hidden;visibility:hidden;pointer-events:none;contain:strict`;
 host.setAttribute('aria-hidden','true');host.innerHTML=renderSvg(a,{dark,componentPalette:p.componentPalette,nodePalettes:p.nodePalettes,positions:p.positions,flowId:p.flowId,speed:1,animated:false,interactive:true});
 document.body.appendChild(host);
 const svg=host.querySelector('svg')!;svg.setAttribute('width',String(D.w));svg.setAttribute('height',String(D.h));svg.style.maxWidth='none';svg.style.width=D.w+'px';svg.style.height=D.h+'px';
 svg.querySelector('style')?.append(SNAPSHOT_CSS);
 // Lay text out at its own font size and let the camera scale the glyphs. Otherwise Blink lays SVG text out at the
 // on-screen size (font-size × the camera's zoom: a new fractional px value nearly every frame), and Chromium draws
 // text at such a size the way it drew a nearby size earlier (in this export, a previous one or the live player's
 // layout here) for as long as that state is alive. A frame's labels (and the caption widths the player measures
 // here) then depended on what the page had drawn before: the first export differed from later ones.
 svg.setAttribute('text-rendering','geometricPrecision');
 // Captions and connection names are drawn by the player inside the diagram, sized for the frame.
 // Sound cues arrive in player seconds; they are placed on the video clock once the timeline is known.
 let storyStart=0,speedK=1;const cues:CueEvent[]=[];
 // A narrated layout's safe box reaches the player as a fraction of the diagram rect, so captions stay inside it (D11).
 const S=L.safe,unit=(v:number)=>Math.max(0,Math.min(1,v)),safe=S?{x0:unit((S.x-D.x)/D.w),y0:unit((S.y-D.y)/D.h),x1:unit((S.x+S.w-D.x)/D.w),y1:unit((S.y+S.h-D.y)/D.h)}:undefined;
 const {source,player}=storySource(p,host,{textScale:L.textScale,safe,guard:!!o.captions,onCue:(cue,at,n)=>cues.push({cue,at:storyStart+at/speedK,n})});
 const storyClock=source.duration,speed=p.speed||1,storySeconds=storyClock/speed,line=timeline(storySeconds),frames=frameCount(line.total,fps);
 storyStart=line.segments.find(s=>s.kind==='story')?.start||0;speedK=speed;
 const [brandDark,brandTheme]=await Promise.all(['dark',dark?'dark':'light'].map(t=>image(`/brand/archie-anie-${t}-static.svg`).catch(()=>null)));
 if(document.fonts?.ready)await document.fonts.ready;
 const flow=a.flows.find(f=>f.id===p.flowId)||a.flows[0],serializer=new XMLSerializer(),tall=L.height>L.width;
 let snap='';const stats={snapshots:0};
 const layer=document.createElement('canvas');layer.width=D.w;layer.height=D.h;const layerCtx=layer.getContext('2d')!;
 // The dot grid is a bitmap pattern on the canvas, not in the snapshot: hundreds of anti-aliased SVG circles doubled raster time.
 const surface=svg.querySelector('rect[fill="url(#dots)"]'),extent=surface?['x','y','width','height'].map(k=>+surface.getAttribute(k)!):null;
 surface?.previousElementSibling?.remove();surface?.remove();
 const tile=document.createElement('canvas');tile.width=tile.height=48;const tc=tile.getContext('2d')!;tc.fillStyle=colors.dots;tc.beginPath();tc.arc(2,2,1.6,0,Math.PI*2);tc.fill();
 function dots(ctx:CanvasRenderingContext2D,[vx,vy,vw,vh]:number[]){
  const k=Math.min(D.w/vw,D.h/vh),ox=D.x+(D.w-vw*k)/2-vx*k,oy=D.y+(D.h-vh*k)/2-vy*k;
  ctx.save();ctx.beginPath();ctx.rect(D.x,D.y,D.w,D.h);ctx.clip();
  if(extent){const pattern=ctx.createPattern(tile,'repeat')!;pattern.setTransform(new DOMMatrix([k/2,0,0,k/2,ox,oy]));ctx.fillStyle=pattern;ctx.fillRect(ox+extent[0]*k,oy+extent[1]*k,extent[2]*k,extent[3]*k);}
  ctx.restore();
 }
 function brand(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,ink:string,logo:HTMLImageElement|null,align:'left'|'right'|'center'){
  ctx.font=`600 ${size}px ${FONT}`;const text='Archie & Anie',tw=ctx.measureText(text).width,lh=size*1.7,lw=logo?lh*logo.width/Math.max(1,logo.height):0,gap=logo?size*.45:0,w=lw+gap+tw;
  const x0=align==='left'?x:align==='right'?x-w:x-w/2;if(logo)ctx.drawImage(logo,x0,y-lh/2,lw,lh);
  ctx.fillStyle=ink;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(text,x0+lw+gap,y+size*.04);
 }
 // One segment per story step, lit as the step begins: discrete (unlike a sweeping bar), so held frames stay identical and are reused.
 const steps=(()=>{const f=a.flows.find(x=>x.id===p.flowId);return f?.edgeIds.length?f.edgeIds.length+1:a.nodes.length===1?1:0;})();
 function chrome(ctx:CanvasRenderingContext2D,lit:number){
  const H=L.header,t=L.type;
  ctx.fillStyle=colors.background;ctx.fillRect(0,0,L.width,L.height);
  // Header: title (+ flow) with the brand; on portrait presets the brand moves to the footer so the title can use the full width.
  const titleFont=`700 ${t.title}px ${FONT}`,titleW=L.footer?H.w:H.w-t.brand*9.5,title=fit(ctx,a.title,titleFont,titleW,L.titleLines,!!L.safe),sub=flow?.label||'';
  const block=title.length*t.title*1.18+(sub?t.sub*1.5:0),y0=H.y+(H.h-block)/2+t.title*.9;
  ctx.textAlign=tall?'center':'left';ctx.textBaseline='alphabetic';ctx.fillStyle=colors.ink;ctx.font=titleFont;
  const tx=tall?H.x+H.w/2:H.x;title.forEach((l,i)=>ctx.fillText(l,tx,y0+i*t.title*1.18));
  if(sub){ctx.font=`500 ${t.sub}px ${FONT}`;ctx.fillStyle=colors.muted;ctx.fillText(fit(ctx,sub,ctx.font,titleW,1,!!L.safe)[0]||'',tx,y0+(title.length-1)*t.title*1.18+t.sub*1.55);}
  if(!L.footer&&o.badge!==false)brand(ctx,H.x+H.w,H.y+H.h/2,t.brand,colors.ink,brandTheme,'right');
  if(L.footer&&o.badge!==false){const F=L.footer;brand(ctx,F.x+F.w/2,F.y+F.h*.38,t.brand,colors.ink,brandTheme,'center');ctx.font=`500 ${Math.round(t.brand*.8)}px ${FONT}`;ctx.fillStyle=colors.muted;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(link.replace(/^https?:\/\//,''),F.x+F.w/2,F.y+F.h*.8);}
  const P=L.progress,n=Math.max(1,steps),gap=Math.max(2,Math.round(4*L.scale)),w=(P.w-gap*(n-1))/n;
  for(let i=0;i<n;i++){ctx.fillStyle=i<lit?colors.accent:colors.accent+'26';ctx.fillRect(P.x+i*(w+gap),P.y,w,P.h);}
 }
 // Cards are static: paint each once and blend the cached bitmap (full-frame gradients cost ~10 ms a frame in software raster).
 const cards:Partial<Record<'title'|'end',HTMLCanvasElement>>={};
 function cardFrame(target:CanvasRenderingContext2D,kind:'title'|'end',alpha:number){
  if(!cards[kind]){const c=document.createElement('canvas');c.width=L.width;c.height=L.height;paintCard(c.getContext('2d')!,kind);cards[kind]=c;}
  target.save();target.globalAlpha=alpha;target.drawImage(cards[kind]!,0,0);target.restore();
 }
 function paintCard(ctx:CanvasRenderingContext2D,kind:'title'|'end'){
  // A narrated export keeps the cards' words inside the text-safe box B as well (D11): centred in it, the title card's no wider.
  const W=L.width,H=L.height,s=L.scale,T=L.type,m=Math.round((tall?80:96)*s),B=L.safe,max=B?B.w:W-2*m,cx=B?B.x+B.w/2:W/2;
  const g=ctx.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,BRAND.deep);g.addColorStop(1,BRAND.mid);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(W*.78,H*.18,0,W*.78,H*.18,Math.max(W,H)*.6);glow.addColorStop(0,'#8060c955');glow.addColorStop(1,'#8060c900');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  if(kind==='title'||o.badge===false){
   // Narrated, the hero shrinks until its longest word fits, no smaller than the header title; past that, strict wrap cuts it.
   let hp=T.hero;if(B){const wide=(px:number)=>{ctx.font=`700 ${px}px ${FONT}`;return Math.max(0,...a.title.trim().split(/\s+/).map(w=>ctx.measureText(w).width));};while(hp>T.title&&wide(hp)>max)hp--;}
   const hero=fit(ctx,a.title,`700 ${hp}px ${FONT}`,max,tall?4:3,!!B),summary=fit(ctx,a.summary||flow?.label||'',`400 ${Math.round(T.hero*.36)}px ${FONT}`,Math.min(max,1300*s),tall?4:2,!!B);
   const label=Math.round(T.hero*.24),block=label*2.2+hero.length*hp*1.1+(summary.length?T.hero*.36*(1+summary.length*1.45):0);let y=(B?2*B.y+B.h-block:H-block)/2+label;
   ctx.font=`600 ${label}px ${FONT}`;ctx.fillStyle=BRAND.accent;ctx.letterSpacing=`${Math.round(label*.18)}px`;ctx.fillText(words.videoKicker,cx,y);ctx.letterSpacing='0px';y+=label*1.2+hp;
   ctx.font=`700 ${hp}px ${FONT}`;ctx.fillStyle=BRAND.ink;hero.forEach(l=>{ctx.fillText(l,cx,y);y+=hp*1.1;});
   ctx.font=`400 ${Math.round(T.hero*.36)}px ${FONT}`;ctx.fillStyle=BRAND.muted;y+=T.hero*.2;summary.forEach(l=>{ctx.fillText(l,cx,y);y+=T.hero*.36*1.45;});
   if(o.badge!==false)brand(ctx,cx,B?B.y+B.h-m*.9:H-m*.9-L.progress.h,Math.round(T.brand*1.1),BRAND.ink,brandDark,'center');
  }else{
   const logo=brandDark,ls=Math.round(Math.min(W,H)*.2),hero=Math.round(T.hero*.9);let y=H/2-(ls+hero*2.6)/2;
   if(logo){ctx.drawImage(logo,cx-ls*logo.width/logo.height/2,y,ls*logo.width/logo.height,ls);}y+=ls+hero*1.1;
   ctx.font=`700 ${hero}px ${FONT}`;ctx.fillStyle=BRAND.ink;ctx.fillText('Archie & Anie',cx,y);y+=hero*.95;
   ctx.font=`500 ${Math.round(hero*.42)}px ${FONT}`;ctx.fillStyle=BRAND.accent;ctx.fillText(link.replace(/^https?:\/\//,''),cx,y);y+=hero*.8;
   ctx.font=`400 ${Math.round(hero*.32)}px ${FONT}`;ctx.fillStyle=BRAND.muted;ctx.fillText(words.videoEndLine,cx,y);
  }
 }
 let painted='';
 /** `dt` eases the camera exactly as live playback would; frames must therefore be drawn in order from i=0.
  *  Returns false when the frame is identical to the previous one (nothing repainted), so encoders can reuse it. */
 async function draw(ctx:CanvasRenderingContext2D,i:number,dt:number){
  const f=frameAt(i,fps,line),alpha=Math.round(cardAlpha(f)*1000)/1000,state=player!.renderAt(f.storyTime*speed,dt);
  const lit=f.kind==='title'?0:state.complete||f.kind!=='story'?steps:state.step+1;
  if(alpha>=1){const sig=`card:${f.kind}`;if(sig===painted)return false;painted=sig;cardFrame(ctx,f.kind==='title'?'title':'end',1);return true;}
   // Rasterising the SVG is the dominant cost (~15 ms parse + raster); dwell frames repeat the last snapshot. ViewBox rounding
   // to 0.5 unit (~1 px at story zoom) lets the camera's exponential ease settle into identical snapshots instead of creeping forever.
   const view=svg.getAttribute('viewBox')!.split(/\s+/).map(n=>Math.round(+n*2)/2);svg.setAttribute('viewBox',view.join(' '));
   const xml=serializer.serializeToString(svg);
   if(xml!==snap){const img=await svgImage(xml);layerCtx.clearRect(0,0,D.w,D.h);layerCtx.drawImage(img,0,0,D.w,D.h);snap=xml;stats.snapshots++;}
   const sig=`${stats.snapshots}|${lit}|${alpha}`;
   if(sig===painted)return false;painted=sig;
   chrome(ctx,lit);dots(ctx,view);ctx.drawImage(layer,D.x,D.y);
   if(alpha>0)cardFrame(ctx,f.kind==='title'?'title':'end',alpha);
   return true;
 }
 /** The frame's typed caption lines, in frame pixels. */
 const captions=()=>{const c=source.captionLines();return {...c,text:c.text.map(r=>({x:r.x+D.x,y:r.y+D.y,w:r.w,h:r.h}))};};
 return {frames,line,draw,stats,cues,source,captions,reset(){painted='';cues.length=0;},dispose(){player.dispose();host.remove();}};
}

const audioConfigs=(sampleRate:number)=>[{codec:'aac' as const,config:{sampleRate,numberOfChannels:2,bitrate:128000,codec:'mp4a.40.2'}},{codec:'opus' as const,config:{sampleRate,numberOfChannels:2,bitrate:128000,codec:'opus'}}];
async function audioCodec(sampleRate:number,opus:boolean){
 if(typeof AudioEncoder==='undefined')return null;
 for(const c of audioConfigs(sampleRate))if(c.codec==='aac'||opus){try{if((await AudioEncoder.isConfigSupported(c.config)).supported)return c;}catch{}}
 return null;
}
/** AAC where the browser has it (plays everywhere). Opus only beside VP9/AV1 video: inside an H.264 MP4 it would
 *  break the file on iPhone, QuickTime and X, the very places H.264 is for. null: the video goes out silent. */
async function encodeAudio(buffer:AudioBuffer,opus:boolean){
 const pick=await audioCodec(buffer.sampleRate,opus);
 if(!pick)return null;
 const chunks:{chunk:EncodedAudioChunk;meta?:EncodedAudioChunkMetadata}[]=[];let failure:unknown=null;
 const encoder=new AudioEncoder({output:(chunk,meta)=>chunks.push({chunk,meta}),error:e=>{failure=e;}});encoder.configure(pick.config);
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1),step=4800;
 for(let i=0;i<buffer.length;i+=step){const n=Math.min(step,buffer.length-i),data=new Float32Array(n*2);data.set(left.subarray(i,i+n),0);data.set(right.subarray(i,i+n),n);
  const frame=new AudioData({format:'f32-planar',sampleRate:buffer.sampleRate,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i/buffer.sampleRate*1e6),data});encoder.encode(frame);frame.close();}
 await encoder.flush();encoder.close();if(failure)throw failure;
 return {codec:pick.codec,sampleRate:buffer.sampleRate,chunks};
}

type Codec={codec:string;mux:'avc'|'vp9'|'av1';config:VideoEncoderConfig};
async function pickCodec(width:number,height:number,bitrate:number,fps:number):Promise<Codec|null>{
 // H.264 High: level 4.0 covers 1080p (8192 macroblocks); bigger frames need 5.1. VP9/AV1 cover Chromium builds without proprietary codecs.
 const level=Math.ceil(width/16)*Math.ceil(height/16)>8192?'33':'28';
 // Chromium's software VP9/AV1 encoders spend the whole frame interval (1/framerate) on each frame, which pins offline
 // encoding to real time. Declaring 120 fps (and the bitrate scaled with it, so bits per frame are unchanged) lets them run ahead.
 // H.264 keeps the true rate: hardware encoders enforce level limits on it.
 const soft=Math.max(fps,120),list:[string,Codec['mux']][]=[[`avc1.6400${level}`,'avc'],[`avc1.4d00${level}`,'avc'],[`avc1.4200${level}`,'avc'],['vp09.00.41.08','vp9'],['av01.0.09M.08','av1']];
 for(const [codec,mux] of list){
  const config:VideoEncoderConfig=mux==='avc'?{codec,width,height,bitrate,framerate:fps,latencyMode:'quality',avc:{format:'avc'}}:{codec,width,height,bitrate:Math.round(bitrate*soft/fps),framerate:soft,latencyMode:'quality'};
  try{if((await VideoEncoder.isConfigSupported(config)).supported)return {codec,mux,config};}catch{/* malformed for this build: try the next */}
 }
 return null;
}

/** What an MP4 from this browser will hold, so the dialog can say so before anything is made: H.264 + AAC plays
 *  everywhere; VP9 or AV1 (Firefox, Chromium without proprietary codecs) plays in browsers but not on iPhone,
 *  in QuickTime or Keynote, and X refuses it. video null: no WebCodecs encoder (real-time WebM instead). */
export async function mp4Support(preset:VideoPreset='16:9'){
 const L=videoLayout(preset,videoDefaults.mp4.short),codec=typeof VideoEncoder==='undefined'?null:await pickCodec(L.width,L.height,6e6,videoDefaults.mp4.fps);
 const audio=codec?await audioCodec(48000,codec.mux!=='avc'):null;
 return {video:codec?.mux??null,audio:audio?.codec??null};
}
/** FNV-1a (32 bit) over a frame's RGBA bytes. */
function fnv1a(px:Uint8ClampedArray){let h=0x811c9dc5;for(let i=0;i<px.length;i++){h^=px[i];h=Math.imul(h,0x01000193);}return h>>>0;}
export async function exportVideo(project:Project,o:VideoExportOptions):Promise<VideoExportResult>{
 const narrated=!!o.captions||narratedProject(project);
 const started=performance.now(),d=videoDefaults[o.format],signal=o.signal;let fps=Math.max(1,Math.min(60,Math.round(o.fps||d.fps))),L=videoLayout(o.preset,o.height||d.short,{safe:narrated});
 if(signal?.aborted)throw aborted();
 if(o.captions){
  // Captions are refused before any frame is drawn: GIFs carry no sidecar, the story needs its pop-ups and a speed the
  // captions can keep, and the real-time WebM fallback cannot place a frame within 1/fps of its cue.
  const problem=o.format!=='mp4'?'Captions files come with MP4 video only.':captionProblem(project);if(problem)throw new Error(problem);
  if(o.realtime||typeof VideoEncoder==='undefined'||!(await pickCodec(L.width,L.height,Math.round(Math.min(12e6,Math.max(1.5e6,L.width*L.height*fps*.1))),fps)))throw new Error(FRAME_BY_FRAME);
 }
 let r=await frameRenderer(project,o,L,fps);
 // A GIF without an explicit size is sized from the video's real length so it stays under ~8 MB (see gifPlan).
 const gif=o.format==='gif'&&!o.height&&!o.fps?gifPlan(o.preset,r.line.total):null;
 if(gif&&(gif.short!==d.short||gif.fps!==fps)){r.dispose();fps=gif.fps;L=videoLayout(o.preset,gif.short,{safe:narrated});r=await frameRenderer(project,o,L,fps);}
 const setupMs=Math.round(performance.now()-started);
 const canvas=document.createElement('canvas');canvas.width=L.width;canvas.height=L.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:o.format==='gif',alpha:false})!;
 const progress=(n:number)=>o.onProgress?.(Math.max(0,Math.min(1,n)));
 const probe=(i:number)=>{if(o.frameProbe)o.frameProbe(i,fnv1a(ctx.getImageData(0,0,L.width,L.height).data));if(o.captionProbe)o.captionProbe(i,r.captions());};
 // The sidecars are captionCues of the project: storySchedule's steps, whose length the guard checked against the player.
 const subs=o.captions?(()=>{const cues=r.source.cues(project.speed||1);return {srt:toSrt(cues),vtt:toVtt(cues),cues};})():null;
 const done=(blob:Blob,mime:string,codec:string,realtime:boolean,ext:string):VideoExportResult=>({blob,mime,filename:videoName(project.architecture.title,o.preset,o.format,ext),frames:r.frames,ms:Math.round(performance.now()-started),duration:r.frames/fps,width:L.width,height:L.height,fps,codec,realtime,stats:{snapshots:r.stats.snapshots},...(subs?{captions:subs}:{})});
 try{
  if(o.format==='gif'){
   const {GIFEncoder,quantize,applyPalette}=await import('gifenc');
   // One global palette from sampled frames (title, story, complete, end): per-frame palettes would flicker and cost ~70 ms each.
   const picks=[.35,.55,.75,.92,.98].map(k=>Math.min(r.frames-1,Math.round(r.frames*k))).concat(Math.round(fps));
   const sample:number[]=[];for(const i of picks){await r.draw(ctx,i,0);const px=ctx.getImageData(0,0,L.width,L.height).data;for(let j=0;j<px.length;j+=16)sample.push(px[j],px[j+1],px[j+2],255);}
   const palette=quantize(new Uint8Array(sample),256),gif=GIFEncoder();r.reset();
   let pending:{index:Uint8Array;start:number}|null=null;
   const flush=(end:number)=>{if(!pending)return;gif.writeFrame(pending.index,L.width,L.height,{palette:pending.start===0?palette:undefined,delay:gifDelay(pending.start,fps,end-pending.start)});};
   for(let i=0;i<r.frames;i++){
    if(signal?.aborted)throw aborted();
    const changed=await r.draw(ctx,i,i?1/fps:0);await o.onFrame?.(i,ctx,r.frames);probe(i);
    // Held frames (cards, dwell) merge into one longer GIF frame: same pixels, fewer bytes.
    if(pending&&!changed)continue;
    const index=applyPalette(ctx.getImageData(0,0,L.width,L.height).data,palette);
    if(pending&&pending.index.length===index.length&&pending.index.every((v,j)=>v===index[j]))continue;
    flush(i);pending={index,start:i};progress((i+1)/r.frames);await yieldToLoop();
   }
   flush(r.frames);gif.finish();progress(1);
   return done(new Blob([gif.bytes()],{type:'image/gif'}),'image/gif','gif',false,'gif');
  }
  const bitrate=Math.round(Math.min(12e6,Math.max(1.5e6,L.width*L.height*fps*.1)));
  const codec=!o.realtime&&typeof VideoEncoder!=='undefined'?await pickCodec(L.width,L.height,bitrate,fps):null;
  // Asked a second time, the encoder could still say no: captions never leave with a real-time WebM.
  if(!codec&&o.captions)throw new Error(FRAME_BY_FRAME);
  if(!codec){
   // No WebCodecs (or no encodable codec): the real-time MediaRecorder path, which takes as long as the video.
   const {recordCanvas}=await import('../story/export');let last=-1;
   const blob=await recordCanvas(canvas,r.frames/fps*1000,async ms=>{const i=Math.min(r.frames-1,Math.floor(ms/1000*fps));if(i===last)return;await r.draw(ctx,i,last<0?0:(i-last)/fps);last=i;},n=>progress(n/100),signal||new AbortController().signal,fps,bitrate);
   return done(blob,'video/webm','webm (MediaRecorder)',true,'webm');
  }
  const {Muxer,ArrayBufferTarget}=await import('mp4-muxer');
  // Video chunks wait here: the muxer needs the audio track's format up front, and the soundtrack is only known once every frame has played.
  const videoChunks:{chunk:EncodedVideoChunk;meta?:EncodedVideoChunkMetadata}[]=[];
  let failure:unknown=null;
  const encoder=new VideoEncoder({output:(chunk,meta)=>videoChunks.push({chunk,meta}),error:e=>{failure=e;}});
  encoder.configure(codec.config);let renderMs=0,waitMs=0,held:VideoFrame|null=null,yielded=performance.now();
  try{
   for(let i=0;i<r.frames;i++){
    if(signal?.aborted)throw aborted();if(failure)throw failure;
    let t=performance.now();const changed=await r.draw(ctx,i,i?1/fps:0);await o.onFrame?.(i,ctx,r.frames);probe(i);
    const timing={timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)};
    // Unchanged frames re-wrap the previous VideoFrame: no canvas readback, which costs more than drawing in software raster.
    if(changed||!held){held?.close();held=new VideoFrame(canvas,timing);}
    const frame=new VideoFrame(held,timing);encoder.encode(frame,{keyFrame:i%(fps*2)===0});frame.close();renderMs+=performance.now()-t;t=performance.now();
    // Backpressure: let the encoder drain so frames are not all held in memory at once.
    while(encoder.encodeQueueSize>3&&!failure)await new Promise(res=>{encoder.addEventListener('dequeue',res,{once:true});setTimeout(res,20);});
    waitMs+=performance.now()-t;progress((i+1)/r.frames*.98);if(performance.now()-yielded>40){await yieldToLoop();yielded=performance.now();}
   }
   const t=performance.now();await encoder.flush();waitMs+=performance.now()-t;if(failure)throw failure;
  }finally{held?.close();if(encoder.state!=='closed')encoder.close();}
  // The soundtrack: the reveal opening just as the title card hands over to the diagram, then every cue the story
  // fired, rendered offline on the video clock. A browser that cannot encode audio still gets its video.
  const title=r.line.segments[0]?.kind==='title'?r.line.segments[0]:null;
  const audio=o.sound===false?null:await soundtrack([...(title?[{cue:'reveal' as const,at:title.end-REVEAL_OPEN,n:0}]:[]),...r.cues],r.frames/fps).then(b=>b&&encodeAudio(b,codec.mux!=='avc')).catch(()=>null);
  const muxer=new Muxer({target:new ArrayBufferTarget(),video:{codec:codec.mux,width:L.width,height:L.height,frameRate:fps},...(audio?{audio:{codec:audio.codec,numberOfChannels:2,sampleRate:audio.sampleRate}}:{}),fastStart:'in-memory',firstTimestampBehavior:'offset'});
  videoChunks.forEach(c=>muxer.addVideoChunk(c.chunk,c.meta));audio?.chunks.forEach(c=>muxer.addAudioChunk(c.chunk,c.meta));
  muxer.finalize();progress(1);
  return {...done(new Blob([muxer.target.buffer],{type:'video/mp4'}),'video/mp4',codec.codec,false,'mp4'),audio:audio?.codec,stats:{snapshots:r.stats.snapshots,setupMs,renderMs:Math.round(renderMs),encodeWaitMs:Math.round(waitMs)}};
 }finally{r.dispose();}
}
