/** `code` names the case for a client that acts on it (challenge_required, in_progress, no_credit…); the message stays for people. */
export class HttpError extends Error {status:number;code?:string;constructor(status:number,message:string,code?:string){super(message);this.status=status;this.code=code;}}
export const json=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...extra}});
export const failure=(error:unknown)=>json({error:error instanceof HttpError?error.message:'The service is temporarily unavailable. Please try again.',...(error instanceof HttpError&&error.code?{code:error.code}:{})},error instanceof HttpError?error.status:503);
export function sameOrigin(request:Request,configured?:string){
 const url=new URL(request.url);const local=['localhost','127.0.0.1'].includes(url.hostname);
 const origin=configured||(local?url.origin:'');
 if(!origin||url.origin!==origin||request.headers.get('origin')!==origin||request.headers.get('sec-fetch-site')==='cross-site')throw new HttpError(403,'Please use the Archie & Anie website to make this request.');
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw new HttpError(415,'Expected a JSON request.');
}
export async function boundedText(source:Request|Response,max:number){
 if(Number(source.headers.get('content-length')||0)>max)throw new HttpError(413,'The document or request is too large.');
 const reader=source.body?.getReader();if(!reader)return '';const decoder=new TextDecoder();let total=0,text='';
 try{while(true){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw new HttpError(413,'The document or request is too large.');}text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}finally{reader.releaseLock();}
}
export async function bodyJson(request:Request,max=8192){try{return JSON.parse(await boundedText(request,max)) as Record<string,unknown>;}catch(e){if(e instanceof HttpError)throw e;throw new HttpError(400,'Invalid JSON request.');}}
export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
export async function hash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');}
export async function verifyWebhook(raw:string,headers:Headers,secret:string,now=Date.now()){
 const timestamp=headers.get('webhook-timestamp')||'',id=headers.get('webhook-id')||'';
 if(!/^\d+$/.test(timestamp)||Math.abs(now/1000-Number(timestamp))>300||!id||id.length>200)throw new HttpError(401,'Invalid webhook signature.');
 try{const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(secret.replace(/^whsec_/,'')),c=>c.charCodeAt(0)),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 const message=new TextEncoder().encode(`${id}.${timestamp}.${raw}`);
 for(const signature of (headers.get('webhook-signature')||'').split(' ')){const [version,value]=signature.split(',');if(version==='v1'&&value&&await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(value),c=>c.charCodeAt(0)),message))return;}
 }catch{}throw new HttpError(401,'Invalid webhook signature.');
}
