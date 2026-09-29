/** What Cloudflare tells us about a request, reduced to coarse, bounded fields. The IP address is
 *  never read here and nothing is stored per visit: visits only increment daily aggregates, and an
 *  account keeps where it was first seen and the country it was last seen from. */
export type Visitor={country:string;region:string;city:string;timezone:string;colo:string;asOrg:string;device:string;browser:string;os:string};
type CfProperties={country?:unknown;region?:unknown;city?:unknown;timezone?:unknown;colo?:unknown;asOrganization?:unknown};
const clip=(v:unknown,max:number)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,'').trim().slice(0,max):'';

export function deviceOf(ua:string){
 if(!ua)return 'unknown';
 if(/bot|crawl|spider|slurp|headless|preview|facebookexternalhit|curl|wget|python|go-http/i.test(ua))return 'bot';
 if(/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua))return 'tablet';
 if(/mobi|iphone|ipod|android/i.test(ua))return 'mobile';
 return 'desktop';
}
export function browserOf(ua:string){
 return /edg\//i.test(ua)?'Edge':/opr\/|opera/i.test(ua)?'Opera':/samsungbrowser/i.test(ua)?'Samsung':/firefox|fxios/i.test(ua)?'Firefox':/chrome|crios|chromium/i.test(ua)?'Chrome':/safari/i.test(ua)?'Safari':'Other';
}
export function osOf(ua:string){
 return /iphone|ipad|ipod/i.test(ua)?'iOS':/android/i.test(ua)?'Android':/windows/i.test(ua)?'Windows':/cros/i.test(ua)?'ChromeOS':/mac os x|macintosh/i.test(ua)?'macOS':/linux/i.test(ua)?'Linux':'Other';
}
export function visitorFrom(request:Request):Visitor{
 const cf=((request as Request&{cf?:CfProperties}).cf||{}) as CfProperties,ua=request.headers.get('user-agent')||'';
 const country=clip(cf.country,2)||clip(request.headers.get('cf-ipcountry'),2);
 const colo=clip(cf.colo,3)||(/^[a-f0-9]+-([A-Z]{3})$/i.exec(request.headers.get('cf-ray')||'')?.[1]||'');
 return {
  country:/^[A-Z]{2}$/.test(country.toUpperCase())&&country.toUpperCase()!=='XX'&&country.toUpperCase()!=='T1'?country.toUpperCase():'',
  region:clip(cf.region,64),city:clip(cf.city,64),timezone:clip(cf.timezone,48),colo:colo.toUpperCase(),asOrg:clip(cf.asOrganization,80),
  device:deviceOf(ua),browser:browserOf(ua),os:osOf(ua),
 };
}

/** The closed set of daily metrics. Keys are short codes, never free text from a request. */
export const METRICS=['visit.country','visit.device','visit.browser','visit.os','visit.colo','visit.auth'] as const;
export type Metric=(typeof METRICS)[number];
export async function bump(db:D1Database,entries:[Metric,string][],now=Date.now()){
 const day=Math.floor(now/86400000);
 await db.batch(entries.filter(([,k])=>k).map(([m,k])=>db.prepare('INSERT INTO metrics_daily(day,metric,key,count) VALUES(?,?,?,1) ON CONFLICT(day,metric,key) DO UPDATE SET count=count+1').bind(day,m,k.slice(0,32))));
}
export async function recordVisit(db:D1Database,request:Request,signedIn:boolean){
 const v=visitorFrom(request);
 await bump(db,[['visit.country',v.country||'unknown'],['visit.device',v.device],['visit.browser',v.browser],['visit.os',v.os],['visit.colo',v.colo||'unknown'],['visit.auth',signedIn?'signed-in':'anonymous']]);
}
/** First-seen context is kept; last-seen time and country refresh at most once an hour. */
export async function touchAccount(db:D1Database,accountId:string,request:Request,now=Date.now()){
 const v=visitorFrom(request);
 await db.prepare(`UPDATE accounts SET last_seen_at=?,last_country=COALESCE(NULLIF(?,''),last_country),
  country=COALESCE(country,NULLIF(?,'')),region=COALESCE(region,NULLIF(?,'')),city=COALESCE(city,NULLIF(?,'')),timezone=COALESCE(timezone,NULLIF(?,'')),
  colo=COALESCE(colo,NULLIF(?,'')),as_org=COALESCE(as_org,NULLIF(?,'')),device=COALESCE(device,?),browser=COALESCE(browser,?),os=COALESCE(os,?)
  WHERE id=? AND (last_seen_at IS NULL OR last_seen_at<?)`)
  .bind(now,v.country,v.country,v.region,v.city,v.timezone,v.colo,v.asOrg,v.device,v.browser,v.os,accountId,now-3600000).run();
}
