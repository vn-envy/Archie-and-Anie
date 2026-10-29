import type {Architecture} from '../architecture/model.ts';
import type {Project} from './project.ts';

/** Every studio tab is kept in this browser as it changes, so a reload, a crash, a phone discarding the page or the
 *  sign-in round trip brings the work back: the source (text, file name, README link, picture), the canvas with its
 *  edits, the title, and a draw still waiting on the server. IndexedDB, no dependency; nothing here leaves the browser.
 *  A write waits 600 ms after the last change and is flushed when the page is hidden. Each browser tab keeps its own
 *  set (an id in session storage), so two windows never write over each other; a new window takes over the most
 *  recent set no open window is using, if it was kept for whoever is signed in now. Drafts older than a week are
 *  dropped, and signing out clears them all, so the next person on a shared computer never sees them. */
export type Picture={dataUrl:string;name:string;width:number;height:number;bytes:number};
export type Draft={id:string;shown:boolean;title:string;mode:string;text:string;filename:string;source:string;picture:Picture|null;architecture:Architecture;project:Project|null;pending:{inputKey:string;requestId:string}|null};
/** `v` is the shape of a kept tab: a row of any other shape is never half-read, and is left for the page that wrote
 *  it until it ages out. `owner` stands in for the account signed in when it was written ('' signed out). */
type Row=Draft&{key:string;session:string;at:number;v:number;owner:string};
const DB='aa-drafts',STORE='tabs',WEEK=604800000,V=1,SESSION='aa-draft-session',DRAW='aa-draw-after-sign-in',OWNER='aa-draft-owner',UNLOAD='aa-draft-unload';
let sid='',db:Promise<IDBDatabase>|null=null,channel:BroadcastChannel|null=null,hooked=false,unsaved=false,owner:string|null=null,epoch=0;
const queued=new Map<string,{build:()=>Draft|null;timer?:ReturnType<typeof setTimeout>;writing?:number}>(),dirty=new Set<string>(),listeners=new Set<()=>void>();

// Some Safari builds never answer indexedDB.open: after 3 s it counts as failed (the work stays unsaved, so leaving
// warns, and nothing waits on it for ever), and the next write asks again.
function open(){return db??=new Promise<IDBDatabase>((resolve,reject)=>{setTimeout(()=>reject(new Error('Drafts did not open.')),3000);const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'key'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Drafts are blocked by another tab.'));}).catch(e=>{db=null;throw e;});}
async function tx<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>|void){const t=(await open()).transaction(STORE,mode),r=run(t.objectStore(STORE));return new Promise<T|undefined>((resolve,reject)=>{t.oncomplete=()=>resolve(r?r.result:undefined);t.onerror=t.onabort=()=>reject(t.error);});}
function renew(){sid=crypto.randomUUID();try{sessionStorage.setItem(SESSION,sid);}catch{/* Private mode: one set for this page's life. */}}
function whose(){if(owner===null){try{owner=localStorage.getItem(OWNER)||'';}catch{owner='';}}return owner;}
// Open windows answer with their set's id, so a new window neither takes over a set in use nor shares a duplicated one.
function session(){if(!sid){try{sid=sessionStorage.getItem(SESSION)||'';}catch{}if(!sid)renew();}
 if(!channel&&typeof BroadcastChannel!=='undefined'){channel=new BroadcastChannel(DB);channel.onmessage=e=>{if(e.data?.ask)channel?.postMessage({live:sid,to:e.data.ask});if(e.data?.cleared)forget();};}return sid;}
function others(){const c=channel;if(!c)return Promise.resolve(new Set<string>());const ask=crypto.randomUUID(),live=new Set<string>();const hear=(e:MessageEvent)=>{if(e.data?.to===ask)live.add(e.data.live);};c.addEventListener('message',hear);c.postMessage({ask});return new Promise<Set<string>>(resolve=>setTimeout(()=>{c.removeEventListener('message',hear);resolve(live);},150));}
function mark(id:string,on:boolean){if(on)dirty.add(id);else dirty.delete(id);if(unsaved!==dirty.size>0){unsaved=!unsaved;listeners.forEach(f=>f());}}
function hooks(){if(hooked)return;hooked=true;document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void flushDrafts();});
 addEventListener('pagehide',()=>{keepNow();void flushDrafts();});addEventListener('pageshow',e=>{if(e.persisted)unloaded('');});}
// Firefox drops an IndexedDB write that starts as the page goes, so a reload there lost the changes of the last 600 ms.
// At pagehide the waiting tabs also go to session storage, which is written at once and survives a reload; the next
// read in this browser tab takes them back where they are newer than the kept row. A page that comes back from the
// back-forward cache is alive again and keeps its own tabs, so it drops them.
function keepNow(){const ids=[...queued.keys()].filter(id=>queued.get(id)!.timer||dirty.has(id));if(!ids.length)return;
 try{const rows=ids.flatMap(id=>{const d=queued.get(id)!.build();return d?[{...d,key:`${session()}:${id}`,session:sid,at:Date.now(),v:V,owner:whose()} satisfies Row]:[];});
  if(rows.length)sessionStorage.setItem(UNLOAD,JSON.stringify(rows));}catch{/* Too big for session storage, or none: the write is all there is. */}}
/** The rows keepNow left for this browser tab's set `own` (none for ''), once: they are removed as they are read. */
function unloaded(own:string):Row[]{try{const v=sessionStorage.getItem(UNLOAD);sessionStorage.removeItem(UNLOAD);const rows:unknown=v?JSON.parse(v):[];
 return Array.isArray(rows)?rows.filter((r:Row)=>r&&r.v===V&&r.session===own&&typeof r.key==='string'&&typeof r.at==='number'):[];}catch{return [];}}
// A tab is clean once its last write lands. One that fails (private mode, storage full) stays unsaved, so leaving
// the page still warns; an empty tab has nothing to lose. One that lands after signing out (`epoch`) is dropped.
async function write(id:string){const q=queued.get(id);if(!q)return;clearTimeout(q.timer);q.timer=undefined;q.writing=(q.writing??0)+1;let clean=false;const key=`${session()}:${id}`,at=epoch;
 try{const d=q.build();clean=!d;if(d)await tx('readwrite',s=>{if(at===epoch)s.put({...d,key,session:sid,at:Date.now(),v:V,owner:whose()} satisfies Row);});else await tx('readwrite',s=>s.delete(key));clean=true;}
 catch{/* Kept unsaved, retried with the next change or flush. */}finally{q.writing--;if(clean&&!q.writing&&!q.timer&&queued.get(id)===q)mark(id,false);}}

/** Keep tab `id` after `wait` ms of quiet; `build` reads the tab as it is then (null: nothing worth keeping). */
export function queueDraft(id:string,build:()=>Draft|null,wait=600){hooks();const q=queued.get(id)??{build};q.build=build;clearTimeout(q.timer);q.timer=setTimeout(()=>void write(id),wait);queued.set(id,q);mark(id,true);}
export function flushDrafts(){return Promise.all([...queued.keys()].filter(id=>queued.get(id)!.timer||dirty.has(id)).map(write));}
/** A closed tab: its draft goes too. */
export function dropDraft(id:string){clearTimeout(queued.get(id)?.timer);queued.delete(id);mark(id,false);void tx('readwrite',s=>s.delete(`${session()}:${id}`)).catch(()=>{});}
/** Signing out: every tab kept in this browser goes, in every window. What is on screen stays until the page closes;
 *  a change made after that is kept afresh, as the signed-out visitor's. */
export async function clearDrafts(){forget();channel?.postMessage({cleared:true});drawAfterSignIn(null);try{await tx('readwrite',s=>s.clear());}catch{/* No storage: nothing was kept. */}}
function forget(){epoch++;draftOwner(null);unloaded('');for(const q of queued.values())clearTimeout(q.timer);queued.clear();for(const id of [...dirty])mark(id,false);}
/** Who is signed in, as the page learns it. Each kept tab is marked with them, and a new window takes over only the
 *  tabs kept for whoever was last signed in here, so tabs kept for one account never open for the next person. */
export function draftOwner(account:{name:string;email:string|null}|null|undefined){owner=account?fingerprint(`${account.email}\n${account.name}`):'';try{localStorage.setItem(OWNER,owner);}catch{/* Private mode: this page's own tabs still come back. */}}
/** Whether any change is not yet kept, for the page's leave warning (a useSyncExternalStore source). */
export const draftsUnsaved={subscribe(f:()=>void){listeners.add(f);return()=>{listeners.delete(f);};},get:()=>unsaved};
/** This window's tabs from before a reload or sign-in; a fresh window takes over the newest set nobody has open that
 *  was kept for whoever is signed in.
 *  Storage that never answers (some Safari builds hang opening IndexedDB) gives a fresh studio after 3 s, under a
 *  new set, so nothing written later can touch the one that could not be read. */
export async function restoreDrafts():Promise<Draft[]>{let done=false;
 return Promise.race([read().finally(()=>{done=true;}),new Promise<Draft[]>(resolve=>setTimeout(()=>{if(!done){renew();resolve([]);}},3000))]);
}
async function read():Promise<Draft[]>{
 try{
  const own=session(),rows=((await tx<Row[]>('readonly',s=>s.getAll()))||[]),now=Date.now(),old=rows.filter(r=>!(now-r.at<WEEK));
  const back=unloaded(own).filter(b=>{const i=rows.findIndex(r=>r.key===b.key);if(i>=0&&rows[i].at>=b.at)return false;if(i>=0)rows[i]=b;else rows.push(b);return true;});
  if(back.length)void tx('readwrite',s=>{back.forEach(b=>s.put(b));}).catch(()=>{});
  if(old.length)void tx('readwrite',s=>{old.forEach(r=>s.delete(r.key));}).catch(()=>{});
  const fresh=rows.filter(r=>r.v===V&&now-r.at<WEEK);let mine=fresh.filter(r=>r.session===own);
  if(mine.length){
   // A duplicated browser tab copies session storage: if the set is open elsewhere, carry on under a new one.
   void others().then(live=>{if(!live.has(own))return;renew();for(const id of queued.keys())queueDraft(id,queued.get(id)!.build,0);});
  }else if(fresh.length){
   // This window's own set comes back whoever is signed in (the sign-in round trip changes that); another's only for
   // the same account, or for a signed-out visitor only what was kept signed out.
   const live=await others(),free=fresh.filter(r=>!live.has(r.session)&&r.owner===whose()).sort((a,b)=>b.at-a.at),from=free[0]?.session;
   mine=free.filter(r=>r.session===from);
   if(mine.length)await tx('readwrite',s=>{for(const r of mine){s.delete(r.key);s.put({...r,key:`${own}:${r.id}`,session:own});}});
  }
  return mine.sort((a,b)=>a.id==='first'?-1:b.id==='first'?1:a.id<b.id?-1:1);
 }catch{renew();return [];}
}

/** "Draw it · sign in": the tab to draw in once the visitor is back from GitHub or Google. */
export function drawAfterSignIn(id:string|null){try{if(id)sessionStorage.setItem(DRAW,JSON.stringify({id,at:Date.now()}));else sessionStorage.removeItem(DRAW);}catch{/* Private mode: the draft still comes back, the draw waits for a click. */}}
export function pendingDraw():string|null{try{const v=JSON.parse(sessionStorage.getItem(DRAW)||'null') as {id:string;at:number}|null;return v&&Date.now()-v.at<1800000?v.id:null;}catch{return null;}}
/** A short stand-in for a document or picture, so a kept request ID is only reused for the same input. */
export function fingerprint(s:string){let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36)+'.'+s.length.toString(36);}
