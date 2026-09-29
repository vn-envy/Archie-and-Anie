'use client';
import {useEffect,useId,useMemo,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';

/** Small, dependency-free charts for the admin dashboard. One axis per chart, thin marks, a
 *  crosshair on time series and a per-mark tooltip on bars; every value is also in a table or a
 *  label, so the tooltip never gates anything. Labels are rendered as text nodes, never HTML. */
export type Point={date:string;value:number};
const W=640;

function useWidth(){const ref=useRef<HTMLDivElement>(null),[width,setWidth]=useState(W);
 useEffect(()=>{const el=ref.current;if(!el)return;const o=new ResizeObserver(([e])=>setWidth(Math.max(260,Math.round(e.contentRect.width))));o.observe(el);return()=>o.disconnect();},[]);
 return [ref,width] as const;}
/** Round axis maxima: 1, 2, 2.5, 5 x 10^n. */
export function niceMax(v:number){if(v<=0)return 1;const e=10**Math.floor(Math.log10(v)),f=v/e;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e;}
/** Ticks that land on round numbers: 2.5 and 5 split in fives, 1 and 2 in quarters and halves. */
export function ticksFor(max:number,dense=true){const f=max/10**Math.floor(Math.log10(max)),parts=f===2.5||f===5?5:dense?4:2;return Array.from({length:parts+1},(_,i)=>max*i/parts);}
const shortDate=(d:string)=>new Date(d+'T00:00:00Z').toLocaleDateString(undefined,{day:'numeric',month:'short',timeZone:'UTC'});
function Tip({x,y,width,children}:{x:number;y:number;width:number;children:ReactNode}){
 const left=Math.min(Math.max(x,70),width-70);
 return <div className="adm-tip" style={{left,top:y}} role="status">{children}</div>;
}

export function TimeChart({data,format,label,height=220,color='var(--series-1)'}:{data:Point[];format:(v:number)=>string;label:string;height?:number;color?:string}){
 const [ref,width]=useWidth(),[hover,setHover]=useState<number|null>(null),id=useId().replace(/:/g,'');
 const pad={l:44,r:12,t:12,b:26},iw=width-pad.l-pad.r,ih=height-pad.t-pad.b;
 const max=niceMax(Math.max(0,...data.map(d=>d.value)));
 const x=(i:number)=>pad.l+(data.length<2?iw/2:i*iw/(data.length-1)),y=(v:number)=>pad.t+ih-(v/max)*ih;
 const line=data.map((d,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(''),area=`${line}L${x(data.length-1).toFixed(1)} ${pad.t+ih}L${x(0).toFixed(1)} ${pad.t+ih}Z`;
 const ticks=ticksFor(max),every=Math.max(1,Math.ceil(data.length/Math.max(2,Math.floor(iw/90))));
 const pick=(clientX:number,box:DOMRect)=>{const px=(clientX-box.left)/box.width*width;setHover(Math.max(0,Math.min(data.length-1,Math.round((px-pad.l)/iw*(data.length-1)))));};
 const key=(e:KeyboardEvent)=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setHover(h=>Math.max(0,Math.min(data.length-1,(h??data.length-1)+(e.key==='ArrowRight'?1:-1))));}if(e.key==='Escape')setHover(null);};
 const h=hover===null?null:data[hover];
 return <div ref={ref} className="adm-chart" style={{height}}>
  <svg width={width} height={height} role="img" aria-label={`${label}, ${data.length} days`} tabIndex={0} onKeyDown={key} onBlur={()=>setHover(null)}
   onPointerMove={e=>pick(e.clientX,e.currentTarget.getBoundingClientRect())} onPointerLeave={()=>setHover(null)}>
   <defs><linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".22"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>
   {ticks.map(t=><g key={t}><line x1={pad.l} x2={width-pad.r} y1={y(t)} y2={y(t)} className={t?'adm-grid':'adm-base'}/><text x={pad.l-8} y={y(t)+4} textAnchor="end" className="adm-axis">{format(t)}</text></g>)}
   {data.map((d,i)=>i%every===0||i===data.length-1?<text key={d.date} x={x(i)} y={height-6} textAnchor={i===0?'start':i===data.length-1?'end':'middle'} className="adm-axis">{shortDate(d.date)}</text>:null)}
   <path d={area} fill={`url(#g${id})`}/>
   <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
   {h&&hover!==null&&<g><line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t+ih} className="adm-cross"/><circle cx={x(hover)} cy={y(h.value)} r="4.5" fill={color} stroke="var(--surface)" strokeWidth="2"/></g>}
  </svg>
  {h&&hover!==null&&<Tip x={x(hover)} y={Math.max(0,y(h.value)-12)} width={width}><strong>{format(h.value)}</strong><span>{shortDate(h.date)}</span></Tip>}
 </div>;
}

export type Series={key:string;label:string;color:string};
export function StackedBars({data,series,format,height=220}:{data:({date:string}&Record<string,number|string>)[];series:Series[];format:(v:number)=>string;height?:number}){
 const [ref,width]=useWidth(),[hover,setHover]=useState<number|null>(null);
 const pad={l:36,r:8,t:12,b:26},iw=width-pad.l-pad.r,ih=height-pad.t-pad.b;
 const total=(d:Record<string,number|string>)=>series.reduce((s,x)=>s+Number(d[x.key]||0),0);
 const max=niceMax(Math.max(0,...data.map(total))),slot=iw/Math.max(1,data.length),bw=Math.max(2,Math.min(18,slot-3));
 const y=(v:number)=>ih*(v/max),every=Math.max(1,Math.ceil(data.length/Math.max(2,Math.floor(iw/90))));
 const h=hover===null?null:data[hover];
 return <div ref={ref} className="adm-chart" style={{height}}>
  <svg width={width} height={height} role="img" aria-label={`Daily ${series.map(s=>s.label).join(' and ')}`}>
   {ticksFor(max,false).map(t=><g key={t}><line x1={pad.l} x2={width-pad.r} y1={pad.t+ih-y(t)} y2={pad.t+ih-y(t)} className={t?'adm-grid':'adm-base'}/><text x={pad.l-8} y={pad.t+ih-y(t)+4} textAnchor="end" className="adm-axis">{format(t)}</text></g>)}
   {data.map((d,i)=>{let base=pad.t+ih;const cx=pad.l+i*slot+slot/2;const parts=series.map(s=>({s,v:Number(d[s.key]||0)})).filter(p=>p.v>0);
    return <g key={d.date} className={hover===i?'is-hover':''} onPointerEnter={()=>setHover(i)} onPointerLeave={()=>setHover(null)}>
     <rect x={pad.l+i*slot} y={pad.t} width={slot} height={ih} fill="transparent"/>
     {parts.map((p,j)=>{const hgt=Math.max(1.5,y(p.v)-(j<parts.length-1?2:0)),top=base-y(p.v);base=top;const last=j===parts.length-1;
      return last?<path key={p.s.key} d={`M${cx-bw/2} ${top+hgt}V${top+Math.min(4,hgt/2)}q0 -${Math.min(4,hgt/2)} ${Math.min(4,bw/2)} -${Math.min(4,hgt/2)}H${cx+bw/2-Math.min(4,bw/2)}q${Math.min(4,bw/2)} 0 ${Math.min(4,bw/2)} ${Math.min(4,hgt/2)}V${top+hgt}Z`} fill={p.s.color}/>
       :<rect key={p.s.key} x={cx-bw/2} y={top+2} width={bw} height={hgt} fill={p.s.color}/>;})}
     {(i%every===0||i===data.length-1)&&<text x={cx} y={height-6} textAnchor="middle" className="adm-axis">{shortDate(d.date)}</text>}
    </g>;})}
  </svg>
  {h&&hover!==null&&<Tip x={pad.l+hover*slot+slot/2} y={pad.t} width={width}>{series.map(s=><span key={s.key} className="adm-tip-row"><i style={{background:s.color}}/><strong>{format(Number(h[s.key]||0))}</strong> {s.label}</span>)}<span>{shortDate(h.date)}</span></Tip>}
 </div>;
}

export type Row={key:string;label:ReactNode;count:number;hint?:string};
/** Ranked horizontal bars with the value and share beside each; one color for one series. */
export function BarList({rows,format=(v:number)=>v.toLocaleString(),empty='No data in this range yet.',color='var(--series-1)'}:{rows:Row[];format?:(v:number)=>string;empty?:string;color?:string}){
 const total=rows.reduce((s,r)=>s+r.count,0),max=Math.max(1,...rows.map(r=>r.count));
 if(!rows.length||!total)return <p className="adm-empty">{empty}</p>;
 return <ul className="adm-bars">{rows.map(r=><li key={r.key} title={r.hint}>
  <span className="adm-bar-label">{r.label}</span>
  <span className="adm-bar-track"><span className="adm-bar-fill" style={{width:`${Math.max(1.5,r.count/max*100)}%`,background:color}}/></span>
  <span className="adm-bar-value">{format(r.count)}<small>{Math.round(r.count/total*100)}%</small></span>
 </li>)}</ul>;
}

/** Ordered steps: an ordinal ramp, with the conversion from the step before. */
export function Funnel({steps}:{steps:{step:string;count:number}[]}){
 const max=Math.max(1,...steps.map(s=>s.count)),ramp=['var(--ord-1)','var(--ord-2)','var(--ord-3)','var(--ord-4)'];
 return <ol className="adm-funnel">{steps.map((s,i)=>{const prev=i?steps[i-1].count:0;return <li key={s.step}>
  <div className="adm-funnel-head"><span>{s.step}</span><strong>{s.count.toLocaleString()}</strong></div>
  <span className="adm-bar-track"><span className="adm-bar-fill" style={{width:`${Math.max(1.5,s.count/max*100)}%`,background:ramp[i%4]}}/></span>
  <small>{i===0?'Start of funnel':prev?`${Math.round(s.count/prev*100)}% of previous step`:'—'}</small>
 </li>;})}</ol>;
}

export function Meter({value,max,label}:{value:number;max:number;label:string}){
 const pct=Math.min(100,max?value/max*100:0);
 return <div className="adm-meter" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}><span style={{width:`${pct}%`}}/></div>;
}

export function Sparkline({values,color='var(--series-1)'}:{values:number[];color?:string}){
 const d=useMemo(()=>{const max=Math.max(1,...values);return values.map((v,i)=>`${i?'L':'M'}${(i/(Math.max(1,values.length-1))*100).toFixed(2)} ${(28-v/max*26).toFixed(2)}`).join('');},[values]);
 return <svg className="adm-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></svg>;
}
