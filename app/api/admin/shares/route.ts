import {database,setting} from '@/lib/commerce/runtime';
import {failure,sameOrigin,bodyJson,HttpError} from '@/lib/security/http';
import {requireAdmin} from '@/lib/admin/auth';
import {moderation,resolveReports} from '@/lib/admin/shares';
import {removeShare} from '@/lib/studio/shares';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'};
/** Admin only: reported and recent public shares, or one by ?q=<id or link>. */
export async function GET(request:Request){
 try{
  const db=database();await requireAdmin(db,request,setting);
  return Response.json(await moderation(db,new URL(request.url).searchParams.get('q')||''),{headers});
 }catch(e){return failure(e);}
}
/** Admin only: take a share down (row, preview, project and renders; its reports close as removed) or dismiss its reports. */
export async function POST(request:Request){
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));const db=database();await requireAdmin(db,request,setting);
  const b=await bodyJson(request),id=typeof b.id==='string'?b.id:'';
  if(!/^[a-f0-9]{32}$/.test(id)||!['remove','dismiss'].includes(b.action as string))throw new HttpError(400,'Choose a share and an action.');
  const removed=b.action==='remove'?await removeShare(id):false;
  const closed=await resolveReports(db,id,b.action==='remove'?'removed':'dismissed');
  return Response.json({removed,closed},{headers});
 }catch(e){return failure(e);}
}
