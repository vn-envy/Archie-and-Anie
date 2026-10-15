import {setting} from '@/lib/commerce/runtime';
/** The public pages search engines should know about. Share links are people's own diagrams and stay out. */
const PAGES=['/','/icon-library/index.html','/terms','/privacy','/refund'];
export function GET(request:Request){
 const origin=(setting('SITE_ORIGIN')||new URL(request.url).origin).replace(/\/$/,'');
 const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(p=>` <url><loc>${origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
 return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
}
