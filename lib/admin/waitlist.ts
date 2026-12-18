import type {Intent} from '../commerce/features.ts';
import type {PaidTier,Interval} from '../commerce/offer.ts';

type Entry={email:string;tier:PaidTier;interval:Interval|'';intent:Intent;source:string;created_at:number;updated_at:number};
const select='SELECT rowid AS id,email,tier,interval,intent,source,created_at,updated_at FROM waitlist';
const size=25;

/** A person can request multiple features. Count addresses separately from distinct requests. */
export async function waitlist(db:D1Database,page=0){
 const offset=Number.isSafeInteger(page*size)&&page>=0?page*size:0;
 const by=async(column:'tier'|'intent'|'source')=>(await db.prepare(
  `SELECT ${column} AS key,COUNT(*) AS count FROM waitlist GROUP BY ${column} ORDER BY count DESC,key`
 ).all<{key:string;count:number}>()).results;
 const [counts,tiers,intents,sources,rows]=await Promise.all([
  db.prepare('SELECT COUNT(DISTINCT email) AS people,COUNT(*) AS requests FROM waitlist').first<{people:number;requests:number}>(),
  by('tier'),by('intent'),by('source'),
  db.prepare(`${select} ORDER BY updated_at DESC,rowid DESC LIMIT ? OFFSET ?`).bind(size+1,offset).all<Entry & {id:number}>(),
 ]);
 return {people:counts!.people,requests:counts!.requests,tiers,intents,sources,entries:rows.results.slice(0,size),more:rows.results.length>size};
}

// A valid email can begin with a spreadsheet formula trigger. Quoting alone won't neutralize it.
const cell=(text:string)=>'"'+(/^[\s=+@-]/u.test(text)?"'":'')+text.replaceAll('"','""')+'"';

/** Bound memory by reading stable ranges of row IDs, starting with the newest signups. */
export function waitlistCsv(db:D1Database){
 const encoder=new TextEncoder();
 const batchSize=500;
 let before=Number.MAX_SAFE_INTEGER;
 return new ReadableStream<Uint8Array>({
  start(controller){
   controller.enqueue(encoder.encode('Email,Plan,Billing,Feature,Source,Joined (UTC),Last request (UTC)\r\n'));
  },
  async pull(controller){
   const {results}=await db.prepare(`${select} WHERE rowid<? ORDER BY rowid DESC LIMIT ?`).bind(before,batchSize).all<Entry & {id:number}>();
   if(results.length){
    const csv=results.map(r=>[r.email,r.tier,r.interval,r.intent,r.source,
     new Date(r.created_at).toISOString(),new Date(r.updated_at).toISOString()].map(cell).join(',')+'\r\n').join('');
    controller.enqueue(encoder.encode(csv));
    before=results[results.length-1].id;
   }
   if(results.length<batchSize)controller.close();
  },
 });
}

/** One launch notice per address even when someone has requested several features. */
export function waitlistEmailsCsv(db:D1Database){
 const encoder=new TextEncoder();
 const batchSize=500;
 let after='';
 return new ReadableStream<Uint8Array>({
  start(controller){controller.enqueue(encoder.encode('Email\r\n'));},
  async pull(controller){
   const {results}=await db.prepare('SELECT DISTINCT email FROM waitlist WHERE email>? ORDER BY email LIMIT ?')
    .bind(after,batchSize).all<{email:string}>();
   if(results.length){
    controller.enqueue(encoder.encode(results.map(r=>cell(r.email)+'\r\n').join('')));
    after=results[results.length-1].email;
   }
   if(results.length<batchSize)controller.close();
  },
 });
}
