'use client';
import {useCallback,useEffect,useMemo,useRef,useState,lazy,Suspense,type ComponentType,type CSSProperties,type MutableRefObject,type ReactNode} from 'react';
import {ArrowRight,GitBranch,LoaderCircle,Sparkles,Upload,X,ExternalLink,Zap} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Input} from '@/components/ui/input';
import type {Me} from '@/components/marketing/account-dialog';
import {BuildPreview} from '@/components/studio/build-preview';
import type {Intent} from '@/lib/commerce/features';
import {tiers,launch} from '@/lib/commerce/offer';
import {checkImage,MAX_IMAGE_BYTES} from '@/lib/architecture/image';
import {readGeneration} from '@/lib/security/generation-stream';
import {humanFetch} from '@/lib/security/human-fetch';
import type {BuildEvent} from '@/lib/architecture/generate-compact';
import {emptyArchitecture} from '@/lib/architecture/sample';
import {MAX_CHARS,type Architecture} from '@/lib/architecture/model';
import {LESSON_LIMITS,lessonProblem,type LessonKind} from '@/lib/architecture/lesson-prompt';
import {detectFormat,FORMATS} from '@/lib/import/detect';
import type {ImportResult} from '@/lib/import';
import type {Project} from '@/lib/studio/project';
import type {FunnelEvent} from '@/lib/studio/referrals';
import {queueDraft,drawAfterSignIn,fingerprint,type Draft,type Picture} from '@/lib/studio/drafts';
import type {TemplateGalleryProps} from '@/components/studio/template-gallery';
import './source-panel.css';
const DiagramStudio=lazy(()=>import('@/components/studio/diagram-studio').then(m=>({default:m.DiagramStudio})));
// Client-only, behind the SSR guard, so neither chunk reaches the SSR build: kit art and specs per id, and the gallery.
const prepare=()=>import.meta.env.SSR?Promise.reject(new Error('Kit shapes load in the browser.')):import('@/lib/studio/prepare');
const TemplateGallery=lazy<ComponentType<TemplateGalleryProps>>(()=>import.meta.env.SSR?Promise.resolve({default:()=>null}):import('@/components/studio/template-gallery').then(m=>({default:m.TemplateGallery})));
/** Four examples, one per kind of reader; the homepage's persona buttons open the others directly. */
const EXAMPLES=[{id:'v3-01-plant-ai-quality',name:'Factory'},{id:'v3-02-teacher-phenology',name:'Classroom'},{id:'v3-05-ops-food-recovery',name:'Operations'},{id:'dify-ai',name:'AI app'}];
const MODES=[['document','Paste'],['github','Repo'],['image','Image']] as const;
/** The Lesson tab (EXPLAIN, D13): a fourth mode, shown only to a viewer /api/me says may use it. */
const LESSON_MODE=['lesson','Lesson'] as const,LESSON_KINDS=[['topic','Topic'],['outline','Outline'],['script','Script']] as const;
const LESSON_MAX:Record<LessonKind,number>={topic:LESSON_LIMITS.topicMaxChars,outline:LESSON_LIMITS.outlineMaxChars,script:LESSON_LIMITS.scriptMaxChars};
/** A kept tab, with the lesson it was writing (absent for every other tab, so their rows are unchanged). */
type TabDraft=Draft&{lesson?:{kind:LessonKind;text:string}};
/** A picture over the 4 MB cap (a phone photo of a whiteboard) is redrawn here as a JPEG at 2,048 px on its longest
 *  side, then 1,600 px if that is still too big, on white. The server's own cap and checks are unchanged. */
async function shrink(file:File){
 // Past this, decoding alone could run a phone out of memory.
 if(file.size>40000000)throw new Error('Use a picture under 40 MB.');
 let bitmap:ImageBitmap;try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});}catch{throw new Error('This picture could not be opened. Export it as PNG or JPEG and try again.');}
 try{for(const side of [2048,1600]){const scale=Math.min(1,side/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const g=canvas.getContext('2d');if(!g)break;g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(bitmap,0,0,canvas.width,canvas.height);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));if(blob&&blob.size<=MAX_IMAGE_BYTES)return blob;}}
 finally{bitmap.close();}
 throw new Error('Use a PNG, JPEG or WebP under 4 MB.');
}

/** What the page can ask of a tab: the homepage's example and source buttons, a remix or kept canvas, and a retry
 *  once credits arrive. Commands wait in `commands` until the tab is mounted, so none is lost on first open. */
export type TabHandle={openSource(mode:string):void;loadExample(id:string):Promise<void>;loadDraft(d:{architecture:Architecture;text:string;filename:string}):void;openProject(p:Project,message?:string):void;generate():Promise<void>;project():Project|null;park():void;rename(title:string):void};
export type TabCommand={tab:string;nonce:number;run:(h:TabHandle)=>void};
/** `pasted`: a document or picture is waiting in the source panel, so the tab is not empty even without a canvas. */
export type TabState={title:string;drawing:boolean;empty:boolean;pasted:boolean;failed:boolean};
/** How a kept draw ended, as the tab learnt it: `unknown` when the server could not be asked. */
type Recovered='complete'|'failed'|'gone'|'none'|'unknown';
const FAILED='That draw did not finish. Your credit was given back.',GONE='That draw finished, but its diagram could not be brought back. Drawing again uses a credit.',UNSURE='Could not find out how your last draw ended. Try again: it is not charged twice.';

/** One studio tab: its own source (paste, file, repo or picture), its own generation and its own canvas. A tab
 *  keeps drawing while another is on screen; only the tab on screen mounts the canvas, which is parked and
 *  restored exactly as it was left when you switch. */
export function StudioTab({id,shown,active,fresh=false,draft=null,commands,register,onState,needCredits,pageTheme,onPageThemeChange,me,setMe,creditBalance,setCreditBalance,notify,track,onWallet,canEdit,badge,onUpgrade,unlock,planChip}:{
 id:string;shown:boolean;active:boolean;fresh?:boolean;commands:TabCommand[];
 /** This tab as it was kept in the browser before a reload or sign-in (lib/studio/drafts.ts). */
 draft?:Draft|null;
 register:(id:string,h:TabHandle|null)=>void;onState:(id:string,s:TabState)=>void;
 /** Generation met an empty wallet: the page opens the plans or the wallet and resumes this tab after. */
 needCredits:(id:string,how:'upgrade'|'wallet',enabled:boolean)=>void;
 pageTheme:'light'|'dark';onPageThemeChange:(v:'light'|'dark')=>void;me:Me|null;setMe:(m:Me)=>void;creditBalance:number;setCreditBalance:(v:number|((n:number)=>number))=>void;
 notify:(m:string)=>void;track:(e:FunnelEvent)=>void;onWallet:()=>void;canEdit:boolean;badge:boolean;onUpgrade:(i:Intent)=>void;unlock:{intent:Intent;nonce:number}|null;planChip:ReactNode;
}){
 const [buildEvents,setBuildEvents]=useState<BuildEvent[]>([]);
 const [text,setText]=useState(draft?.text??''),[architecture,setArchitecture]=useState<Architecture>(draft?.project?.architecture??draft?.architecture??emptyArchitecture),[drawing,setDrawing]=useState(false),[mode,setMode]=useState(draft?.mode??'document'),[sourceRequest,setSourceRequest]=useState(fresh?1:0),[github,setGithub]=useState(''),[alternatives,setAlternatives]=useState<{label:string;format:string}[]>([]),[busy,setBusy]=useState(!!draft?.pending),[importing,setImporting]=useState(false),[error,setError]=useState(''),[drawError,setDrawError]=useState(''),[filename,setFilename]=useState(draft?.filename??'architecture.md'),[source,setSource]=useState(draft?.source??''),[example,setExample]=useState('');
 const [renameReq,setRenameReq]=useState<{title:string;nonce:number}|null>(null),[remixProject,setRemixProject]=useState<Project|null>(null),[snapshot,setSnapshot]=useState<Project|null>(draft?.project??null),[title,setTitle]=useState(draft?.title??'');
 // The panel on screen. A tab kept in Lesson mode shows Paste to a viewer /api/me does not admit, but `mode` itself
 // changes only when the visitor changes it, so a draw resumed after sign-in or the wallet sends what was clicked (the
 // lesson, which the server refuses for free if the viewer is not admitted), never the hidden Paste text.
 const view=mode==='lesson'&&me&&!me.explain?'document':mode;
 const detected=useMemo(()=>view==='document'||view==='file'?detectFormat(text,filename):null,[view,text,filename]);
 const [picture,setPicture]=useState<Picture|null>(draft?.picture??null),[readingPicture,setReadingPicture]=useState(false);
 // A lesson's own source: its kind and text, and the script the last lesson drew from (the evidence it cites).
 const keptLesson=(draft as TabDraft|null|undefined)?.lesson;
 const [lessonKind,setLessonKind]=useState<LessonKind>(keptLesson?.kind??'topic'),[lessonText,setLessonText]=useState(keptLesson?.text??''),[lessonScript,setLessonScript]=useState<{script:string;drafted:boolean}|null>(null);
 const pictureInput=useRef<HTMLInputElement>(null),input=useRef<HTMLInputElement>(null),mine=useRef<Project|null>(draft?.project??null) as MutableRefObject<Project|null>;
 // Kept with the tab's draft, so a reload or a dropped connection asks about the same request instead of paying again.
 const pendingGeneration=useRef<{inputKey:string;requestId:string}|null>(draft?.pending??null),running=useRef(false),recovering=useRef<Promise<Recovered>|null>(null);
 // Closing a tab while it draws cancels its request; the server then releases the credit.
 const inFlight=useRef<AbortController|null>(null),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;inFlight.current?.abort();};},[]);
 // This render's handle, set after every render; nothing reads it before then.
 const latest=useRef<TabHandle&{draft():TabDraft|null}>(null!);
 /** Keep this tab in the browser after `wait` ms of quiet (a closed tab keeps nothing). */
 const keep=useCallback((wait?:number)=>{if(alive.current)queueDraft(id,()=>latest.current.draft(),wait);},[id]);
 /** A new diagram for this tab: it replaces the parked canvas, so switching back shows the new one. */
 function arrive(a:Architecture){void prepare().then(m=>m.prepareArchitecture(a)).catch(()=>{});mine.current=null;setRemixProject(null);setSnapshot(null);setArchitecture(a);setTitle(a.title);setLessonScript(null);}
 /** A draw kept across a reload or a dropped connection: ask how it ended before anything is spent. A finished
  *  diagram comes back free, one still drawing is waited for (`wait` shows it), one that failed gave its credit back.
  *  One lookup at a time: a click or a resumed draw meanwhile waits for the same answer, so nothing is drawn twice.
  *  `patient` (a restored tab, with nobody waiting on a button) rides out a busy server or a lost signal, backing off. */
 function recover(wait?:()=>void,patient=false){return recovering.current??=lookup(wait,patient).finally(()=>{recovering.current=null;});}
 async function lookup(wait:(()=>void)|undefined,patient:boolean):Promise<Recovered>{
  const kept=pendingGeneration.current;if(!kept)return 'none';
  for(let waited=0,pause=5000;alive.current&&pendingGeneration.current===kept;){
   let data:{status?:string;result?:{architecture?:Architecture;balance?:number;lesson?:{script:string;drafted:boolean}}}|null=null;
   try{const r=await fetch(`/api/generate/result?requestId=${kept.requestId}`,{cache:'no-store'});if(r.ok)data=await r.json();else if(r.status!==429&&r.status<500)return 'none';}catch{/* Offline for a moment. */}
   if(!data&&!patient)return 'unknown';
   if(data?.status==='complete'&&data.result?.architecture){pendingGeneration.current=null;arrive(data.result.architecture);if(data.result.lesson)setLessonScript({script:data.result.lesson.script,drafted:data.result.lesson.drafted});if(typeof data.result.balance==='number')setCreditBalance(data.result.balance);keep(0);notify('Your diagram is back. No new credit used.');track('generate');return 'complete';}
   if(data&&data.status!=='drawing'){if(data.status!=='failed'&&data.status!=='gone')return 'none';pendingGeneration.current=null;keep();return data.status;}
   // Past the five-minute lease a draw has ended either way, so a tab still unsure by then stops asking.
   if(waited>330000)return 'unknown';
   if(data){wait?.();wait=undefined;}
   const gap=data?5000:pause;await new Promise(t=>setTimeout(t,gap));waited+=gap;if(!data)pause=Math.min(pause*2,60000);
  }
  return 'unknown';
 }
 /** What a lookup means for a draw about to start: true when the diagram is already here. */
 const settled=(how:Recovered)=>{if(how==='gone')throw new Error(GONE);return how==='complete';};
 // `what` is what to draw: the panel on screen for a click (draw), the tab's own mode for a draw the page resumes. A
 // Lesson-mode tab resumed sends its lesson even while /api/me is unknown or no longer admits the viewer: the server
 // then answers today's 400 and charges nothing, where falling back to the hidden Paste text could draw (and charge) it.
 async function generate(what:string=mode){if((what==='image'&&!picture)||running.current)return;running.current=true;const lesson=what==='lesson';const inputKey=fingerprint(what==='image'?'image:'+picture!.dataUrl:lesson?`lesson:${lessonKind}:${lessonText}`:'text:'+text);const payload=what==='image'?{image:picture!.dataUrl}:lesson?{lesson:{kind:lessonKind,text:lessonText}}:{document:text};setError('');setBusy(true);try{
  // A restored tab may still be asking how its last draw ended: that answer comes first, so one document is never paid for twice.
  let asked=false;if(recovering.current){setDrawing(true);asked=true;if(settled(await recovering.current))return;}
  if(pendingGeneration.current?.inputKey!==inputKey)pendingGeneration.current=null;const meResponse=await fetch('/api/me');const account=await meResponse.json() as Me&{error?:string};if(!meResponse.ok)throw new Error(account.error||'Could not check your credits.');setMe(account);setCreditBalance(account.balance||0);if(account.enabled&&account.signedIn&&account.checkout&&account.balance<1&&!pendingGeneration.current){needCredits(id,'upgrade',true);return;}if(!account.enabled||!account.signedIn||(account.balance<1&&!pendingGeneration.current)){
  // Signing in leaves the page: the tab is kept now and draws once they are back.
  if(account.enabled&&!account.signedIn){drawAfterSignIn(id);keep(0);}needCredits(id,'wallet',account.enabled);return;}
  setBuildEvents([]);setDrawing(true);if(pendingGeneration.current&&!asked&&settled(await recover()))return;
  pendingGeneration.current??={inputKey,requestId:crypto.randomUUID()};keep(0);const cancel=new AbortController();inFlight.current=cancel;const r=await humanFetch('/api/generate',{signal:cancel.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:pendingGeneration.current.requestId})},'generate');const data:any=await readGeneration(r,(e:BuildEvent)=>setBuildEvents(list=>list.length<200?[...list,e]:list));if(!r.ok||data.error){if(r.status!==409)pendingGeneration.current=null;throw new Error(data.error||'Generation failed.');}pendingGeneration.current=null;setCreditBalance(n=>typeof data.balance==='number'?data.balance:Math.max(0,n-1));arrive(data.architecture);if(data.lesson)setLessonScript({script:data.lesson.script,drafted:data.lesson.drafted});keep(0);notify(data.lesson?.drafted?'Your diagram is ready. Check the drafted script before publishing.':'Your diagram is ready. Review connections before publishing.');track('generate');}
  // A failed draw reopens the source panel, where the reason and a retry sit under the button.
  catch(e){const message=e instanceof Error?e.message:'Generation failed.';setError(message);setDrawError(message);setSourceRequest(n=>n+1);keep();}finally{running.current=false;setBusy(false);setDrawing(false);setBuildEvents([]);}}
 // Restored with a draw still waiting: see how it ended before offering to draw (and charge) again. The button is busy
 // from the start; a draw that did not finish, or whose diagram is gone, says so with a retry. A draw started
 // meanwhile (a resumed one) takes the answer instead.
 useEffect(()=>{if(!draft?.pending)return;const t=setTimeout(()=>{void recover(()=>setDrawing(true),true).then(how=>{if(running.current||!alive.current)return;setBusy(false);setDrawing(false);
  const lost=how==='failed'?FAILED:how==='gone'?GONE:how==='unknown'?UNSURE:'';if(lost){setError(lost);setDrawError(lost);setSourceRequest(n=>n+1);}});},0);return()=>clearTimeout(t);
 // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the draft this tab was restored from
 },[]);
 /** Tier 0's importer: an explain viewer's Archie IR is resolved with the explain resolver (D2), loaded only for it;
  *  every other source, and every other viewer, gets the legacy resolver, as today. */
 // The SSR guard keeps the importer's chunks (and the explain resolver's) out of the SSR build, and so off the Worker.
 async function importer(content:string,name:string):Promise<ImportResult>{if(import.meta.env.SSR)throw new Error('Sources are drawn in the browser.');const {importSource,loadDomainResolver}=await import('@/lib/import');
  const archie=detectFormat(content,name)==='archie',domain=!!me?.explain&&archie;if(domain)await loadDomainResolver();
  // The kit shapes an IR text names (shape=cs_…) are loaded first, so compileIr holds their specs.
  if(archie)await (await prepare()).prepareIr(content);
  return importSource(content,name,{resolver:domain?'domain':'legacy'});}
 /** Tier 0: a pasted or uploaded graph source is drawn in the browser. No wallet, no model call. */
 async function drawInstant(){if(!detected)return;setError('');setBusy(true);try{const result=await importer(text,filename);arrive(result.architecture);setSource('');
  notify(`Drawn from your ${FORMATS[result.format]} instantly. No credit used.${result.warnings.length?` ${result.warnings.length} note${result.warnings.length>1?'s':''} in the diagram details.`:''}`);track('import');}
  catch(e){setError(e instanceof Error?e.message:'This source could not be read.')}finally{setBusy(false)}}
 async function loadExample(id:string){setError('');setImporting(true);try{const [doc,result]=await Promise.all([fetch(`/examples/${id}.md`),fetch(`/examples/${id}${['tauri','prometheus'].includes(id)?'-detailed':''}.json`)]);if(!doc.ok)throw new Error('Example could not be loaded.');setText(await doc.text());setFilename(`${id}/architecture.md`);setExample(id);setMode('document');if(result.ok){const data:any=await result.json();arrive(data.architecture);setSource(data.source);}else setSource('');}catch(e){setError(e instanceof Error?e.message:'Could not load example.')}finally{setImporting(false)}}
 async function upload(file?:File){if(!file||busy)return;setError('');if(!/\.(md|mdx|txt|mmd|mermaid|archie|ya?ml|json|tf)$/i.test(file.name)){setError('Choose a Markdown, text, Mermaid, YAML, JSON or Terraform file.');return;}
  const json=/\.json$/i.test(file.name);if(file.size>(json?500000:320000)){setError('Use a document under 80,000 characters.');return;}const content=await file.text();
  // A saved .archie.json (version 1, or 2 with kit shapes or a general subject: the read path is always on, D4)
  // reopens as the project it is, on every plan: no model, no credit. Other JSON that only
  // looks like one (an OpenAPI file with an "architecture" field) is read as a document below.
  if(json&&/"version"\s*:\s*[12]\b/.test(content)&&/"architecture"\s*:/.test(content)){try{const {parseProject}=await import('@/lib/studio/project');reopen(parseProject(content),'Project opened. No credit used.');setSource('');return;}catch(e){if(/\.archie\.json$/i.test(file.name)){setError(e instanceof SyntaxError?'This file is not valid JSON. Choose a saved .archie.json project.':e instanceof Error?e.message:'This project could not be opened.');return;}}}
  if(content.length>MAX_CHARS){setError('Use a document under 80,000 characters.');return;}setText(content);setFilename(file.name);setSource('');setExample('');const format=detectFormat(content,file.name);notify(format?`${FORMATS[format]} recognised. Draw it instantly, free.`:'Document loaded. Generate to update your diagram.');}
 async function uploadPicture(file?:File){
  if(!file||busy||readingPicture)return;setError('');setReadingPicture(true);
  try{
   const fitted=file.size>MAX_IMAGE_BYTES?await shrink(file):file;
   const dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Could not read this picture. Try another file.'));reader.readAsDataURL(fitted)});
   const checked=checkImage(dataUrl);const preview=new Image();preview.src=checked.dataUrl;try{await preview.decode()}catch{throw new Error('This picture could not be opened. Export it as PNG or JPEG and try again.')}
   setPicture({...checked,name:file.name});setExample('');notify(fitted===file?'Picture ready. Generate to read its components and connections.':'Picture resized to fit under 4 MB. Generate to read its components and connections.');
  }catch(e){setError(e instanceof Error?e.message:'Could not read this picture.')}finally{setReadingPicture(false)}
 }
 async function importGithub(pick?:string){setError('');setImporting(true);try{const r=await humanFetch('/api/github',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pick?{url:github,pick}:{url:github})},'github');const data:any=await r.json();if(!r.ok)throw new Error(data.error);setAlternatives(pick?alternatives:Array.isArray(data.alternatives)?data.alternatives:[]);setText(data.document);setFilename(data.name);setSource(data.source);setExample('');setMode('document');
  // A diagram source found in the repository is drawn here, like a pasted one: no wallet, no model call.
  if(data.format&&data.format in FORMATS){const result=await importer(data.document,data.files?.[0]??data.name);arrive(result.architecture);
   notify(`Drawn from ${data.name} (${FORMATS[result.format]}) instantly. No credit used.${result.warnings.length?` ${result.warnings.length} note${result.warnings.length>1?'s':''} in the diagram details.`:''}`);track('import');return;}
  notify(data.selection==='architecture sections'?'Architecture sections extracted from README. Ready to generate.':'Document imported. Ready to generate.');}catch(e){setError(e instanceof Error?e.message:'Import failed.')}finally{setImporting(false)}}
 function reopen(p:Project,message?:string){void prepare().then(m=>m.prepareArchitecture(p.architecture)).catch(()=>{});mine.current=p;setSnapshot(null);setRemixProject(p);setLessonScript(null);setArchitecture(p.architecture);setTitle(p.architecture.title);setExample('');if(message)notify(message);}
 const handle:TabHandle&{draft():TabDraft|null}={
  openSource(next){if(next)setMode(next==='file'?'document':next);setSourceRequest(n=>n+1);setError('');},
  loadExample,
  loadDraft(d){arrive(d.architecture);setText(d.text);setFilename(d.filename);setMode('document');setSource('');setExample('');},
  openProject:reopen,
  generate,
  project:()=>mine.current,
  park(){if(mine.current)setSnapshot(mine.current);},
  rename(t){setRenameReq(r=>({title:t,nonce:(r?.nonce||0)+1}));},
  // What a reload would need: the canvas as edited (the shown canvas reports into `mine`), its source and a waiting draw.
  draft(){const project=mine.current??snapshot??remixProject;return !architecture.nodes.length&&!project?.architecture.nodes.length&&!text.trim()&&!picture&&!lessonText.trim()&&!pendingGeneration.current?null:{id,shown,title,mode,text,filename,source,picture,architecture,project,pending:pendingGeneration.current,...lessonText.trim()?{lesson:{kind:lessonKind,text:lessonText}}:{}};},
 };
 useEffect(()=>{latest.current=handle;});
 useEffect(()=>{keep();},[keep,shown,title,mode,text,filename,source,picture,architecture,remixProject,snapshot,lessonKind,lessonText]);
 /** A draw from the panel draws what is on screen: a Lesson-mode tab showing Paste (see `view`) becomes a Paste tab. */
 function draw(){if(view!==mode)setMode(view);return generate(view);}
 const onCanvas=useCallback(()=>keep(),[keep]);
 const proxy=useMemo<TabHandle>(()=>({openSource:m=>latest.current.openSource(m),loadExample:i=>latest.current.loadExample(i),loadDraft:d=>latest.current.loadDraft(d),openProject:(p,m)=>latest.current.openProject(p,m),generate:()=>latest.current.generate(),project:()=>latest.current.project(),park:()=>latest.current.park(),rename:t=>latest.current.rename(t)}),[]);
 useEffect(()=>{register(id,proxy);return()=>register(id,null);},[id,proxy,register]);
 const done=useRef(0);
 useEffect(()=>{for(const c of commands)if(c.tab===id&&c.nonce>done.current){done.current=c.nonce;c.run(proxy);}},[commands,id,proxy]);
 useEffect(()=>{onState(id,{title:title||architecture.title,drawing,empty:!architecture.nodes.length&&!remixProject,pasted:!!text.trim()||!!picture,failed:!!error});},[id,title,architecture,drawing,remixProject,text,picture,error,onState]);
 const onTitle=useCallback((t:string)=>setTitle(t),[]);
 // The source panel: one box for text and files (a dropped picture goes to Image), a repo field, a picture drop,
 // four examples, and one line under the button. Everything else is in the placeholder or the privacy note.
 const modes:readonly (readonly [string,string])[]=me?.explain?[...MODES,LESSON_MODE]:MODES;
 const [dragging,setDragging]=useState(false),modeIndex=Math.max(0,modes.findIndex(([v])=>v===view));
 function drop(file?:File){setDragging(false);if(!file)return;if(/^image\//.test(file.type)){setMode('image');void uploadPicture(file);}else void upload(file);}
 const max=detected?200000:MAX_CHARS,ready=view==='image'?!!picture:view==='lesson'?!!me?.explain&&!lessonProblem({kind:lessonKind,text:lessonText}):view==='document'&&text.trim().length>=80;
 const sourcePanel=(<aside className="source-panel">
    <div className="source-modes" role="tablist" aria-label="Architecture source" style={{'--i':modeIndex,...modes.length>3?{gridTemplateColumns:`repeat(${modes.length},1fr)`}:{}} as CSSProperties}>
     <span className="source-modes-thumb" aria-hidden="true" style={modes.length>3?{width:`calc((100% - 6px)/${modes.length})`}:undefined}/>
     {modes.map(([v,label])=><button key={v} type="button" role="tab" aria-selected={view===v} disabled={busy||readingPicture} onClick={()=>{setMode(v);setError('');}}>{label}</button>)}
    </div>
    <input ref={input} type="file" accept=".md,.mdx,.txt,.mmd,.mermaid,.archie,.yml,.yaml,.json,.tf" hidden onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/>
    <input ref={pictureInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{void uploadPicture(e.target.files?.[0]);e.target.value=''}}/>
    <div className="source-content" key={view} aria-busy={readingPicture||importing}>
    {view==='document'&&<>
     <div className={`source-editor${dragging?' is-dragging':''}`} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();drop(e.dataTransfer.files[0]);}}>
      <Textarea disabled={busy} className="document-editor" aria-label="Workflow document" spellCheck={false} value={text} maxLength={max} placeholder={'Paste a design doc, README or notes about your system.\n\nMermaid, docker-compose, Kubernetes, Terraform, OpenAPI, Actions, n8n and Dify draw instantly, free.'} onChange={e=>{setText(e.target.value);setExample('')}}/>
      <div className="source-editor-bar">
       <button type="button" className="source-open" disabled={busy} onClick={()=>input.current?.click()}><Upload size={13}/>Open a file</button>
       {detected&&<span className="source-format"><Zap size={11}/>{FORMATS[detected]}</span>}
       <span className="source-count">{text.length?`${text.length.toLocaleString()} / ${max.toLocaleString()}`:''}</span>
       {source&&<a href={source} target="_blank" rel="noreferrer" aria-label="View source document"><ExternalLink size={13}/></a>}
      </div>
     </div>
     {alternatives.length>0&&source.startsWith('https://github.com/')&&<div className="github-alternatives"><p>Also in this repo, drawn instantly:</p>{alternatives.map(a=><button type="button" className="source-chip" key={a.label} disabled={importing||busy} onClick={()=>void importGithub(a.label)}><Zap size={12}/>{a.label}</button>)}</div>}
    </>}
    {view==='github'&&<form className="source-repo" onSubmit={e=>{e.preventDefault();if(github&&!importing)void importGithub();}}>
     <label htmlFor={`github-url-${id}`}><GitBranch size={14}/>Public GitHub repository</label>
     <div className="source-repo-row"><Input disabled={busy||importing} id={`github-url-${id}`} placeholder="github.com/owner/repo" value={github} onChange={e=>{setGithub(e.target.value);setAlternatives([])}}/><Button type="submit" variant="outline" disabled={!github||importing||busy}>{importing?<LoaderCircle className="spin"/>:<ArrowRight/>}<span className="sr-only">Import repository</span></Button></div>
     <p className="source-hint">We read architecture.md or the README. Mermaid and Archie files draw instantly.</p>
    </form>}
    {view==='lesson'&&me?.explain&&<div className="source-lesson" style={{display:'flex',flexDirection:'column',gap:10,flex:1,minHeight:0}}>
     <div className="source-modes" role="tablist" aria-label="Lesson input" style={{'--i':Math.max(0,LESSON_KINDS.findIndex(([v])=>v===lessonKind))} as CSSProperties}>
      <span className="source-modes-thumb" aria-hidden="true"/>
      {LESSON_KINDS.map(([v,label])=><button key={v} type="button" role="tab" aria-selected={lessonKind===v} disabled={busy} onClick={()=>{setLessonKind(v);setError('');}}>{label}</button>)}
     </div>
     {/* Once a script is shown, the editor gives up its height to it, and the script scrolls in what is left. */}
     <div className="source-editor" style={lessonScript?{flex:'0 0 auto',minHeight:0}:undefined}>
      <Textarea disabled={busy} className="document-editor" style={lessonScript?{minHeight:72}:undefined} aria-label="Lesson" value={lessonText} maxLength={LESSON_MAX[lessonKind]} placeholder="How a vaccine trains the immune system" onChange={e=>setLessonText(e.target.value)}/>
      <div className="source-editor-bar"><span className="source-count">{lessonText.length?`${lessonText.length.toLocaleString()} / ${LESSON_MAX[lessonKind].toLocaleString()}`:''}</span></div>
     </div><Suspense fallback={null}><LessonSideChip kind={lessonKind} text={lessonText} busy={busy} track={track}/></Suspense>{/* WS-G's chip (split plan S4) */}
     <p className="source-hint">A topic of three words or more, an outline, or a script. One credit. The drafted script is shown so you can check it.</p>
     {lessonScript&&<div className="source-lesson-script" aria-label="The script this diagram cites" style={{flex:'1 1 0',minHeight:96,overflowY:'auto',padding:'10px 12px',border:'1px solid var(--ed-line)',borderRadius:14,background:'var(--ed-bg)'}}>
      {lessonScript.drafted&&<span className="source-format"><Sparkles size={11}/>AI-drafted script</span>}
      <ol style={{margin:lessonScript.drafted?'8px 0 0':0,paddingLeft:'2em',listStyle:'decimal',font:'12px/1.6 var(--ed-sans)',color:'var(--ed-secondary)'}}>{lessonScript.script.split('\n').map((line,i)=><li key={i}>{line}</li>)}</ol>
     </div>}
    </div>}
    {view==='image'&&<div className={`picture-panel${dragging?' is-dragging':''}`} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);void uploadPicture(e.dataTransfer.files[0])}}>
     {picture?<><div className="picture-preview"><img src={picture.dataUrl} alt="Your uploaded architecture diagram"/></div><div className="picture-meta"><strong title={picture.name}>{picture.name}</strong><span>{picture.width} × {picture.height}</span><button type="button" disabled={busy||readingPicture} onClick={()=>pictureInput.current?.click()}>Replace</button><button type="button" disabled={busy||readingPicture} onClick={()=>setPicture(null)}>Remove</button></div></>
     :<button type="button" className="picture-drop" disabled={busy||readingPicture} onClick={()=>pictureInput.current?.click()}><Upload size={22}/><strong>{readingPicture?'Opening picture…':'Drop a whiteboard, screenshot or sketch'}</strong><small>PNG, JPEG or WebP, up to 4 MB</small></button>}
    </div>}
    </div>
    <div className="source-examples" role="group" aria-label="Examples"><span>Or start from an example</span>{EXAMPLES.map(e=><button key={e.id} type="button" className="source-chip" aria-pressed={example===e.id} disabled={busy||importing||readingPicture} onClick={()=>void loadExample(e.id)}>{e.name}</button>)}</div>
    {me?.explain&&<Suspense fallback={null}><TemplateGallery onOpen={p=>reopen(p)}/></Suspense>}
    <div className="source-go">
     {error&&<div className="error" role="alert">{error}{error===drawError&&<Button variant="outline" size="xs" disabled={busy||importing||readingPicture||!ready} onClick={()=>void draw()}>Try again</Button>}<Button variant="ghost" size="icon-xs" aria-label="Dismiss error" onClick={()=>setError('')}><X size={14}/></Button></div>}
     {detected&&view==='document'?<Button className="generate-button" onClick={drawInstant} disabled={busy||importing||readingPicture}>{busy?<LoaderCircle className="spin"/>:<Zap size={16}/>}{busy?'Drawing…':'Draw it · instant, free'}{!busy&&<ArrowRight className="generate-arrow" size={16}/>}</Button>
     :<Button className="generate-button" onClick={()=>void draw()} disabled={busy||importing||readingPicture||!ready}>{busy?<LoaderCircle className="spin"/>:<Sparkles size={16}/>}{busy?'Drawing your diagram…':!me?.signedIn?'Draw it · sign in':creditBalance>0?'Draw it · 1 credit':'Draw it · choose a plan'}{!busy&&<ArrowRight className="generate-arrow" size={16}/>}</Button>}
     <p className="source-note">{detected&&view==='document'?'Drawn in your browser. No credit, same result every time.':me?.signedIn?'One credit, given back if the diagram fails.':`Sign in to draw with AI: ${tiers.espresso.credits} free a month${me?.launch.remaining?`, plus ${launch.credits} founding credits for the first ${launch.accounts.toLocaleString()} accounts`:''}.`}{' '}<details className="source-privacy"><summary>Privacy</summary><span>OpenAI or Anthropic reads your text or picture to extract the diagram; TypeSafe checks cited lines. Results are cached for retries for 24 hours, then removed. Your tabs stay in this browser for up to a week, so a reload brings them back; closing a studio tab or signing out removes them.</span></details></p>
    </div>
   </aside>);
 if(!shown)return null;
 return <Suspense fallback={<p className="studio-loading" role="status">Opening your canvas…</p>}><DiagramStudio architecture={architecture} incomingProject={remixProject} restore={snapshot} onTitle={onTitle} rename={renameReq} sourcePanel={sourcePanel} overlay={busy&&buildEvents.length>0?<BuildPreview events={buildEvents} dark={pageTheme==='dark'}/>:null} waiting={drawing&&!buildEvents.length} sourceRequest={sourceRequest} active={active} pageTheme={pageTheme} onPageThemeChange={onPageThemeChange} onWallet={onWallet} creditLabel={me?.signedIn?`${tiers[me.plan].name} · ${creditBalance}`:'Sign in'} notify={notify} canEdit={canEdit} badge={badge} onUpgrade={onUpgrade} unlock={unlock} projectRef={mine} onChange={onCanvas} guard={false} planChip={planChip} explain={!!me?.explain}/></Suspense>;
}
// WS-G's chip under the Lesson editor (split plan S4), client-only behind the SSR guard. It is declared last so that no
// line above it moves (P1's watch list).
const LessonSideChip=lazy<ComponentType<{kind:LessonKind;text:string;busy:boolean;track:(e:FunnelEvent)=>void}>>(()=>import.meta.env.SSR?Promise.resolve({default:()=>null}):import('@/components/studio/lesson-side-chip'));
