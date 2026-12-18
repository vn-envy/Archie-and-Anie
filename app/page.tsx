'use client';
import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Check} from 'lucide-react';
import {AccountDialog,type Me} from '@/components/marketing/account-dialog';
import {WaitlistDialog,type WaitlistRequest} from '@/components/upgrade/waitlist-dialog';
import {UpgradeDialog} from '@/components/upgrade/upgrade-dialog';
import {PlanChip} from '@/components/upgrade/locks';
import {intents,type Intent} from '@/lib/commerce/features';
import {stash,take,peek} from '@/lib/studio/resume';
import {restoreDrafts,dropDraft,flushDrafts,draftsUnsaved,draftOwner,drawAfterSignIn,pendingDraw,type Draft} from '@/lib/studio/drafts';
import V3Homepage from '@/components/marketing/v3/v3-homepage';
import {PERSONAS,SCENES} from '@/components/marketing/v3/v3-scenes';
import {launch,tiers,offer,rank,perMonth} from '@/lib/commerce/offer';
import {StudioTab,type TabHandle,type TabCommand,type TabState} from '@/components/studio/studio-tab';
import {StudioTabs} from '@/components/studio/studio-tabs';
import type {FunnelEvent} from '@/lib/studio/referrals';
const REF_KEY='aa-ref',REFS=['shared-diagram','download','embed','remix'];
/** Anonymous funnel counts: an event name and the surface that brought the visitor, nothing else. */
function track(event:FunnelEvent){let ref:string|null=null;try{ref=sessionStorage.getItem(REF_KEY)}catch{}void fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ref?{event,ref}:{event}),keepalive:true}).catch(()=>{});}
const personaExamples:Record<string,string>={'plant-engineer':'v3-01-plant-ai-quality','ai-engineer':'v3-01-plant-ai-quality',teacher:'v3-02-teacher-phenology',researcher:'v3-03-researcher-water','sustainability-lead':'v3-04-sustainability-inventory','ops-lead':'v3-05-ops-food-recovery'};
export default function Home(){
 const [pageTheme,setPageTheme]=useState<'light'|'dark'>('dark');
 useEffect(()=>{try{const saved=localStorage.getItem('aa-page-theme');if(saved==='light'||saved==='dark')setPageTheme(saved)}catch{}},[]);
 function changePageTheme(value:'light'|'dark'){setPageTheme(value);try{localStorage.setItem('aa-page-theme',value)}catch{}}
 const [studioVisited,setStudioVisited]=useState(false),[message,setMessage]=useState('');
 const [studioOpen,setStudioOpen]=useState(false);
 useEffect(()=>{const sync=()=>{const open=window.location.hash==='#studio';setStudioOpen(open);if(open)setStudioVisited(true);};sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[]);
 // A visitor from a share, download or embed: remember the surface for this session, count the
 // visit once, and open a remixed diagram in the studio. The last visit's tabs are read first.
 useEffect(()=>{void restore();const q=new URLSearchParams(window.location.search),ref=q.get('ref'),remix=q.get('remix');
  // Every browser session counts one anonymous visit; a fresh share, download or embed source counts again.
  let counted=false;try{counted=!!sessionStorage.getItem('aa-visit');sessionStorage.setItem('aa-visit','1')}catch{}
  if(ref&&REFS.includes(ref)){let fresh=true;try{fresh=sessionStorage.getItem(REF_KEY)!==ref;sessionStorage.setItem(REF_KEY,ref)}catch{}if(fresh)track('visit');}
  else if(!counted)track('visit');
  if(remix&&/^[a-f0-9]{32}$/.test(remix))void fetch(`/s/${remix}/project.json`).then(async r=>{const data=await r.json() as {error?:string};if(!r.ok)throw new Error(data.error);const {parseProject}=await import('@/lib/studio/project');const next=parseProject(JSON.stringify(data));send(place(),h=>h.openProject(next,'Remixing a shared diagram. Play and download it free; no AI credit is used.'));window.location.hash='studio';track('remix');}).catch(e=>setMessage(e instanceof Error?e.message:'That shared diagram could not be opened.'));
  if(ref||remix)history.replaceState(null,'',window.location.pathname+window.location.hash);
 // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival
 },[]);
 useEffect(()=>{document.documentElement.classList.toggle('studio-active',studioOpen);return()=>document.documentElement.classList.remove('studio-active')},[studioOpen]);
 const [walletOpen,setWalletOpen]=useState(false),[creditBalance,setCreditBalance]=useState(0),[me,setMe]=useState<Me|null>(null),[accountReason,setAccountReason]=useState<'credits'|'edit'|null>(null);
 // Editing is gated only once plans are in force, so the studio stays fully open before launch (pausing sales keeps the gates).
 const canEdit=!me?.plans||!!me.entitlements.edit,badge=me?me.entitlements.badge:true;
 // Upgrades: one dialog for every paid feature, opened with what was being attempted.
 const [waitlist,setWaitlist]=useState<WaitlistRequest|null>(null);
 const [upgrade,setUpgrade]=useState<{open:boolean;intent:Intent}>({open:false,intent:'plan'}),[unlock,setUnlock]=useState<{intent:Intent;nonce:number}|null>(null);
 const [resumeIntent,setResumeIntent]=useState<Intent|null>(null);
 // Read once on arrival: a kept canvas means the upgrade dialog, not the account dialog, greets them; a waiting draw just carries on.
 const [resuming]=useState(()=>typeof window!=='undefined'&&!!(peek()||pendingDraw())&&new URLSearchParams(window.location.search).has('signed_in'));
 const [arrival]=useState(()=>typeof window!=='undefined'&&new URLSearchParams(window.location.search).has('signed_in')?pendingDraw():null);
 function openUpgrade(intent:Intent,account=me){
  if(!account){setAccountReason(null);setWalletOpen(true);return;}
  if(!account.checkout){
   if(account.plan==='affogato'||account.held){setAccountReason(intent==='credits'?'credits':null);setWalletOpen(true);return;}
   setWaitlist({source:'studio',intent,tier:account.plan==='latte'?'affogato':intents[intent].tier,interval:null});
   return;
  }
  setWalletOpen(false);setUpgrade({open:true,intent});
 }
 async function refreshMe(){try{const r=await fetch('/api/me',{cache:'no-store'});const m=await r.json() as Me;if(!r.ok)return null;setMe(m);setCreditBalance(m.balance);return m;}catch{return null;}}
 function signInToUpgrade(method:'google'|'github'|'email'){
  const kept=handles.current.get(activeRef.current)?.project();if(kept)stash(kept,upgrade.intent);
  // The kept tabs are written first, but never waited on for long: storage that does not answer must not stop the sign-in.
  if(method!=='email'){void Promise.race([flushDrafts(),new Promise(t=>setTimeout(t,1500))]).finally(()=>window.location.assign(`/api/auth/${method}`));return;}
  setUpgrade(u=>({...u,open:false}));setAccountReason(null);setWalletOpen(true);
 }
 // Back from GitHub with a kept canvas: restore it, then reopen the upgrade where it stopped.
 useEffect(()=>{const q=new URLSearchParams(window.location.search);if(!q.get('signed_in'))return;const kept=take();if(!kept)return;
  const t=setTimeout(()=>setResumeIntent(kept.intent),0);
  // The tabs kept in the browser already hold this canvas; the stash is for a browser that keeps none.
  void (async()=>{try{if((await restore()).length)return;const {parseProject}=await import('@/lib/studio/project');const restored=parseProject(kept.project);send(null,h=>h.openProject(restored));window.location.hash='studio';}catch{/* A stale or invalid project is dropped. */}})();
  return()=>clearTimeout(t);
 // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival
 },[]);
 // Whichever arrives last, the account or the kept intent, reopens the upgrade.
 useEffect(()=>{if(!resumeIntent||!me?.signedIn)return;const t=setTimeout(()=>{setResumeIntent(null);if(!me.held&&rank(me.plan)<rank(intents[resumeIntent].tier))setUpgrade({open:true,intent:resumeIntent});},0);return()=>clearTimeout(t);},[me,resumeIntent]);
 const resumeAfterWallet=useRef(false),walletFunds=useRef(0);
 useEffect(()=>{if(message){const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t)}},[message]);

 // Studio tabs: each is its own diagram, drawing in parallel up to the plan's limit (Latte 3, Affogato 5).
 const [tabs,setTabs]=useState<{id:string;fresh:boolean;draft?:Draft}[]>([{id:'first',fresh:false}]),[activeTab,setActiveTab]=useState('first'),[tabStates,setTabStates]=useState<Record<string,TabState&{unseen?:boolean}>>({});
 const handles=useRef(new Map<string,TabHandle>()),activeRef=useRef('first'),resumeTab=useRef<string|null>(null),commandNonce=useRef(0);
 // Commands queue (the last ten), so two sent together, such as a remix and the draw after sign-in, both arrive.
 const [commands,setCommands]=useState<TabCommand[]>([]);
 // The last visit's tabs come back before any tab mounts or takes a command (lib/studio/drafts.ts).
 const restoring=useRef<Promise<string[]>|null>(null),[restored,setRestored]=useState(false),[restoredTabs,setRestoredTabs]=useState(0);
 /** Reads the kept tabs once, on arrival; resolves to the ids that came back. A draft is re-read like a saved project,
  *  and one that no longer parses keeps its source but not its canvas. */
 function restore(){return restoring.current??=(async()=>{let ids:string[]=[];try{
  const list=(await restoreDrafts()).slice(-tiers.affogato.parallel);if(list.length){const {parseProject,project}=await import('@/lib/studio/project');
   const parse=(read:()=>unknown)=>{try{return parseProject(JSON.stringify(read()));}catch{return null;}};
   const kept=list.map(d=>({...d,project:d.project&&parse(()=>d.project),architecture:parse(()=>project(d.architecture))?.architecture??{title:'Untitled diagram',summary:'',nodes:[],edges:[],flows:[],boundaries:[],notes:[]}}));
   // A tab with a source but no canvas yet opens on its source, so what came back is on screen.
   const shown=kept.find(d=>d.shown)?.id??kept[0].id;setTabs(kept.map(d=>({id:d.id,fresh:!d.architecture.nodes.length&&!d.project?.architecture.nodes.length,draft:d})));activeRef.current=shown;setActiveTab(shown);ids=kept.map(d=>d.id);}
 }catch{/* Nothing readable: a fresh studio. */}
  setRestored(true);drawAfterSignIn(null);
  // Back from signing in with a draw waiting on it: that tab draws straight away. Otherwise a quiet note once the studio is open.
  if(arrival&&ids.includes(arrival)){resumeTab.current=arrival;send(arrival,h=>void h.generate());setMessage('Signed in. Drawing your diagram now.');}else{if(arrival)setMessage('Signed in.');setRestoredTabs(ids.length);}
  return ids;})();}
 /** Runs `run` on a tab once it is mounted (the studio mounts tabs only after its first visit, and after the kept tabs
  *  are back). No tab means the one on screen; a function picks one from the ids that came back. */
 function send(tab:string|null|((ids:string[])=>string|null),run:(h:TabHandle)=>void){void restore().then(ids=>{const target=typeof tab==='function'?tab(ids):tab;commandNonce.current+=1;const c={tab:target??activeRef.current,nonce:commandNonce.current,run};setCommands(list=>[...list.slice(-9),c]);});}
 useEffect(()=>{if(!studioOpen||!restoredTabs)return;const t=setTimeout(()=>{setRestoredTabs(0);setMessage(restoredTabs>1?'Restored your diagrams.':'Restored your diagram.');},0);return()=>clearTimeout(t);},[studioOpen,restoredTabs]);
 // Leaving warns only while something would be lost: a change not yet kept in this browser, or a diagram still drawing.
 const unsaved=useSyncExternalStore(draftsUnsaved.subscribe,draftsUnsaved.get,()=>false),drawingNow=Object.values(tabStates).some(s=>s.drawing);
 // Checked again as the page goes: a write that landed a moment ago (the site's own sign-in) leaves quietly.
 useEffect(()=>{if(!unsaved&&!drawingNow)return;const before=(e:BeforeUnloadEvent)=>{if(!draftsUnsaved.get()&&!drawingNow)return;void flushDrafts();e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',before);return()=>window.removeEventListener('beforeunload',before);},[unsaved,drawingNow]);
 // Kept tabs are marked with who is signed in, so a new window never opens one person's tabs for the next.
 useEffect(()=>{if(me)draftOwner(me.signedIn?me.account:null);},[me]);
 const register=useCallback((id:string,h:TabHandle|null)=>{if(h)handles.current.set(id,h);else handles.current.delete(id);},[]);
 // A tab that finishes drawing while you are elsewhere keeps a dot until you look at it.
 const onTabState=useCallback((id:string,s:TabState)=>setTabStates(m=>{const was=m[id],unseen=!!was?.drawing&&!s.drawing&&!s.failed&&id!==activeRef.current?true:!!was?.unseen;
  return was&&was.title===s.title&&was.drawing===s.drawing&&was.empty===s.empty&&was.pasted===s.pasted&&was.failed===s.failed&&!!was.unseen===unseen?m:{...m,[id]:{...s,unseen}};}),[]);
 const tabLimit=!me?.plans?tiers.affogato.parallel:tiers[me.plan].parallel;
 function activate(id:string){handles.current.get(activeRef.current)?.park();activeRef.current=id;setActiveTab(id);setTabStates(m=>m[id]?.unseen?{...m,[id]:{...m[id],unseen:false}}:m);}
 function selectTab(id:string){if(id!==activeRef.current)activate(id);}
 function newTab(){
  if(tabs.length>=tabLimit){if(me?.plans&&me.plan!=='affogato')openUpgrade(me.plan==='latte'?'more-tabs':'tabs');else setMessage(`${tabLimit} tab${tabLimit>1?'s':''} is the most at once. Close one to open another.`);return;}
  openTab(true);
 }
 function openTab(fresh=false){const id=`tab-${Date.now().toString(36)}`;setTabs(t=>[...t,{id,fresh}]);activate(id);return id;}
 /** Where something from outside the studio (a remix, a homepage example) opens: beside a diagram or a pasted source
  *  already there, such as one kept from the last visit, rather than over it. Before the kept tabs are back, decided
  *  when they are. */
 function place():string|null|((ids:string[])=>string|null){if(!restored)return ids=>ids.length&&ids.length<tabLimit?openTab():null;
  const s=tabStates[activeRef.current],kept=tabs.find(t=>t.id===activeRef.current)?.draft;return (s?!s.empty||s.drawing||s.pasted:!!kept)&&tabs.length<tabLimit?openTab():null;}
 function closeTab(id:string){
  if(tabStates[id]?.drawing&&!window.confirm('This tab is still drawing. Close it anyway? Its credit is given back.'))return;
  const i=tabs.findIndex(t=>t.id===id),rest=tabs.filter(t=>t.id!==id);dropDraft(id);
  setTabStates(m=>{const next={...m};delete next[id];return next;});
  if(!rest.length){const fresh=`tab-${Date.now().toString(36)}`;setTabs([{id:fresh,fresh:true}]);activeRef.current=fresh;setActiveTab(fresh);return;}
  setTabs(rest);if(id===activeRef.current){const next=rest[Math.min(i,rest.length-1)].id;activeRef.current=next;setActiveTab(next);}
 }
 /** Generation met an empty wallet in a tab: open the plans or the wallet, then carry on in that tab. */
 function needCredits(id:string,account:Me){
  resumeTab.current=id;
  if(account.enabled&&account.signedIn&&(account.checkout||account.plans&&!account.held&&account.plan!=='affogato')){
   openUpgrade('credits',account);return;
  }
  resumeAfterWallet.current=account.enabled;setAccountReason('credits');setWalletOpen(true);
 }
 return <div data-page-theme={pageTheme} className={studioOpen?'studio focus-studio':'v3-host'}>

  {!studioOpen&&<V3Homepage access={me} onWaitlist={(tier,interval)=>setWaitlist({tier,interval,source:'pricing',intent:'plan'})} pageTheme={pageTheme} onThemeChange={changePageTheme} offer={{accounts:launch.accounts,bonus:launch.credits,latte:tiers.latte.usd.month,affogato:tiers.affogato.usd.month,latteAnnual:perMonth('latte','year'),affogatoAnnual:perMonth('affogato','year'),latteCredits:tiers.latte.credits,affogatoCredits:tiers.affogato.credits,handle:launch.handle,socialUrl:launch.url,contact:offer.contact}} onStudio={source=>{send(null,h=>h.openSource(source||'document'));window.location.hash='studio';}} onExample={id=>{void (async()=>{if(personaExamples[id]){const example=personaExamples[id];send(place(),h=>void h.loadExample(example));}else{const persona=PERSONAS.find(p=>p.id===id),scene=SCENES.find(s=>s.id===persona?.scene);if(!scene)return;const {sceneToArchitecture}=await import('@/lib/marketing/scene');const a=sceneToArchitecture(scene);send(place(),h=>h.loadDraft({architecture:a,filename:scene.id+'.md',text:`# ${scene.title}\n\nIllustrative workflow template. Adapt it to your own process.\n\n`+a.nodes.map(n=>`${n.label}: ${n.description}`).join('\n')+'\n\n'+a.edges.map(e=>`${a.nodes.find(n=>n.id===e.source)!.label} connects to ${a.nodes.find(n=>n.id===e.target)!.label}.`).join('\n')}));}window.location.hash='studio';})().catch(()=>setMessage('This example could not be opened. Try the studio example picker.'));}} onExport={async(format,scene,options)=>{const [{sceneToArchitecture},{exportDiagram}]=await Promise.all([import('@/lib/marketing/scene'),import('@/lib/studio/export')]);await exportDiagram(sceneToArchitecture(scene),format,{dark:options.theme==='dark',mono:options.mono,speed:options.speed});}} onWallet={()=>setWalletOpen(true)} onLibrary={()=>{window.location.href='/icon-library/index.html';}}/>}
  <div className="studio-shell" hidden={!studioOpen}>{studioVisited&&!restored&&<p className="studio-loading" role="status">Opening your diagrams…</p>}{studioVisited&&restored&&<>
   <StudioTabs tabs={tabs.map(t=>{const s=tabStates[t.id];return {id:t.id,title:!s?'New diagram':s.empty?(s.drawing?'Drawing…':'New diagram'):s.title||'Untitled diagram',drawing:!!s?.drawing,unseen:!!s?.unseen,failed:!!s?.failed&&!s.drawing};})} active={activeTab} limit={tabLimit} locked={tabs.length>=tabLimit&&!!me?.plans&&me.plan!=='affogato'} onSelect={selectTab} onClose={closeTab} onNew={newTab} onRename={(id,title)=>handles.current.get(id)?.rename(title)}/>
   <div className="studio-tab-stage" id="studio-tab-panel" role="tabpanel" aria-labelledby={`studio-tab-${activeTab}`}>{tabs.map(t=><StudioTab key={t.id} id={t.id} shown={t.id===activeTab} active={studioOpen&&t.id===activeTab} fresh={t.fresh} draft={t.draft} commands={commands} register={register} onState={onTabState} needCredits={needCredits} pageTheme={pageTheme} onPageThemeChange={changePageTheme} me={me} setMe={setMe} creditBalance={creditBalance} setCreditBalance={setCreditBalance} notify={setMessage} track={track} onWallet={()=>{setAccountReason(null);setWalletOpen(true);}} canEdit={canEdit} badge={badge} onUpgrade={openUpgrade} unlock={t.id===activeTab?unlock:null} planChip={me?.plans?<PlanChip rail paused={!me.checkout} plan={me.plan} credits={creditBalance} signedIn={!!me.signedIn} onUpgrade={()=>openUpgrade('plan')} onAccount={()=>{setAccountReason(null);setWalletOpen(true);}}/>:null}/>)}</div>
  </>}</div>
  <AccountDialog onWaitlist={tier=>setWaitlist({source:'account',intent:accountReason??'plan',tier,interval:null})} quietArrival={resuming} open={walletOpen} reason={accountReason} onOpenChange={open=>{setWalletOpen(open);if(!open){setAccountReason(null);drawAfterSignIn(null);}
   // Generation opened the dialog: once there is a credit, carry on drawing instead of making the
   // visitor find the button again.
   if(!open&&resumeAfterWallet.current){resumeAfterWallet.current=false;if(walletFunds.current>0)send(resumeTab.current,h=>void h.generate());}}} onMe={m=>{setMe(m);setCreditBalance(m.balance);walletFunds.current=m.signedIn?m.balance:0;}}/>
  <UpgradeDialog open={upgrade.open} intent={upgrade.intent} me={me} dark={pageTheme==='dark'} onOpenChange={open=>setUpgrade(u=>({...u,open}))} refresh={refreshMe} onSignIn={signInToUpgrade}
   onComparePlans={()=>{setUpgrade(u=>({...u,open:false}));setAccountReason(null);setWalletOpen(true);}}
   onUnlocked={intent=>{if(intent==='credits'){send(resumeTab.current,h=>void h.generate());return;}if(intent==='tabs'||intent==='more-tabs'){window.location.hash='studio';newTab();return;}setUnlock({intent,nonce:Date.now()});if(!studioOpen)window.location.hash='studio';}}/>
  {waitlist&&<WaitlistDialog request={waitlist} initialEmail={me?.account?.email} dark={pageTheme==='dark'}
   onSignIn={waitlist.source==='studio'&&me?.enabled&&!me.signedIn&&Object.values(me.signIn).some(Boolean)?()=>{setWaitlist(null);setAccountReason(null);setWalletOpen(true);}:undefined}
   onClose={()=>setWaitlist(null)}/>}
  {message&&<div className="toast" role="status"><Check size={16}/>{message}</div>}
 </div>
}
