/** Client-only MP4/GIF export. Load it with `import()` from the UI: the muxer and encoders must stay out of the Worker bundle. */
import type {Project} from './project';
import type {ComponentPalette} from '../architecture/render';
import {renderSvg} from '../architecture/render';
import {diagramPalette} from '../architecture/palette';
import {mountStory,playerConfig} from './story-player';
import {videoLayout,timeline,frameCount,frameAt,cardAlpha,gifDelay,wrapText,videoName,videoDefaults,type VideoFormat,type VideoPreset,type VideoLayout,type Rect} from './video-layout';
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
 /** Skip WebCodecs and record in real time (what browsers without VideoEncoder get). */
 realtime?:boolean;
};
export type VideoExportResult={blob:Blob;mime:string;filename:string;frames:number;ms:number;duration:number;width:number;height:number;fps:number;codec:string;realtime:boolean;
 /** Diagnostics: distinct diagram rasters, main-thread render time and time spent waiting on the encoder (MP4 only). */
 stats:{snapshots:number;setupMs?:number;renderMs?:number;encodeWaitMs?:number}};

const FONT="'IBM Plex Sans',Inter,Arial,sans-serif",BRAND={deep:'#15111f',mid:'#2a2050',accent:'#b49aef',ink:'#f3f0fb',muted:'#b9b2cf'};
// Paint the "current step" emphasis inside the snapshot: the live player gets it from page CSS, which an SVG image cannot see.
const SNAPSHOT_CSS='.journey-current>.node-hit{stroke:var(--node-accent,#9278dc);stroke-width:2;fill:color-mix(in srgb,var(--node-accent,#9278dc) 7%,transparent)}.journey-current{filter:drop-shadow(0 0 8px color-mix(in srgb,var(--node-accent,#9278dc) 28%,transparent))}';
const aborted=()=>new DOMException('Video export cancelled.','AbortError');
// MessageChannel yields without the 4 ms clamp nested timers get; the UI still paints between frames.
const yieldToLoop=()=>new Promise<void>(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r();};c.port2.postMessage(0);});
async function image(src:string){const img=new Image();img.decoding='sync';img.src=src;await img.decode();return img;}
async function svgImage(svg:string){const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{return await image(url);}finally{URL.revokeObjectURL(url);}}
const theme=(p:ComponentPalette,dark:boolean)=>p.replace(/light$|dark$/,dark?'dark':'light') as ComponentPalette;

function roundRect(ctx:CanvasRenderingContext2D,r:Rect,radius:number){ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,radius);}
function fit(ctx:CanvasRenderingContext2D,text:string,font:string,max:number,lines:number){ctx.font=font;return wrapText(text,max,s=>ctx.measureText(s).width,lines);}

/** Renders frame i of a project deterministically: the player clock is set to i/fps, never read from wall time. */
async function frameRenderer(input:Project,o:VideoExportOptions,L:VideoLayout,fps:number){
 const dark=o.dark??input.dark,p:Project={...input,dark,componentPalette:theme(input.componentPalette,dark),nodePalettes:Object.fromEntries(Object.entries(input.nodePalettes).map(([k,v])=>[k,theme(v,dark)]))};
 const a=p.architecture,colors=diagramPalette(dark,p.componentPalette),D=L.diagram,link=(o.link||location.origin).replace(/\/$/,''),host=document.createElement('div'),dock=document.createElement('div');
 // Offscreen but laid out: the player frames its camera from the host's box and reads edge geometry from the live SVG.
 host.style.cssText=`position:fixed;left:-${D.w+4000}px;top:0;width:${D.w}px;height:${D.h}px;overflow:hidden;visibility:hidden;pointer-events:none;contain:strict`;
 host.setAttribute('aria-hidden','true');host.innerHTML=renderSvg(a,{dark,componentPalette:p.componentPalette,nodePalettes:p.nodePalettes,positions:p.positions,flowId:p.flowId,speed:1,animated:false,interactive:true});
 dock.style.cssText='position:fixed;left:-9999px;top:0;width:900px;visibility:hidden';
 document.body.appendChild(host);document.body.appendChild(dock);
 const svg=host.querySelector('svg')!;svg.setAttribute('width',String(D.w));svg.setAttribute('height',String(D.h));svg.style.maxWidth='none';svg.style.width=D.w+'px';svg.style.height=D.h+'px';
 svg.querySelector('style')?.append(SNAPSHOT_CSS);
 const player=mountStory(host,playerConfig(p,'story'),undefined,dock);
 if(!player){host.remove();dock.remove();throw new Error('This diagram cannot be played. Add components first.');}
 player.setMode('story');
 const storyClock=player.renderAt(0).duration,speed=p.speed||1,storySeconds=storyClock/speed,line=timeline(storySeconds),frames=frameCount(line.total,fps);
 const [brandDark,brandTheme]=await Promise.all(['dark',dark?'dark':'light'].map(t=>image(`/brand/archie-anie-${t}-static.svg`).catch(()=>null)));
 if(document.fonts?.ready)await document.fonts.ready;
 const flow=a.flows.find(f=>f.id===p.flowId)||a.flows[0],serializer=new XMLSerializer(),tall=L.height>L.width;
 let card={key:'',since:0},snap='';const stats={snapshots:0};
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
  const titleFont=`700 ${t.title}px ${FONT}`,titleW=L.footer?H.w:H.w-t.brand*9.5,title=fit(ctx,a.title,titleFont,titleW,L.titleLines),sub=flow?.label||'';
  const block=title.length*t.title*1.18+(sub?t.sub*1.5:0),y0=H.y+(H.h-block)/2+t.title*.9;
  ctx.textAlign=tall?'center':'left';ctx.textBaseline='alphabetic';ctx.fillStyle=colors.ink;ctx.font=titleFont;
  const tx=tall?L.width/2:H.x;title.forEach((l,i)=>ctx.fillText(l,tx,y0+i*t.title*1.18));
  if(sub){ctx.font=`500 ${t.sub}px ${FONT}`;ctx.fillStyle=colors.muted;ctx.fillText(fit(ctx,sub,ctx.font,titleW,1)[0]||'',tx,y0+(title.length-1)*t.title*1.18+t.sub*1.55);}
  if(!L.footer&&o.badge!==false)brand(ctx,H.x+H.w,H.y+H.h/2,t.brand,colors.ink,brandTheme,'right');
  if(L.footer&&o.badge!==false){const F=L.footer;brand(ctx,L.width/2,F.y+F.h*.38,t.brand,colors.ink,brandTheme,'center');ctx.font=`500 ${Math.round(t.brand*.8)}px ${FONT}`;ctx.fillStyle=colors.muted;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(link.replace(/^https?:\/\//,''),L.width/2,F.y+F.h*.8);}
  const P=L.progress,n=Math.max(1,steps),gap=Math.max(2,Math.round(4*L.scale)),w=(P.w-gap*(n-1))/n;
  for(let i=0;i<n;i++){ctx.fillStyle=i<lit?colors.accent:colors.accent+'26';ctx.fillRect(P.x+i*(w+gap),P.y,w,P.h);}
 }
 type Caption={sig:string;idle?:string;label?:string;body?:string;meta?:string;badge?:string;accent?:string;ease?:number};
 /** Reads the player's detail dock (the same copy the live player shows) and advances the card's fade clock once per frame. */
 function captionState(t:number):Caption{
  const popup=dock.querySelector<HTMLElement>('.journey-popup'),idle=dock.querySelector<HTMLElement>('.journey-detail-idle');
  if(!p.presentation.popups)return {sig:'off'};
  if(!popup||popup.hidden){card.key='';const text=idle&&!idle.hidden?(idle.textContent||'').replace(/ Explore any component\.$/,''):'';return {sig:'idle:'+text,idle:text};}
  const label=popup.querySelector('strong')?.textContent||'',body=popup.querySelector('p')?.textContent||'',meta=popup.querySelector('small')?.textContent||'',badge=popup.querySelector('.journey-detail-badge')?.textContent||'',accent=dock.style.getPropertyValue('--detail-accent')||colors.accent,key=label+meta;
  if(key!==card.key)card={key,since:t};
  const k=Math.min(1,(t-card.since)/.22),ease=Math.round((1-(1-k)**3)*1000)/1000;
  return {sig:`${key}:${badge}:${ease}`,label,body,meta,badge,accent,ease};
 }
 function caption(ctx:CanvasRenderingContext2D,c:Caption){
  const C=L.caption,s=L.scale,T=L.type;
  if(c.idle!==undefined){if(c.idle){ctx.font=`500 ${T.body}px ${FONT}`;ctx.fillStyle=colors.muted;ctx.globalAlpha=.8;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.idle,C.x+C.w/2,C.y+C.h/2);ctx.globalAlpha=1;}return;}
  if(c.ease===undefined)return;
  const {label='',body='',meta='',badge='',accent=colors.accent,ease}=c,pad=Math.round(24*s),bs=Math.round(T.card*1.9),w=Math.min(C.w,Math.round(1500*s)),inner=w-pad*3-bs;
  const lines=fit(ctx,body,`400 ${T.body}px ${FONT}`,inner,L.bodyLines),h=Math.min(C.h-pad,pad*2+T.card*1.35+lines.length*T.body*1.42);
  const r={x:C.x+(C.w-w)/2,y:C.y+(C.h-h)/2+(1-ease)*8*s,w,h};
  // Stacked translucent plates instead of shadowBlur: a Gaussian blur per frame is the costliest op in software raster.
  ctx.save();ctx.globalAlpha=ease;ctx.fillStyle='#151b340b';for(const k of [3,7,12]){roundRect(ctx,{x:r.x-k*s*.5,y:r.y+k*s*.6,w:r.w+k*s,h:r.h+k*s*.5},(20+k)*s);ctx.fill();}
  roundRect(ctx,r,20*s);ctx.fillStyle=colors.surface;ctx.fill();
  ctx.lineWidth=Math.max(1,1.5*s);ctx.strokeStyle=accent+'55';ctx.stroke();
  roundRect(ctx,{x:r.x+pad,y:r.y+pad,w:bs,h:bs},bs*.32);ctx.fillStyle=accent+'22';ctx.fill();
  ctx.fillStyle=accent;ctx.font=`600 ${Math.round(T.card*.85)}px 'IBM Plex Mono',Consolas,monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(badge,r.x+pad+bs/2,r.y+pad+bs/2);
  const x=r.x+pad*2+bs;ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.font=`500 ${Math.round(T.body*.85)}px 'IBM Plex Mono',Consolas,monospace`;const mw=ctx.measureText(meta).width;ctx.fillStyle=colors.muted;ctx.fillText(meta,r.x+r.w-pad-mw,r.y+pad+T.card*.95);
  ctx.fillStyle=colors.ink;ctx.fillText(fit(ctx,label,`600 ${T.card}px ${FONT}`,inner-mw-pad,1)[0]||'',x,r.y+pad+T.card*.95);
  ctx.font=`400 ${T.body}px ${FONT}`;ctx.fillStyle=colors.muted;lines.forEach((l,i)=>ctx.fillText(l,x,r.y+pad+T.card*1.35+T.body*1.1+i*T.body*1.42));
  ctx.restore();
 }
 // Cards are static: paint each once and blend the cached bitmap (full-frame gradients cost ~10 ms a frame in software raster).
 const cards:Partial<Record<'title'|'end',HTMLCanvasElement>>={};
 function cardFrame(target:CanvasRenderingContext2D,kind:'title'|'end',alpha:number){
  if(!cards[kind]){const c=document.createElement('canvas');c.width=L.width;c.height=L.height;paintCard(c.getContext('2d')!,kind);cards[kind]=c;}
  target.save();target.globalAlpha=alpha;target.drawImage(cards[kind]!,0,0);target.restore();
 }
 function paintCard(ctx:CanvasRenderingContext2D,kind:'title'|'end'){
  const W=L.width,H=L.height,s=L.scale,T=L.type,m=Math.round((tall?80:96)*s),max=W-2*m;
  const g=ctx.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,BRAND.deep);g.addColorStop(1,BRAND.mid);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(W*.78,H*.18,0,W*.78,H*.18,Math.max(W,H)*.6);glow.addColorStop(0,'#8060c955');glow.addColorStop(1,'#8060c900');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  if(kind==='title'||o.badge===false){
   const hero=fit(ctx,a.title,`700 ${T.hero}px ${FONT}`,max,tall?4:3),summary=fit(ctx,a.summary||flow?.label||'',`400 ${Math.round(T.hero*.36)}px ${FONT}`,Math.min(max,1300*s),tall?4:2);
   const label=Math.round(T.hero*.24),block=label*2.2+hero.length*T.hero*1.1+(summary.length?T.hero*.36*(1+summary.length*1.45):0);let y=(H-block)/2+label;
   ctx.font=`600 ${label}px ${FONT}`;ctx.fillStyle=BRAND.accent;ctx.letterSpacing=`${Math.round(label*.18)}px`;ctx.fillText('ARCHITECTURE, ANIMATED',W/2,y);ctx.letterSpacing='0px';y+=label*1.2+T.hero;
   ctx.font=`700 ${T.hero}px ${FONT}`;ctx.fillStyle=BRAND.ink;hero.forEach(l=>{ctx.fillText(l,W/2,y);y+=T.hero*1.1;});
   ctx.font=`400 ${Math.round(T.hero*.36)}px ${FONT}`;ctx.fillStyle=BRAND.muted;y+=T.hero*.2;summary.forEach(l=>{ctx.fillText(l,W/2,y);y+=T.hero*.36*1.45;});
   if(o.badge!==false)brand(ctx,W/2,H-m*.9-L.progress.h,Math.round(T.brand*1.1),BRAND.ink,brandDark,'center');
  }else{
   const logo=brandDark,ls=Math.round(Math.min(W,H)*.2),hero=Math.round(T.hero*.9);let y=H/2-(ls+hero*2.6)/2;
   if(logo){ctx.drawImage(logo,W/2-ls*logo.width/logo.height/2,y,ls*logo.width/logo.height,ls);}y+=ls+hero*1.1;
   ctx.font=`700 ${hero}px ${FONT}`;ctx.fillStyle=BRAND.ink;ctx.fillText('Archie & Anie',W/2,y);y+=hero*.95;
   ctx.font=`500 ${Math.round(hero*.42)}px ${FONT}`;ctx.fillStyle=BRAND.accent;ctx.fillText(link.replace(/^https?:\/\//,''),W/2,y);y+=hero*.8;
   ctx.font=`400 ${Math.round(hero*.32)}px ${FONT}`;ctx.fillStyle=BRAND.muted;ctx.fillText('Animate your own architecture',W/2,y);
  }
 }
 let painted='';
 /** `dt` eases the camera exactly as live playback would; frames must therefore be drawn in order from i=0.
  *  Returns false when the frame is identical to the previous one (nothing repainted), so encoders can reuse it. */
 async function draw(ctx:CanvasRenderingContext2D,i:number,dt:number){
  const f=frameAt(i,fps,line),alpha=Math.round(cardAlpha(f)*1000)/1000,state=player!.renderAt(f.storyTime*speed,dt);
  const lit=f.kind==='title'?0:state.complete||f.kind!=='story'?steps:state.step+1;
  if(alpha>=1){card.key='';const sig=`card:${f.kind}`;if(sig===painted)return false;painted=sig;cardFrame(ctx,f.kind==='title'?'title':'end',1);return true;}
   // Rasterising the SVG is the dominant cost (~15 ms parse + raster); dwell frames repeat the last snapshot. ViewBox rounding
   // to 0.5 unit (~1 px at story zoom) lets the camera's exponential ease settle into identical snapshots instead of creeping forever.
   const view=svg.getAttribute('viewBox')!.split(/\s+/).map(n=>Math.round(+n*2)/2);svg.setAttribute('viewBox',view.join(' '));
   const xml=serializer.serializeToString(svg);
   if(xml!==snap){const img=await svgImage(xml);layerCtx.clearRect(0,0,D.w,D.h);layerCtx.drawImage(img,0,0,D.w,D.h);snap=xml;stats.snapshots++;}
   const c=captionState(f.t),sig=`${stats.snapshots}|${c.sig}|${lit}|${alpha}`;
   if(sig===painted)return false;painted=sig;
   chrome(ctx,lit);dots(ctx,view);ctx.drawImage(layer,D.x,D.y);caption(ctx,c);
   if(alpha>0)cardFrame(ctx,f.kind==='title'?'title':'end',alpha);
   return true;
 }
 return {frames,line,draw,stats,reset(){painted='';},dispose(){player.dispose();host.remove();dock.remove();}};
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

export async function exportVideo(project:Project,o:VideoExportOptions):Promise<VideoExportResult>{
 const started=performance.now(),d=videoDefaults[o.format],fps=Math.max(1,Math.min(60,Math.round(o.fps||d.fps))),L=videoLayout(o.preset,o.height||d.short),signal=o.signal;
 if(signal?.aborted)throw aborted();
 const r=await frameRenderer(project,o,L,fps),setupMs=Math.round(performance.now()-started);
 const canvas=document.createElement('canvas');canvas.width=L.width;canvas.height=L.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:o.format==='gif',alpha:false})!;
 const progress=(n:number)=>o.onProgress?.(Math.max(0,Math.min(1,n)));
 const done=(blob:Blob,mime:string,codec:string,realtime:boolean,ext:string):VideoExportResult=>({blob,mime,filename:videoName(project.architecture.title,o.preset,o.format,ext),frames:r.frames,ms:Math.round(performance.now()-started),duration:r.frames/fps,width:L.width,height:L.height,fps,codec,realtime,stats:{snapshots:r.stats.snapshots}});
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
    const changed=await r.draw(ctx,i,i?1/fps:0);await o.onFrame?.(i,ctx,r.frames);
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
  if(!codec){
   // No WebCodecs (or no encodable codec): the real-time MediaRecorder path, which takes as long as the video.
   const {recordCanvas}=await import('../story/export');let last=-1;
   const blob=await recordCanvas(canvas,r.frames/fps*1000,async ms=>{const i=Math.min(r.frames-1,Math.floor(ms/1000*fps));if(i===last)return;await r.draw(ctx,i,last<0?0:(i-last)/fps);last=i;},n=>progress(n/100),signal||new AbortController().signal,fps,bitrate);
   return done(blob,'video/webm','webm (MediaRecorder)',true,'webm');
  }
  const {Muxer,ArrayBufferTarget}=await import('mp4-muxer');
  const muxer=new Muxer({target:new ArrayBufferTarget(),video:{codec:codec.mux,width:L.width,height:L.height,frameRate:fps},fastStart:'in-memory',firstTimestampBehavior:'offset'});
  let failure:unknown=null;
  const encoder=new VideoEncoder({output:(chunk,meta)=>muxer.addVideoChunk(chunk,meta),error:e=>{failure=e;}});
  encoder.configure(codec.config);let renderMs=0,waitMs=0,held:VideoFrame|null=null,yielded=performance.now();
  try{
   for(let i=0;i<r.frames;i++){
    if(signal?.aborted)throw aborted();if(failure)throw failure;
    let t=performance.now();const changed=await r.draw(ctx,i,i?1/fps:0);await o.onFrame?.(i,ctx,r.frames);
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
  muxer.finalize();progress(1);
  return {...done(new Blob([muxer.target.buffer],{type:'video/mp4'}),'video/mp4',codec.codec,false,'mp4'),stats:{snapshots:r.stats.snapshots,setupMs,renderMs:Math.round(renderMs),encodeWaitMs:Math.round(waitMs)}};
 }finally{r.dispose();}
}
