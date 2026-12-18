'use client';

import type {Me} from '../account-dialog';
import {CoffeeMenu,CompareTable,CUSTOM_BLEND} from '../coffee-menu';
import {type PaidTier,type Interval,tiers,launch,perMonth,creditCap,annualSaving,offer as terms} from '@/lib/commerce/offer';
import {useEffect,useId,useMemo,useRef,useState,type CSSProperties,type PointerEvent as ReactPointerEvent} from 'react';
import {Brand} from '../brand';
import {EdgeAccent} from './edge-accent';
import {AccentedButton} from './accented-button';
import {SCENES,PERSONAS,ICONS,type Scene} from './v3-scenes';
import {fitScene,gridPath,sceneLayout} from './v3-geometry';
import './v3-homepage.css';
import './accents.css';

export type Theme='light'|'dark';
export type CanvasMode=Theme|'mono';
export type SourceMode='document'|'github'|'image';
export type ExportFormat='svg'|'png'|'html';
export type ExportOptions={theme:Theme;mono:boolean;speed:number};
export type SignInMethods=Me['signIn'];
type Access=Pick<Me,'enabled'|'signIn'|'signedIn'|'launch'|'plans'|'checkout'|'narration'> & Partial<Pick<Me,'plan'>>;
export type HomepageOffer={accounts:number;bonus:number;bonusDays:number;free:number;latteCap:number;affogatoCap:number;latte:number;affogato:number;latteAnnual:number;affogatoAnnual:number;latteCredits:number;affogatoCredits:number;handle:string;socialUrl:string;contact:string};
export type V3HomepageProps={
  onStudio:(source?:SourceMode)=>void;
  onExample:(personaId:string)=>void;
  onExport:(format:ExportFormat,scene:Scene,options:ExportOptions)=>void|Promise<void>;
  onWallet:()=>void;
  onWaitlist:(tier:PaidTier,interval:Interval)=>void;
  onLibrary?:()=>void;
  initialTheme?:Theme;
  pageTheme?:Theme;
  onThemeChange?:(theme:Theme)=>void;
  assetBase?:string;
  offer?:Partial<HomepageOffer>;
  /** Show only instant imports until /api/me confirms account and plan availability. */
  access?:Access|null;
};
const DEFAULT_OFFER:HomepageOffer={accounts:launch.accounts,bonus:launch.credits,bonusDays:launch.days,free:tiers.espresso.credits,latteCap:creditCap('latte'),affogatoCap:creditCap('affogato'),latte:tiers.latte.usd.month,affogato:tiers.affogato.usd.month,latteAnnual:perMonth('latte','year'),affogatoAnnual:perMonth('affogato','year'),latteCredits:tiers.latte.credits,affogatoCredits:tiers.affogato.credits,handle:launch.handle,socialUrl:launch.url,contact:terms.contact};
const CHAPTERS=[['Your input','Bring your product, process or idea.','Markdown · repo link · image'],['Archie picks','Archie picks the pieces.',''],['Archie builds','Archie builds the logic.',''],['Anie animates','Anie gives it life.','Refund flow · in motion'],['You edit','Make it yours.','Speed · canvas · export'],['Same style','One visual language.','Systems, products, workflows and processes.']];
const TIMES=[0,5.2,9.6,12.6,16,24],END=32.1;
const OUT=[{scene:'agents',kind:'REPO',source:'github.com/acme/agent-loop'},{scene:'fab',kind:'IMG',source:'line-3-whiteboard.jpg'},{scene:'o2c',kind:'MD',source:'order-to-cash.md'}];
const REFUND=SCENES.find(s=>s.id==='refund')!;
const AGENTS=SCENES.find(s=>s.id==='agents')!;
const DECOYS=['database','robot_arm','volcano','dna','cashflow','funnel','transformer','warehouse','lens','gateway','orchestrator','beaker','wind_turbine','kanban','pendulum','tree'];
const DOC:[string,number?][][]=[
  [['# Refund SOP']],
  [['1. A '],['customer',0],[' sends a '],['refund request',1],['.']],
  [['2. The '],['assistant',2],[' checks the '],['refund policy',3]],
  [['   and looks up the '],['order',4],['.']],
  [['3. A manager '],['approves',5],[' anything over $200.']],
  [['4. Finance '],['issues the refund',6],['.']],
  [['5. The customer gets a '],['reply',7],['.']],
];
const iconUrl=(base:string,id:string,palette:string,animated=false)=>`${base}/${animated?'animated':'svg'}/${palette}/${id}.svg`;
const cx=(...classes:(string|false|undefined)[])=>classes.filter(Boolean).join(' ');

function useMotionPreference(){
  const [reduced,setReduced]=useState(true),[foreground,setForeground]=useState(true);
  useEffect(()=>{
    const query=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setReduced(query.matches),visible=()=>setForeground(!document.hidden);
    sync();visible();query.addEventListener('change',sync);document.addEventListener('visibilitychange',visible);
    return()=>{query.removeEventListener('change',sync);document.removeEventListener('visibilitychange',visible);};
  },[]);
  return {reduced,foreground};
}
function useSurface<T extends HTMLElement>(){
  const ref=useRef<T>(null),[width,setWidth]=useState(1200),[visible,setVisible]=useState(false);
  useEffect(()=>{
    const el=ref.current;if(!el)return;
    setWidth(el.clientWidth);
    const resize=new ResizeObserver(()=>setWidth(el.clientWidth));resize.observe(el);
    const intersection=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.1});intersection.observe(el);
    return()=>{resize.disconnect();intersection.disconnect();};
  },[]);
  return {ref,width,visible};
}

type BoardProps={scene:Scene;theme:Theme;mono?:boolean;playing:boolean;reduced:boolean;assetBase:string;speed?:number;width?:number;height?:number;className?:string;grid?:boolean;labels?:boolean};
export function V3SceneBoard({scene,theme,mono=false,playing,reduced,assetBase,speed=1,width=1000,height=470,className,grid=true,labels=true}:BoardProps){
  const layout=useMemo(()=>fitScene(scene,width,height,80),[scene,width,height]);
  const palette=mono?`mono-${theme}`:theme;
  const moving=playing&&!reduced;
  return <svg className={cx('v3-board',className)} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${scene.title}: ${scene.nodes.map(n=>n.label).join(', ')}. Illustrative diagram.`}>
    {grid&&<path d={gridPath(width,height)} className="v3-grid"/>}
    <g transform={`translate(${layout.dx} ${layout.dy}) scale(${layout.scale})`}>
      {layout.edges.map(edge=><g key={edge.id}>
        <path d={edge.d} fill="none" stroke={mono?'var(--v3-edge)':edge.color} strokeWidth="1.6" strokeDasharray={playing?'3 6':undefined} opacity=".7"/>
        <path d="M-8-4.5L0 0L-8 4.5Z" transform={`translate(${edge.ex} ${edge.ey}) rotate(${edge.angle})`} fill={mono?'var(--v3-ink3)':edge.color}/>
        {moving&&<Packet edge={edge} cycle={layout.duration} speed={speed} mono={mono}/>}
      </g>)}
      {layout.nodes.map((node,i)=><g key={node.id} className="v3-board-node" style={{'--v3-order':i} as CSSProperties}>
        {moving&&<Arrival x={node.x} y={node.y} color={mono?'var(--v3-ink)':node.color} at={Math.min(...layout.edges.filter(e=>e.to===node.id).map(e=>e.end),layout.duration-.9)} cycle={layout.duration} speed={speed}/>}
        <image href={iconUrl(assetBase,node.icon,palette,moving)} x={node.x-48} y={node.y-54} width="96" height="96"/>
        {labels&&<text x={node.x} y={node.y+45} className="v3-node-label" style={{fontSize:Math.min(19,12/layout.scale)}}>{node.label}</text>}
      </g>)}
    </g>
  </svg>;
}
function Packet({edge,cycle,speed=1,mono=false}:{edge:ReturnType<typeof sceneLayout>['edges'][number];cycle:number;speed?:number;mono?:boolean}){
  const a=Math.max(.0002,edge.start/cycle),b=Math.min(.999,edge.end/cycle),duration=cycle/speed;
  return <circle r="5" fill={mono?'var(--v3-ink)':edge.color} className="v3-packet" opacity="0">
    <animateMotion path={edge.d} dur={`${duration}s`} keyPoints="0;0;1;1" keyTimes={`0;${a};${b};1`} calcMode="linear" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={`0;${a};${a+.0001};${b};${b+.0001};1`} dur={`${duration}s`} repeatCount="indefinite"/>
  </circle>;
}
function Arrival({x,y,color,at,cycle,speed}:{x:number;y:number;color:string;at:number;cycle:number;speed:number}){
  const start=Math.max(.0002,at/cycle),peak=Math.min(.999,start+.1/cycle),end=Math.min(.9995,peak+.55/cycle);
  return <g opacity="0"><ellipse cx={x} cy={y+25} rx="43" ry="25" fill={color} fillOpacity=".12" stroke={color} strokeWidth="1.4"/>
    <animate attributeName="opacity" values="0;0;1;0;0" keyTimes={`0;${start};${peak};${end};1`} dur={`${cycle/speed}s`} repeatCount="indefinite"/>
  </g>;
}
const REFUND_ACTIONS:Record<string,string>={fm:'Customer submits a request',md:'Read the refund request',po:'Check the refund policy',ol:'Look up the original order',ap:'Review refunds over $200',tr:'Finance issues the refund',rp:'Send the customer a reply'};
function RefundCallouts({layout,width,speed,mono}:{layout:ReturnType<typeof fitScene>;width:number;speed:number;mono:boolean}){
  // Each callout starts at an actual edge arrival on the packet's shared SMIL clock.
  // Simultaneous branches share one card, so no text stacks in the reserved callout slot.
  const groups=new Map<string,{at:number;ids:string[]}>();
  for(const edge of layout.edges){
    const key=edge.end.toFixed(6),group=groups.get(key)||{at:edge.end,ids:[]};
    if(!group.ids.includes(edge.to))group.ids.push(edge.to);groups.set(key,group);
  }
  const arrivals=[...groups.values()].sort((a,b)=>a.at-b.at);
  return <g transform={`translate(${Math.max(18,width-264)} 84)`} style={{pointerEvents:'none'}}>
    {arrivals.map((arrival,index)=>{
      const nodes=arrival.ids.map(id=>layout.nodes.find(node=>node.id===id)!).filter(Boolean);
      const label=nodes.length>1?'Policy + order':nodes[0].label;
      const action=nodes.length>1?'Check policy and order details':REFUND_ACTIONS[nodes[0].id];
      const start=Math.max(.0002,arrival.at/layout.duration);
      const end=Math.min((arrivals[index+1]?.at??layout.duration)/layout.duration-.0001,(arrival.at+1.5)/layout.duration,.9998);
      const fade=Math.min(.08/layout.duration,(end-start)/3),color=mono?'var(--v3-ink3)':nodes[0].color;
      return <g key={arrival.ids.join('-')} opacity="0">
        <rect width="244" height="52" rx="12" fill="var(--v3-page)" stroke="var(--v3-line)"/>
        <circle cx="15" cy="18" r="3" fill={color}/>
        <text x="26" y="22" fill="var(--v3-ink)" style={{fontFamily:'var(--v3-sans)',fontSize:12,fontWeight:600}}>{label}</text>
        <text x="15" y="39" fill="var(--v3-ink2)" style={{fontFamily:'var(--v3-sans)',fontSize:11}}>{action}</text>
        <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={`0;${start};${start+fade};${end-fade};${end};1`} dur={`${layout.duration/speed}s`} repeatCount="indefinite"/>
      </g>;
    })}
  </g>;
}

function HeroJourney({theme,assetBase,reduced,foreground,onStudio,onExport}:{theme:Theme;assetBase:string;reduced:boolean;foreground:boolean;onStudio:V3HomepageProps['onStudio'];onExport:V3HomepageProps['onExport']}){
  const {ref,width,visible}=useSurface<HTMLDivElement>();
  const compact=width<820,W=Math.max(320,width),H=compact?560:Math.round(Math.min(580,Math.max(440,W*.46)));
  const [time,setTime]=useState(0),[playing,setPlaying]=useState(true),[interacting,setInteracting]=useState(false),[focused,setFocused]=useState(false),[speed,setSpeed]=useState(1),[canvas,setCanvas]=useState<CanvasMode|null>(null),[exporting,setExporting]=useState<ExportFormat|null>(null),[notice,setNotice]=useState('');
  const noticeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(noticeTimer.current)clearTimeout(noticeTimer.current);},[]);
  useEffect(()=>{if(reduced&&matchMedia('(prefers-reduced-motion: reduce)').matches)setTime(14.4);},[reduced]);
  const running=playing&&!reduced&&foreground&&visible;
  useEffect(()=>{if(!running||interacting||focused)return;const timer=setInterval(()=>setTime(t=>t+.07>=END?0:t+.07),100);return()=>clearInterval(timer);},[running,interacting,focused]);
  const chapter=TIMES.reduce((current,start,i)=>time>=start?i:current,0);
  const gone=chapter===5,out=OUT[Math.min(2,Math.floor((time-24)/2.7))]||OUT[0];
  const scene=gone?SCENES.find(s=>s.id===out.scene)!:REFUND;
  const base=canvas||theme,canvasTheme=base==='mono'?theme:base,mono=base==='mono';
  const palette=mono?`mono-${theme}`:canvasTheme;
  const layout=useMemo(()=>fitScene(REFUND,W,H,compact?100:120),[W,H,compact]);
  const docVisible=time<10.1,built=time>=9.6,animated=time>=12.6;
  const picked=time<5.2?0:Math.min(8,Math.max(0,Math.floor((time-6)/.36)+1));
  const cols=compact?4:6,slots=compact?[0,2,3,5,6,8,9,11]:[1,3,8,10,13,17,20,22];
  const free=Array.from({length:compact?12:24},(_,i)=>i).filter(i=>!slots.includes(i));
  const gridLeft=compact?22:Math.min(460,W*.39),gridTop=compact?256:110,gridWidth=W-gridLeft-22,gridHeight=H-gridTop-60;
  function slotPosition(slot:number){return {x:gridLeft+(slot%cols+.5)*gridWidth/cols,y:gridTop+(Math.floor(slot/cols)+.5)*gridHeight/(compact?3:4)};}
  // Hold a complete, useful frame inside the selected chapter; the packet clock stays live.
  const jump=(index:number)=>{setTime([4.2,8.75,12.1,14.4,18,24.02][index]);setPlaying(!reduced);setInteracting(true);};
  async function download(format:ExportFormat){
    if(exporting)return;setExporting(format);setPlaying(false);setNotice('');
    try{await onExport(format,scene,{theme:canvasTheme,mono,speed});setNotice(`${scene.title} · ${format.toUpperCase()} downloaded`);}
    catch(error){setNotice(error instanceof Error?error.message:'The export could not be created. Try again.');}
    finally{setExporting(null);if(noticeTimer.current)clearTimeout(noticeTimer.current);noticeTimer.current=setTimeout(()=>setNotice(''),5000);}
  }
  const moving=animated&&running;
  return <>
    <div ref={ref} className="v3-hero-frame" style={{height:H}} data-theme={canvasTheme} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setFocused(false);}}>
      <EdgeAccent theme={canvasTheme} radius={24} running={running} strength={.65}/><div className="v3-hero-caption" aria-live="off"><h2 key={`${chapter}-${gone?out.scene:''}`}>{gone?scene.title:CHAPTERS[chapter][1]}</h2><p>{gone&&<span className="v3-source-kind">{out.kind}</span>}{gone?`${out.source} → ${scene.nodes.length} pieces`:chapter===1?`${picked} of ${ICONS.length} pieces`:chapter===2?'8 pieces · 8 connections':CHAPTERS[chapter][2]}</p></div>
      <div className="v3-demo-badge"><i/>{running?'Illustrative demo':'Paused'}</div>
      {gone?<div className="v3-hero-output" key={out.scene}><V3SceneBoard scene={scene} theme={canvasTheme} mono={mono} playing={running} reduced={reduced} assetBase={assetBase} width={W} height={H-28} speed={speed}/></div>:<svg className="v3-journey-art" width={W} height={H} aria-hidden="true">
        <path d={gridPath(W,H)} className="v3-grid"/>
        <g transform={`translate(${layout.dx} ${layout.dy+12}) scale(${layout.scale})`}>
          {layout.edges.map((edge,i)=><g key={edge.id} opacity={built?1:0}>
            <path d={edge.d} className="v3-draw-path" fill="none" stroke={animated?(mono?'var(--v3-ink3)':edge.color):'var(--v3-edge)'} strokeWidth="1.6" strokeDasharray={animated?'3 6':edge.length} strokeDashoffset={animated?0:time>=10.4+i*.1?0:edge.length}/>
            <path d="M-8-4.5L0 0L-8 4.5Z" transform={`translate(${edge.ex} ${edge.ey}) rotate(${edge.angle})`} fill={mono?'var(--v3-ink3)':edge.color} opacity={time>=10.7+i*.1?1:0}/>
            {moving&&<Packet edge={edge} cycle={layout.duration} speed={speed} mono={mono}/>}
          </g>)}
        </g>
        {free.map((slot,i)=>{const p=slotPosition(slot);return <image key={slot} className="v3-decoy" href={iconUrl(assetBase,DECOYS[i],palette)} x={p.x-34} y={p.y-38} width="68" height="68" opacity={time>=5.2&&time<8.9?1:0} style={{transitionDelay:`${i*15}ms`}}/>;})}
        {layout.nodes.map((node,i)=>{
          const p=slotPosition(slots[i]),x=built?layout.dx+node.x*layout.scale:p.x,y=built?layout.dy+12+node.y*layout.scale:p.y;
          const size=built?96*layout.scale:Math.min(82,gridWidth/cols*.86),selected=picked>i;
          return <g key={node.id} className="v3-journey-piece" style={{transform:`translate(${x}px,${y}px)`,opacity:time>=5.2?1:0,transitionDelay:built?`${i*65}ms`:`${i*30}ms`}}>
            {moving&&<g transform={`scale(${layout.scale})`}><Arrival x={0} y={0} color={mono?'var(--v3-ink)':node.color} at={Math.min(...layout.edges.filter(e=>e.to===node.id).map(e=>e.end),layout.duration-.9)} cycle={layout.duration} speed={speed}/></g>}
            {selected&&!built&&<rect x={-size/2} y={-size*.57} width={size} height={size} rx="14" className="v3-piece-ring"/>}
            <image href={iconUrl(assetBase,node.icon,palette,moving)} x={-size/2} y={-size*.57} width={size} height={size}/>
            {(built||selected)&&<text y={size*.52} className="v3-node-label" style={{fontSize:compact?10:12}}>{node.label}</text>}
          </g>;
        })}
        {moving&&<RefundCallouts layout={layout} width={W} speed={speed} mono={mono}/>}
      </svg>}
      {docVisible&&<div className={cx('v3-document',time>=5.2&&'is-picking')}>
        <div className="v3-document-tabs">{(['document','github','image'] as const).map((source,i)=><AccentedButton theme={theme} running={!reduced&&foreground} className={i===0?'is-active':''} key={source} onClick={()=>onStudio(source)}>{['Markdown','Repo link','Image'][i]}</AccentedButton>)}</div>
        <div className="v3-document-file"><span>refund-sop.md</span><span>MARKDOWN</span></div>
        <div className="v3-document-lines">{DOC.map((segments,line)=><div key={line} style={{opacity:time>=.25+line*.48||reduced?1:0}}>{segments.map(([text,index],i)=><span key={i} className={index!==undefined&&index<picked?'is-highlighted':undefined}>{text}</span>)}</div>)}</div>
        <div className="v3-document-bottom"><span>{time>=5.2?`${picked} of ${ICONS.length} pieces`:'5 steps · 215 chars'}</span><AccentedButton theme={theme} running={!reduced&&foreground} onClick={()=>onStudio('document')}>{time>=5.2?'Picking pieces…':'Draw your own →'}</AccentedButton></div>
      </div>}
      {time>=13.4&&<div className="v3-preview-toolbar" aria-label="Preview and export options"><span className="v3-toolbar-label">Speed</span><div className="v3-segmented">{[.5,1,2].map(v=><button type="button" key={v} aria-pressed={speed===v} onClick={()=>{setSpeed(v);setInteracting(true);}}>{v===.5?'½':v}×</button>)}</div><i className="v3-divider"/><div className="v3-segmented">{(['light','dark','mono'] as const).map(value=><button type="button" key={value} aria-pressed={base===value} onClick={()=>{setCanvas(value);setInteracting(true);}}>{value[0].toUpperCase()+value.slice(1)}</button>)}</div><i className="v3-divider"/><div className="v3-segmented">{(['svg','png','html'] as const).map(format=><button type="button" disabled={!!exporting} key={format} onClick={()=>void download(format)}>{exporting===format?'…':format.toUpperCase()}</button>)}</div></div>}
      {notice&&<div className="v3-toast" role="status">{notice}</div>}
    </div>
    <div className="v3-chapter-row"><div className="v3-chapters" role="group" aria-label="How your diagram takes shape">{CHAPTERS.map(([name],i)=>{const end=TIMES[i+1]||END,fill=chapter>i?1:chapter<i?0:(time-TIMES[i])/(end-TIMES[i]);return <button type="button" key={name} aria-current={chapter===i?'step':undefined} onClick={()=>jump(i)}><span><small>0{i+1}</small>{name}</span><i><b style={{transform:`scaleX(${fill})`}}/></i></button>;})}</div><button type="button" className="v3-circle-button" aria-label={reduced?'Reduced motion is enabled':playing?'Pause demo':'Play demo'} disabled={reduced} onClick={()=>setPlaying(!playing)}>{playing&&!reduced?'Ⅱ':'▶'}</button></div>
  </>;
}

function StructureComparison({theme,reduced,foreground,assetBase}:{theme:Theme;reduced:boolean;foreground:boolean;assetBase:string}){
  const {ref,width,visible}=useSurface<HTMLDivElement>();
  const [position,setPosition]=useState(50),[playing,setPlaying]=useState(true),[touched,setTouched]=useState(false);
  const drag=useRef<number|null>(null);
  function move(e:ReactPointerEvent<HTMLDivElement>){const rect=e.currentTarget.getBoundingClientRect();setTouched(true);setPosition(Math.max(4,Math.min(96,(e.clientX-rect.left)/rect.width*100)));}
  const height=Math.max(320,Math.min(460,width*.57));
  const running=playing&&!reduced&&foreground&&visible;
  return <section className="v3-section v3-comparison" id="v3-story" aria-labelledby="v3-comparison-title"><div className="v3-comparison-copy"><p className="v3-eyebrow">Structure meets motion</p><h2 id="v3-comparison-title">A place for every piece.<br/><em>A little life in every link.</em></h2><p>Archie finds the structure. Anie makes the connections easy to follow. Move between the plan and the story.</p><div className="v3-character-key"><span><i/>Archie · structure</span><span><i/>Anie · motion</span></div></div><div className="v3-comparison-right"><div ref={ref} className="v3-comparison-stage" style={{height}} onPointerDown={e=>{drag.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e);}} onPointerMove={e=>{if(drag.current===e.pointerId)move(e);}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
      <V3SceneBoard scene={AGENTS} theme={theme} playing={running} reduced={reduced} assetBase={assetBase} width={Math.max(320,width)} height={height}/>
      <div className={cx('v3-comparison-still',!touched&&running&&'is-sweeping')} style={{clipPath:`inset(0 ${100-position}% 0 0)`}}><V3SceneBoard scene={AGENTS} theme={theme} mono playing={false} reduced assetBase={assetBase} width={Math.max(320,width)} height={height}/></div>
      <span className="v3-compare-label v3-compare-left">◇ Archie · structure</span><span className="v3-compare-label v3-compare-right">● Anie · motion</span>
      <div className={cx('v3-comparison-knob',!touched&&running&&'is-sweeping')} style={{left:`${position}%`}}><span>⇆</span></div>
      <input className="v3-comparison-range" onFocus={()=>setTouched(true)} aria-label="Compare structure and motion. Left is structure, right is motion." type="range" min="4" max="96" value={position} onChange={e=>{setTouched(true);setPosition(Number(e.target.value));}}/>
    </div><div className="v3-comparison-caption"><span>Drag to hand the plan to Anie</span><button type="button" disabled={reduced} onClick={()=>setPlaying(!playing)}>{reduced?'Reduced motion':playing?'Pause motion':'Play motion'}</button></div></div></section>;
}

function PersonaCarousel({theme,reduced,foreground,assetBase,onExample}:{theme:Theme;reduced:boolean;foreground:boolean;assetBase:string;onExample:V3HomepageProps['onExample']}){
  const {ref,width,visible}=useSurface<HTMLDivElement>();
  const [active,setActive]=useState(0),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[playing,setPlaying]=useState(true),[run,setRun]=useState(0);
  const gesture=useRef<{x:number;y:number;at:number;id:number}|null>(null),dragged=useRef(false);
  const running=playing&&!reduced&&foreground&&visible&&!hovered&&!focused;
  const choose=(index:number)=>{setActive((index+PERSONAS.length)%PERSONAS.length);setRun(v=>v+1);};
  useEffect(()=>{if(!running)return;const timer=setTimeout(()=>{setActive(a=>(a+1)%PERSONAS.length);setRun(v=>v+1);},8000);return()=>clearTimeout(timer);},[running,active,run]);
  const small=width<700,side=Math.round(Math.max(150,Math.min(232,width*.18))),gap=14,center=small?width:Math.round(Math.max(360,Math.min(720,width-2*(side+gap)-64))),left=(width-center)/2;
  const height=small?600:center<560?600:552,diagramHeight=small?236:center<560?240:288;
  function release(e:ReactPointerEvent<HTMLDivElement>){const start=gesture.current;if(!start||start.id!==e.pointerId)return;gesture.current=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)){dragged.current=true;choose(active+(dx<0?1:-1));}setTimeout(()=>{dragged.current=false;},0);}
  return <section className="v3-people" id="v3-people" aria-labelledby="v3-people-title"><div className="v3-section v3-people-heading"><div><p className="v3-eyebrow">Nine people · one visual language</p><h2 id="v3-people-title">Your work. <em>Made clear.</em></h2></div><div className="v3-people-controls"><span>{String(active+1).padStart(2,'0')} / 09</span><button type="button" className="v3-circle-button" aria-label="Previous persona" onClick={()=>choose(active-1)}>←</button><button type="button" className="v3-pill-button" onClick={()=>choose(active+1+Math.floor(Math.random()*(PERSONAS.length-1)))}>⤮ <span>Shuffle</span></button><button type="button" className="v3-circle-button" aria-label="Next persona" onClick={()=>choose(active+1)}>→</button></div></div>
    <div className="v3-section v3-people-body"><div ref={ref} className="v3-persona-track" style={{height}} role="region" aria-roledescription="carousel" aria-label="People and their diagrams" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setFocused(false);}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(active+(e.key==='ArrowRight'?1:-1));}if(e.key==='Home'){e.preventDefault();choose(0);}if(e.key==='End'){e.preventDefault();choose(PERSONAS.length-1);}}} onPointerDown={e=>{gesture.current={x:e.clientX,y:e.clientY,at:performance.now(),id:e.pointerId};}} onPointerUp={release} onPointerCancel={()=>{gesture.current=null;}}>
      {PERSONAS.map((persona,i)=>{let offset=(i-active+PERSONAS.length)%PERSONAS.length;if(offset>PERSONAS.length/2)offset-=PERSONAS.length;const current=offset===0,scene=SCENES.find(s=>s.id===persona.scene)!,cardLeft=current?left:offset>0?left+center+gap+(offset-1)*(side+gap):left+offset*(side+gap),shown=Math.abs(offset)<=2;
        return <article className={cx('v3-persona-card',current&&'is-current')} key={persona.id} style={{left:0,transform:`translateX(${cardLeft}px)`,width:current?center:side,height,opacity:shown?1:0,zIndex:10-Math.abs(offset)}} aria-hidden={!current} inert={!current?true:undefined} aria-label={`${i+1} of 9: ${persona.role}`}>
          {current&&<EdgeAccent theme={theme} running={playing&&foreground&&!reduced&&visible} strength={.55}/>}
          {!current?<div className="v3-persona-preview"><div><span>0{i+1}</span><span>{persona.world}</span></div><img src={iconUrl(assetBase,persona.icon,theme)} alt="" loading="lazy"/><div><h3>{persona.role}</h3><p>{persona.hook}</p></div></div>:<><div className="v3-persona-diagram" style={{height:diagramHeight}}><div className="v3-persona-kicker"><span><i/>0{i+1} · {persona.role} · {persona.world}</span><strong>{scene.title}</strong></div><V3SceneBoard scene={scene} theme={theme} playing={running} reduced={reduced} assetBase={assetBase} width={center} height={diagramHeight} labels/></div><div className="v3-persona-detail"><div><h3>{persona.hook}</h3><p>{persona.story}</p></div><div className="v3-persona-bottom"><div className="v3-persona-path"><span><b>{persona.kind}</b>{persona.from}</span><i>→</i><span>{scene.nodes.length} pieces</span><i>→</i><span>{persona.use}</span></div><AccentedButton theme={theme} running={!reduced&&foreground} className="v3-primary" onClick={()=>{if(!dragged.current)onExample(persona.id);}}>Make one like this →</AccentedButton></div></div></>}
        </article>;
      })}
      {!small&&[-1,1].map(direction=><button type="button" className="v3-side-card-hit" key={direction} tabIndex={-1} aria-hidden="true" style={{left:direction<0?left-side-gap:left+center+gap,width:side,height}} onClick={()=>choose(active+direction)}/>)}
    </div><div className="v3-persona-pagination"><div className="v3-persona-chips" role="group" aria-label="Choose a persona">{PERSONAS.map((persona,i)=><button type="button" key={persona.id} aria-pressed={active===i} onClick={()=>choose(i)}><span>{persona.role}</span><i><b key={`${run}-${i}`} style={{animationName:active===i&&!reduced?'v3-progress':'none',animationDuration:'8s',animationTimingFunction:'linear',animationFillMode:'both',animationPlayState:running?'running':'paused',transform:active===i&&reduced?'scaleX(1)':'scaleX(0)'}}/></i></button>)}</div><button type="button" className="v3-circle-button" disabled={reduced} aria-label={reduced?'Reduced motion is enabled':playing?'Pause persona carousel':'Play persona carousel'} onClick={()=>setPlaying(!playing)}>{playing&&!reduced?'Ⅱ':'▶'}</button></div><p className="v3-sr-only" aria-live="polite" aria-atomic="true">{active+1} of 9: {PERSONAS[active].role}</p></div>
  </section>;
}

/** Names only the sign-in methods that are on, so the answer never promises one that is switched off. */
function signInAnswer(m?:SignInMethods|null){
  const named=m?[m.google&&'Google',m.github&&'GitHub'].filter(Boolean).join(' or '):'';
  const how=!m?'With the options shown when you open your account.':named?`With ${named}${m.email?', or with a one-time link sent to your email':''}.`:m.email?'With a one-time link sent to your email.':'Sign-in opens shortly.';
  return `${how} No passwords. Instant diagrams need no account at all.`;
}
function faqContent(offer:HomepageOffer,access:Access|null,ai:boolean){
 const signIn=access?.signIn,founding=!!access?.launch.remaining;
 const writer=access?.plans&&access.narration?' On Latte and Affogato, GPT-6.3 Astra can draft captions for a general audience, an engineering team or leadership. You get up to five requests per day without spending diagram credits.':'';
 return [
  {id:'free',topic:0,q:'What is free?',a:!ai?'Paste a Mermaid flowchart or supported config, play the story, edit captions and export a video for free. No account or AI credits needed.':`Espresso is free for good. Paste Mermaid, docker-compose, Kubernetes, Terraform, OpenAPI, GitHub Actions, n8n or Dify and get an instant diagram with no credit and no AI. Sign in and you also get ${offer.free} AI diagrams a month from a doc, README or whiteboard photo; free credits don’t carry over.${founding?` The first ${offer.accounts.toLocaleString()} accounts get ${offer.bonus} founding credits on top.`:''} If free AI use passes our monthly budget, free AI diagrams pause until the next month; instant imports never pause and paid plans aren’t affected. Play, share and download everything, with a small "Made with Archie & Anie" badge.`},
  {id:'captions',topic:0,q:'Can I add captions to my MP4?',a:`Yes. Choose Download → Script & captions to edit a line for each step for free. Choose “Use captions in video” to put those lines on the MP4. For subtitles viewers can turn on or off, download SRT or WebVTT separately. Save your lines before leaving the diagram.${writer}`},
  ...access?.plans?[{id:'cups',topic:0,q:'What do Latte and Affogato add?',a:`Latte ($${offer.latteAnnual} a month billed yearly, or $${offer.latte} monthly) comes with ${offer.latteCredits} AI diagrams a month, editing in the studio, blank canvases, ${tiers.latte.parallel} diagrams at once in studio tabs, and downloads and videos without the badge. Affogato ($${offer.affogatoAnnual} a month billed yearly, or $${offer.affogato} monthly) comes with ${offer.affogatoCredits} AI diagrams a month, ${tiers.affogato.parallel} diagrams at once and everything in Latte. Its founding price stays locked while you stay subscribed. Paid plans replace Espresso’s ${offer.free} free monthly credits with their own allowance.`}]:[],
  {id:'embed',topic:0,q:'Can I put the animation on my website?',a:'Yes. Download the self-contained HTML or copy the iframe embed. It plays without an Archie & Anie account, external animation library, or generation API. Some website builders require hosting the HTML file first. Use SVG or PNG where animated HTML is not supported.'},
  {id:'accuracy',topic:0,q:'Will it understand every system perfectly?',a:'It creates a simplified overview from your document, not a live trace of your code. Check the source evidence, inferred relationships and connection directions before publishing. Large diagrams are summarized into up to 15 components.'},
  {id:'credits',topic:1,q:'How do credits work?',a:`One credit is one AI diagram, from a doc, README or photo; instant imports, edits, remixes and exports never use one. A credit is reserved while your diagram is drawn and given back if it fails. Retrying the same request returns its cached result for 24 hours instead of charging again. Credits refresh every month. On Latte and Affogato, unused credits carry over for one month, so plan credits can reach ${offer.latteCap} or ${offer.affogatoCap}; free credits don’t carry over.`},
  ...founding?[{id:'founding',topic:1,q:'What are founding credits?',a:`The first ${offer.accounts.toLocaleString()} accounts get ${offer.bonus} AI credits once, on top of the monthly ones. Use them within ${offer.bonusDays} days of signing up; after that they expire. On Espresso they have a monthly budget of their own: if founding use passes it, founding credits pause until the next month, and the ${offer.bonusDays} days keep running. On a paid plan they never pause.`}]:[],
  {id:'region',topic:1,q:'Do prices change by country?',a:'No. One price everywhere, in US dollars; your bank converts it if you pay in another currency. Taxes such as VAT or GST are added at checkout where they apply, handled by Dodo Payments, our merchant of record.'},
  {id:'cancel',topic:1,q:'Can I cancel?',a:`Any time, from Manage billing. You keep your plan and its credits until the end of the period you paid for. Annual is three months free (${annualSaving('latte')}% off), billed once a year. A diagram that fails gives its credit back automatically. Unused credits aren’t refunded; for a question about a payment or a refund, email ${offer.contact}.`},
  {id:'discounts',topic:1,q:'Do you have education or nonprofit discounts?',a:`Teachers, students and school staff aged 18+ get 50% off Latte annual; nonprofits get 25% off any annual plan. Email ${offer.contact} from your school or organisation address.`},
  {id:'custom',topic:1,q:'Can you draw a component you don’t have?',a:`Yes, on request. That’s Custom Blend: ${CUSTOM_BLEND} Write to ${offer.contact}.`},
  {id:'account',topic:2,q:'How do I sign in?',a:access?.enabled?signInAnswer(signIn):'Accounts are unavailable right now. You can import a Mermaid diagram, edit captions and download files without signing in.',more:{href:'/terms',label:'Terms of Service'}},
  {id:'privacy',topic:2,q:'What happens to my document?',a:!ai?'Instant import, caption editing and exports run in your browser. Your tabs are kept on this device.':'Instant imports run in your browser. For AI diagrams, your input is processed on our server by our AI providers, OpenAI and Anthropic. TypeSafe may receive component descriptions and selected source lines to repair invalid citations. We cache the result, including source excerpts and an image transcript where applicable, for retries for 24 hours. Expired entries are removed during subsequent generation requests, so deletion can occur later if there is no traffic. Editing and exports happen in your browser. If you choose public sharing, we store a copy of the visible diagram and its preview until you remove it; source evidence is excluded. Provider retention policies also apply. Your account keeps your name, email and the id of the GitHub or Google account you sign in with. While you use the site it also keeps the approximate location Cloudflare reports for your connection (country, region, city and time zone), your network provider, your device type, browser and operating system, and when you were last active. They help us run the service, stop abuse and see who it serves; your IP address is never stored with your account. Payment details stay with Dodo Payments.',more:{href:'/privacy',label:'Privacy Policy'}},
  {id:'inputs',topic:2,q:'What can I bring into the studio?',a:!ai?'Paste or upload Mermaid, docker-compose, Kubernetes, Terraform, OpenAPI, GitHub Actions, n8n, Dify or Archie IR. You can also start from one of the examples.':'Paste text or upload a Markdown or plain-text file (.md or .txt), import a public GitHub README or repository, or upload a whiteboard photo or screenshot as a PNG, JPEG or WebP. PDF and Word files can’t be uploaded; paste their text instead. Mermaid, docker-compose, Kubernetes, Terraform, OpenAPI, GitHub Actions, n8n, Dify and Archie IR draw instantly, pasted or uploaded. From a repository we draw a recognised config instantly, or else read architecture.md, then README.md; for a private one, paste the README or upload it as a .md file. Repository code is never executed.'},
];}
function PricingAndFaq({access,ai,offer,onWallet,onWaitlist,onStudio,theme,assetBase,reduced,foreground}:{access:Access|null;ai:boolean;offer:HomepageOffer;onWallet:()=>void;onWaitlist:V3HomepageProps['onWaitlist'];onStudio:(source?:SourceMode)=>void;theme:Theme;assetBase:string;reduced:boolean;foreground:boolean}){
  const [topic,setTopic]=useState(0),[opened,setOpened]=useState<string|null>('free');
  const questions=faqContent(offer,access,ai),id=useId().replace(/:/g,'');
  const showPlans=ai&&access?.plans,paused=!access?.checkout;
  const topics=['Start here','Credits','Privacy & access','Compare'];
  return <><section className="v3-section v3-pricing" id="v3-pricing" aria-labelledby="v3-pricing-title">
    <div className="v3-pricing-heading">
      <div><p className="v3-eyebrow">The menu</p><h2 id="v3-pricing-title">{showPlans?'Pick your cup.':'Start free.'}<br/><em>{showPlans&&!paused?'Change any time.':'Keep drawing.'}</em></h2></div>
      <p>Instant imports, caption editing and subtitle downloads are free.{showPlans&&paused?' Join the waitlist for Latte or Affogato and we’ll email you when it opens.':ai?` Sign in for ${offer.free} AI diagrams a month on Espresso.`:''}</p>
    </div>
    {showPlans?<CoffeeMenu narration={access.narration} paused={paused} founding={access.launch.remaining>0} current={paused&&access.signedIn&&access.plan!=='espresso'?access.plan:undefined} onChoose={(tier,interval)=>tier==='espresso'?onStudio('document'):paused?onWaitlist(tier,interval):onWallet()}/>
      :<AccentedButton theme={theme} running={!reduced&&foreground} className="v3-primary" onClick={()=>onStudio('document')}>Start free</AccentedButton>}
    </section>
    <section className="v3-section v3-faq" id="v3-questions" aria-labelledby="v3-faq-title"><div className="v3-faq-intro"><p className="v3-eyebrow">A few things, up front.</p><h2 id="v3-faq-title">Good questions.<br/><em>Clear answers.</em></h2><img src={iconUrl(assetBase,'clarify',theme,!reduced)} width="144" height="144" alt="" loading="lazy"/></div><div className="v3-faq-body"><div className="v3-faq-topics" role="group" aria-label="Question topics">{topics.map((label,index)=>!showPlans&&(index===1||index===3)?null:<button type="button" key={label} aria-pressed={topic===index} onClick={()=>{setTopic(index);setOpened(questions.find(q=>q.topic===index)?.id??null);}}>{label}</button>)}</div>{topic===3?<div className="v3-faq-list" key={topic}><CompareTable/></div>:<div className="v3-faq-list" key={topic}>{questions.filter(q=>q.topic===topic).map((question,i)=>{const open=opened===question.id;return <div className="v3-faq-item" key={question.id}><h3><button type="button" aria-expanded={open} aria-controls={`${id}-${question.id}`} onClick={()=>setOpened(open?null:question.id)}><small>0{i+1}</small><span>{question.q}</span><b style={{transform:open?'rotate(45deg)':'none'}}>+</b></button></h3><div className="v3-faq-answer" id={`${id}-${question.id}`} hidden={!open}><p>{question.a.split(offer.contact).flatMap((part,i)=>i?[<a key={i} href={`mailto:${offer.contact}?subject=${encodeURIComponent(question.q)}`}>{offer.contact}</a>,part]:[part])}{question.more&&<> <a href={question.more.href} target="_blank" rel="noopener">{question.more.label} →</a></>}</p></div></div>;})}</div>}</div></section></>;
}

export default function V3Homepage({onStudio,onExample,onExport,onWallet,onWaitlist,onLibrary,pageTheme,onThemeChange,initialTheme='dark',assetBase='/icon-library',offer:overrides,access=null}:V3HomepageProps){
  const [localTheme,setLocalTheme]=useState<Theme>(initialTheme),[tickerPlaying,setTickerPlaying]=useState(true);const theme=pageTheme||localTheme;const setTheme=(value:Theme)=>{setLocalTheme(value);onThemeChange?.(value)};
  const {reduced,foreground}=useMotionPreference();
  const offer={...DEFAULT_OFFER,...overrides};
  const ai=!!access?.enabled&&(access.signedIn||Object.values(access.signIn).some(Boolean));
  const ticker=useMemo(()=>Array.from({length:40},(_,i)=>ICONS[(i*37+11)%ICONS.length]),[]);
  return <main className="v3-homepage" data-theme={theme} data-reduced={reduced}>
    <nav className="v3-nav" aria-label="Main navigation"><div className="v3-section v3-nav-inner"><Brand dark={theme==='dark'} href="#v3-top" className="v3-brand"/><div className="v3-nav-actions"><div className="v3-nav-links"><a href="#v3-story">How it works</a><a href="#v3-people">For you</a><a href="#v3-pricing">Pricing</a><a href="#v3-questions">FAQ</a></div><div className="v3-theme-toggle" role="group" aria-label="Page appearance">{(['light','dark'] as const).map(value=><button type="button" key={value} title={`${value} mode`} aria-label={`${value} mode`} aria-pressed={theme===value} onClick={()=>setTheme(value)}>{value==='light'?'☀':'☾'}</button>)}</div><AccentedButton theme={theme} running={!reduced&&foreground} className="v3-primary v3-nav-cta" onClick={()=>onStudio('document')}>Make yours — free</AccentedButton></div></div></nav>
    <section className="v3-section v3-hero" id="v3-top" aria-labelledby="v3-title"><div className="v3-hero-heading"><div><p className="v3-eyebrow">Animated, accurate, ready to post.</p><h1 id="v3-title">Show how it <em>works.</em></h1><p className="v3-hero-lede">{ai?'Archie & Anie turns a doc, README, whiteboard photo or config into an accurate, animated isometric diagram.':'Archie & Anie turns a Mermaid flowchart or config into an animated isometric diagram.'} Follow one path and export a 1080p video with captions on screen or in a separate subtitle file.</p></div><div className="v3-hero-action"><AccentedButton theme={theme} running={!reduced&&foreground} className="v3-primary v3-hero-cta" onClick={()=>onStudio('document')}>Turn it into a diagram <span>→</span></AccentedButton><p>Instant diagrams need no account · SVG · PNG · animated HTML</p></div></div><HeroJourney theme={theme} assetBase={assetBase} reduced={reduced} foreground={foreground} onStudio={onStudio} onExport={onExport}/></section>
    <StructureComparison theme={theme} reduced={reduced} foreground={foreground} assetBase={assetBase}/>
    <section className="v3-ticker" aria-label="The component library"><div className="v3-section v3-ticker-inner"><span>{ICONS.length} pieces · one grid</span><div className="v3-ticker-window"><div className="v3-ticker-strip" style={{animationPlayState:tickerPlaying&&!reduced&&foreground?'running':'paused'}}>{[...ticker,...ticker].map((icon,i)=><img src={iconUrl(assetBase,icon.id,theme)} key={`${icon.id}-${i}`} width="52" height="52" title={icon.label} alt="" loading="lazy"/>)}</div></div><button type="button" className="v3-ticker-pause" disabled={reduced} aria-label={tickerPlaying?'Pause icon strip':'Play icon strip'} onClick={()=>setTickerPlaying(!tickerPlaying)}>{tickerPlaying&&!reduced?'Ⅱ':'▶'}</button>{onLibrary&&<button type="button" className="v3-text-button" onClick={onLibrary}>Browse all →</button>}</div></section>
    <PersonaCarousel theme={theme} reduced={reduced} foreground={foreground} assetBase={assetBase} onExample={onExample}/>
    <PricingAndFaq access={access} ai={ai} offer={offer} onWallet={onWallet} onWaitlist={onWaitlist} onStudio={onStudio} theme={theme} assetBase={assetBase} reduced={reduced} foreground={foreground}/>
    <footer className="v3-section v3-footer"><span>Archie &amp; Anie — architecture and animation, personified.</span><div>{onLibrary&&<button type="button" className="v3-text-button" onClick={onLibrary}>Icon library</button>}<button type="button" className="v3-text-button" onClick={onWallet}>Your wallet</button><AccentedButton theme={theme} running={!reduced&&foreground} className="v3-text-button" onClick={()=>onStudio()}>Studio ↗</AccentedButton></div><nav className="v3-footer-legal" aria-label="Legal">{/* A new tab, so diagrams open in the studio stay where they are. */}<a href="/terms" target="_blank" rel="noopener">Terms</a><a href="/privacy" target="_blank" rel="noopener">Privacy</a><a href="/refund" target="_blank" rel="noopener">Refunds &amp; cancellation</a><a href={`mailto:${offer.contact}`}>{offer.contact}</a></nav></footer>
  </main>;
}
