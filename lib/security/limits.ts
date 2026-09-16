import {HttpError} from './http.ts';
export async function rateLimit(db:D1Database,key:string,max:number,seconds:number){
 await db.prepare('DELETE FROM limits WHERE expires<?').bind(Math.floor(Date.now()/1000)-86400).run();
 const expires=(Math.floor(Date.now()/1000/seconds)+1)*seconds;const full=`${key}:${expires}`;
 const row=await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(full,expires).first<{count:number}>();
 if(!row||row.count>max)throw new HttpError(429,'Too many requests. Please wait a few minutes and try again.');
}
