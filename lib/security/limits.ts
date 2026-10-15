import {HttpError} from './http.ts';
export async function rateLimit(db:D1Database,key:string,max:number,seconds:number){
 await db.prepare('DELETE FROM limits WHERE expires<?').bind(Math.floor(Date.now()/1000)-86400).run();
 const expires=(Math.floor(Date.now()/1000/seconds)+1)*seconds;const full=`${key}:${expires}`;
 const row=await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(full,expires).first<{count:number}>();
 if(!row||row.count>max)throw new HttpError(429,'Too many requests. Please wait a few minutes and try again.');
}
/** One subscriber's IPv6 network is a /64 they can rotate through freely, so limits count the /64; IPv4 stays whole,
 *  including an IPv4 address written IPv6-style (::ffff:a.b.c.d), which would otherwise share one bucket with all others. */
export const networkOf=(ip:string)=>{const v4=ip.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i)?.[1];if(v4)return v4;if(!ip.includes(':'))return ip;const [head,tail='']=ip.toLowerCase().split('::'),h=head?head.split(':'):[],t=tail?tail.split(':'):[];const groups=ip.includes('::')?[...h,...Array(Math.max(0,8-h.length-t.length)).fill('0'),...t]:h;return groups.slice(0,4).map(g=>g.replace(/^0+(?=.)/,'')||'0').join(':')+'::/64';};
