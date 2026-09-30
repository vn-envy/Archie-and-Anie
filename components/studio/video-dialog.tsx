'use client';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {Project} from '@/lib/studio/project';
import type {VideoFormat,VideoPreset} from '@/lib/studio/video-layout';
import {saveAsset} from '@/lib/studio/export';
import './video-dialog.css';

const presets:[VideoPreset,string][]=[['16:9','Landscape'],['1:1','Square'],['4:5','Portrait'],['9:16','Vertical']];
/** One entry point for MP4/GIF. The encoder module is imported on demand so it never reaches the Worker bundle. */
/** `initial` is the format and preset a share kit asks for (per network); the viewer can still change them. */
export function VideoDialog({open,onOpenChange,project,dark,triggerRef,initial,badge=true}:{badge?:boolean;open:boolean;onOpenChange:(v:boolean)=>void;project:Project;dark:boolean;triggerRef?:RefObject<HTMLButtonElement|null>;initial?:{format:VideoFormat;preset:VideoPreset}}){
 const [format,setFormat]=useState<VideoFormat>(initial?.format??'mp4'),[preset,setPreset]=useState<VideoPreset>(initial?.preset??'16:9'),[progress,setProgress]=useState<number|null>(null),[note,setNote]=useState(''),[error,setError]=useState(''),[sound,setSound]=useState(true);
 const job=useRef<AbortController|null>(null);
 useEffect(()=>()=>job.current?.abort(),[]);
 function close(v:boolean){if(!v)job.current?.abort();onOpenChange(v);}
 async function start(){
  const controller=new AbortController();job.current=controller;setProgress(0);setError('');setNote('');let shown=0;
  try{
   // The SSR build folds this to a throw, so the encoder chunk is never emitted into the Worker (3 MB limit).
   if(import.meta.env.SSR)throw Error('Video export runs in the browser.');
   const {exportVideo}=await import('@/lib/studio/video-export');
   const r=await exportVideo(project,{format,preset,badge,sound,signal:controller.signal,onProgress:n=>{if(n-shown>=.01||n===1){shown=n;setProgress(n);}}});
   saveAsset(r.blob,r.filename,r.mime);
   setNote(`${r.filename} · ${r.width}×${r.height} · ${r.duration.toFixed(1)} s · ${(r.blob.size/1048576).toFixed(1)} MB · made in ${(r.ms/1000).toFixed(1)} s`+(format==='mp4'?(r.audio?' · with sound':sound?' · no sound (this browser cannot encode audio)':''):'')+(r.realtime?'. This browser has no WebCodecs encoder, so it was recorded in real time as WebM.':''));
  }catch(e){if(!controller.signal.aborted)setError((e as Error).message||'Video export failed. Try GIF or the animated HTML download.');}
  finally{if(job.current===controller)job.current=null;setProgress(null);}
 }
 const busy=progress!==null;
 return <Dialog open={open} onOpenChange={close}><DialogContent onCloseAutoFocus={e=>{if(triggerRef?.current){e.preventDefault();triggerRef.current.focus();}}} className={`studio-share studio-video ${dark?'share-dark':''}`}>
  <DialogTitle>Download a video</DialogTitle>
  <DialogDescription>Title card, the story tour and an end card with your link. Rendered frame by frame in this browser; nothing is uploaded.</DialogDescription>
  <fieldset disabled={busy}><legend>Format</legend><div className="video-choice" role="radiogroup">{(['mp4','gif'] as const).map(f=><button key={f} type="button" role="radio" aria-checked={format===f} onClick={()=>setFormat(f)}><strong>{f.toUpperCase()}</strong><small>{f==='mp4'?'1080p, 30 fps':'480p, 12 fps, loops'}</small></button>)}</div></fieldset>
  <fieldset disabled={busy}><legend>Shape</legend><div className="video-choice video-shapes" role="radiogroup">{presets.map(([id,label])=><button key={id} type="button" role="radio" aria-checked={preset===id} onClick={()=>setPreset(id)}><i data-shape={id} aria-hidden="true"/><strong>{id}</strong><small>{label}</small></button>)}</div></fieldset>
  {format==='mp4'&&<label className="video-sound"><input type="checkbox" checked={sound} disabled={busy} onChange={e=>setSound(e.target.checked)}/><span><strong>Sound</strong><small>Soft keys, swooshes and a chime, timed to every step.</small></span></label>}
  {busy?<div className="video-progress"><progress max={1} value={progress} aria-label="Video export progress"/><span>{Math.round(progress*100)}%</span><button type="button" onClick={()=>job.current?.abort()}>Cancel</button></div>
   :<div className="share-actions video-actions"><button type="button" onClick={()=>void start()}>Create {format.toUpperCase()}</button></div>}
  {note&&<p className="video-note" role="status">{note}</p>}
  {error&&<p className="video-error" role="alert">{error}</p>}
 </DialogContent></Dialog>;
}
