'use client';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {Project} from '@/lib/studio/project';
import {renderSvg} from '@/lib/architecture/render';
import {GIF_LIMIT,type VideoFormat,type VideoPreset} from '@/lib/studio/video-layout';
import {saveAsset} from '@/lib/studio/export';
import './video-dialog.css';

const presets:[VideoPreset,string][]=[['16:9','Landscape'],['1:1','Square'],['4:5','Portrait'],['9:16','Vertical']];
const CODEC:Record<string,string>={avc:'H.264',vp9:'VP9',av1:'AV1',aac:'AAC',opus:'Opus'};
type Support={video:'avc'|'vp9'|'av1'|null;audio:'aac'|'opus'|null};
/** The tall shapes fit the diagram to the frame's width, so one more than twice as wide as it is tall becomes a thin strip. */
const WIDE_NOTE='Wide diagrams read best in 16:9 or 1:1.';
/** Width over height of the diagram as the export frames it: the studio's own framing (renderSvg's viewBox). 1 if it cannot be drawn. */
function diagramAspect(architecture:Project['architecture'],positions:Project['positions']){try{const [,,w,h]=(renderSvg(architecture,{positions,interactive:true}).match(/viewBox="([^"]+)"/)?.[1]??'').split(/\s+/).map(Number);return w>0&&h>0?w/h:1;}catch{return 1;}}
/** One entry point for MP4/GIF. The encoder module is imported on demand so it never reaches the Worker bundle. */
/** `initial` is the format and preset a share kit asks for (per network); the viewer can still change them. */
export function VideoDialog({open,onOpenChange,project,dark,triggerRef,initial,badge=true}:{badge?:boolean;open:boolean;onOpenChange:(v:boolean)=>void;project:Project;dark:boolean;triggerRef?:RefObject<HTMLButtonElement|null>;initial?:{format:VideoFormat;preset:VideoPreset}}){
 const [format,setFormat]=useState<VideoFormat>(initial?.format??'mp4'),[preset,setPreset]=useState<VideoPreset>(initial?.preset??'16:9'),[progress,setProgress]=useState<number|null>(null),[note,setNote]=useState(''),[error,setError]=useState(''),[sound,setSound]=useState(true),[support,setSupport]=useState<Support|null>(null);
 const job=useRef<AbortController|null>(null);
 // The note's measurement is taken only for the tall shapes, and only after the dialog has painted: with saved positions,
 // renderSvg routes every connection again (about 0.2 s on Prometheus, 2 s at the share caps). It is kept for the open
 // project, so moving between 4:5 and 9:16 does not repeat it.
 const tall=preset==='9:16'||preset==='4:5',[shape,setShape]=useState<{of:[Project['architecture'],Project['positions']];aspect:number}|null>(null);
 const measured=shape&&shape.of[0]===project.architecture&&shape.of[1]===project.positions?shape.aspect:null,wide=tall&&measured!==null&&measured>2;
 useEffect(()=>{if(!open||!tall||measured!==null)return;let timer=0;const frame=requestAnimationFrame(()=>{timer=window.setTimeout(()=>setShape({of:[project.architecture,project.positions],aspect:diagramAspect(project.architecture,project.positions)}),0);});return()=>{cancelAnimationFrame(frame);clearTimeout(timer);};},[open,tall,measured,project.architecture,project.positions]);
 useEffect(()=>()=>job.current?.abort(),[]);
 // Ask the browser what it can encode before anything is made, so a VP9 "MP4" is never a surprise at upload time.
 useEffect(()=>{if(import.meta.env.SSR)return;if(!open||support)return;let live=true;void import('@/lib/studio/video-export').then(m=>m.mp4Support()).then(s=>{if(live)setSupport(s);}).catch(()=>{});return()=>{live=false;};},[open,support]);
 function close(v:boolean){if(!v)job.current?.abort();onOpenChange(v);}
 async function start(){
  const controller=new AbortController();job.current=controller;setProgress(0);setError('');setNote('');let shown=0;
  try{
   // The SSR build folds this to a throw, so the encoder chunk is never emitted into the Worker (3 MB limit).
   if(import.meta.env.SSR)throw Error('Video export runs in the browser.');
   const {exportVideo}=await import('@/lib/studio/video-export');
   const r=await exportVideo(project,{format,preset,badge,sound,signal:controller.signal,onProgress:n=>{if(n-shown>=.01||n===1){shown=n;setProgress(n);}}});
   saveAsset(r.blob,r.filename,r.mime);
   const video=r.realtime?'WebM':CODEC[r.codec.startsWith('avc1')?'avc':r.codec.startsWith('vp09')?'vp9':'av1'];
   setNote(`${r.filename} · ${r.width}×${r.height} · ${r.duration.toFixed(1)} s · ${(r.blob.size/1048576).toFixed(1)} MB · made in ${(r.ms/1000).toFixed(1)} s`
    +(format==='mp4'?` · ${video}${r.audio?` with ${CODEC[r.audio]} sound`:sound?', no sound (this browser cannot encode AAC sound for MP4)':''}`:'')
    +(format==='mp4'&&!r.realtime&&video!=='H.264'?`. ${video} plays in Chrome, Edge and Firefox, but not on iPhone, in QuickTime or Keynote, and X refuses it.`:'')
    +(format==='gif'&&r.blob.size>GIF_LIMIT?'. Over 10 MB: GitHub and most chat apps will refuse it. Try the 1:1 shape, or MP4.':'')
    +(r.realtime?'. This browser has no WebCodecs encoder, so it was recorded in real time as WebM.':''));
  }catch(e){if(!controller.signal.aborted)setError((e as Error).message||'Video export failed. Try GIF or the animated HTML download.');}
  finally{if(job.current===controller)job.current=null;setProgress(null);}
 }
 const busy=progress!==null;
 return <Dialog open={open} onOpenChange={close}><DialogContent onCloseAutoFocus={e=>{if(triggerRef?.current){e.preventDefault();triggerRef.current.focus();}}} className={`studio-share studio-video ${dark?'share-dark':''}`}>
  <DialogTitle>Download a video</DialogTitle>
  <DialogDescription>Title card, the story tour and an end card with your link. Rendered frame by frame in this browser; nothing is uploaded.</DialogDescription>
  <fieldset disabled={busy}><legend>Format</legend><div className="video-choice" role="radiogroup">{(['mp4','gif'] as const).map(f=><button key={f} type="button" role="radio" aria-checked={format===f} onClick={()=>setFormat(f)}><strong>{f.toUpperCase()}</strong><small>{f==='mp4'?'1080p, 30 fps':'Up to 480p, loops, sized for README limits'}</small></button>)}</div></fieldset>
  <fieldset disabled={busy}><legend>Shape</legend><div className="video-choice video-shapes" role="radiogroup">{presets.map(([id,label])=><button key={id} type="button" role="radio" aria-checked={preset===id} onClick={()=>setPreset(id)}><i data-shape={id} aria-hidden="true"/><strong>{id}</strong><small>{label}</small></button>)}</div></fieldset>
  {wide&&<p className="video-warning" role="note">{WIDE_NOTE}</p>}
  {format==='mp4'&&support&&support.video!=='avc'&&<p className="video-warning" role="note">{support.video?`This browser can only make ${CODEC[support.video]} video. The MP4 plays in Chrome, Edge and Firefox, but not on iPhone, in QuickTime or Keynote, and X refuses it. For those, use Chrome or Safari, or make a GIF.`:'This browser cannot encode video directly, so it records in real time as WebM, which iPhone and X do not take. For those, use Chrome or Safari, or make a GIF.'} <button type="button" disabled={busy} onClick={()=>setFormat('gif')}>Make a GIF instead</button></p>}
  {format==='mp4'&&support?.video==='avc'&&!support.audio&&sound&&<p className="video-warning" role="note">This browser cannot encode AAC sound, so this MP4 will be silent.</p>}
  {format==='mp4'&&<label className="video-sound"><input type="checkbox" checked={sound} disabled={busy} onChange={e=>setSound(e.target.checked)}/><span><strong>Sound</strong><small>Soft keys, swooshes and a chime, timed to every step.</small></span></label>}
  {busy?<div className="video-progress"><progress max={1} value={progress} aria-label="Video export progress"/><span>{Math.round(progress*100)}%</span><button type="button" onClick={()=>job.current?.abort()}>Cancel</button></div>
   :<div className="share-actions video-actions"><button type="button" onClick={()=>void start()}>Create {format.toUpperCase()}</button></div>}
  {note&&<p className="video-note" role="status">{note}</p>}
  {error&&<p className="video-error" role="alert">{error}</p>}
 </DialogContent></Dialog>;
}
