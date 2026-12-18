'use client';
import {useCallback,useEffect,useMemo,useState,type ReactNode} from 'react';
import {Activity,ArrowDownRight,ArrowUpRight,CheckCircle2,Circle,Cloud,Coffee,Cpu,Download,Flag,Globe2,Monitor,RefreshCw,Search,Sparkles,Users,X,XCircle,Zap,Moon,Sun} from 'lucide-react';
import type {overview,users as listUsers,user as oneUser,workerAnalytics,integrations} from '@/lib/admin/data';
import type {moderation} from '@/lib/admin/shares';
import type {waitlist} from '@/lib/admin/waitlist';
import {intents,type Intent} from '@/lib/commerce/features';
import {TimeChart,StackedBars,BarList,Funnel,Meter,Sparkline,type Row} from './charts';
import './admin.css';

type Overview=Awaited<ReturnType<typeof overview>>&{cloudflare:Awaited<ReturnType<typeof workerAnalytics>>;integrations:ReturnType<typeof integrations>;viewer:{name:string;email:string|null}};
type UserList=Awaited<ReturnType<typeof listUsers>>;
type UserDetail=Awaited<ReturnType<typeof oneUser>>;
type Moderation=Awaited<ReturnType<typeof moderation>>;
type Waitlist=Awaited<ReturnType<typeof waitlist>>;
type Tab='overview'|'users'|'waitlist'|'shares'|'system';

const n=(v:number)=>v.toLocaleString();
const compact=(v:number)=>Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:1}).format(v);
const usd=(v:number)=>v===0?'$0':Math.abs(v)<1?`$${v.toFixed(v<.001?4:3)}`:Intl.NumberFormat(undefined,{style:'currency',currency:'USD',maximumFractionDigits:v<100?2:0}).format(v);
const secs=(ms:number|null|undefined)=>ms==null?'—':ms<1000?`${Math.round(ms)} ms`:`${(ms/1000).toFixed(ms<10000?1:0)} s`;
const date=(ms:number|null|undefined)=>ms?new Date(ms).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'—';
const ago=(ms:number|null|undefined)=>{if(!ms)return 'Never';const s=(Date.now()-ms)/1000;return s<90?'Just now':s<3600?`${Math.round(s/60)} min ago`:s<86400?`${Math.round(s/3600)} h ago`:s<86400*30?`${Math.round(s/86400)} d ago`:date(ms);};
const regions=typeof Intl!=='undefined'&&'DisplayNames' in Intl?new Intl.DisplayNames(['en'],{type:'region'}):null;
const flag=(cc:string)=>/^[A-Z]{2}$/.test(cc)?String.fromCodePoint(...[...cc].map(c=>127397+c.charCodeAt(0))):'🌐';
const country=(cc:string|null|undefined)=>{if(!cc||cc==='unknown')return 'Unknown';try{return regions?.of(cc)||cc;}catch{return cc;}};
const place=(cc:string|null|undefined)=><span className="adm-place"><span aria-hidden="true">{flag(cc||'')}</span>{country(cc)}</span>;
const titleCase=(s:string)=>s.replace(/(^|[-\s])\w/g,m=>m.toUpperCase()).replace(/-/g,' ');

async function get<T>(url:string):Promise<T>{const r=await fetch(url,{cache:'no-store'});if(r.status===404)throw Object.assign(new Error('Not found'),{status:404});const data:unknown=await r.json();if(!r.ok)throw new Error((data as {error?:string}).error||'Could not load the dashboard.');return data as T;}

function Delta({now,prev,invert=false}:{now:number;prev:number;invert?:boolean}){
 if(!prev&&!now)return <span className="adm-delta">No change</span>;
 if(!prev)return <span className="adm-delta is-up"><ArrowUpRight size={13}/>New</span>;
 const d=(now-prev)/prev,up=d>=0;
 return <span className={`adm-delta ${up!==invert?'is-up':'is-down'}`}>{up?<ArrowUpRight size={13}/>:<ArrowDownRight size={13}/>}{Math.abs(Math.round(d*100))}% <small>vs previous</small></span>;
}
function Kpi({icon,label,value,foot,spark,children}:{icon:ReactNode;label:string;value:ReactNode;foot?:ReactNode;spark?:number[];children?:ReactNode}){
 return <article className="adm-kpi"><header><span className="adm-kpi-icon" aria-hidden="true">{icon}</span>{label}</header><strong className="adm-kpi-value">{value}</strong>{children}{spark&&<Sparkline values={spark}/>}{foot&&<footer>{foot}</footer>}</article>;
}
function Card({title,sub,action,children,className=''}:{title:string;sub?:ReactNode;action?:ReactNode;children:ReactNode;className?:string}){
 return <section className={`adm-card ${className}`}><header className="adm-card-head"><div><h2>{title}</h2>{sub&&<p>{sub}</p>}</div>{action}</header>{children}</section>;
}
function Segmented<T extends string|number>({value,options,onChange,label}:{value:T;options:{value:T;label:string}[];onChange:(v:T)=>void;label:string}){
 return <div className="adm-seg" role="radiogroup" aria-label={label}>{options.map(o=><button key={String(o.value)} role="radio" aria-checked={o.value===value} onClick={()=>onChange(o.value)}>{o.label}</button>)}</div>;
}
const planBadge=(plan:string,interval?:string|null)=><span className={`adm-plan adm-plan-${plan}`}><Coffee size={12} aria-hidden="true"/>{titleCase(plan)}{interval?<small>{interval==='year'?'annual':'monthly'}</small>:null}</span>;

const METRICS=[{value:'visits',label:'Visits',format:n},{value:'signups',label:'Sign-ups',format:n},{value:'generated',label:'AI diagrams',format:n},{value:'imports',label:'Instant diagrams',format:n},{value:'costUsd',label:'Model spend',format:usd}] as const;
type MetricKey=(typeof METRICS)[number]['value'];

function OverviewTab({o}:{o:Overview}){
 const [metric,setMetric]=useState<MetricKey>('visits'),[geo,setGeo]=useState<'visits'|'accounts'>('visits');
 const m=METRICS.find(x=>x.value===metric)!,k=o.kpis;
 const spark=(key:'visits'|'signups'|'generated'|'costUsd')=>o.series.map(s=>s[key]);
 const rows=(list:{key:string;count:number}[],label:(k:string)=>ReactNode=k=>titleCase(k)):Row[]=>list.map(x=>({key:x.key,label:label(x.key),count:x.count}));
 return <>
  <div className="adm-kpis">
   <Kpi icon={<Activity size={15}/>} label="Visits" value={n(k.visits.total)} spark={spark('visits')} foot={<Delta now={k.visits.total} prev={k.visits.prev}/>}/>
   <Kpi icon={<Users size={15}/>} label="New accounts" value={n(k.accounts.fresh)} spark={spark('signups')} foot={<><Delta now={k.accounts.fresh} prev={k.accounts.prev}/><span className="adm-muted">{n(k.accounts.total)} total · {n(k.accounts.active)} active</span></>}/>
   <Kpi icon={<Sparkles size={15}/>} label="AI diagrams" value={n(k.generations.complete)} spark={spark('generated')} foot={<><Delta now={k.generations.complete} prev={k.generations.prev}/><span className="adm-muted">{k.generations.successRate==null?'No attempts':`${Math.round(k.generations.successRate*100)}% succeed`}</span></>}/>
   <Kpi icon={<Cpu size={15}/>} label="Model spend" value={usd(k.cost.usd)} spark={spark('costUsd')} foot={<><Delta now={k.cost.usd} prev={k.cost.prevUsd} invert/><span className="adm-muted">{k.cost.perDiagram==null?'—':`${usd(k.cost.perDiagram)} per diagram`}</span></>}/>
   <Kpi icon={<Coffee size={15}/>} label="Est. MRR" value={usd(k.revenue.mrrUsd)} foot={<span className="adm-muted">{n(k.revenue.paying)} paying{k.revenue.holds?` · ${k.revenue.holds} on hold`:''} · list price</span>}/>
   <Kpi icon={<Zap size={15}/>} label="Launch pool" value={<>{n(k.launch.claimed)}<small> / {n(k.launch.pool)}</small></>} foot={<span className="adm-muted">{n(k.launch.remaining)} free places left</span>}><Meter value={k.launch.claimed} max={k.launch.pool} label="Launch places claimed"/></Kpi>
  </div>

  <div className="adm-grid-2">
   <Card title="Activity" sub={`Daily ${m.label.toLowerCase()}, last ${o.range} days`} className="adm-span-2" action={<Segmented label="Metric" value={metric} onChange={setMetric} options={METRICS.map(x=>({value:x.value,label:x.label}))}/>}>
    <TimeChart data={o.series.map(s=>({date:s.date,value:s[metric]}))} format={m.format} label={`Daily ${m.label}`} height={250}/>
   </Card>
   <Card title="AI diagram outcomes" sub={<>{n(k.generations.complete)} succeeded · {n(k.generations.failed)} failed · p50 {secs(k.cost.p50Ms)}, p95 {secs(k.cost.p95Ms)}</>}>
    <StackedBars data={o.series} format={n} series={[{key:'generated',label:'Succeeded',color:'var(--series-1)'},{key:'failed',label:'Failed',color:'var(--critical)'}]}/>
    <div className="adm-legend"><span><i style={{background:'var(--series-1)'}}/>Succeeded</span><span><i style={{background:'var(--critical)'}}/>Failed (credit returned)</span></div>
   </Card>
   <Card title="Model spend by provider" sub={<>Last {o.range} days · {n(o.spend.rescued)} rescued · this month’s free AI {usd(o.spend.pools.free.usd)} of {usd(o.spend.pools.free.cap)}, founding {usd(o.spend.pools.founding.usd)} of {usd(o.spend.pools.founding.cap)}</>}>
    <BarList rows={o.spend.byProvider.map(p=>({key:p.key,label:p.label,count:p.usd}))} format={usd} empty="No model spend in this range yet."/>
   </Card>
   <Card title="Funnel" sub={`Last ${o.range} days, sessions to shares`}><Funnel steps={o.funnel}/></Card>
   <Card title="Where people are" sub={geo==='visits'?'Visits by country (Cloudflare)':'Accounts by country first seen'} action={<Segmented label="Geography" value={geo} onChange={setGeo} options={[{value:'visits',label:'Visits'},{value:'accounts',label:'Accounts'}]}/>}>
    <BarList rows={rows(geo==='visits'?o.geo.visits:o.geo.accounts,place)}/>
   </Card>
   <Card title="Devices" sub="Visits by device, browser and system">
    <div className="adm-trio"><div><h3>Device</h3><BarList rows={rows(o.devices.device)}/></div><div><h3>Browser</h3><BarList rows={rows(o.devices.browser,k=>k)}/></div><div><h3>System</h3><BarList rows={rows(o.devices.os,k=>k)}/></div></div>
   </Card>
   <Card title="Where visits come from" sub="Session source">
    <BarList rows={rows(o.sources)} empty="No visits recorded in this range yet."/>
    <dl className="adm-facts"><div><dt>Instant diagrams</dt><dd>{n(k.instant.imports)}</dd></div><div><dt>Shares published</dt><dd>{n(k.instant.shares)} <small>{n(k.instant.sharesTotal)} all time</small></dd></div><div><dt>Share-kit actions</dt><dd>{n(k.instant.kit)}</dd></div><div><dt>Signed in</dt><dd>{n(o.devices.auth.find(a=>a.key==='signed-in')?.count||0)} visits</dd></div></dl>
   </Card>
   <Card title="Plans" sub="Live subscriptions by plan and billing">
    <table className="adm-table adm-compact"><thead><tr><th>Plan</th><th>Billing</th><th className="num">Live</th></tr></thead><tbody>{o.subscriptions.byPlan.map(p=><tr key={p.tier+p.interval}><td>{planBadge(p.tier)}</td><td>{p.interval==='year'?'Annual':'Monthly'}</td><td className="num">{n(p.live)}</td></tr>)}</tbody></table>
    <h3 className="adm-sub">Credits in this range</h3>
    <dl className="adm-facts"><div><dt>Granted</dt><dd>{n(k.credits.granted)}</dd></div><div><dt>Used</dt><dd>{n(k.credits.used)}</dd></div>{k.credits.bySource.map(g=><div key={g.source}><dt>{titleCase(g.source==='bonus'?'launch bonus':g.source.startsWith('sub')?'subscriptions':g.source)}</dt><dd>{n(g.credits)}</dd></div>)}</dl>
   </Card>
   <Card title="Recent billing" sub="Latest subscription changes from Dodo">
    {o.subscriptions.recent.length?<ul className="adm-feed">{o.subscriptions.recent.map(s=><li key={s.id}><span className={`adm-dot adm-status-${s.status}`} aria-hidden="true"/><div><strong>{s.name||s.email||'Account'}</strong><span>{planBadge(s.tier,s.interval)} <em className={`adm-status adm-status-${s.status}`}>{titleCase(s.status)}</em></span></div><time>{ago(s.updated_at)}</time></li>)}</ul>:<p className="adm-empty">No subscriptions yet.</p>}
   </Card>
   <Card title="Why AI diagrams failed" sub="Every failure returns the credit">
    <BarList rows={rows(o.failures,k=>({timeout:'Took too long',unavailable:'Model unavailable',invalid:'No usable diagram',cancelled:'Visitor left',unrecorded:'Before telemetry'} as Record<string,string>)[k]||k)} color="var(--critical)" empty="No failures in this range."/>
   </Card>
  </div>
 </>;
}

function UsersTab({onOpen}:{onOpen:(id:string)=>void}){
 const [q,setQ]=useState(''),[query,setQuery]=useState(''),[sort,setSort]=useState('recent'),[page,setPage]=useState(0),[data,setData]=useState<UserList|null>(null),[error,setError]=useState('');
 useEffect(()=>{const t=setTimeout(()=>{setQuery(q);setPage(0);},250);return()=>clearTimeout(t);},[q]);
 useEffect(()=>{let live=true;get<UserList>(`/api/admin/users?q=${encodeURIComponent(query)}&sort=${sort}&page=${page}`).then(d=>{if(live){setData(d);setError('');}}).catch(e=>live&&setError(e.message));return()=>{live=false;};},[query,sort,page]);
 return <Card title="Accounts" sub={data?`${n(data.total)} ${data.total===1?'account':'accounts'}${query?` matching “${query}”`:''}`:'Loading…'} action={<div className="adm-toolbar"><label className="adm-search"><Search size={15} aria-hidden="true"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Name, email, ID or country code" aria-label="Search accounts"/></label><select className="adm-select" value={sort} onChange={e=>{setSort(e.target.value);setPage(0);}} aria-label="Sort accounts"><option value="recent">Newest</option><option value="active">Recently active</option><option value="usage">Most AI diagrams</option><option value="cost">Highest spend</option></select></div>}>
  {error&&<p className="adm-error" role="alert">{error}</p>}
  <div className="adm-table-wrap"><table className="adm-table adm-users"><thead><tr><th>Account</th><th>Plan</th><th className="num">Credits</th><th className="num">AI diagrams</th><th className="num">Spend</th><th>Location</th><th>Device</th><th>Joined</th><th>Last seen</th></tr></thead>
   <tbody>{data?.users.map(u=><tr key={u.id} tabIndex={0} onClick={()=>onOpen(u.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onOpen(u.id);}}}>
    <td><div className="adm-who"><span className="adm-avatar" aria-hidden="true">{(u.name||u.email||'?').slice(0,1).toUpperCase()}</span><div><strong>{u.name||'Unnamed'}{u.blocked?<em className="adm-status adm-status-on_hold"> On hold</em>:null}</strong><span>{u.email||'No email'}{u.github?' · GitHub':''}</span></div></div></td>
    <td>{planBadge(u.plan,u.interval)}</td><td className="num">{n(u.balance)}</td><td className="num">{n(u.generated)}</td><td className="num">{usd(u.cost)}</td>
    <td>{u.country?<>{place(u.country)}{u.city?<small className="adm-muted"> · {u.city}</small>:null}</>:<span className="adm-muted">—</span>}</td>
    <td>{u.device?<span className="adm-muted">{titleCase(u.device)} · {u.browser}</span>:<span className="adm-muted">—</span>}</td><td>{date(u.created_at)}</td><td>{ago(u.last_seen_at)}</td>
   </tr>)}{data&&!data.users.length&&<tr><td colSpan={9} className="adm-empty">No accounts found.</td></tr>}</tbody></table></div>
  <div className="adm-pager"><button className="adm-button" disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1}</span><button className="adm-button" disabled={!data?.more} onClick={()=>setPage(p=>p+1)}>Next</button></div>
 </Card>;
}

const interest=(key:string)=>key==='more-tabs'?'Five studio tabs':key==='plan'?'Plan access':intents[key as Intent]?.eyebrow||titleCase(key);

function WaitlistTab(){
 const [page,setPage]=useState(0),[data,setData]=useState<Waitlist|null>(null),[error,setError]=useState('');
 useEffect(()=>{
  let live=true;
  get<Waitlist>(`/api/admin/waitlist?page=${page}`).then(d=>{if(live)setData(d);}).catch(e=>{if(live)setError(e.message);});
  return()=>{live=false;};
 },[page]);
 if(error)return <p className="adm-error" role="alert">{error}</p>;
 if(!data)return <div role="status" aria-label="Loading waitlist" className="adm-skeleton" style={{height:200}}/>;
 if(!data.requests)return <Card title="Paid plans"><p className="adm-empty">When someone joins the waitlist, their email and what they’re interested in will appear here.</p></Card>;
 const rows=(list:Waitlist['intents'],label=titleCase)=>list.map(({key,count})=>({key,label:label(key),count,hint:label(key)}));
 const turn=(next:number)=>{setData(null);setPage(next);};
 return <div className="adm-grid-2">
  <Card className="adm-span-2" title={`${n(data.people)} ${data.people===1?'email address':'email addresses'} on the waitlist`}
   sub={`${n(data.requests)} distinct ${data.requests===1?'request':'requests'} across all plans. Each address can have more than one request.`}
   action={<a href="/api/admin/waitlist?format=csv&view=emails" className="adm-button adm-link adm-export" download><Download aria-hidden="true" size={14}/>Export unique emails</a>}>
   <div className="adm-trio">
    <div><h3>Requests by plan</h3><BarList rows={rows(data.tiers)}/></div>
    <div><h3>Feature interest</h3><BarList rows={rows(data.intents,interest)}/></div>
    <div><h3>Where people joined</h3><BarList rows={rows(data.sources)}/></div>
   </div>
  </Card>
  <Card className="adm-span-2" title="Waitlist requests" sub="Most recent first"
   action={<a href="/api/admin/waitlist?format=csv" className="adm-button adm-link adm-export" download><Download aria-hidden="true" size={14}/>Export all requests</a>}>
   <div className="adm-table-wrap">
    <table className="adm-table">
     <thead><tr><th>Email</th><th>Plan</th><th>Feature</th><th>Source</th><th>Joined</th><th>Last request</th></tr></thead>
     <tbody>{data.entries.map(r=><tr key={r.id}>
      <td>{r.email}</td><td>{planBadge(r.tier,r.interval)}</td><td>{interest(r.intent)}</td>
      <td>{titleCase(r.source)}</td><td>{date(r.created_at)}</td><td>{ago(r.updated_at)}</td>
     </tr>)}</tbody>
    </table>
   </div>
   {(page>0||data.more)&&<div className="adm-pager">
    <button className="adm-button" disabled={!page} onClick={()=>turn(page-1)}>Previous</button>
    <span>Page {page+1}</span>
    <button className="adm-button" disabled={!data.more} onClick={()=>turn(page+1)}>Next</button>
   </div>}
  </Card>
 </div>;
}

function UserDrawer({id,onClose}:{id:string;onClose:()=>void}){
 const [data,setData]=useState<UserDetail|null>(null),[error,setError]=useState(''),[now,setNow]=useState(0);
 useEffect(()=>{let live=true;get<UserDetail>(`/api/admin/users?id=${encodeURIComponent(id)}`).then(d=>{if(live){setData(d);setNow(Date.now());}}).catch(e=>live&&setError(e.message));const esc=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape')onClose();};addEventListener('keydown',esc);return()=>{live=false;removeEventListener('keydown',esc);};},[id,onClose]);
 const a=data?.account as Record<string,string|number|null>|undefined;
 const field=(label:string,value:ReactNode)=><div><dt>{label}</dt><dd>{value??'—'}</dd></div>;
 return <div className="adm-drawer-root" role="dialog" aria-modal="true" aria-label="Account details"><button className="adm-scrim" aria-label="Close" onClick={onClose}/>
  <aside className="adm-drawer">
   <header><div className="adm-who"><span className="adm-avatar is-large" aria-hidden="true">{String(a?.name||a?.email||'?').slice(0,1).toUpperCase()}</span><div><strong>{String(a?.name||'Account')}</strong><span>{String(a?.email||'No email')}</span></div></div><button className="adm-icon-button" onClick={onClose} aria-label="Close details" autoFocus><X size={18}/></button></header>
   {error&&<p className="adm-error" role="alert">{error}</p>}
   {!data&&!error&&<div className="adm-skeleton" style={{height:320}}/>}
   {data&&a&&<div className="adm-drawer-body">
    <dl className="adm-facts is-grid">{field('Credits left',n(Number(a.balance)||0))}{field('Joined',date(Number(a.created_at)))}{field('Last seen',ago(Number(a.last_seen_at)||null))}{field('Signed-in browsers',n(data.sessions?.live||0))}{field('Sign-in',[a.github_id?'GitHub':null,a.email?'Email':null].filter(Boolean).join(' + ')||'—')}{field('Launch bonus',a.bonus?'Claimed':'No')}{field('Wallet',a.blocked?<em className="adm-status adm-status-on_hold">On hold</em>:'Active')}{field('Account ID',<code>{String(a.id)}</code>)}</dl>
    <h3 className="adm-sub"><Globe2 size={14}/> Location and device <small>from Cloudflare, first seen</small></h3>
    <dl className="adm-facts is-grid">{field('Country',a.country?place(String(a.country)):null)}{field('Region',a.region)}{field('City',a.city)}{field('Time zone',a.timezone)}{field('Network',a.as_org)}{field('Data centre',a.colo)}{field('Device',a.device?titleCase(String(a.device)):null)}{field('Browser · system',a.browser?`${a.browser} · ${a.os}`:null)}{field('Last country',a.last_country?place(String(a.last_country)):null)}</dl>
    <h3 className="adm-sub"><Coffee size={14}/> Subscriptions</h3>
    {data.subscriptions.length?<table className="adm-table adm-compact"><thead><tr><th>Plan</th><th>Status</th><th>Paid until</th><th>Updated</th></tr></thead><tbody>{(data.subscriptions as {id:string;tier:string;interval:string;status:string;paid_until:number;updated_at:number}[]).map(s=><tr key={s.id}><td>{planBadge(s.tier,s.interval)}</td><td><em className={`adm-status adm-status-${s.status}`}>{titleCase(s.status)}</em></td><td>{date(s.paid_until)}</td><td>{ago(s.updated_at)}</td></tr>)}</tbody></table>:<p className="adm-empty">Espresso (free). No subscriptions.</p>}
    <h3 className="adm-sub"><Zap size={14}/> Credit grants</h3>
    {data.grants.length?<ul className="adm-grants">{(data.grants as {id:string;source:string;credits:number;used:number;expires:number;created_at:number}[]).map(g=><li key={g.id}><div><strong>{titleCase(g.source==='bonus'?'launch bonus':g.source.startsWith('sub')?'monthly credits':g.source)}</strong><span>{n(g.used)} of {n(g.credits)} used · {g.expires>now?`expires ${date(g.expires)}`:'expired'}</span></div><Meter value={g.used} max={g.credits} label="Credits used"/></li>)}</ul>:<p className="adm-empty">No credits granted.</p>}
    <h3 className="adm-sub"><Sparkles size={14}/> Recent AI diagrams</h3>
    {data.jobs.length?<table className="adm-table adm-compact"><thead><tr><th>When</th><th>Result</th><th>Input</th><th className="num">Time</th><th className="num">Cost</th></tr></thead><tbody>{(data.jobs as {id:string;status:string;input:string|null;cost_micros:number|null;latency_ms:number|null;error:string|null;created_at:number}[]).map(j=><tr key={j.id}><td>{ago(j.created_at)}</td><td>{j.status==='complete'?<span className="adm-ok"><CheckCircle2 size={13}/> Done</span>:j.status==='failed'?<span className="adm-bad"><XCircle size={13}/> {titleCase(j.error||'failed')}</span>:<span className="adm-muted"><Circle size={13}/> {titleCase(j.status)}</span>}</td><td>{j.input?titleCase(j.input):'—'}</td><td className="num">{secs(j.latency_ms)}</td><td className="num">{j.cost_micros==null?'—':usd(j.cost_micros/1e6)}</td></tr>)}</tbody></table>:<p className="adm-empty">No AI diagrams yet.</p>}
   </div>}
  </aside></div>;
}

const REASONS:Record<string,string>={phishing:'Phishing or scam',spam:'Spam',impersonation:'Impersonation',illegal:'Illegal or harmful',other:'Other'};
const mb=(bytes:number)=>`${(bytes/1048576).toFixed(bytes<10485760?1:0)} MB`;

/** Reported shares first, then a lookup and the newest shares. Taking one down deletes it everywhere at once; a sweep
 *  takes down a whole spam wave (one account's shares, or anonymous ones from a recent window). */
const WINDOWS=[[1,'the last hour'],[6,'the last 6 hours'],[24,'the last 24 hours'],[168,'the last 7 days']] as const;
const sweepBody=(by:{account:string}|{hours:number})=>{const now=Date.now();return 'account' in by?{action:'sweep',account:by.account}:{action:'sweep',from:now-by.hours*3600000,to:now+60000};};
function SharesTab(){
 const [q,setQ]=useState(''),[query,setQuery]=useState(''),[data,setData]=useState<Moderation|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(''),[note,setNote]=useState(''),[hours,setHours]=useState(24);
 const load=useCallback(()=>{get<Moderation>(`/api/admin/shares?q=${encodeURIComponent(query)}`).then(d=>{setData(d);setError('');}).catch(e=>setError(e.message));},[query]);
 useEffect(()=>{const t=setTimeout(()=>setQuery(q),250);return()=>clearTimeout(t);},[q]);
 useEffect(()=>{const t=setTimeout(load,0);return()=>clearTimeout(t);},[load]);
 async function act(id:string,action:'remove'|'dismiss',live=true){
  // A share its owner already removed only has reports left to close: nothing to confirm.
  if(action==='remove'&&live&&!confirm('Take this share down? Its page, embed, README image and preview stop working for everyone. This cannot be undone.'))return;
  setBusy(id);setNote('');
  try{const r=await fetch('/api/admin/shares',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action})}),d=await r.json() as {error?:string;removed?:boolean;closed?:number};if(!r.ok)throw new Error(d.error||'That did not work. Please try again.');
   setNote(action==='dismiss'?`${d.closed} ${d.closed===1?'report':'reports'} dismissed.`:d.removed?`Share ${id.slice(0,8)} taken down.`:`Share ${id.slice(0,8)} was already gone; its reports are closed.`);load();}
  catch(e){setNote((e as Error).message);}finally{setBusy('');}
 }
 /** Repeats while the server says there may be more (it takes 200 a call), so one click clears the whole wave. */
 async function sweep(by:{account:string}|{hours:number},what:string){
  if(!confirm(`Take down ${what}? Their pages, embeds, README images and previews stop working for everyone. This cannot be undone.`))return;
  setBusy('account' in by?by.account:'window');setNote('');
  const body=sweepBody(by);let removed=0,closed=0;
  try{for(let round=0;round<50;round++){const r=await fetch('/api/admin/shares',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json() as {error?:string;removed?:number;closed?:number;more?:boolean};if(!r.ok)throw new Error(d.error||'That did not work. Please try again.');removed+=d.removed||0;closed+=d.closed||0;if(!d.more)break;}
   setNote(`${n(removed)} ${removed===1?'share':'shares'} taken down${closed?`; ${n(closed)} ${closed===1?'report':'reports'} closed`:''}.`);load();}
  catch(e){setNote(`${(e as Error).message}${removed?` ${n(removed)} taken down before it stopped.`:''}`);}finally{setBusy('');}
 }
 type Share=Moderation['recent'][number];
 const who=(s:Share)=>s.account_id?<span>{s.name||s.email||'Account'}{s.email&&s.name?<small className="adm-muted"> · {s.email}</small>:null}</span>:<span className="adm-muted">Anonymous</span>;
 const actions=(id:string,live:boolean,reported=false,account:string|null=null)=><div className="adm-toolbar">{live&&<a className="adm-button adm-link" href={`/s/${id}`} target="_blank" rel="noreferrer">Open ↗</a>}<button className="adm-button adm-danger" disabled={busy===id} onClick={()=>void act(id,'remove',live)}>{live?'Take down':'Close reports'}</button>{reported&&live&&<button className="adm-button" disabled={busy===id} onClick={()=>void act(id,'dismiss')}>Dismiss</button>}{account&&<button className="adm-button adm-danger" disabled={busy===account} onClick={()=>void sweep({account},'every share this account has published')}>All by this account</button>}</div>;
 return <div className="adm-grid-2">
  {note&&<p className="adm-note adm-span-2" role="status">{note}</p>}
  {error&&<p className="adm-error adm-span-2" role="alert">{error}</p>}
  <Card title="Reported shares" sub={data?`${n(data.waiting)} with open reports · ${n(data.totals.shares)} live shares · ${mb(data.totals.bytes)} stored`:'Loading…'} className="adm-span-2">
   {data?.reported.length?<div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>Share</th><th className="num">Reports</th><th>Why</th><th>What reporters said</th><th>Latest</th><th/></tr></thead><tbody>{data.reported.map(r=><tr key={r.id}>
    <td><strong>{r.share?.title||'Already removed'}</strong><br/><code className="adm-muted">{r.id.slice(0,12)}…</code>{r.share?<><br/>{who(r.share)}</>:null}</td><td className="num">{n(r.count)}</td>
    <td>{r.reasons.map(x=><span key={x} className="adm-chip"><Flag size={11} aria-hidden="true"/>{REASONS[x]||x}</span>)}</td>
    <td>{r.reports.filter(x=>x.detail).map((x,i)=><p key={i} className="adm-quote">“{x.detail}”</p>)}{r.reports.every(x=>!x.detail)?<span className="adm-muted">No detail</span>:null}</td>
    <td>{ago(r.latest)}</td><td>{actions(r.id,!!r.share,true,r.share?.account_id)}</td></tr>)}</tbody></table></div>:<p className="adm-empty">{data?'No open reports.':'Loading…'}</p>}
  </Card>
  <Card title="Find a share" sub="Paste a share link or its id" className="adm-span-2" action={<label className="adm-search"><Search size={15} aria-hidden="true"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="https://archieanie.app/s/…" aria-label="Find a share by link or id"/></label>}>
   {data?.query?data.found?<table className="adm-table adm-compact"><tbody><tr><td><strong>{data.found.title}</strong><br/><code className="adm-muted">{data.found.id}</code></td><td>{who(data.found)}</td><td>{date(data.found.created_at)}</td><td>{data.found.badge?'With credit':'No credit (paid)'}</td><td className="num">{mb(data.found.bytes)}</td><td>{actions(data.found.id,true,false,data.found.account_id)}</td></tr></tbody></table>:<p className="adm-empty">No live share with that id.</p>:<p className="adm-empty">Reports by email or from a platform name a link; paste it here to take the share down.</p>}
  </Card>
  <Card title="Newest shares" sub="The latest 25 public copies" className="adm-span-2" action={<div className="adm-toolbar"><select className="adm-select" aria-label="Window for taking down anonymous shares" value={hours} onChange={e=>setHours(Number(e.target.value))}>{WINDOWS.map(([h,l])=><option key={h} value={h}>{l[0].toUpperCase()+l.slice(1)}</option>)}</select><button className="adm-button adm-danger" disabled={busy==='window'} onClick={()=>void sweep({hours},`every anonymous share published in ${WINDOWS.find(w=>w[0]===hours)![1]}`)}>Take down anonymous</button></div>}>
   {data?.recent.length?<div className="adm-table-wrap"><table className="adm-table adm-compact"><thead><tr><th>Share</th><th>Published by</th><th>When</th><th>Credit</th><th className="num">Size</th><th/></tr></thead><tbody>{data.recent.map(s=><tr key={s.id}><td><strong>{s.title||'Untitled'}</strong><br/><code className="adm-muted">{s.id.slice(0,12)}…</code></td><td>{who(s)}</td><td>{ago(s.created_at)}</td><td>{s.badge?'Yes':'No'}</td><td className="num">{mb(s.bytes)}</td><td>{actions(s.id,true,false,s.account_id)}</td></tr>)}</tbody></table></div>:<p className="adm-empty">{data?'Nothing shared yet.':'Loading…'}</p>}
  </Card>
 </div>;
}

function SystemTab({o}:{o:Overview}){
 const cf=o.cloudflare;
 return <div className="adm-grid-2">
  <Card title="Worker traffic" sub="Cloudflare Workers analytics" className="adm-span-2" action={<span className="adm-chip"><Cloud size={13}/>Cloudflare</span>}>
   {!cf.connected?<div className="adm-connect"><p><strong>Connect Cloudflare analytics</strong> to see requests, errors and CPU time for this Worker.</p><ol><li>Create an API token with <em>Account › Account Analytics › Read</em>.</li><li>Add it as the Worker secret <code>CF_ANALYTICS_TOKEN</code>, plus vars <code>CF_ACCOUNT_ID</code> and <code>CF_WORKER_NAME</code>.</li></ol></div>
   :'error' in cf?<p className="adm-error" role="alert">Cloudflare analytics: {cf.error}</p>
   :<><div className="adm-kpis is-inline">
     <Kpi icon={<Activity size={15}/>} label="Requests" value={compact(cf.totals.requests)}/>
     <Kpi icon={<XCircle size={15}/>} label="Errors" value={n(cf.totals.errors)} foot={<span className="adm-muted">{cf.totals.requests?`${(cf.totals.errors/cf.totals.requests*100).toFixed(2)}% of requests`:'—'}</span>}/>
     <Kpi icon={<Cpu size={15}/>} label="CPU p99" value={secs(cf.totals.cpuP99)} foot={<span className="adm-muted">worst day</span>}/>
     <Kpi icon={<Monitor size={15}/>} label="Wall time p99" value={secs(cf.totals.wallP99)} foot={<span className="adm-muted">includes model streaming</span>}/>
    </div>
    <TimeChart data={cf.series.map(d=>({date:d.date,value:d.requests}))} format={compact} label="Worker requests per day" height={220}/>
    <div className="adm-trio is-two"><div><h3>Outcome</h3><BarList rows={cf.byStatus.map(s=>({key:s.key,label:titleCase(s.key),count:s.count}))}/></div><div><h3>CPU time by day</h3><table className="adm-table adm-compact"><thead><tr><th>Day</th><th className="num">p50</th><th className="num">p99</th></tr></thead><tbody>{cf.series.slice(-7).reverse().map(d=><tr key={d.date}><td>{d.date}</td><td className="num">{secs(d.cpuP50)}</td><td className="num">{secs(d.cpuP99)}</td></tr>)}</tbody></table></div></div></>}
  </Card>
  <Card title="Integrations" sub="Whether each is configured. Values are never shown.">
   <ul className="adm-checks">{o.integrations.map(i=><li key={i.key}>{i.on?<CheckCircle2 size={16} className="adm-ok"/>:<Circle size={16} className="adm-muted"/>}<span>{i.key}</span><small>{'label' in i&&i.label?i.label:i.on?'On':'Off'}</small></li>)}</ul>
  </Card>
  <Card title="Cloudflare data centres" sub="Where visits were served from">
   <BarList rows={o.geo.colos.map(c=>({key:c.key,label:c.key==='unknown'?'Unknown':c.key,count:c.count}))}/>
  </Card>
  <Card title="Generation performance" sub={`Last ${o.range} days`}>
   <dl className="adm-facts is-grid"><div><dt>Median time</dt><dd>{secs(o.kpis.cost.p50Ms)}</dd></div><div><dt>p95 time</dt><dd>{secs(o.kpis.cost.p95Ms)}</dd></div><div><dt>Cost per diagram</dt><dd>{o.kpis.cost.perDiagram==null?'—':usd(o.kpis.cost.perDiagram)}</dd></div><div><dt>From images</dt><dd>{o.kpis.generations.imageShare==null?'—':`${Math.round(o.kpis.generations.imageShare*100)}%`}</dd></div></dl>
  </Card>
  <Card title="Sign-in methods" sub="Across all accounts">
   <BarList rows={[{key:'github',label:'GitHub',count:o.kpis.accounts.github},{key:'email',label:'Email',count:o.kpis.accounts.email}]}/>
  </Card>
 </div>;
}

export function AdminDashboard(){
 const [tab,setTab]=useState<Tab>('overview'),[range,setRange]=useState<7|30|90>(30),[data,setData]=useState<Overview|null>(null),[error,setError]=useState<{status?:number;message:string}|null>(null),[loading,setLoading]=useState(true),[open,setOpen]=useState<string|null>(null);
 const [theme,setTheme]=useState<'light'|'dark'|null>(null);
 useEffect(()=>{const t=setTimeout(()=>{try{const v=localStorage.getItem('aa-admin-theme');if(v==='light'||v==='dark')setTheme(v);}catch{}},0);return()=>clearTimeout(t);},[]);
 const load=useCallback(()=>{setLoading(true);get<Overview>(`/api/admin/overview?range=${range}`).then(d=>{setData(d);setError(null);}).catch(e=>setError({status:e.status,message:e.message})).finally(()=>setLoading(false));},[range]);
 useEffect(()=>{const t=setTimeout(load,0);return()=>clearTimeout(t);},[load]);
 const close=useCallback(()=>setOpen(null),[]);
 const toggleTheme=()=>{const dark=theme?theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches,next=dark?'light':'dark';setTheme(next);try{localStorage.setItem('aa-admin-theme',next);}catch{}};
 const updated=useMemo(()=>data?new Date(data.generatedAt).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}):'',[data]);
 if(error?.status===404)return <main className="adm adm-404" data-theme={theme||undefined}><h1>Page not found</h1><p>This page does not exist.</p><button className="adm-button" onClick={()=>location.assign('/')}>Back to Archie &amp; Anie</button></main>;
 return <main className="adm" data-theme={theme||undefined}>
  <header className="adm-top">
   {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- vinext's Link prefetch throws here; a full load home is fine */}
   <a href="/" className="adm-brand" aria-label="Archie & Anie home"><img src="/brand/favicon.svg?v=4" alt="" width="26" height="26"/><span>Archie <em>&amp;</em> Anie</span><b>Admin</b></a>
   <nav className="adm-tabs" aria-label="Sections">{([['overview','Overview'],['users','Users'],['waitlist','Waitlist'],['shares','Shares'],['system','System']] as const).map(([k,l])=><button key={k} aria-current={tab===k?'page':undefined} onClick={()=>setTab(k)}>{l}</button>)}</nav>
   <div className="adm-top-actions">
    {(tab==='overview'||tab==='system')&&<Segmented label="Date range" value={range} onChange={setRange} options={[{value:7,label:'7 days'},{value:30,label:'30 days'},{value:90,label:'90 days'}]}/>}
    <button className="adm-icon-button" onClick={load} aria-label="Refresh" disabled={loading}><RefreshCw size={16} className={loading?'adm-spin':''}/></button>
    <button className="adm-icon-button" onClick={toggleTheme} aria-label="Switch light or dark"><Sun size={16} className="adm-when-dark"/><Moon size={16} className="adm-when-light"/></button>
   </div>
  </header>
  <div className="adm-body">
   <div className="adm-title"><div><h1>{titleCase(tab)}</h1><p>{data?<>Signed in as {data.viewer.name||data.viewer.email} · updated {updated} · days are UTC</>:'Loading…'}</p></div></div>
   {error&&<p className="adm-error" role="alert">{error.message} <button className="adm-button" onClick={load}>Try again</button></p>}
   {!data&&!error&&<div className="adm-kpis">{Array.from({length:6},(_,i)=><div key={i} className="adm-skeleton" style={{height:132}}/>)}</div>}
   {data&&tab==='overview'&&<OverviewTab o={data}/>}
   {tab==='users'&&<UsersTab onOpen={setOpen}/>}
   {data&&tab==='waitlist'&&<WaitlistTab key={data.generatedAt}/>}
   {tab==='shares'&&<SharesTab/>}
   {data&&tab==='system'&&<SystemTab o={data}/>}
   <p className="adm-foot">Location and device come from Cloudflare request data. IP addresses are never stored; visits are daily totals, and accounts keep where they were first seen. Revenue is an estimate at US list price.</p>
  </div>
  {open&&<UserDrawer id={open} onClose={close}/>}
 </main>;
}
