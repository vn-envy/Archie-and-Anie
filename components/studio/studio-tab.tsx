'use client';
import {useCallback,useEffect,useMemo,useRef,useState,lazy,Suspense,type CSSProperties,type MutableRefObject,type ReactNode} from 'react';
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
import type {BuildEvent} from '@/lib/architecture/generate-compact';
import {emptyArchitecture} from '@/lib/architecture/sample';
import {MAX_CHARS,type Architecture} from '@/lib/architecture/model';
import {detectFormat,FORMATS} from '@/lib/import/detect';
import type {Project} from '@/lib/studio/project';
import type {FunnelEvent} from '@/lib/studio/referrals';
import './source-panel.css';
const DiagramStudio=lazy(()=>import('@/components/studio/diagram-studio').then(m=>({default:m.DiagramStudio})));
/** Four examples, one per kind of reader; the homepage's persona buttons open the others directly. */
const EXAMPLES=[{id:'v3-01-plant-ai-quality',name:'Factory'},{id:'v3-02-teacher-phenology',name:'Classroom'},{id:'v3-05-ops-food-recovery',name:'Operations'},{id:'dify-ai',name:'AI app'}];
const MODES=[['document','Paste'],['github','Repo'],['image','Image']] as const;

/** What the page can ask of a tab: the homepage's example and source buttons, a remix or kept canvas, and a retry
 *  once credits arrive. Commands wait in `command` until the tab is mounted, so none is lost on first open. */
export type TabHandle={openSource(mode:string):void;loadExample(id:string):Promise<void>;loadDraft(d:{architecture:Architecture;text:string;filename:string}):void;openProject(p:Project,message?:string):void;generate():Promise<void>;project():Project|null;park():void;rename(title:string):void};
export type TabCommand={tab:string;nonce:number;run:(h:TabHandle)=>void};
export type TabState={title:string;drawing:boolean;empty:boolean;failed:boolean};

/** One studio tab: its own source (paste, file, repo or picture), its own generation and its own canvas. A tab
 *  keeps drawing while another is on screen; only the tab on screen mounts the canvas, which is parked and
 *  restored exactly as it was left when you switch. */
export function StudioTab({id,shown,active,fresh=false,command,register,onState,needCredits,pageTheme,onPageThemeChange,me,setMe,creditBalance,setCreditBalance,notify,track,onWallet,canEdit,badge,onUpgrade,unlock,planChip}:{
 id:string;shown:boolean;active:boolean;fresh?:boolean;command:TabCommand|null;
 register:(id:string,h:TabHandle|null)=>void;onState:(id:string,s:TabState)=>void;
 /** Generation met an empty wallet: the page opens the plans or the wallet and resumes this tab after. */
 needCredits:(id:string,how:'upgrade'|'wallet',enabled:boolean)=>void;
 pageTheme:'light'|'dark';onPageThemeChange:(v:'light'|'dark')=>void;me:Me|null;setMe:(m:Me)=>void;creditBalance:number;setCreditBalance:(v:number|((n:number)=>number))=>void;
 notify:(m:string)=>void;track:(e:FunnelEvent)=>void;onWallet:()=>void;canEdit:boolean;badge:boolean;onUpgrade:(i:Intent)=>void;unlock:{intent:Intent;nonce:number}|null;planChip:ReactNode;
}){
 const [buildEvents,setBuildEvents]=useState<BuildEvent[]>([]);
 const [text,setText]=useState(''),[architecture,setArchitecture]=useState<Architecture>(emptyArchitecture),[drawing,setDrawing]=useState(false),[mode,setMode]=useState('document'),[sourceRequest,setSourceRequest]=useState(fresh?1:0),[github,setGithub]=useState(''),[alternatives,setAlternatives]=useState<{label:string;format:string}[]>([]),[busy,setBusy]=useState(false),[importing,setImporting]=useState(false),[error,setError]=useState(''),[filename,setFilename]=useState('architecture.md'),[source,setSource]=useState(''),[example,setExample]=useState('');
 const [renameReq,setRenameReq]=useState<{title:string;nonce:number}|null>(null),[remixProject,setRemixProject]=useState<Project|null>(null),[snapshot,setSnapshot]=useState<Project|null>(null),[title,setTitle]=useState('');
 const detected=useMemo(()=>mode==='document'||mode==='file'?detectFormat(text,filename):null,[mode,text,filename]);
 const [picture,setPicture]=useState<{dataUrl:string;name:string;width:number;height:number;bytes:number}|null>(null),[readingPicture,setReadingPicture]=useState(false);
 const pictureInput=useRef<HTMLInputElement>(null),input=useRef<HTMLInputElement>(null),mine=useRef<Project|null>(null) as MutableRefObject<Project|null>;
 const pendingGeneration=useRef<{inputKey:string;requestId:string}|null>(null);
 // Closing a tab while it draws cancels its request; the server then releases the credit.
 const inFlight=useRef<AbortController|null>(null);
 useEffect(()=>()=>inFlight.current?.abort(),[]);
 /** A new diagram for this tab: it replaces the parked canvas, so switching back shows the new one. */
 function arrive(a:Architecture){setRemixProject(null);setSnapshot(null);setArchitecture(a);setTitle(a.title);}
 async function generate(){if(mode==='image'&&!picture)return;const inputKey=mode==='image'?'image:'+picture!.dataUrl:'text:'+text;const payload=mode==='image'?{image:picture!.dataUrl}:{document:text};setError('');setBusy(true);if(pendingGeneration.current?.inputKey!==inputKey)pendingGeneration.current=null;try{const meResponse=await fetch('/api/me');const account=await meResponse.json() as Me&{error?:string};if(!meResponse.ok)throw new Error(account.error||'Could not check your credits.');setMe(account);setCreditBalance(account.balance||0);if(account.enabled&&account.signedIn&&account.checkout&&account.balance<1&&!pendingGeneration.current){needCredits(id,'upgrade',true);return;}if(!account.enabled||!account.signedIn||(account.balance<1&&!pendingGeneration.current)){needCredits(id,'wallet',account.enabled);return;}pendingGeneration.current??={inputKey,requestId:crypto.randomUUID()};setBuildEvents([]);setDrawing(true);const cancel=new AbortController();inFlight.current=cancel;const r=await fetch('/api/generate',{signal:cancel.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:pendingGeneration.current.requestId})});const data:any=await readGeneration(r,(e:BuildEvent)=>setBuildEvents(list=>list.length<200?[...list,e]:list));if(!r.ok||data.error){if(r.status!==409)pendingGeneration.current=null;throw new Error(data.error||'Generation failed.');}pendingGeneration.current=null;setCreditBalance(n=>typeof data.balance==='number'?data.balance:Math.max(0,n-1));arrive(data.architecture);notify('Your diagram is ready. Review connections before publishing.');track('generate');}catch(e){setError(e instanceof Error?e.message:'Generation failed.')}finally{setBusy(false);setDrawing(false);setBuildEvents([]);}}
 /** Tier 0: a pasted or uploaded graph source is drawn in the browser. No wallet, no model call. */
 async function drawInstant(){if(!detected)return;setError('');setBusy(true);try{const {importSource}=await import('@/lib/import');const result=importSource(text,filename);arrive(result.architecture);setSource('');
  notify(`Drawn from your ${FORMATS[result.format]} instantly. No credit used.${result.warnings.length?` ${result.warnings.length} note${result.warnings.length>1?'s':''} in the diagram details.`:''}`);track('import');}
  catch(e){setError(e instanceof Error?e.message:'This source could not be read.')}finally{setBusy(false)}}
 async function loadExample(id:string){setError('');setImporting(true);try{const [doc,result]=await Promise.all([fetch(`/examples/${id}.md`),fetch(`/examples/${id}${['tauri','prometheus'].includes(id)?'-detailed':''}.json`)]);if(!doc.ok)throw new Error('Example could not be loaded.');setText(await doc.text());setFilename(`${id}/architecture.md`);setExample(id);setMode('document');if(result.ok){const data:any=await result.json();arrive(data.architecture);setSource(data.source);}else setSource('');}catch(e){setError(e instanceof Error?e.message:'Could not load example.')}finally{setImporting(false)}}
 async function upload(file?:File){if(!file||busy)return;setError('');if(!/\.(md|mdx|txt|mmd|mermaid|archie|ya?ml|json|tf)$/i.test(file.name)){setError('Choose a Markdown, text, Mermaid, YAML, JSON or Terraform file.');return;}if(file.size>320000){setError('Use a document under 80,000 characters.');return;}const content=await file.text();if(content.length>MAX_CHARS){setError('Use a document under 80,000 characters.');return;}setText(content);setFilename(file.name);setSource('');setExample('');const format=detectFormat(content,file.name);notify(format?`${FORMATS[format]} recognised. Draw it instantly, free.`:'Document loaded. Generate to update your diagram.');}
 async function uploadPicture(file?:File){
  if(!file||busy||readingPicture)return;setError('');setReadingPicture(true);
  try{
   if(file.size>MAX_IMAGE_BYTES)throw new Error('Use a PNG, JPEG or WebP under 4 MB.');
   const dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Could not read this picture. Try another file.'));reader.readAsDataURL(file)});
   const checked=checkImage(dataUrl);const preview=new Image();preview.src=checked.dataUrl;try{await preview.decode()}catch{throw new Error('This picture could not be opened. Export it as PNG or JPEG and try again.')}
   setPicture({...checked,name:file.name});setExample('');notify('Picture ready. Generate to read its components and connections.');
  }catch(e){setError(e instanceof Error?e.message:'Could not read this picture.')}finally{setReadingPicture(false)}
 }
 async function importGithub(pick?:string){setError('');setImporting(true);try{const r=await fetch('/api/github',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pick?{url:github,pick}:{url:github})});const data:any=await r.json();if(!r.ok)throw new Error(data.error);setAlternatives(pick?alternatives:Array.isArray(data.alternatives)?data.alternatives:[]);setText(data.document);setFilename(data.name);setSource(data.source);setExample('');setMode('document');
  // A diagram source found in the repository is drawn here, like a pasted one: no wallet, no model call.
  if(data.format&&data.format in FORMATS){const {importSource}=await import('@/lib/import');const result=importSource(data.document,data.files?.[0]??data.name);arrive(result.architecture);
   notify(`Drawn from ${data.name} (${FORMATS[result.format]}) instantly. No credit used.${result.warnings.length?` ${result.warnings.length} note${result.warnings.length>1?'s':''} in the diagram details.`:''}`);track('import');return;}
  notify(data.selection==='architecture sections'?'Architecture sections extracted from README. Ready to generate.':'Document imported. Ready to generate.');}catch(e){setError(e instanceof Error?e.message:'Import failed.')}finally{setImporting(false)}}
 const handle:TabHandle={
  openSource(next){if(next)setMode(next==='file'?'document':next);setSourceRequest(n=>n+1);setError('');},
  loadExample,
  loadDraft(d){arrive(d.architecture);setText(d.text);setFilename(d.filename);setMode('document');setSource('');setExample('');},
  openProject(p,message){setSnapshot(null);setRemixProject(p);setArchitecture(p.architecture);setTitle(p.architecture.title);setExample('');if(message)notify(message);},
  generate,
  project:()=>mine.current,
  park(){if(mine.current)setSnapshot(mine.current);},
  rename(t){setRenameReq(r=>({title:t,nonce:(r?.nonce||0)+1}));},
 };
 const latest=useRef(handle);
 useEffect(()=>{latest.current=handle;});
 const proxy=useMemo<TabHandle>(()=>({openSource:m=>latest.current.openSource(m),loadExample:i=>latest.current.loadExample(i),loadDraft:d=>latest.current.loadDraft(d),openProject:(p,m)=>latest.current.openProject(p,m),generate:()=>latest.current.generate(),project:()=>latest.current.project(),park:()=>latest.current.park(),rename:t=>latest.current.rename(t)}),[]);
 useEffect(()=>{register(id,proxy);return()=>register(id,null);},[id,proxy,register]);
 const done=useRef(0);
 useEffect(()=>{if(!command||command.tab!==id||command.nonce===done.current)return;done.current=command.nonce;command.run(proxy);},[command,id,proxy]);
 useEffect(()=>{onState(id,{title:title||architecture.title,drawing,empty:!architecture.nodes.length&&!remixProject,failed:!!error});},[id,title,architecture,drawing,remixProject,error,onState]);
 const onTitle=useCallback((t:string)=>setTitle(t),[]);
 // The source panel: one box for text and files (a dropped picture goes to Image), a repo field, a picture drop,
 // four examples, and one line under the button. Everything else is in the placeholder or the privacy note.
 const [dragging,setDragging]=useState(false),modeIndex=Math.max(0,MODES.findIndex(([v])=>v===mode));
 function drop(file?:File){setDragging(false);if(!file)return;if(/^image\//.test(file.type)){setMode('image');void uploadPicture(file);}else void upload(file);}
 const max=detected?200000:MAX_CHARS,ready=mode==='image'?!!picture:mode==='document'&&text.trim().length>=80;
 const sourcePanel=(<aside className="source-panel">
    <div className="source-modes" role="tablist" aria-label="Architecture source" style={{'--i':modeIndex} as CSSProperties}>
     <span className="source-modes-thumb" aria-hidden="true"/>
     {MODES.map(([v,label])=><button key={v} type="button" role="tab" aria-selected={mode===v} disabled={busy||readingPicture} onClick={()=>{setMode(v);setError('');}}>{label}</button>)}
    </div>
    <input ref={input} type="file" accept=".md,.mdx,.txt,.mmd,.mermaid,.archie,.yml,.yaml,.json,.tf" hidden onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/>
    <input ref={pictureInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{void uploadPicture(e.target.files?.[0]);e.target.value=''}}/>
    <div className="source-content" key={mode} aria-busy={readingPicture||importing}>
    {mode==='document'&&<>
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
    {mode==='github'&&<form className="source-repo" onSubmit={e=>{e.preventDefault();if(github&&!importing)void importGithub();}}>
     <label htmlFor={`github-url-${id}`}><GitBranch size={14}/>Public GitHub repository</label>
     <div className="source-repo-row"><Input disabled={busy||importing} id={`github-url-${id}`} placeholder="github.com/owner/repo" value={github} onChange={e=>{setGithub(e.target.value);setAlternatives([])}}/><Button type="submit" variant="outline" disabled={!github||importing||busy}>{importing?<LoaderCircle className="spin"/>:<ArrowRight/>}<span className="sr-only">Import repository</span></Button></div>
     <p className="source-hint">We read architecture.md or the README. Mermaid and Archie files draw instantly.</p>
    </form>}
    {mode==='image'&&<div className={`picture-panel${dragging?' is-dragging':''}`} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);void uploadPicture(e.dataTransfer.files[0])}}>
     {picture?<><div className="picture-preview"><img src={picture.dataUrl} alt="Your uploaded architecture diagram"/></div><div className="picture-meta"><strong title={picture.name}>{picture.name}</strong><span>{picture.width} × {picture.height}</span><button type="button" disabled={busy||readingPicture} onClick={()=>pictureInput.current?.click()}>Replace</button><button type="button" disabled={busy||readingPicture} onClick={()=>setPicture(null)}>Remove</button></div></>
     :<button type="button" className="picture-drop" disabled={busy||readingPicture} onClick={()=>pictureInput.current?.click()}><Upload size={22}/><strong>{readingPicture?'Opening picture…':'Drop a whiteboard, screenshot or sketch'}</strong><small>PNG, JPEG or WebP, up to 4 MB</small></button>}
    </div>}
    </div>
    <div className="source-examples" role="group" aria-label="Examples"><span>Or start from an example</span>{EXAMPLES.map(e=><button key={e.id} type="button" className="source-chip" aria-pressed={example===e.id} disabled={busy||importing||readingPicture} onClick={()=>void loadExample(e.id)}>{e.name}</button>)}</div>
    <div className="source-go">
     {error&&<div className="error" role="alert">{error}<Button variant="ghost" size="icon-xs" aria-label="Dismiss error" onClick={()=>setError('')}><X size={14}/></Button></div>}
     {detected&&mode==='document'?<Button className="generate-button" onClick={drawInstant} disabled={busy||importing||readingPicture}>{busy?<LoaderCircle className="spin"/>:<Zap size={16}/>}{busy?'Drawing…':'Draw it · instant, free'}{!busy&&<ArrowRight className="generate-arrow" size={16}/>}</Button>
     :<Button className="generate-button" onClick={generate} disabled={busy||importing||readingPicture||!ready}>{busy?<LoaderCircle className="spin"/>:<Sparkles size={16}/>}{busy?'Drawing your diagram…':!me?.signedIn?'Draw it · sign in':creditBalance>0?'Draw it · 1 credit':'Draw it · choose a plan'}{!busy&&<ArrowRight className="generate-arrow" size={16}/>}</Button>}
     <p className="source-note">{detected&&mode==='document'?'Drawn in your browser. No credit, same result every time.':me?.signedIn?'One credit, given back if the diagram fails.':`Sign in to draw with AI: ${tiers.espresso.credits} free a month${me?.launch.remaining?`, plus ${launch.credits} founding credits for the first ${launch.accounts.toLocaleString()} accounts`:''}.`}{' '}<details className="source-privacy"><summary>Privacy</summary><span>OpenAI reads your text or picture to extract the diagram; TypeSafe checks cited lines. Results are cached for retries for 24 hours, then removed.</span></details></p>
    </div>
   </aside>);
 if(!shown)return null;
 return <Suspense fallback={<p className="studio-loading" role="status">Opening your canvas…</p>}><DiagramStudio architecture={architecture} incomingProject={remixProject} restore={snapshot} onTitle={onTitle} rename={renameReq} sourcePanel={sourcePanel} overlay={busy&&buildEvents.length>0?<BuildPreview events={buildEvents} dark={pageTheme==='dark'}/>:null} waiting={drawing&&!buildEvents.length} sourceRequest={sourceRequest} active={active} pageTheme={pageTheme} onPageThemeChange={onPageThemeChange} onWallet={onWallet} creditLabel={me?.signedIn?`${tiers[me.plan].name} · ${creditBalance}`:'Sign in'} notify={notify} canEdit={canEdit} badge={badge} onUpgrade={onUpgrade} unlock={unlock} projectRef={mine} planChip={planChip}/></Suspense>;
}
