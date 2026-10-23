/** Pure frame-timing and layout math for video export. No DOM: node contract tests run it directly. */
export type VideoPreset='16:9'|'1:1'|'4:5'|'9:16';
export type VideoFormat='mp4'|'gif';
export type Rect={x:number;y:number;w:number;h:number};
export type SegmentKind='title'|'story'|'hold'|'end';
export type Segment={kind:SegmentKind;start:number;end:number};
export const VIDEO_PRESETS:readonly VideoPreset[]=['16:9','1:1','4:5','9:16'];
const ratios:Record<VideoPreset,[number,number]>={'16:9':[16,9],'1:1':[1,1],'4:5':[4,5],'9:16':[9,16]};
// H.264 4:2:0 needs even dimensions; 16-aligned would be kinder to encoders but 1080 is the platform norm.
const even=(n:number)=>Math.max(2,Math.round(n/2)*2);
/** `short` is the shorter side, so 1080 means 1920×1080, 1080×1080, 1080×1350 and 1080×1920 (the social platforms' own sizes). */
export function videoSize(preset:VideoPreset,short=1080){const [a,b]=ratios[preset],s=Math.min(a,b);return {width:even(short*a/s),height:even(short*b/s)};}
export const videoDefaults={mp4:{short:1080,fps:30},gif:{short:480,fps:12}} as const;
/** GIF bytes grow with pixels × seconds: about 0.8 bytes per pixel-second at 12 fps (10.7 MB for a 32 s, 854×480
 *  story). The largest size and rate expected to land under `budget`; 8 MB keeps clear of GitHub's 10 MB image limit. */
export function gifPlan(preset:VideoPreset,seconds:number,budget=8e6){
 for(const fps of [12,10])for(const short of [480,420,360,320]){const {width,height}=videoSize(preset,short);if(.8*width*height*Math.max(1,seconds)*fps/12<=budget)return {short,fps};}
 return {short:270,fps:8};
}
/** GitHub and most chat apps refuse images over 10 MB. */
export const GIF_LIMIT=10*1048576;
/** Title card, the story (its build-up is the reveal itself), a held complete picture, then the end card. */
export function timeline(storySeconds:number,o:{title?:number;hold?:number;end?:number}={}):{segments:Segment[];total:number}{
 const parts:[SegmentKind,number][]=[['title',o.title??2.5],['story',Math.max(0,storySeconds)],['hold',o.hold??1.5],['end',o.end??3]];
 let at=0;const segments=parts.filter(([,d])=>d>0).map(([kind,d])=>{const s={kind,start:at,end:Math.round((at+d)*1e6)/1e6};at=s.end;return s;});
 return {segments,total:at};
}
export const frameCount=(total:number,fps:number)=>Math.max(1,Math.round(total*fps));
/** Frame i shows exactly t=i/fps: never wall time, so the same project always yields the same frames. */
export function frameAt(i:number,fps:number,line:{segments:Segment[];total:number}){
 const t=i/fps,seg=line.segments.find(s=>t<s.end)||line.segments[line.segments.length-1];
 const story=line.segments.find(s=>s.kind==='story');
 return {t,kind:seg.kind,local:t-seg.start,length:seg.end-seg.start,storyTime:story?Math.min(story.end-story.start,Math.max(0,t-story.start)):0};
}
/** Cards cross-fade over the diagram instead of cutting; `fade` seconds at the card's inner edge. */
export function cardAlpha(f:{kind:SegmentKind;local:number;length:number},fade=.45){
 const ease=(k:number)=>k<=0?0:k>=1?1:k*k*(3-2*k);
 if(f.kind==='title')return 1-ease((f.local-(f.length-fade))/fade);
 if(f.kind==='end')return ease(f.local/fade);
 return 0;
}
/** GIF delays are centiseconds; rounding each frame's end (not its length) keeps the total from drifting. */
export function gifDelay(i:number,fps:number,span=1){return (Math.round((i+span)*100/fps)-Math.round(i*100/fps))*10;}
/** `textScale` sizes the captions the player draws inside the diagram (1 = the studio's 13 px body). */
export type VideoLayout={width:number;height:number;scale:number;header:Rect;diagram:Rect;footer:Rect|null;progress:Rect;type:{title:number;sub:number;body:number;brand:number;hero:number};titleLines:number;textScale:number;
 /** A narrated export's text-safe box (safeArea), when it has one: the header, the diagram and the footer sit inside it. */
 safe?:Rect};
/** Everything scales from the short side; vertical presets get bigger type because they are watched on phones at ~⅓ size.
 *  `o.safe` (a narrated export, D11) lays the header, the diagram and the footer inside the preset's safeArea, when it
 *  has one; the progress bar, a picture, keeps its place. Without it, or for a preset with no safe area, the layout is
 *  today's, key for key. */
export function videoLayout(preset:VideoPreset,short=1080,o:{safe?:boolean}={}):VideoLayout{
 const {width,height}=videoSize(preset,short),s=Math.min(width,height)/1080,tall=height>width;
 const k={'16:9':{head:96,foot:0,title:34,body:24,tl:1},'1:1':{head:132,foot:0,title:42,body:32,tl:2},'4:5':{head:180,foot:96,title:46,body:34,tl:2},'9:16':{head:250,foot:120,title:56,body:38,tl:2}}[preset];
 const m=Math.round((tall?56:40)*s),head=Math.round(k.head*s),foot=Math.round(k.foot*s),bar=Math.max(2,Math.round(6*s));
 const header={x:m,y:0,w:width-2*m,h:head},footer=foot?{x:m,y:height-foot-bar,w:width-2*m,h:foot}:null;
 // Captions live inside the diagram now, so the diagram runs down to the footer (or the progress bar).
 const diagram={x:0,y:head,w:width,h:height-bar-foot-head},body=Math.round(k.body*s);
 return {width,height,scale:s,header,diagram,footer,progress:{x:0,y:height-bar,w:width,h:bar},titleLines:k.tl,textScale:body/13,
  type:{title:Math.round(k.title*s),sub:Math.round(k.title*.62*s),body,brand:Math.round((tall?30:24)*s),hero:Math.round((tall?84:preset==='16:9'?72:76)*s)},
  ...(()=>{const S=o.safe?safeArea(preset,short):null;if(!S)return {};
   return {header:{x:S.x,y:S.y,w:S.w,h:head},diagram:{x:S.x,y:S.y+head,w:S.w,h:S.h-head-foot},footer:foot?{x:S.x,y:S.y+S.h-foot,w:S.w,h:foot}:null,safe:S};})()};
}
/** The 9:16 text-safe box at 1080×1920, as the explainer kit draws it (marketing/explainers/kit/src/frame.ts:10, pinned
 *  by check-video): TikTok, Reels and Shorts put their UI over the top 12 %, the bottom 22 % and the right 12 %, and
 *  the left keeps a 5 % margin. Pictures may run under the platform UI; words may not (S20). */
export const TEXT_SAFE_9X16={x0:54,y0:231,x1:950,y1:1497} as const;
/** The preset's text-safe box in frame pixels at short side `short`, or null: in P3 only 9:16 has one (D11). */
export function safeArea(preset:VideoPreset,short=1080):Rect|null{
 if(preset!=='9:16')return null;
 const k=Math.min(videoSize(preset,short).width,videoSize(preset,short).height)/1080,B=TEXT_SAFE_9X16;
 return {x:Math.round(B.x0*k),y:Math.round(B.y0*k),w:Math.round(B.x1*k)-Math.round(B.x0*k),h:Math.round(B.y1*k)-Math.round(B.y0*k)};
}
/** Greedy word wrap against any measure (canvas in the browser, a stub in tests); the last line gets an ellipsis.
 *  `strict` (a narrated export's words, D11) also ellipsises a lone word wider than `max`, so no line passes it. */
export function wrapText(text:string,max:number,measure:(s:string)=>number,lines=2,strict=false){
 const words=text.trim().split(/\s+/).filter(Boolean),out:string[]=[];let line='';
 const done=()=>strict?out.map(l=>ellipsize(l,max,measure)):out;
 for(let i=0;i<words.length;i++){const next=line?line+' '+words[i]:words[i];
  if(measure(next)<=max||!line){line=next;continue;}
  out.push(line);line=words[i];
  if(out.length===lines){line='';const rest=[out.pop()!,...words.slice(i)].join(' ');out.push(ellipsize(rest,max,measure));return done();}}
 if(line)out.push(measure(line)>max?ellipsize(line,max,measure):line);
 return done();
}
function ellipsize(text:string,max:number,measure:(s:string)=>number){if(measure(text)<=max)return text;let t=text;while(t&&measure(t+'…')>max)t=t.slice(0,-1);return t.trimEnd()+'…';}
export function videoName(title:string,preset:VideoPreset,format:VideoFormat,ext:string=format){return `${title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'architecture'}-${preset.replace(':','x')}.${ext}`;}
