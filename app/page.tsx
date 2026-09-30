'use client';
import {useEffect,useMemo,useRef,useState,lazy,Suspense} from 'react';
import {ArrowRight,Check,FileText,GitBranch,Layers,LoaderCircle,Sparkles,Upload,X,ExternalLink,Zap} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Input} from '@/components/ui/input';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
const DiagramStudio=lazy(()=>import('@/components/studio/diagram-studio').then(m=>({default:m.DiagramStudio})));
import {AccountDialog,type Me} from '@/components/marketing/account-dialog';
import {UpgradeDialog} from '@/components/upgrade/upgrade-dialog';
import {PlanChip} from '@/components/upgrade/locks';
import {intents,type Intent} from '@/lib/commerce/features';
import {stash,take,peek} from '@/lib/studio/resume';
import V3Homepage from '@/components/marketing/v3/v3-homepage';
import {PERSONAS,SCENES} from '@/components/marketing/v3/v3-scenes';
import {launch,tiers,offer,rank,perMonth} from '@/lib/commerce/offer';
import {checkImage,MAX_IMAGE_BYTES} from '@/lib/architecture/image';
import {readGeneration} from '@/lib/security/generation-stream';
import {BuildPreview} from '@/components/studio/build-preview';
import type {BuildEvent} from '@/lib/architecture/generate-compact';
import {emptyArchitecture,sampleDocument} from '@/lib/architecture/sample';
import {MAX_CHARS,type Architecture} from '@/lib/architecture/model';
import {detectFormat,FORMATS} from '@/lib/import/detect';
import type {Project} from '@/lib/studio/project';
import type {FunnelEvent} from '@/lib/studio/referrals';
const REF_KEY='aa-ref',REFS=['shared-diagram','download','embed','remix'];
/** Anonymous funnel counts: an event name and the surface that brought the visitor, nothing else. */
function track(event:FunnelEvent){let ref:string|null=null;try{ref=sessionStorage.getItem(REF_KEY)}catch{}void fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ref?{event,ref}:{event}),keepalive:true}).catch(()=>{});}
const personaExamples:Record<string,string>={'plant-engineer':'v3-01-plant-ai-quality','ai-engineer':'v3-01-plant-ai-quality',teacher:'v3-02-teacher-phenology',researcher:'v3-03-researcher-water','sustainability-lead':'v3-04-sustainability-inventory','ops-lead':'v3-05-ops-food-recovery'};
const examples=[{id:'v3-01-plant-ai-quality',name:'Factory · AI quality review'},{id:'v3-02-teacher-phenology',name:'Classroom · fieldwork lesson'},{id:'v3-03-researcher-water',name:'Research · watershed methods'},{id:'v3-04-sustainability-inventory',name:'Sustainability · emissions inventory'},{id:'v3-05-ops-food-recovery',name:'Operations · food recovery'},{id:'cluster-pipeline',name:'Cluster example'},{id:'deno',name:'Deno'},{id:'tauri',name:'Tauri'},{id:'rust-analyzer',name:'rust-analyzer'},{id:'lettuce',name:'Lettuce'},{id:'prometheus',name:'Prometheus'},{id:'dify-deployment',name:'Dify · system'},{id:'dify-ux-flow',name:'Dify · UX'},{id:'dify-execution-flow',name:'Dify · process'},{id:'dify-ai',name:'Dify · AI'}];
export default function Home(){
 const [pageTheme,setPageTheme]=useState<'light'|'dark'>('dark');
 // Components and connections streamed by the compact extractor while it works (G2.1 build-up).
 const [buildEvents,setBuildEvents]=useState<BuildEvent[]>([]);
 useEffect(()=>{try{const saved=localStorage.getItem('aa-page-theme');if(saved==='light'||saved==='dark')setPageTheme(saved)}catch{}},[]);
 function changePageTheme(value:'light'|'dark'){setPageTheme(value);try{localStorage.setItem('aa-page-theme',value)}catch{}}
 const [text,setText]=useState(sampleDocument),[architecture,setArchitecture]=useState<Architecture>(emptyArchitecture),[drawing,setDrawing]=useState(false),[mode,setMode]=useState('document'),[sourceRequest,setSourceRequest]=useState(0),[github,setGithub]=useState(''),[alternatives,setAlternatives]=useState<{label:string;format:string}[]>([]),[busy,setBusy]=useState(false),[importing,setImporting]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[filename,setFilename]=useState('architecture.md'),[source,setSource]=useState(''),[example,setExample]=useState('');
 const [studioVisited,setStudioVisited]=useState(false),[remixProject,setRemixProject]=useState<Project|null>(null);
 const detected=useMemo(()=>mode==='document'||mode==='file'?detectFormat(text,filename):null,[mode,text,filename]);
 const [studioOpen,setStudioOpen]=useState(false),[picture,setPicture]=useState<{dataUrl:string;name:string;width:number;height:number;bytes:number}|null>(null),[readingPicture,setReadingPicture]=useState(false);
 const pictureInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{const sync=()=>{const open=window.location.hash==='#studio';setStudioOpen(open);if(open)setStudioVisited(true);};sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[]);
 // A visitor from a share, download or embed: remember the surface for this session, count the
 // visit once, and open a remixed diagram in the studio.
 useEffect(()=>{const q=new URLSearchParams(window.location.search),ref=q.get('ref'),remix=q.get('remix');
  // Every browser session counts one anonymous visit; a fresh share, download or embed source counts again.
  let counted=false;try{counted=!!sessionStorage.getItem('aa-visit');sessionStorage.setItem('aa-visit','1')}catch{}
  if(ref&&REFS.includes(ref)){let fresh=true;try{fresh=sessionStorage.getItem(REF_KEY)!==ref;sessionStorage.setItem(REF_KEY,ref)}catch{}if(fresh)track('visit');}
  else if(!counted)track('visit');
  if(remix&&/^[a-f0-9]{32}$/.test(remix))void fetch(`/s/${remix}/project.json`).then(async r=>{const data=await r.json() as {error?:string};if(!r.ok)throw new Error(data.error);const {parseProject}=await import('@/lib/studio/project');const next=parseProject(JSON.stringify(data));setRemixProject(next);setArchitecture(next.architecture);setExample('');window.location.hash='studio';setMessage('Remixing a shared diagram. Edits and exports are free.');track('remix');}).catch(e=>setError(e instanceof Error?e.message:'That shared diagram could not be opened.'));
  if(ref||remix)history.replaceState(null,'',window.location.pathname+window.location.hash);
 },[]);
 useEffect(()=>{document.documentElement.classList.toggle('studio-active',studioOpen);return()=>document.documentElement.classList.remove('studio-active')},[studioOpen]);
 const [walletOpen,setWalletOpen]=useState(false),[creditBalance,setCreditBalance]=useState(0),[me,setMe]=useState<Me|null>(null),[accountReason,setAccountReason]=useState<'credits'|'edit'|null>(null);
 // Editing is gated only once plans are on sale, so the studio stays fully open before launch.
 const canEdit=!me?.checkout||!!me.entitlements.edit,badge=me?me.entitlements.badge:true;
 // Upgrades: one dialog for every paid feature, opened with what was being attempted.
 const [upgrade,setUpgrade]=useState<{open:boolean;intent:Intent}>({open:false,intent:'plan'}),[unlock,setUnlock]=useState<{intent:Intent;nonce:number}|null>(null);
 const projectRef=useRef<Project|null>(null),[resumeIntent,setResumeIntent]=useState<Intent|null>(null);
 // Read once on arrival: a kept canvas means the upgrade dialog, not the account dialog, greets them.
 const [resuming]=useState(()=>typeof window!=='undefined'&&!!peek()&&new URLSearchParams(window.location.search).has('signed_in'));
 function openUpgrade(intent:Intent){setWalletOpen(false);setUpgrade({open:true,intent});}
 async function refreshMe(){try{const r=await fetch('/api/me',{cache:'no-store'});const m=await r.json() as Me;if(!r.ok)return null;setMe(m);setCreditBalance(m.balance);return m;}catch{return null;}}
 function signInToUpgrade(method:'github'|'email'){
  if(projectRef.current)stash(projectRef.current,upgrade.intent);
  if(method==='github'){window.location.assign('/api/auth/github');return;}
  setUpgrade(u=>({...u,open:false}));setAccountReason(null);setWalletOpen(true);
 }
 // Back from GitHub with a kept canvas: restore it, then reopen the upgrade where it stopped.
 useEffect(()=>{const q=new URLSearchParams(window.location.search);if(!q.get('signed_in'))return;const kept=take();if(!kept)return;
  const t=setTimeout(()=>setResumeIntent(kept.intent),0);
  void (async()=>{try{const {parseProject}=await import('@/lib/studio/project');setRemixProject(parseProject(kept.project));window.location.hash='studio';}catch{/* A stale or invalid project is dropped. */}})();
  return()=>clearTimeout(t);
 },[]);
 // Whichever arrives last, the account or the kept intent, reopens the upgrade.
 useEffect(()=>{if(!resumeIntent||!me?.signedIn)return;const t=setTimeout(()=>{setResumeIntent(null);if(me.checkout&&rank(me.plan)<rank(intents[resumeIntent].tier))setUpgrade({open:true,intent:resumeIntent});},0);return()=>clearTimeout(t);},[me,resumeIntent]);
 const pendingGeneration=useRef<{inputKey:string;requestId:string}|null>(null),resumeAfterWallet=useRef(false),walletFunds=useRef(0);
 const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(message){const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t)}},[message]);
 async function generate(){if(mode==='image'&&!picture)return;const inputKey=mode==='image'?'image:'+picture!.dataUrl:'text:'+text;const payload=mode==='image'?{image:picture!.dataUrl}:{document:text};setError('');setBusy(true);if(pendingGeneration.current?.inputKey!==inputKey)pendingGeneration.current=null;try{const meResponse=await fetch('/api/me');const account=await meResponse.json() as Me&{error?:string};if(!meResponse.ok)throw new Error(account.error||'Could not check your credits.');setMe(account);setCreditBalance(account.balance||0);if(account.enabled&&account.signedIn&&account.checkout&&account.balance<1&&!pendingGeneration.current){openUpgrade('credits');return;}if(!account.enabled||!account.signedIn||(account.balance<1&&!pendingGeneration.current)){resumeAfterWallet.current=account.enabled;setAccountReason('credits');setWalletOpen(true);return;}pendingGeneration.current??={inputKey,requestId:crypto.randomUUID()};setBuildEvents([]);setDrawing(true);const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:pendingGeneration.current.requestId})});const data:any=await readGeneration(r,(e:BuildEvent)=>setBuildEvents(list=>list.length<200?[...list,e]:list));if(!r.ok||data.error){if(r.status!==409)pendingGeneration.current=null;throw new Error(data.error||'Generation failed.');}pendingGeneration.current=null;setCreditBalance(n=>typeof data.balance==='number'?data.balance:Math.max(0,n-1));setRemixProject(null);setArchitecture(data.architecture);setMessage('Your diagram is ready. Review connections before publishing.');track('generate');}catch(e){setError(e instanceof Error?e.message:'Generation failed.')}finally{setBusy(false);setDrawing(false);setBuildEvents([]);}}
 /** Tier 0: a pasted or uploaded graph source is drawn in the browser. No wallet, no model call. */
 async function drawInstant(){if(!detected)return;setError('');setBusy(true);try{const {importSource}=await import('@/lib/import');const result=importSource(text,filename);setRemixProject(null);setArchitecture(result.architecture);setSource('');
  setMessage(`Drawn from your ${FORMATS[result.format]} instantly. No credit used.${result.warnings.length?` ${result.warnings.length} note${result.warnings.length>1?'s':''} in the diagram details.`:''}`);track('import');}
  catch(e){setError(e instanceof Error?e.message:'This source could not be read.')}finally{setBusy(false)}}
 async function loadExample(id:string){setError('');setImporting(true);try{const [doc,result]=await Promise.all([fetch(`/examples/${id}.md`),fetch(`/examples/${id}${['tauri','prometheus'].includes(id)?'-detailed':''}.json`)]);if(!doc.ok)throw new Error('Example could not be loaded.');setText(await doc.text());setFilename(`${id}/architecture.md`);setExample(id);setMode('document');if(result.ok){const data:any=await result.json();setRemixProject(null);setArchitecture(data.architecture);setSource(data.source);}else setSource('');}catch(e){setError(e instanceof Error?e.message:'Could not load example.')}finally{setImporting(false)}}
 async function upload(file?:File){if(!file||busy)return;setError('');if(!/\.(md|mdx|txt|mmd|mermaid|archie|ya?ml|json|tf)$/i.test(file.name)){setError('Choose a Markdown, text, Mermaid, YAML, JSON or Terraform file.');return;}if(file.size>320000){setError('Use a document under 80,000 characters.');return;}const content=await file.text();if(content.length>MAX_CHARS){setError('Use a document under 80,000 characters.');return;}setText(content);setFilename(file.name);setSource('');setExample('');const format=detectFormat(content,file.name);setMessage(format?`${FORMATS[format]} recognised. Draw it instantly, free.`:'Document loaded. Generate to update your diagram.');}
 async function uploadPicture(file?:File){
  if(!file||busy||readingPicture)return;setError('');setReadingPicture(true);
  try{
   if(file.size>MAX_IMAGE_BYTES)throw new Error('Use a PNG, JPEG or WebP under 4 MB.');
   const dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Could not read this picture. Try another file.'));reader.readAsDataURL(file)});
   const checked=checkImage(dataUrl);const preview=new Image();preview.src=checked.dataUrl;try{await preview.decode()}catch{throw new Error('This picture could not be opened. Export it as PNG or JPEG and try again.')}
   setPicture({...checked,name:file.name});setExample('');setMessage('Picture ready. Generate to read its components and connections.');
  }catch(e){setError(e instanceof Error?e.message:'Could not read this picture.')}finally{setReadingPicture(false)}
 }
 async function importGithub(pick?:string){setError('');setImporting(true);try{const r=await fetch('/api/github',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pick?{url:github,pick}:{url:github})});const data:any=await r.json();if(!r.ok)throw new Error(data.error);setAlternatives(pick?alternatives:Array.isArray(data.alternatives)?data.alternatives:[]);setText(data.document);setFilename(data.name);setSource(data.source);setExample('');setMode('document');
  // A diagram source found in the repository is drawn here, like a pasted one: no wallet, no model call.
  if(data.format&&data.format in FORMATS){const {importSource}=await import('@/lib/import');const result=importSource(data.document,data.files?.[0]??data.name);setRemixProject(null);setArchitecture(result.architecture);
   setMessage(`Drawn from ${data.name} (${FORMATS[result.format]}) instantly. No credit used.${result.warnings.length?` ${result.warnings.length} note${result.warnings.length>1?'s':''} in the diagram details.`:''}`);track('import');return;}
  setMessage(data.selection==='architecture sections'?'Architecture sections extracted from README. Ready to generate.':'Document imported. Ready to generate.');}catch(e){setError(e instanceof Error?e.message:'Import failed.')}finally{setImporting(false)}}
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
 return <div data-page-theme={pageTheme} className={studioOpen?'studio focus-studio':'v3-host'}>

  {!studioOpen&&<V3Homepage pageTheme={pageTheme} onThemeChange={changePageTheme} offer={{accounts:launch.accounts,bonus:launch.credits,latte:tiers.latte.usd.month,affogato:tiers.affogato.usd.month,latteAnnual:perMonth('latte','year'),affogatoAnnual:perMonth('affogato','year'),latteCredits:tiers.latte.credits,affogatoCredits:tiers.affogato.credits,handle:launch.handle,socialUrl:launch.url,contact:offer.contact}} onStudio={source=>{setMode(source||'document');setSourceRequest(n=>n+1);setError('');window.location.hash='studio';}} onExample={id=>{void (async()=>{setError('');if(personaExamples[id]){await loadExample(personaExamples[id]);}else{const persona=PERSONAS.find(p=>p.id===id),scene=SCENES.find(s=>s.id===persona?.scene);if(!scene)return;const {sceneToArchitecture}=await import('@/lib/marketing/scene');const a=sceneToArchitecture(scene);setArchitecture(a);setText(`# ${scene.title}\n\nIllustrative workflow template. Adapt it to your own process.\n\n`+a.nodes.map(n=>`${n.label}: ${n.description}`).join('\n')+'\n\n'+a.edges.map(e=>`${a.nodes.find(n=>n.id===e.source)!.label} connects to ${a.nodes.find(n=>n.id===e.target)!.label}.`).join('\n'));setFilename(scene.id+'.md');setMode('document');setSource('');setExample('');}window.location.hash='studio';})().catch(()=>setMessage('This example could not be opened. Try the studio example picker.'));}} onExport={async(format,scene,options)=>{const [{sceneToArchitecture},{exportDiagram}]=await Promise.all([import('@/lib/marketing/scene'),import('@/lib/studio/export')]);await exportDiagram(sceneToArchitecture(scene),format,{dark:options.theme==='dark',mono:options.mono,speed:options.speed});}} onWallet={()=>setWalletOpen(true)} onLibrary={()=>{window.location.href='/icon-library/index.html';}}/>}
  <div className="studio-shell" hidden={!studioOpen}>{studioVisited&&<Suspense fallback={<p className="studio-loading" role="status">Opening your canvas…</p>}><DiagramStudio architecture={architecture} incomingProject={remixProject} sourcePanel={sourcePanel} overlay={busy&&buildEvents.length>0?<BuildPreview events={buildEvents} dark={pageTheme==='dark'}/>:null} waiting={drawing&&!buildEvents.length} sourceRequest={sourceRequest} active={studioOpen} pageTheme={pageTheme} onPageThemeChange={changePageTheme} onWallet={()=>{setAccountReason(null);setWalletOpen(true);}} creditLabel={me?.signedIn?`${tiers[me.plan].name} · ${creditBalance}`:'Sign in'} notify={setMessage} canEdit={canEdit} badge={badge} onUpgrade={openUpgrade} unlock={unlock} projectRef={projectRef} planChip={me?.checkout?<PlanChip rail plan={me.plan} credits={creditBalance} signedIn={!!me.signedIn} onUpgrade={()=>openUpgrade('plan')} onAccount={()=>{setAccountReason(null);setWalletOpen(true);}}/>:null}/></Suspense>}</div>
  <AccountDialog quietArrival={resuming} open={walletOpen} reason={accountReason} onOpenChange={open=>{setWalletOpen(open);if(!open)setAccountReason(null);
   // Generation opened the dialog: once there is a credit, carry on drawing instead of making the
   // visitor find the button again.
   if(!open&&resumeAfterWallet.current){resumeAfterWallet.current=false;if(walletFunds.current>0)void generate();}}} onMe={m=>{setMe(m);setCreditBalance(m.balance);walletFunds.current=m.signedIn?m.balance:0;}}/>
  <UpgradeDialog open={upgrade.open} intent={upgrade.intent} me={me} dark={pageTheme==='dark'} onOpenChange={open=>setUpgrade(u=>({...u,open}))} refresh={refreshMe} onSignIn={signInToUpgrade}
   onComparePlans={()=>{setUpgrade(u=>({...u,open:false}));setAccountReason(null);setWalletOpen(true);}}
   onUnlocked={intent=>{if(intent==='credits'){void generate();return;}setUnlock({intent,nonce:Date.now()});if(!studioOpen)window.location.hash='studio';}}/>
  {message&&<div className="toast" role="status"><Check size={16}/>{message}</div>}
 </div>
}
