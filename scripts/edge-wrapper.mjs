/** The Worker entry scripts/deploy.mjs writes for custom domains. Any www. host is sent to the bare domain with a
 *  301; everything else goes to the app untouched (named exports, such as Durable Objects, pass through). `secure`
 *  (production only) also sends plain http to https, in the same hop as www and on the default port, and adds HSTS
 *  (six months, subdomains) to every response, so a visitor on an old http:// link never meets a site whose sign-in
 *  and POSTs fail the origin check. Anything but GET or HEAD is redirected with 308, which keeps its method and body.
 *  A response that already carries HSTS, and a WebSocket upgrade, are left as they are. */
export const HSTS='max-age=15552000; includeSubDomains';
export const edgeWrapper=(main,secure)=>`import app from './${main}';\nexport * from './${main}';\nconst SECURE=${!!secure},HSTS='${HSTS}';\nexport default {...app,async fetch(request,env,ctx){const url=new URL(request.url);const http=SECURE&&url.protocol==='http:',www=url.hostname.startsWith('www.');if(http){url.protocol='https:';url.port='';}if(www)url.hostname=url.hostname.slice(4);if(http||www)return Response.redirect(url.href,request.method==='GET'||request.method==='HEAD'?301:308);const res=await app.fetch(request,env,ctx);if(!SECURE||res.status===101||res.headers.has('Strict-Transport-Security'))return res;const out=new Response(res.body,res);out.headers.set('Strict-Transport-Security',HSTS);return out;}};\n`;
