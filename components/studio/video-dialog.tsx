'use client';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {Project} from '@/lib/studio/project';
import type {CaptionCue} from '@/lib/studio/story-captions';
import {GIF_LIMIT,type VideoFormat,type VideoPreset} from '@/lib/studio/video-layout';
import {saveAsset} from '@/lib/studio/export';
import './video-dialog.css';

const presets:[VideoPreset,string][]=[['16:9','Landscape'],['1:1','Square'],['4:5','Portrait'],['9:16','Vertical']];
const CODEC:Record<string,string>={avc:'H.264',vp9:'VP9',av1:'AV1',aac:'AAC',opus:'Opus'};
type Support={video:'avc'|'vp9'|'av1'|null;audio:'aac'|'opus'|null};
/** One entry point for MP4/GIF. The encoder module is imported on demand so it never reaches the Worker bundle. */
/** `initial` is the format and preset a share kit asks for (per network); the viewer can still change them. */
type Props={
 open:boolean; onOpenChange:(v:boolean)=>void; project:Project; dark:boolean;
 triggerRef:RefObject<HTMLButtonElement|null>; initial?:{format:VideoFormat;preset:VideoPreset}; badge:boolean;
 captions:CaptionCue[]; editingCaptions:boolean; includeCaptions:boolean; onIncludeCaptions:(v:boolean)=>void; onCaptions:()=>void;
};
export function VideoDialog({onCaptions,captions,editingCaptions,includeCaptions,onIncludeCaptions,open,onOpenChange,project,dark,triggerRef,initial,badge}:Props){
 const [format,setFormat]=useState<VideoFormat>(initial?.format??'mp4'),[preset,setPreset]=useState<VideoPreset>(initial?.preset??'16:9'),[progress,setProgress]=useState<number|null>(null),[note,setNote]=useState(''),[error,setError]=useState(''),[sound,setSound]=useState(true),[support,setSupport]=useState<Support|null>(null);
 const job=useRef<AbortController|null>(null);
 useEffect(()=>()=>job.current?.abort(),[]);
 // Ask the browser what it can encode before anything is made, so a VP9 "MP4" is never a surprise at upload time.
 useEffect(()=>{if(import.meta.env.SSR)return;if(!open||support)return;let live=true;void import('@/lib/studio/video-export').then(m=>m.mp4Support()).then(s=>{if(live)setSupport(s);}).catch(()=>{});return()=>{live=false;};},[open,support]);
 function close(v:boolean){if(!v){job.current?.abort();setFormat(initial?.format??'mp4');setNote('');setError('');}onOpenChange(v);}
 async function start(){
  const controller=new AbortController();job.current=controller;setProgress(0);setError('');setNote('');let shown=0;
  try{
   // The SSR build folds this to a throw, so the encoder chunk is never emitted into the Worker (3 MB limit).
   if(import.meta.env.SSR)throw Error('Video export runs in the browser.');
   const {exportVideo}=await import('@/lib/studio/video-export');
   const r=await exportVideo(project,{format,preset,badge,sound,captions:format==='mp4'&&includeCaptions?captions:undefined,signal:controller.signal,onProgress:n=>{if(n-shown>=.01||n===1){shown=n;setProgress(n);}}});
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
 return <Dialog open={open} onOpenChange={close}><DialogContent onCloseAutoFocus={e=>{e.preventDefault();if(!editingCaptions)triggerRef.current?.focus();}} className={`studio-share studio-video ${dark?'share-dark':''}`}>
  <DialogTitle>Download a video</DialogTitle>
  <DialogDescription>Title card, the story tour and an end card with your link. Rendered frame by frame in this browser; nothing is uploaded.</DialogDescription>
  <fieldset disabled={busy}><legend>Format</legend><div className="video-choice" role="radiogroup">{(['mp4','gif'] as const).map(f=><button key={f} type="button" role="radio" aria-checked={format===f} onClick={()=>setFormat(f)}><strong>{f.toUpperCase()}</strong><small>{f==='mp4'?'1080p, 30 fps':'Up to 480p, loops, sized for README limits'}</small></button>)}</div></fieldset>
  <fieldset disabled={busy}><legend>Shape</legend><div className="video-choice video-shapes" role="radiogroup">{presets.map(([id,label])=><button key={id} type="button" role="radio" aria-checked={preset===id} onClick={()=>setPreset(id)}><i data-shape={id} aria-hidden="true"/><strong>{id}</strong><small>{label}</small></button>)}</div></fieldset>
  {format==='mp4'&&support&&support.video!=='avc'&&<p className="video-warning" role="note">{support.video?`This browser can only make ${CODEC[support.video]} video. The MP4 plays in Chrome, Edge and Firefox, but not on iPhone, in QuickTime or Keynote, and X refuses it. For those, use Chrome or Safari, or make a GIF.`:'This browser cannot encode video directly, so it records in real time as WebM, which iPhone and X do not take. For those, use Chrome or Safari, or make a GIF.'} <button type="button" disabled={busy} onClick={()=>setFormat('gif')}>Make a GIF instead</button></p>}
  {format==='mp4'&&support?.video==='avc'&&!support.audio&&sound&&<p className="video-warning" role="note">This browser cannot encode AAC sound, so this MP4 will be silent.</p>}
  {format==='mp4'&&<label className="video-sound"><input type="checkbox" checked={sound} disabled={busy} onChange={e=>setSound(e.target.checked)}/><span><strong>Sound</strong><small>Soft keys, swooshes and a chime, timed to every step.</small></span></label>}
  {format==='mp4'&&captions.length>0&&<div className="video-caption-options">
   <label className="video-sound">
    <input type="checkbox" checked={includeCaptions} onChange={e=>onIncludeCaptions(e.target.checked)}
      disabled={busy||!captions.some(c=>c.text.trim())}/>
    <span><strong>Show captions in video</strong><small>Keep each line visible during its step, even on mute.</small></span>
   </label>
   <button type="button" disabled={busy} className="video-captions" onClick={onCaptions}>Edit script &amp; download timed captions</button>
  </div>}
  {busy?<div className="video-progress"><progress max={1} value={progress} aria-label="Video export progress"/><span>{Math.round(progress*100)}%</span><button type="button" onClick={()=>job.current?.abort()}>Cancel</button></div>
   :<div className="share-actions video-actions"><button type="button" onClick={()=>void start()}>Create {format.toUpperCase()}</button></div>}
  {note&&<p className="video-note" role="status">{note}</p>}
  {error&&<p className="video-error" role="alert">{error}</p>}
 </DialogContent></Dialog>;
}
