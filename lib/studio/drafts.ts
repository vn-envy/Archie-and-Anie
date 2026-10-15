import type {Architecture} from '../architecture/model.ts';
import type {Project} from './project.ts';

/** Every studio tab is kept in this browser as it changes, so a reload, a crash, a phone discarding the page or the
 *  sign-in round trip brings the work back: the source (text, file name, README link, picture), the canvas with its
 *  edits, the title, and a draw still waiting on the server. IndexedDB, no dependency; nothing here leaves the browser.
 *  A write waits 600 ms after the last change and is flushed when the page is hidden. Each browser tab keeps its own
 *  set (an id in session storage), so two windows never write over each other; a new window takes over the most
 *  recent set no open window is using. Drafts older than a week are dropped. */
export type Picture={dataUrl:string;name:string;width:number;height:number;bytes:number};
export type Draft={id:string;shown:boolean;title:string;mode:string;text:string;filename:string;source:string;picture:Picture|null;architecture:Architecture;project:Project|null;pending:{inputKey:string;requestId:string}|null};
type Row=Draft&{key:string;session:string;at:number};
const DB='aa-drafts',STORE='tabs',WEEK=604800000,SESSION='aa-draft-session',DRAW='aa-draw-after-sign-in';
let sid='',db:Promise<IDBDatabase>|null=null,channel:BroadcastChannel|null=null,hooked=false,unsaved=false;
const queued=new Map<string,{build:()=>Draft|null;timer?:ReturnType<typeof setTimeout>;writing?:number}>(),dirty=new Set<string>(),listeners=new Set<()=>void>();

function open(){return db??=new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'key'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Drafts are blocked by another tab.'));});}
async function tx<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>|void){const t=(await open()).transaction(STORE,mode),r=run(t.objectStore(STORE));return new Promise<T|undefined>((resolve,reject)=>{t.oncomplete=()=>resolve(r?r.result:undefined);t.onerror=t.onabort=()=>reject(t.error);});}
function renew(){sid=crypto.randomUUID();try{sessionStorage.setItem(SESSION,sid);}catch{/* Private mode: one set for this page's life. */}}
// Open windows answer with their set's id, so a new window neither takes over a set in use nor shares a duplicated one.
function session(){if(!sid){try{sid=sessionStorage.getItem(SESSION)||'';}catch{}if(!sid)renew();}
 if(!channel&&typeof BroadcastChannel!=='undefined'){channel=new BroadcastChannel(DB);channel.onmessage=e=>{if(e.data?.ask)channel?.postMessage({live:sid,to:e.data.ask});};}return sid;}
function others(){const c=channel;if(!c)return Promise.resolve(new Set<string>());const ask=crypto.randomUUID(),live=new Set<string>();const hear=(e:MessageEvent)=>{if(e.data?.to===ask)live.add(e.data.live);};c.addEventListener('message',hear);c.postMessage({ask});return new Promise<Set<string>>(resolve=>setTimeout(()=>{c.removeEventListener('message',hear);resolve(live);},150));}
function mark(id:string,on:boolean){if(on)dirty.add(id);else dirty.delete(id);if(unsaved!==dirty.size>0){unsaved=!unsaved;listeners.forEach(f=>f());}}
function hooks(){if(hooked)return;hooked=true;document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void flushDrafts();});addEventListener('pagehide',()=>void flushDrafts());}
// A tab is clean once its last write lands. One that fails (private mode, storage full) stays unsaved, so leaving
// the page still warns; an empty tab has nothing to lose.
async function write(id:string){const q=queued.get(id);if(!q)return;clearTimeout(q.timer);q.timer=undefined;q.writing=(q.writing??0)+1;let clean=false;const key=`${session()}:${id}`;
 try{const d=q.build();clean=!d;if(d)await tx('readwrite',s=>s.put({...d,key,session:sid,at:Date.now()} satisfies Row));else await tx('readwrite',s=>s.delete(key));clean=true;}
 catch{/* Kept unsaved, retried with the next change or flush. */}finally{q.writing--;if(clean&&!q.writing&&!q.timer)mark(id,false);}}

/** Keep tab `id` after `wait` ms of quiet; `build` reads the tab as it is then (null: nothing worth keeping). */
export function queueDraft(id:string,build:()=>Draft|null,wait=600){hooks();const q=queued.get(id)??{build};q.build=build;clearTimeout(q.timer);q.timer=setTimeout(()=>void write(id),wait);queued.set(id,q);mark(id,true);}
export function flushDrafts(){return Promise.all([...queued.keys()].filter(id=>queued.get(id)!.timer||dirty.has(id)).map(write));}
/** A closed tab: its draft goes too. */
export function dropDraft(id:string){clearTimeout(queued.get(id)?.timer);queued.delete(id);mark(id,false);void tx('readwrite',s=>s.delete(`${session()}:${id}`)).catch(()=>{});}
/** Whether any change is not yet kept, for the page's leave warning (a useSyncExternalStore source). */
export const draftsUnsaved={subscribe(f:()=>void){listeners.add(f);return()=>{listeners.delete(f);};},get:()=>unsaved};
/** This window's tabs from before a reload or sign-in; a fresh window takes over the newest set nobody has open.
 *  Storage that never answers (some Safari builds hang opening IndexedDB) gives a fresh studio after 3 s, under a
 *  new set, so nothing written later can touch the one that could not be read. */
export async function restoreDrafts():Promise<Draft[]>{let done=false;
 return Promise.race([read().finally(()=>{done=true;}),new Promise<Draft[]>(resolve=>setTimeout(()=>{if(!done){renew();resolve([]);}},3000))]);
}
async function read():Promise<Draft[]>{
 try{
  const own=session(),rows=((await tx<Row[]>('readonly',s=>s.getAll()))||[]),now=Date.now(),old=rows.filter(r=>!(now-r.at<WEEK));
  if(old.length)void tx('readwrite',s=>{old.forEach(r=>s.delete(r.key));}).catch(()=>{});
  const fresh=rows.filter(r=>now-r.at<WEEK);let mine=fresh.filter(r=>r.session===own);
  if(mine.length){
   // A duplicated browser tab copies session storage: if the set is open elsewhere, carry on under a new one.
   void others().then(live=>{if(!live.has(own))return;renew();for(const id of queued.keys())queueDraft(id,queued.get(id)!.build,0);});
  }else if(fresh.length){
   const live=await others(),free=fresh.filter(r=>!live.has(r.session)).sort((a,b)=>b.at-a.at),from=free[0]?.session;
   mine=free.filter(r=>r.session===from);
   if(mine.length)await tx('readwrite',s=>{for(const r of mine){s.delete(r.key);s.put({...r,key:`${own}:${r.id}`,session:own});}});
  }
  return mine.sort((a,b)=>a.id==='first'?-1:b.id==='first'?1:a.id<b.id?-1:1);
 }catch{return [];}
}

/** "Draw it · sign in": the tab to draw in once the visitor is back from GitHub or Google. */
export function drawAfterSignIn(id:string|null){try{if(id)sessionStorage.setItem(DRAW,JSON.stringify({id,at:Date.now()}));else sessionStorage.removeItem(DRAW);}catch{/* Private mode: the draft still comes back, the draw waits for a click. */}}
export function pendingDraw():string|null{try{const v=JSON.parse(sessionStorage.getItem(DRAW)||'null') as {id:string;at:number}|null;return v&&Date.now()-v.at<1800000?v.id:null;}catch{return null;}}
/** A short stand-in for a document or picture, so a kept request ID is only reused for the same input. */
export function fingerprint(s:string){let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36)+'.'+s.length.toString(36);}
