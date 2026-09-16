import type {Architecture,Kind} from './model';
import {routeEdges} from './routing.ts';
export const escapeXml=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
export type RenderOptions={animated?:boolean;dark?:boolean;accent?:string;flowId?:string;speed?:number;transparent?:boolean};
export function layout(a:Architecture){
 // Condense cycles before ranking so feedback loops cannot cause unbounded layout.
 const adj=new Map(a.nodes.map(n=>[n.id,a.edges.filter(e=>e.source===n.id).map(e=>e.target)]));
 let index=0;const stack:string[]=[];const on=new Set<string>();const idx=new Map<string,number>();const low=new Map<string,number>();const groups:string[][]=[];
 function visit(id:string){idx.set(id,index);low.set(id,index++);stack.push(id);on.add(id);for(const next of adj.get(id)||[]){if(!idx.has(next)){visit(next);low.set(id,Math.min(low.get(id)!,low.get(next)!));}else if(on.has(next))low.set(id,Math.min(low.get(id)!,idx.get(next)!));}if(low.get(id)===idx.get(id)){const g:string[]=[];let v:string;do{v=stack.pop()!;on.delete(v);g.push(v);}while(v!==id);groups.push(g);}}
 a.nodes.forEach(n=>{if(!idx.has(n.id))visit(n.id);});
 const groupOf=new Map<string,number>();groups.forEach((g,i)=>g.forEach(id=>groupOf.set(id,i)));
 const ranks=new Map<number,number>();function rank(g:number):number{if(ranks.has(g))return ranks.get(g)!;const parents=a.edges.filter(e=>groupOf.get(e.target)===g&&groupOf.get(e.source)!==g).map(e=>groupOf.get(e.source)!);const r=parents.length?1+Math.max(...parents.map(rank)):0;ranks.set(g,r);return r;}
 groups.forEach((_,i)=>rank(i));const max=Math.max(...ranks.values());
 const cols=new Map<number,string[]>();a.nodes.forEach(n=>{const r=ranks.get(groupOf.get(n.id)!)!;const c=max>4?Math.floor(r*4/(max+1)):r;cols.set(c,[...(cols.get(c)||[]),n.id]);});
 const points=new Map<string,{x:number;y:number}>();
 let column=0;[...cols.entries()].sort((a,b)=>a[0]-b[0]).forEach(([,ids])=>{for(let start=0;start<ids.length;start+=3){const group=ids.slice(start,start+3);const col=column++;group.forEach((id,row)=>points.set(id,{x:col*330,y:(row-(group.length-1)/2)*350}));}});
 const xs=[...points.values()].map(p=>p.x),ys=[...points.values()].map(p=>p.y);const minX=Math.min(...xs)-170,minY=Math.min(...ys)-200;
 return {points,width:Math.max(...xs)-minX+170,height:Math.max(...ys)-minY+210,minX,minY};
}
const icons:Record<Kind,string>={
 client:'<rect x="-15" y="-13" width="30" height="22" rx="3"/><path d="M-7 15h14M0 9v6"/>',
 service:'<path d="m-9-9-9 9 9 9M9-9l9 9-9 9M4-13l-8 26"/>',
 database:'<ellipse cy="-10" rx="16" ry="6"/><path d="M-16-10v20c0 8 32 8 32 0v-20M-16 0c0 8 32 8 32 0"/>',
 queue:'<rect x="-20" y="-12" width="10" height="24" rx="2"/><rect x="-5" y="-12" width="10" height="24" rx="2"/><rect x="10" y="-12" width="10" height="24" rx="2"/>',
 storage:'<path d="m0-17 18 9v20L0 21l-18-9V-8Z M-18-8 0 1l18-9M0 1v20M-9-12 9-3"/>',
 external:'<path d="M-10 10h23a9 9 0 0 0 1-18 14 14 0 0 0-26-1A10 10 0 0 0-10 10Z"/>'
};
function lines(text:string,max=21){const words=text.split(/\s+/),out:string[]=[''];for(const word of words){const last=out.length-1;if((out[last]+' '+word).trim().length>max&&out[last])out.push(word);else out[last]+=(out[last]?' ':'')+word;}if(out.length>3)out[2]=out[2].replace(/[.,;:]$/,'')+'…';return out.slice(0,3);}
export function renderSvg(a:Architecture,o:RenderOptions={}){
 const {points,width,height,minX,minY}=layout(a);const accent=/^#[0-9a-f]{6}$/i.test(o.accent||'')?o.accent!:'#7861db';const dark=!!o.dark;const bg=dark?'#171923':'#f8f9fc',fg=dark?'#edf0fb':'#252838',muted=dark?'#959bb3':'#6e7588',edge=dark?'#41465d':'#c9cede',top=dark?'#30364b':'#ffffff',left=dark?'#24293c':'#e9edf5',right=dark?'#1e2334':'#dfe5f0';
 const flow=a.flows.find(f=>f.id===o.flowId)||a.flows[0];const selected=flow?.edgeIds||[];const duration=Math.max(6,selected.length*2.6+1)/(o.speed||1);const animated=!!o.animated;const frame=selected.length+.4;
 const parts=[`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${minX} ${minY} ${width} ${height}" width="${Math.ceil(width)}" height="${Math.ceil(height)}" role="img" aria-labelledby="diagram-title diagram-desc" style="max-width:100%;height:auto"><title id="diagram-title">${escapeXml(a.title)}</title><desc id="diagram-desc">${escapeXml(a.summary)} ${a.edges.map(e=>escapeXml(`${a.nodes.find(n=>n.id===e.source)?.label} → ${a.nodes.find(n=>n.id===e.target)?.label}: ${e.label}.`)).join(' ')}</desc>`,
 `<defs><filter id="shadow" x="-50%" y="-50%" width="200%" height="220%"><feGaussianBlur stdDeviation="9"/></filter><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 8 4 0 8" fill="none" stroke="${edge}" stroke-width="1.4"/></marker><pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="${dark?'#363b4c':'#d8dce7'}"/></pattern></defs><style>text{font-family:Inter,Arial,sans-serif}.aa-packet{opacity:0}@media(prefers-reduced-motion:reduce){.aa-packet,.aa-active{display:none}}</style>`];
 if(!o.transparent)parts.push(`<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${bg}"/><rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="url(#dots)"/>`);
 const paths=routeEdges(a,points);
 a.edges.forEach(e=>{parts.push(`<path data-edge="${escapeXml(e.id)}" id="edge-${escapeXml(e.id)}" d="${paths.get(e.id)}" fill="none" stroke="${edge}" stroke-width="1.6" ${e.inferred?'stroke-dasharray="5 5"':''} marker-end="url(#arrow)"><title>${escapeXml(e.label)}${e.inferred?' (inferred)':''}</title></path>`);});
 a.nodes.forEach((n,i)=>{const p=points.get(n.id)!;parts.push(`<g data-node="${escapeXml(n.id)}" transform="translate(${p.x} ${p.y})"><title>${escapeXml(n.description)}</title><ellipse cy="31" rx="68" ry="28" fill="${dark?'#000':'#7c84a3'}" opacity=".13" filter="url(#shadow)"/><path d="M-76 0 0 39 0 62-76 23Z" fill="${left}" stroke="${edge}" stroke-width=".8"/><path d="M0 39 76 0 76 23 0 62Z" fill="${right}" stroke="${edge}" stroke-width=".8"/><path d="M0-39 76 0 0 39-76 0Z" fill="${top}" stroke="${edge}" stroke-width="1"/><path d="M-53 0 0 27 53 0 0-27Z" fill="${accent}" opacity="${dark?'.17':'.07'}"/><g transform="translate(0 -8)" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[n.kind]}</g><circle cx="0" cy="48" r="2" fill="${accent}"/><text x="0" y="87" text-anchor="middle" font-size="17" font-weight="600" fill="${fg}">${lines(n.label).map((l,j)=>`<tspan x="0" dy="${j?18:0}">${escapeXml(l)}</tspan>`).join('')}</text><text x="0" y="${111+(lines(n.label).length-1)*18}" text-anchor="middle" font-size="10" letter-spacing="1.3" fill="${muted}">${escapeXml(n.kind.toUpperCase())}</text></g>`);});
 if(animated){selected.forEach((id,i)=>{
  const path=paths.get(id),e=a.edges.find(e=>e.id===id);if(!path||!e)return;
  const n=a.nodes.find(n=>n.id===e.target)!,p=points.get(n.id)!;
  const start=(i+.015)/frame,arrival=(i+.48)/frame,lit=(i+.54)/frame,depart=(i+.91)/frame,end=(i+1)/frame;
  const times=`0;${start};${arrival};${depart};${end};1`;
  parts.push(`<circle class="aa-packet" r="4.5" fill="${accent}" stroke="${top}" stroke-width="1.5"><animate attributeName="opacity" values="0;1;1;1;0;0" keyTimes="${times}" dur="${duration}s" repeatCount="indefinite"/><animateMotion dur="${duration}s" repeatCount="indefinite" path="${path}" keyPoints="0;0;1;1;1;1" keyTimes="${times}" calcMode="linear"/></circle>`);
  const pulse=`<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${arrival};${lit};${depart};${end};1" dur="${duration}s" repeatCount="indefinite"/>`;
  parts.push(`<g class="aa-active" data-active-node="${escapeXml(n.id)}" opacity="0" transform="translate(${p.x} ${p.y})">${pulse}<path d="M-76 0 0 39 0 62-76 23Z M0 39 76 0 76 23 0 62Z" fill="${accent}" opacity=".4"/><path d="M0-39 76 0 0 39-76 0Z" fill="${accent}"/><g transform="translate(0 -8)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[n.kind]}</g></g>`);
  const copy=lines(n.description,34);
  parts.push(`<g class="aa-active aa-callout" data-callout="${escapeXml(n.id)}" opacity="0" transform="translate(${p.x} ${p.y-178})" pointer-events="none">${pulse}<rect x="-126" y="0" width="252" height="116" rx="12" fill="${top}" stroke="${accent}" stroke-opacity=".45"/><path d="M-7 116 0 124 7 116" fill="${top}" stroke="${accent}" stroke-opacity=".45"/><circle cx="-108" cy="21" r="3" fill="${accent}"/><text x="-96" y="25" font-size="11" font-weight="600" fill="${accent}">STEP ${i+1} · ${escapeXml(e.label.slice(0,27))}</text><text x="-108" y="48" font-size="13" font-weight="600" fill="${fg}">${escapeXml(n.label.slice(0,30))}</text><text x="-108" y="69" font-size="12" fill="${muted}">${copy.map((l,j)=>`<tspan x="-108" dy="${j?16:0}">${escapeXml(l)}</tspan>`).join('')}</text></g>`);
 });}
 parts.push('</svg>');return parts.join('');
}
export function renderHtml(a:Architecture,o:RenderOptions={}){
 const svg=renderSvg(a,{...o,animated:true});
 return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeXml(a.title)}</title><style>html,body{margin:0;background:${o.dark?'#171923':'#f8f9fc'};font-family:Arial,sans-serif;color:${o.dark?'#edf0fb':'#252838'}}main{max-width:1400px;margin:auto}svg{display:block;width:100%;height:auto}footer{display:flex;align-items:center;justify-content:space-between;padding:14px 24px;gap:16px;font-size:14px}button{font:inherit;color:inherit;background:transparent;border:1px solid #8b8ea3;border-radius:7px;padding:8px 16px;cursor:pointer}@media(prefers-reduced-motion:reduce){.aa-packet{display:none}}</style></head><body><main>${svg}<footer><span>${escapeXml(a.title)} · ${escapeXml(a.flows.find(f=>f.id===o.flowId)?.label||a.flows[0]?.label||'Architecture overview')}</span><button id="play" aria-pressed="false">Pause animation</button></footer></main><script>const svg=document.querySelector('svg'),b=document.getElementById('play');let visible=true;let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;function sync(){const stop=paused||document.hidden||!visible;stop?svg.pauseAnimations():svg.unpauseAnimations();b.textContent=paused?'Play animation':'Pause animation';b.setAttribute('aria-pressed',String(paused))}b.onclick=()=>{paused=!paused;sync()};document.addEventListener('visibilitychange',sync);new IntersectionObserver(es=>{visible=es[0].isIntersecting;sync()}).observe(svg);sync();</script></body></html>`;
}
