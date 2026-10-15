/** Moderation for public shares (/admin › Shares): open reports grouped by share, the newest shares, a lookup by
 *  id or link, and the storage totals. Reporter detail is free text and is only ever shown as text. */
const rows=async<T>(q:D1PreparedStatement)=>(await q.all<T>()).results;
type Share={id:string;title:string;created_at:number;badge:number;bytes:number;account_id:string|null;email:string|null;name:string|null};
const shareSql='SELECT s.id,s.title,s.created_at,s.badge,s.bytes,s.account_id,a.email,a.name FROM diagram_shares s LEFT JOIN accounts a ON a.id=s.account_id';
export async function moderation(db:D1Database,q=''){
 const id=q.match(/[a-f0-9]{32}/)?.[0]||'';
 // Grouped in SQL, most reported first: a flood of reports (at most OPEN_REPORTS per share) cannot push others out of view.
 const [groups,waiting,recent,totals,found]=await Promise.all([
  rows<{share_id:string;count:number;latest:number;reasons:string}>(db.prepare(`SELECT share_id,COUNT(*) AS count,MAX(created_at) AS latest,GROUP_CONCAT(DISTINCT reason) AS reasons FROM share_reports WHERE status='open' GROUP BY share_id ORDER BY count DESC,latest DESC LIMIT 50`)),
  db.prepare(`SELECT COUNT(DISTINCT share_id) AS n FROM share_reports WHERE status='open'`).first<{n:number}>(),
  rows<Share>(db.prepare(`${shareSql} ORDER BY s.created_at DESC LIMIT 25`)),
  db.prepare('SELECT shares,bytes FROM share_totals WHERE id=1').first<{shares:number;bytes:number}>(),
  id?db.prepare(`${shareSql} WHERE s.id=?`).bind(id).first<Share>():Promise.resolve(null),
 ]);
 const ids=JSON.stringify(groups.map(g=>g.share_id));
 const [shares,open]=groups.length?await Promise.all([
  rows<Share>(db.prepare(`${shareSql} WHERE s.id IN (SELECT value FROM json_each(?))`).bind(ids)),
  rows<{share_id:string;reason:string;detail:string;created_at:number}>(db.prepare(`SELECT share_id,reason,detail,created_at FROM share_reports WHERE status='open' AND share_id IN (SELECT value FROM json_each(?)) ORDER BY created_at DESC`).bind(ids)),
 ]):[[],[]];
 // A share already removed by its owner still shows, so its reports can be closed.
 const reported=groups.map(g=>({id:g.share_id,share:shares.find(s=>s.id===g.share_id)||null,count:g.count,latest:g.latest,reasons:g.reasons.split(','),reports:open.filter(r=>r.share_id===g.share_id).slice(0,5).map(({reason,detail,created_at})=>({reason,detail,created_at}))}));
 return {reported,waiting:waiting?.n||0,recent,totals:totals||{shares:0,bytes:0},found,query:id};
}
/** Closes a share's open reports: 'removed' after a takedown, 'dismissed' when it was fine. */
export async function resolveReports(db:D1Database,id:string,status:'removed'|'dismissed',now=Date.now()){
 return (await db.prepare(`UPDATE share_reports SET status=?,resolved_at=? WHERE share_id=? AND status='open'`).bind(status,now,id).run()).meta.changes;
}
/** The same for every share a sweep took down, in one statement (D1 binds at most 100 values, so the ids go as JSON). */
export async function resolveMany(db:D1Database,ids:string[],status:'removed'|'dismissed',now=Date.now()){
 if(!ids.length)return 0;
 return (await db.prepare(`UPDATE share_reports SET status=?,resolved_at=? WHERE status='open' AND share_id IN (SELECT value FROM json_each(?))`).bind(status,now,JSON.stringify(ids)).run()).meta.changes;
}
