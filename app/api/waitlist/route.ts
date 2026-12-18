import {z} from 'zod';
import {intents} from '@/lib/commerce/features';
import {database,ipLimit,onSale,setting} from '@/lib/commerce/runtime';
import {bodyJson,failure,HttpError,json,sameOrigin} from '@/lib/security/http';

const signup=z.object({
 email:z.string().trim().toLowerCase().max(254).email(),
 tier:z.enum(['latte','affogato']),
 interval:z.enum(['month','year']).nullable(),
 intent:z.string().refine(value=>Object.hasOwn(intents,value)),
 source:z.enum(['pricing','studio','account']),
}).strict();

/** Only an explicit submission records interest. Guests and members get the same response
 * for new and existing entries. No account, credit or payment information is needed. */
export async function POST(request:Request){
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));
  if(onSale())throw new HttpError(409,'Paid plans are available. Refresh to see the plans.');
  await ipLimit(request,'waitlist',20);
  const parsed=signup.safeParse(await bodyJson(request,1024));
  if(!parsed.success)throw new HttpError(400,parsed.error.issues.some(i=>i.path[0]==='email')
   ?'Enter a valid email address.':'Choose a plan and try again.');
  const {email,tier,interval,intent,source}=parsed.data,now=Date.now();
  // NULLs don't conflict in SQLite. Store an unspecified interval as an empty string so
  // retries from a feature prompt are atomic too, without inferring a billing preference.
  await database().prepare(`INSERT INTO waitlist(email,tier,interval,intent,source,created_at,updated_at)
   VALUES(?,?,?,?,?,?,?) ON CONFLICT(email,tier,interval,intent,source)
   DO UPDATE SET updated_at=MAX(updated_at,excluded.updated_at)`)
   .bind(email,tier,interval??'',intent,source,now,now).run();
  return json({ok:true});
 }catch(error){return failure(error);}
}
