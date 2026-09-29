import {database,setting} from '@/lib/commerce/runtime';
import {failure} from '@/lib/security/http';
import {requireAdmin} from '@/lib/admin/auth';
import {users,user} from '@/lib/admin/data';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'};
/** Admin only: the account list (search, sort, page) or one account in detail with ?id=. */
export async function GET(request:Request){
 try{
  const db=database();await requireAdmin(db,request,setting);
  const q=new URL(request.url).searchParams,id=q.get('id');
  if(id)return Response.json(await user(db,id),{headers});
  return Response.json(await users(db,{q:q.get('q')||'',page:Number(q.get('page'))||0,sort:q.get('sort')||'recent'}),{headers});
 }catch(e){return failure(e);}
}
