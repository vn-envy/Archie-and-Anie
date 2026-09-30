'use client';
import {useCallback,useEffect,useMemo,useRef,useState,lazy,Suspense,type MutableRefObject,type ReactNode} from 'react';
import {ArrowRight,FileText,GitBranch,LoaderCircle,Sparkles,Upload,X,ExternalLink,Zap} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Input} from '@/components/ui/input';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
import type {Me} from '@/components/marketing/account-dialog';
import {BuildPreview} from '@/components/studio/build-preview';
import type {Intent} from '@/lib/commerce/features';
import {tiers} from '@/lib/commerce/offer';
import {checkImage,MAX_IMAGE_BYTES} from '@/lib/architecture/image';
import {readGeneration} from '@/lib/security/generation-stream';
import type {BuildEvent} from '@/lib/architecture/generate-compact';
import {emptyArchitecture,sampleDocument} from '@/lib/architecture/sample';
import {MAX_CHARS,type Architecture} from '@/lib/architecture/model';
import {detectFormat,FORMATS} from '@/lib/import/detect';
import type {Project} from '@/lib/studio/project';
import type {FunnelEvent} from '@/lib/studio/referrals';
const DiagramStudio=lazy(()=>import('@/components/studio/diagram-studio').then(m=>({default:m.DiagramStudio})));
export const examples=[{id:'v3-01-plant-ai-quality',name:'Factory · AI quality review'},{id:'v3-02-teacher-phenology',name:'Classroom · fieldwork lesson'},{id:'v3-03-researcher-water',name:'Research · watershed methods'},{id:'v3-04-sustainability-inventory',name:'Sustainability · emissions inventory'},{id:'v3-05-ops-food-recovery',name:'Operations · food recovery'},{id:'cluster-pipeline',name:'Cluster example'},{id:'deno',name:'Deno'},{id:'tauri',name:'Tauri'},{id:'rust-analyzer',name:'rust-analyzer'},{id:'lettuce',name:'Lettuce'},{id:'prometheus',name:'Prometheus'},{id:'dify-deployment',name:'Dify · system'},{id:'dify-ux-flow',name:'Dify · UX'},{id:'dify-execution-flow',name:'Dify · process'},{id:'dify-ai',name:'Dify · AI'}];

/** What the page can ask of a tab: the homepage's example and source buttons, a remix or kept canvas, and a retry
 *  once credits arrive. Commands wait in `command` until the tab is mounted, so none is lost on first open. */
export type TabHandle={openSource(mode:string):void;loadExample(id:string):Promise<void>;loadDraft(d:{architecture:Architecture;text:string;filename:string}):void;openProject(p:Project,message?:string):void;generate():Promise<void>;project():Project|null;park():void};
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
 const [text,setText]=useState(fresh?'':sampleDocument),[architecture,setArchitecture]=useState<Architecture>(emptyArchitecture),[drawing,setDrawing]=useState(false),[mode,setMode]=useState('document'),[sourceRequest,setSourceRequest]=useState(fresh?1:0),[github,setGithub]=useState(''),[alternatives,setAlternatives]=useState<{label:string;format:string}[]>([]),[busy,setBusy]=useState(false),[importing,setImporting]=useState(false),[error,setError]=useState(''),[filename,setFilename]=useState('architecture.md'),[source,setSource]=useState(''),[example,setExample]=useState('');
 const [remixProject,setRemixProject]=useState<Project|null>(null),[snapshot,setSnapshot]=useState<Project|null>(null),[title,setTitle]=useState('');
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
  openSource(next){if(next)setMode(next);setSourceRequest(n=>n+1);setError('');},
  loadExample,
  loadDraft(d){arrive(d.architecture);setText(d.text);setFilename(d.filename);setMode('document');setSource('');setExample('');},
  openProject(p,message){setSnapshot(null);setRemixProject(p);setArchitecture(p.architecture);setTitle(p.architecture.title);setExample('');if(message)notify(message);},
  generate,
  project:()=>mine.current,
  park(){if(mine.current)setSnapshot(mine.current);},
 };
 const latest=useRef(handle);
 useEffect(()=>{latest.current=handle;});
 const proxy=useMemo<TabHandle>(()=>({openSource:m=>latest.current.openSource(m),loadExample:i=>latest.current.loadExample(i),loadDraft:d=>latest.current.loadDraft(d),openProject:(p,m)=>latest.current.openProject(p,m),generate:()=>latest.current.generate(),project:()=>latest.current.project(),park:()=>latest.current.park()}),[]);
 useEffect(()=>{register(id,proxy);return()=>register(id,null);},[id,proxy,register]);
 const done=useRef(0);
 useEffect(()=>{if(!command||command.tab!==id||command.nonce===done.current)return;done.current=command.nonce;command.run(proxy);},[command,id,proxy]);
 useEffect(()=>{onState(id,{title:title||architecture.title,drawing,empty:!architecture.nodes.length&&!remixProject,failed:!!error});},[id,title,architecture,drawing,remixProject,error,onState]);
 const onTitle=useCallback((t:string)=>setTitle(t),[]);
 const sourcePanel=(<aside className="source-panel">
    <div className="panel-title"><span className="step-number">01</span><h2>What you bring</h2></div>
    <Tabs value={mode} onValueChange={v=>{setMode(v);setError('')}}><TabsList className="source-tabs" aria-label="Architecture source"><TabsTrigger disabled={busy||readingPicture} value="document">Paste</TabsTrigger><TabsTrigger disabled={busy||readingPicture} value="file">File</TabsTrigger><TabsTrigger disabled={busy||readingPicture} value="github">Repo</TabsTrigger><TabsTrigger disabled={busy||readingPicture} value="image">Image</TabsTrigger></TabsList></Tabs>
    <input ref={input} type="file" accept=".md,.mdx,.txt,.mmd,.mermaid,.archie,.yml,.yaml,.json,.tf" hidden onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/>
    <input ref={pictureInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{void uploadPicture(e.target.files?.[0]);e.target.value=''}}/>
    <div className="source-content" aria-busy={readingPicture||importing}>
    {(mode==='document'||mode==='file')&&<>
     {mode==='file'&&<div className="upload-zone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void upload(e.dataTransfer.files[0])}}><Button disabled={busy} variant="ghost" onClick={()=>input.current?.click()} className="upload-button"><Upload size={17}/><span>Drop a document or graph file<small>Markdown, Mermaid, compose, Kubernetes, Terraform, OpenAPI, Actions, n8n or Dify</small></span></Button></div>}
     <div className="document-block"><div className="document-bar"><span title={filename}><FileText size={13}/>{filename}</span><span>{detected?FORMATS[detected].toUpperCase():'MARKDOWN'}</span></div><Textarea disabled={busy} className="document-editor" aria-label="Workflow document" spellCheck={false} value={text} maxLength={detected?200000:MAX_CHARS} onChange={e=>{setText(e.target.value);setExample('')}}/><div className="document-meta"><span>{text.length.toLocaleString()} / {detected?'200,000':'80,000'}</span>{source&&<a href={source} target="_blank" rel="noreferrer" aria-label="View source document"><ExternalLink size={14}/></a>}</div></div>
     {alternatives.length>0&&source.startsWith('https://github.com/')&&<div className="github-alternatives"><p className="fine-print">Also found, drawn instantly and free:</p>{alternatives.map(a=><Button key={a.label} size="sm" variant="ghost" disabled={importing||busy} onClick={()=>void importGithub(a.label)}><Zap size={14}/>{a.label} · {FORMATS[a.format as keyof typeof FORMATS]??a.format}</Button>)}</div>}
    </>}
    {mode==='github'&&<div className="github-panel"><GitBranch size={26}/><h3>Start with your repository</h3><p>We read the repository’s architecture.md or README.md to build the diagram. An Archie or Mermaid architecture file is drawn instantly.</p><label htmlFor="github-url">Public GitHub URL</label><Input disabled={busy||importing} id="github-url" placeholder="https://github.com/owner/repo" value={github} onChange={e=>{setGithub(e.target.value);setAlternatives([])}} onKeyDown={e=>{if(e.key==='Enter'&&github&&!importing)void importGithub()}}/><Button className="import-button" variant="outline" disabled={!github||importing||busy} onClick={()=>void importGithub()}>{importing?<LoaderCircle className="spin"/>:<ArrowRight/>}Import repository</Button><p className="fine-print">Private repository? Paste its architecture document or use the File tab.</p></div>}
    {mode==='image'&&<div className="picture-panel" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void uploadPicture(e.dataTransfer.files[0])}}>
     {picture?<><div className="picture-preview"><img src={picture.dataUrl} alt="Your uploaded architecture diagram"/></div><div className="picture-meta"><strong title={picture.name}>{picture.name}</strong><span>{picture.width} × {picture.height} · {(picture.bytes/1000).toFixed(0)} KB</span></div><div className="picture-actions"><Button variant="outline" size="sm" disabled={busy||readingPicture} onClick={()=>pictureInput.current?.click()}>Replace picture</Button><Button variant="ghost" size="sm" disabled={busy||readingPicture} onClick={()=>{setPicture(null);}}>Remove</Button></div></>:<button type="button" className="picture-drop" disabled={busy||readingPicture} onClick={()=>pictureInput.current?.click()}><Upload size={26}/><strong>{readingPicture?'Opening picture…':'Drop your diagram here'}</strong><span>or choose a picture</span><small>PNG, JPEG or WebP · up to 4 MB</small></button>}
     <p className="picture-hint">A whiteboard, screenshot or sketch. We read what is visible, then turn it into a diagram. Use a clear picture with readable labels.</p><small className="picture-privacy">Uploaded to OpenAI only when you generate.</small>
    </div>}
    </div>
    <div className="source-bottom"><label className="example-select">Or try an example<select aria-label="Load an example workflow" value={example} disabled={busy||importing||readingPicture} onChange={e=>{if(e.target.value)void loadExample(e.target.value)}}><option value="">Choose an example…</option>{examples.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
    <div className="generate-area">{error&&<div className="error" role="alert">{error}<Button variant="ghost" size="icon-xs" aria-label="Dismiss error" onClick={()=>setError('')}><X size={14}/></Button></div>}{detected?<><Button className="generate-button" onClick={drawInstant} disabled={busy||importing||readingPicture}>{busy?<LoaderCircle className="spin"/>:<Zap size={17}/>} {busy?'Drawing…':'Draw it · instant, free'}{!busy&&<ArrowRight size={17}/>}</Button><p>{FORMATS[detected]} recognised. Drawn in your browser: no credit, no AI, same result every time.</p></>:<><Button className="generate-button" onClick={generate} disabled={busy||importing||readingPicture||(mode==='image'?!picture:mode==='github'||text.trim().length<80)}>{busy?<LoaderCircle className="spin"/>:<Sparkles size={17}/>} {busy?'Drawing your diagram…':!me?.signedIn?'Draw it · sign in':creditBalance>0?'Draw it · 1 credit':'Draw it · choose a plan'}{!busy&&<ArrowRight size={17}/>}</Button><p>{me?.signedIn?'One AI credit on success; a failed diagram gives it back.':'Sign in to use AI diagrams: the first 2,000 accounts get two free.'} Pasting Mermaid, docker-compose, Kubernetes, Terraform, OpenAPI, Actions, n8n or Dify is instant and free.</p></>}<details className="provider-note"><summary>How your input is processed</summary><p>OpenAI (GPT-6 Luna) extracts the diagram; TypeSafe checks cited source lines. Images are transcribed by the same model first. Results and source excerpts are cached for retries for 24 hours; expired entries are removed during later requests.</p></details></div></div>
   </aside>);
 if(!shown)return null;
 return <Suspense fallback={<p className="studio-loading" role="status">Opening your canvas…</p>}><DiagramStudio architecture={architecture} incomingProject={remixProject} restore={snapshot} onTitle={onTitle} sourcePanel={sourcePanel} overlay={busy&&buildEvents.length>0?<BuildPreview events={buildEvents} dark={pageTheme==='dark'}/>:null} waiting={drawing&&!buildEvents.length} sourceRequest={sourceRequest} active={active} pageTheme={pageTheme} onPageThemeChange={onPageThemeChange} onWallet={onWallet} creditLabel={me?.signedIn?`${tiers[me.plan].name} · ${creditBalance}`:'Sign in'} notify={notify} canEdit={canEdit} badge={badge} onUpgrade={onUpgrade} unlock={unlock} projectRef={mine} planChip={planChip}/></Suspense>;
}
