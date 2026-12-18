import {database,setting} from '@/lib/commerce/runtime';
import {failure,json} from '@/lib/security/http';
import {requireAdmin} from '@/lib/admin/auth';
import {waitlist,waitlistCsv,waitlistEmailsCsv} from '@/lib/admin/waitlist';

export async function GET(request:Request){
 try{
  const db=database();
  await requireAdmin(db,request,setting);
  const params=new URL(request.url).searchParams;
  const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
  if(params.get('format')==='csv'){
   const emails=params.get('view')==='emails';
   return new Response(emails?waitlistEmailsCsv(db):waitlistCsv(db),{headers:{...headers,
    'Content-Type':'text/csv; charset=utf-8',
    'Content-Disposition':`attachment; filename="archie-anie-waitlist${emails?'-emails':''}.csv"`,
   }});
  }
  return json(await waitlist(db,Number(params.get('page'))),200,headers);
 }catch(e){return failure(e);}
}
