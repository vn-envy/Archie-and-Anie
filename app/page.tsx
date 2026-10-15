'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Check} from 'lucide-react';
import {AccountDialog,type Me} from '@/components/marketing/account-dialog';
import {UpgradeDialog} from '@/components/upgrade/upgrade-dialog';
import {PlanChip} from '@/components/upgrade/locks';
import {intents,type Intent} from '@/lib/commerce/features';
import {stash,take,peek} from '@/lib/studio/resume';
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
 // visit once, and open a remixed diagram in the studio.
 useEffect(()=>{const q=new URLSearchParams(window.location.search),ref=q.get('ref'),remix=q.get('remix');
  // Every browser session counts one anonymous visit; a fresh share, download or embed source counts again.
  let counted=false;try{counted=!!sessionStorage.getItem('aa-visit');sessionStorage.setItem('aa-visit','1')}catch{}
  if(ref&&REFS.includes(ref)){let fresh=true;try{fresh=sessionStorage.getItem(REF_KEY)!==ref;sessionStorage.setItem(REF_KEY,ref)}catch{}if(fresh)track('visit');}
  else if(!counted)track('visit');
  if(remix&&/^[a-f0-9]{32}$/.test(remix))void fetch(`/s/${remix}/project.json`).then(async r=>{const data=await r.json() as {error?:string};if(!r.ok)throw new Error(data.error);const {parseProject}=await import('@/lib/studio/project');const next=parseProject(JSON.stringify(data));send(activeRef.current,h=>h.openProject(next,'Remixing a shared diagram. Play and download it free; no AI credit is used.'));window.location.hash='studio';track('remix');}).catch(e=>setMessage(e instanceof Error?e.message:'That shared diagram could not be opened.'));
  if(ref||remix)history.replaceState(null,'',window.location.pathname+window.location.hash);
 },[]);
 useEffect(()=>{document.documentElement.classList.toggle('studio-active',studioOpen);return()=>document.documentElement.classList.remove('studio-active')},[studioOpen]);
 const [walletOpen,setWalletOpen]=useState(false),[creditBalance,setCreditBalance]=useState(0),[me,setMe]=useState<Me|null>(null),[accountReason,setAccountReason]=useState<'credits'|'edit'|null>(null);
 // Editing is gated only once plans are on sale, so the studio stays fully open before launch.
 const canEdit=!me?.checkout||!!me.entitlements.edit,badge=me?me.entitlements.badge:true;
 // Upgrades: one dialog for every paid feature, opened with what was being attempted.
 const [upgrade,setUpgrade]=useState<{open:boolean;intent:Intent}>({open:false,intent:'plan'}),[unlock,setUnlock]=useState<{intent:Intent;nonce:number}|null>(null);
 const [resumeIntent,setResumeIntent]=useState<Intent|null>(null);
 // Read once on arrival: a kept canvas means the upgrade dialog, not the account dialog, greets them.
 const [resuming]=useState(()=>typeof window!=='undefined'&&!!peek()&&new URLSearchParams(window.location.search).has('signed_in'));
 function openUpgrade(intent:Intent){setWalletOpen(false);setUpgrade({open:true,intent});}
 async function refreshMe(){try{const r=await fetch('/api/me',{cache:'no-store'});const m=await r.json() as Me;if(!r.ok)return null;setMe(m);setCreditBalance(m.balance);return m;}catch{return null;}}
 function signInToUpgrade(method:'google'|'github'|'email'){
  const kept=handles.current.get(activeRef.current)?.project();if(kept)stash(kept,upgrade.intent);
  if(method!=='email'){window.location.assign(`/api/auth/${method}`);return;}
  setUpgrade(u=>({...u,open:false}));setAccountReason(null);setWalletOpen(true);
 }
 // Back from GitHub with a kept canvas: restore it, then reopen the upgrade where it stopped.
 useEffect(()=>{const q=new URLSearchParams(window.location.search);if(!q.get('signed_in'))return;const kept=take();if(!kept)return;
  const t=setTimeout(()=>setResumeIntent(kept.intent),0);
  void (async()=>{try{const {parseProject}=await import('@/lib/studio/project');const restored=parseProject(kept.project);send(activeRef.current,h=>h.openProject(restored));window.location.hash='studio';}catch{/* A stale or invalid project is dropped. */}})();
  return()=>clearTimeout(t);
 },[]);
 // Whichever arrives last, the account or the kept intent, reopens the upgrade.
 useEffect(()=>{if(!resumeIntent||!me?.signedIn)return;const t=setTimeout(()=>{setResumeIntent(null);if(me.checkout&&rank(me.plan)<rank(intents[resumeIntent].tier))setUpgrade({open:true,intent:resumeIntent});},0);return()=>clearTimeout(t);},[me,resumeIntent]);
 const resumeAfterWallet=useRef(false),walletFunds=useRef(0);
 useEffect(()=>{if(message){const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t)}},[message]);

 // Studio tabs: each is its own diagram, drawing in parallel up to the plan's limit (Latte 3, Affogato 5).
 const [tabs,setTabs]=useState<{id:string;fresh:boolean}[]>([{id:'first',fresh:false}]),[activeTab,setActiveTab]=useState('first'),[tabStates,setTabStates]=useState<Record<string,TabState&{unseen?:boolean}>>({});
 const handles=useRef(new Map<string,TabHandle>()),activeRef=useRef('first'),resumeTab=useRef<string|null>(null),commandNonce=useRef(0);
 const [command,setCommand]=useState<TabCommand|null>(null);
 /** Runs `run` on a tab once it is mounted (the studio mounts tabs only after its first visit). */
 function send(tab:string,run:(h:TabHandle)=>void){commandNonce.current+=1;setCommand({tab,nonce:commandNonce.current,run});}
 const register=useCallback((id:string,h:TabHandle|null)=>{if(h)handles.current.set(id,h);else handles.current.delete(id);},[]);
 // A tab that finishes drawing while you are elsewhere keeps a dot until you look at it.
 const onTabState=useCallback((id:string,s:TabState)=>setTabStates(m=>{const was=m[id],unseen=!!was?.drawing&&!s.drawing&&!s.failed&&id!==activeRef.current?true:!!was?.unseen;
  return was&&was.title===s.title&&was.drawing===s.drawing&&was.empty===s.empty&&was.failed===s.failed&&!!was.unseen===unseen?m:{...m,[id]:{...s,unseen}};}),[]);
 const tabLimit=!me?.checkout?tiers.affogato.parallel:tiers[me.plan].parallel;
 function activate(id:string){handles.current.get(activeRef.current)?.park();activeRef.current=id;setActiveTab(id);setTabStates(m=>m[id]?.unseen?{...m,[id]:{...m[id],unseen:false}}:m);}
 function selectTab(id:string){if(id!==activeRef.current)activate(id);}
 function newTab(){
  if(tabs.length>=tabLimit){if(me?.checkout&&me.plan!=='affogato')openUpgrade(me.plan==='latte'?'more-tabs':'tabs');else setMessage(`${tabLimit} tabs is the most at once. Close one to open another.`);return;}
  const id=`tab-${Date.now().toString(36)}`;setTabs(t=>[...t,{id,fresh:true}]);activate(id);
 }
 function closeTab(id:string){
  if(tabStates[id]?.drawing&&!window.confirm('This tab is still drawing. Close it anyway? Its credit is given back.'))return;
  const i=tabs.findIndex(t=>t.id===id),rest=tabs.filter(t=>t.id!==id);
  setTabStates(m=>{const next={...m};delete next[id];return next;});
  if(!rest.length){const fresh=`tab-${Date.now().toString(36)}`;setTabs([{id:fresh,fresh:true}]);activeRef.current=fresh;setActiveTab(fresh);return;}
  setTabs(rest);if(id===activeRef.current){const next=rest[Math.min(i,rest.length-1)].id;activeRef.current=next;setActiveTab(next);}
 }
 /** Generation met an empty wallet in a tab: open the plans or the wallet, then carry on in that tab. */
 function needCredits(id:string,how:'upgrade'|'wallet',enabled:boolean){resumeTab.current=id;if(how==='upgrade'){openUpgrade('credits');return;}resumeAfterWallet.current=enabled;setAccountReason('credits');setWalletOpen(true);}
 return <div data-page-theme={pageTheme} className={studioOpen?'studio focus-studio':'v3-host'}>

  {!studioOpen&&<V3Homepage signIn={me?.signIn} pageTheme={pageTheme} onThemeChange={changePageTheme} offer={{accounts:launch.accounts,bonus:launch.credits,latte:tiers.latte.usd.month,affogato:tiers.affogato.usd.month,latteAnnual:perMonth('latte','year'),affogatoAnnual:perMonth('affogato','year'),latteCredits:tiers.latte.credits,affogatoCredits:tiers.affogato.credits,handle:launch.handle,socialUrl:launch.url,contact:offer.contact}} onStudio={source=>{send(activeRef.current,h=>h.openSource(source||'document'));window.location.hash='studio';}} onExample={id=>{void (async()=>{if(personaExamples[id]){const example=personaExamples[id];send(activeRef.current,h=>void h.loadExample(example));}else{const persona=PERSONAS.find(p=>p.id===id),scene=SCENES.find(s=>s.id===persona?.scene);if(!scene)return;const {sceneToArchitecture}=await import('@/lib/marketing/scene');const a=sceneToArchitecture(scene);send(activeRef.current,h=>h.loadDraft({architecture:a,filename:scene.id+'.md',text:`# ${scene.title}\n\nIllustrative workflow template. Adapt it to your own process.\n\n`+a.nodes.map(n=>`${n.label}: ${n.description}`).join('\n')+'\n\n'+a.edges.map(e=>`${a.nodes.find(n=>n.id===e.source)!.label} connects to ${a.nodes.find(n=>n.id===e.target)!.label}.`).join('\n')}));}window.location.hash='studio';})().catch(()=>setMessage('This example could not be opened. Try the studio example picker.'));}} onExport={async(format,scene,options)=>{const [{sceneToArchitecture},{exportDiagram}]=await Promise.all([import('@/lib/marketing/scene'),import('@/lib/studio/export')]);await exportDiagram(sceneToArchitecture(scene),format,{dark:options.theme==='dark',mono:options.mono,speed:options.speed});}} onWallet={()=>setWalletOpen(true)} onLibrary={()=>{window.location.href='/icon-library/index.html';}}/>}
  <div className="studio-shell" hidden={!studioOpen}>{studioVisited&&<>
   <StudioTabs tabs={tabs.map(t=>{const s=tabStates[t.id];return {id:t.id,title:!s?'New diagram':s.empty?(s.drawing?'Drawing…':'New diagram'):s.title||'Untitled diagram',drawing:!!s?.drawing,unseen:!!s?.unseen,failed:!!s?.failed&&!s.drawing};})} active={activeTab} limit={tabLimit} locked={tabs.length>=tabLimit&&!!me?.checkout&&me.plan!=='affogato'} onSelect={selectTab} onClose={closeTab} onNew={newTab} onRename={(id,title)=>handles.current.get(id)?.rename(title)}/>
   <div className="studio-tab-stage" id="studio-tab-panel" role="tabpanel" aria-labelledby={`studio-tab-${activeTab}`}>{tabs.map(t=><StudioTab key={t.id} id={t.id} shown={t.id===activeTab} active={studioOpen&&t.id===activeTab} fresh={t.fresh} command={command} register={register} onState={onTabState} needCredits={needCredits} pageTheme={pageTheme} onPageThemeChange={changePageTheme} me={me} setMe={setMe} creditBalance={creditBalance} setCreditBalance={setCreditBalance} notify={setMessage} track={track} onWallet={()=>{setAccountReason(null);setWalletOpen(true);}} canEdit={canEdit} badge={badge} onUpgrade={openUpgrade} unlock={t.id===activeTab?unlock:null} planChip={me?.checkout?<PlanChip rail plan={me.plan} credits={creditBalance} signedIn={!!me.signedIn} onUpgrade={()=>openUpgrade('plan')} onAccount={()=>{setAccountReason(null);setWalletOpen(true);}}/>:null}/>)}</div>
  </>}</div>
  <AccountDialog quietArrival={resuming} open={walletOpen} reason={accountReason} onOpenChange={open=>{setWalletOpen(open);if(!open)setAccountReason(null);
   // Generation opened the dialog: once there is a credit, carry on drawing instead of making the
   // visitor find the button again.
   if(!open&&resumeAfterWallet.current){resumeAfterWallet.current=false;if(walletFunds.current>0)send(resumeTab.current??activeRef.current,h=>void h.generate());}}} onMe={m=>{setMe(m);setCreditBalance(m.balance);walletFunds.current=m.signedIn?m.balance:0;}}/>
  <UpgradeDialog open={upgrade.open} intent={upgrade.intent} me={me} dark={pageTheme==='dark'} onOpenChange={open=>setUpgrade(u=>({...u,open}))} refresh={refreshMe} onSignIn={signInToUpgrade}
   onComparePlans={()=>{setUpgrade(u=>({...u,open:false}));setAccountReason(null);setWalletOpen(true);}}
   onUnlocked={intent=>{if(intent==='credits'){send(resumeTab.current??activeRef.current,h=>void h.generate());return;}if(intent==='tabs'||intent==='more-tabs'){window.location.hash='studio';newTab();return;}setUnlock({intent,nonce:Date.now()});if(!studioOpen)window.location.hash='studio';}}/>
  {message&&<div className="toast" role="status"><Check size={16}/>{message}</div>}
 </div>
}
