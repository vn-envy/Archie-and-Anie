import {env} from 'cloudflare:workers';
import {generateArchitecture} from '@/lib/architecture/generate';
import {MAX_CHARS} from '@/lib/architecture/model';
const buckets=new Map<string,{count:number;reset:number}>();
export async function POST(request:Request){
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return Response.json({error:'Cross-origin generation is not allowed.'},{status:403});
 if(Number(request.headers.get('content-length')||0)>400000)return Response.json({error:'Document is too large.'},{status:413});
 const id=request.headers.get('cf-connecting-ip')||'local';const now=Date.now();if(buckets.size>2000)for(const [key,b] of buckets)if(b.reset<now)buckets.delete(key);
 const bucket=buckets.get(id);if(bucket&&bucket.reset>now&&bucket.count>=12)return Response.json({error:'Please wait a few minutes before generating again.'},{status:429});
 buckets.set(id,{count:bucket&&bucket.reset>now?bucket.count+1:1,reset:bucket&&bucket.reset>now?bucket.reset:now+600000});
 try{const raw=await request.text();if(raw.length>MAX_CHARS+10000)return Response.json({error:'Document is too large.'},{status:413});const body=JSON.parse(raw);if(typeof body.document!=='string')return Response.json({error:'Choose or paste an architecture document.'},{status:400});const key=(env as unknown as Record<string,string>).OPENAI_API_KEY||process.env.OPENAI_API_KEY||'';return Response.json(await generateArchitecture(body.document,key),{headers:{'Cache-Control':'no-store'}});}catch(e){return Response.json({error:e instanceof Error?e.message:'Generation failed. Please try again.'},{status:422,headers:{'Cache-Control':'no-store'}});}
}
