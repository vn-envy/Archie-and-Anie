/** Moderation for public shares (/admin › Shares): open reports grouped by share, the newest shares, a lookup by
 *  id or link, and the storage totals. Reporter detail is free text and is only ever shown as text. */
const rows=async<T>(q:D1PreparedStatement)=>(await q.all<T>()).results;
type Share={id:string;title:string;created_at:number;badge:number;bytes:number;account_id:string|null;email:string|null;name:string|null};
const shareSql='SELECT s.id,s.title,s.created_at,s.badge,s.bytes,s.account_id,a.email,a.name FROM diagram_shares s LEFT JOIN accounts a ON a.id=s.account_id';
export async function moderation(db:D1Database,q=''){
 const id=q.match(/[a-f0-9]{32}/)?.[0]||'';
 const [open,recent,totals,found]=await Promise.all([
  rows<{id:string;share_id:string;reason:string;detail:string;created_at:number}>(db.prepare(`SELECT id,share_id,reason,detail,created_at FROM share_reports WHERE status='open' ORDER BY created_at DESC LIMIT 300`)),
  rows<Share>(db.prepare(`${shareSql} ORDER BY s.created_at DESC LIMIT 25`)),
  db.prepare('SELECT shares,bytes FROM share_totals WHERE id=1').first<{shares:number;bytes:number}>(),
  id?db.prepare(`${shareSql} WHERE s.id=?`).bind(id).first<Share>():Promise.resolve(null),
 ]);
 // One entry per reported share, most reported first; a share already removed by its owner still shows, so its reports can be closed.
 const ids=[...new Set(open.map(r=>r.share_id))].slice(0,50);
 const shares=ids.length?await rows<Share>(db.prepare(`${shareSql} WHERE s.id IN (${ids.map(()=>'?').join(',')})`).bind(...ids)):[];
 const reported=ids.map(sid=>{const list=open.filter(r=>r.share_id===sid);return {id:sid,share:shares.find(s=>s.id===sid)||null,count:list.length,latest:list[0].created_at,reasons:[...new Set(list.map(r=>r.reason))],reports:list.slice(0,5).map(({reason,detail,created_at})=>({reason,detail,created_at}))};}).sort((a,b)=>b.count-a.count||b.latest-a.latest);
 return {reported,recent,totals:totals||{shares:0,bytes:0},found,query:id};
}
/** Closes a share's open reports: 'removed' after a takedown, 'dismissed' when it was fine. */
export async function resolveReports(db:D1Database,id:string,status:'removed'|'dismissed',now=Date.now()){
 return (await db.prepare(`UPDATE share_reports SET status=?,resolved_at=? WHERE share_id=? AND status='open'`).bind(status,now,id).run()).meta.changes;
}
