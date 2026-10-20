import {exportVideo,type VideoPreset} from '../../lib/studio/video-export.ts';
import {rasterize} from '../../lib/studio/raster.ts';
import {saveAsset} from '../../lib/studio/export.ts';
import {prepareProject} from '../../lib/studio/prepare.ts';
import {strictKitArt} from '../../lib/architecture/kit-art.ts';
import {parseProject} from '../../lib/studio/project.ts';

/** The page side of scripts/daily-product.ts, bundled for the browser: the studio's own PNG and MP4 downloads
 *  (diagram-studio.tsx exportFile, video-dialog.tsx start), each saved by saveAsset as the studio saves it. */
const daily={
 async png(svg:string,dark:boolean){saveAsset(await rasterize(svg,false,dark),'diagram.png','image/png');},
 /** The video dialog's export of a saved project (badge and sound on, as on Espresso), with the FNV-1a hash of every
  *  composed frame (exportVideo's frameProbe) folded into one digest, so two runs can be compared frame for frame. */
 async mp4(saved:string,preset:VideoPreset){
  const fnv:number[]=[],q=await prepareProject(parseProject(saved));
  const r=await strictKitArt(()=>exportVideo(q,{format:'mp4',preset,badge:true,sound:true,frameProbe:(i,f)=>{fnv[i]=f;}}));
  saveAsset(r.blob,r.filename,r.mime);
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint32Array(fnv)))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
  return {preset,product:r.filename,width:r.width,height:r.height,duration:r.duration,fps:r.fps,frames:r.frames,codec:r.codec,audio:r.audio??null,realtime:r.realtime,bytes:r.blob.size,exportMs:r.ms,frameDigest:digest};
 }};
export type Daily=typeof daily;
(globalThis as {__daily?:Daily}).__daily=daily;
