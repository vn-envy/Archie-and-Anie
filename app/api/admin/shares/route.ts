import {database,setting} from '@/lib/commerce/runtime';
import {failure,sameOrigin,bodyJson,HttpError} from '@/lib/security/http';
import {requireAdmin} from '@/lib/admin/auth';
import {moderation,resolveReports,resolveMany} from '@/lib/admin/shares';
import {removeShare,removeShares} from '@/lib/studio/shares';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'};
/** Admin only: reported and recent public shares, or one by ?q=<id or link>. */
export async function GET(request:Request){
 try{
  const db=database();await requireAdmin(db,request,setting);
  return Response.json(await moderation(db,new URL(request.url).searchParams.get('q')||''),{headers});
 }catch(e){return failure(e);}
}
/** Admin only: take a share down (row, preview, project and renders; its reports close as removed) or dismiss its
 *  reports; or sweep a spam wave: every share one account published, or anonymous shares in a time window. */
export async function POST(request:Request){
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));const db=database();await requireAdmin(db,request,setting);
  const b=await bodyJson(request);if(!b||typeof b!=='object')throw new HttpError(400,'Choose a share and an action.');
  if(b.action==='sweep'){
   const from=Number(b.from),to=Number(b.to),by=typeof b.account==='string'&&/^[\w-]{1,64}$/.test(b.account)?{account:b.account}:Number.isFinite(from)&&Number.isFinite(to)&&from<to?{from,to}:null;
   if(!by)throw new HttpError(400,'Choose an account or a time window.');
   // At most 200 a call; the dashboard repeats while `more`.
   const {ids,more}=await removeShares(by);
   return Response.json({removed:ids.length,closed:await resolveMany(db,ids,'removed'),more},{headers});
  }
  const id=typeof b.id==='string'?b.id:'';
  if(!/^[a-f0-9]{32}$/.test(id)||!['remove','dismiss'].includes(b.action as string))throw new HttpError(400,'Choose a share and an action.');
  const removed=b.action==='remove'?await removeShare(id):false;
  const closed=await resolveReports(db,id,b.action==='remove'?'removed':'dismissed');
  return Response.json({removed,closed},{headers});
 }catch(e){return failure(e);}
}
