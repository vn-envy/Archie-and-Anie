import {database,setting,present} from '@/lib/commerce/runtime';
import {failure} from '@/lib/security/http';
import {requireAdmin} from '@/lib/admin/auth';
import {overview,workerAnalytics,integrations,rangeOf} from '@/lib/admin/data';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'};
/** Admin only: product telemetry from D1, Worker traffic from Cloudflare, integration status. */
export async function GET(request:Request){
 try{
  const db=database();const admin=await requireAdmin(db,request,setting);
  const range=rangeOf(new URL(request.url).searchParams.get('range'));
  const [data,cloudflare]=await Promise.all([overview(db,range),workerAnalytics(setting,range)]);
  return Response.json({...data,cloudflare,integrations:integrations(setting,present),viewer:{name:admin.name,email:admin.email}},{headers});
 }catch(e){return failure(e);}
}
