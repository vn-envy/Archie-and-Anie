import {useEffect,useId,useRef,useState} from 'react';
import LibraryIcon from './LibraryIcon';
import {BrandCharacters} from './BrandCharacters';
import {layoutFor,cameraFor,trackFor,routePoints,packetAt,edgeNames,inferredEdges,clamp,ease} from './journey';

function wrap(text,max){const lines=[];let line='';for(const word of text.split(' ')){if((line+' '+word).trim().length>max&&line){lines.push(line);line=word}else line=(line+' '+word).trim()}if(line)lines.push(line);return lines}

export function Workflow({progress,motion,reduced,onInspect,assetBase="/icons",staticBase=assetBase,visible=true}){
 const [compact,setCompact]=useState(false);
 useEffect(()=>{const media=matchMedia('(max-width:699px) and (orientation:portrait)');const sync=()=>setCompact(media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync)},[]);
 const svgId=useId().replace(/:/g,'');
 const layout=layoutFor(compact),camera=cameraFor(progress,compact,reduced);
 const art=ease((progress-2.28)/.5),finalReveal=ease((progress-3.32)/.4),anie=progress>=2.4,finalTour=progress>=3.38;
 const packet=useRef(null),popup=useRef(null),clock=useRef(0),lastStep=useRef(0),lastArrival=useRef(true);
 const [step,setStep]=useState(0),[arrived,setArrived]=useState(true),[aliveCount,setAliveCount]=useState(0),[activationFinished,setActivationFinished]=useState(false);
 const activated=finalTour||reduced?8:aliveCount;
 // Activation survives back-scroll. A finite timeout chain stops at eight,
 // rather than leaving an idle interval ticking for the rest of the visit.
 useEffect(()=>{
  if(finalTour||reduced){setAliveCount(8);setActivationFinished(true);return}
  if(!anie||!motion||!visible||aliveCount>=8)return;
  const timer=setTimeout(()=>setAliveCount(count=>Math.min(8,count+1)),420);
  return()=>clearTimeout(timer);
 },[anie,finalTour,motion,reduced,visible,aliveCount]);
 useEffect(()=>{
  if(aliveCount<8||!motion||!visible)return;
  const timer=setTimeout(()=>setActivationFinished(true),600);
  return()=>clearTimeout(timer);
 },[aliveCount,motion,visible]);
 useEffect(()=>{
  if(!finalTour||!motion||reduced||!visible)return;
  let frame,last=0;
  const tick=now=>{
   if(!document.hidden){
    if(last)clock.current+=Math.min((now-last)/1000,.08);
    const point=packetAt(clock.current,layout.nodes,[0,1,2,3,4,5,6,7]);
    packet.current?.setAttribute('transform',`translate(${point.x} ${point.y})`);
    packet.current?.style.setProperty('opacity',point.opacity);
    popup.current?.style.setProperty('opacity',point.calloutOpacity);
    if(lastStep.current!==point.step){lastStep.current=point.step;setStep(point.step)}
    if(lastArrival.current!==point.dwell){lastArrival.current=point.dwell;setArrived(point.dwell)}
   }
   last=now;frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[finalTour,motion,reduced,visible,compact]);
 const connected=ease((progress-1.5)/.5),packetPoint=packetAt(clock.current,layout.nodes,[0,1,2,3,4,5,6,7]);
 const edgeOpacity=1-.78*art*(1-finalReveal),activationOpacity=art*(1-finalReveal);
 const node=layout.nodes[step],bubbleWidth=compact?310:252,bubbleHeight=compact?155:116;
 const bubbleX=clamp(node.x-bubbleWidth/2,18,layout.width-bubbleWidth-18),below=false,bubbleY=node.y-(compact?254:207);
 const artist=layout.nodes[Math.max(0,Math.min(7,activated-1))];
 return <div className={`work-subject product-workflow ${anie?'is-animated':''} ${finalTour?'is-final':''}`}>
  <svg className="workflow" style={{transform:`translateY(${compact?18*finalReveal:0}px)`}} viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label="Refund journey: request, session, AI assistant, policy retrieval, order lookup, approval, refund and reply">
   <defs>
    <filter id={`${svgId}-node-glow`} x="-80%" y="-100%" width="260%" height="300%"><feGaussianBlur stdDeviation="16"/></filter>
    <filter id={`${svgId}-packet-glow`} x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="5"/></filter>
    <marker id={`${svgId}-flow-arrow`} viewBox="0 0 7 7" refX="6" refY="3.5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L5 3.5L1 6" fill="none" stroke="currentColor" strokeWidth="1"/></marker>
   </defs>
   <g className="camera-subject" transform={`translate(${layout.width/2} ${layout.height/2}) scale(${camera.z}) translate(${-camera.x} ${-camera.y})`}>
    {layout.nodes.slice(0,-1).map((item,i)=>{const end=layout.nodes[i+1],horizontal=item.y===end.y,gutter=routePoints(item,end)[1].x,draw=clamp(connected*7-i),inferred=inferredEdges.has(i);return <g key={i} className={inferred?'edge-inferred':'edge-sourced'} opacity={edgeOpacity}>
     <path className="construction-link" d={trackFor(item,end)} opacity={(1-draw)*.4}/>
     <path className="connected-link" d={trackFor(item,end)} opacity={draw} strokeDasharray={inferred?'5 5':undefined} markerEnd={draw>.98?`url(#${svgId}-flow-arrow)`:undefined}/>
     <text className="link-label" style={{textAnchor:horizontal?'middle':gutter>item.x?'end':'start'}} opacity={draw} x={horizontal?(item.x+end.x)/2:gutter-Math.sign(gutter-item.x)*22} y={(item.y+end.y)/2+(horizontal?-19:0)}>{edgeNames[i]}</text>
    </g>})}
    {layout.nodes.map((item,i)=>{const active=finalReveal>0&&arrived&&step===i,awakened=i<activated,awakening=anie&&!activationFinished&&i===activated-1;return <g key={item.id} className={`flow-node${active?' is-active':''}`} role="button" tabIndex={0} aria-label={`${item.label}: ${item.detail}`} onClick={event=>onInspect(i,event.currentTarget)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onInspect(i,event.currentTarget)}}} transform={`translate(${item.x} ${item.y})`}>
     <ellipse className="focus-ring" rx="83" ry="64" fill="none"/>
     <ellipse className="node-aura" rx="66" ry="35" cy="5" fill={item.color} opacity={active?.32*finalReveal:awakening?.32*activationOpacity:0} filter={`url(#${svgId}-node-glow)`}/>
     <LibraryIcon id={item.id} themeBlend={art} animated={awakened} prewarm={progress>1.4} playing={motion&&visible&&anie} assetBase={assetBase} staticBase={staticBase} reduced={reduced} active={active} x={-74} y={-81} width={148} height={148}/>
     <text className="node-name" textAnchor="middle" y="94">{item.label}</text>
     <g className="loop-status" opacity={(awakened?1:.25)*activationOpacity}><circle cx={-20} cy={118} r={3} fill={awakened?'#8ad4c2':'#a8b4c9'}/><text x={-10} y={122}>{awakened?'Live':'Still'}</text></g>
    </g>})}
    <g className="anie-activator" style={{opacity:activated>0&&!activationFinished?activationOpacity:0,transform:`translate(${artist.x+75}px,${artist.y-83}px)`}}><BrandCharacters only="anie" night={1} handover={1} x={-28} y={-20} width={56} height={40}/></g>
    <g className="final-flow" opacity={finalReveal}>
     <g ref={packet} className="travel-packet" opacity={packetPoint.opacity} transform={`translate(${packetPoint.x} ${packetPoint.y})`}><circle r="12" fill="#a1e3d6" opacity=".55" filter={`url(#${svgId}-packet-glow)`}/><circle r="5" fill="#c3eee6"/><circle r="1.6" fill="white"/></g>
     <g ref={popup} className="arrival-popup" opacity={reduced?1:packetPoint.calloutOpacity} transform={`translate(${bubbleX} ${bubbleY})`} pointerEvents="none" aria-hidden="true">
      <rect width={bubbleWidth} height={bubbleHeight} rx={12}/>
      <path className="popup-pointer" d={below?`M${node.x-bubbleX-7} 0L${node.x-bubbleX} -9L${node.x-bubbleX+7} 0`:`M${node.x-bubbleX-7} ${bubbleHeight}L${node.x-bubbleX} ${bubbleHeight+9}L${node.x-bubbleX+7} ${bubbleHeight}`}/>
      <circle cx={compact?20:16} cy={compact?27:20} r={3} fill={node.color}/>
      <text className="popup-step" x={compact?33:27} y={compact?32:24}>STEP {step+1} · {step===0?'REQUEST':edgeNames[step-1].toUpperCase()}</text>
      <text className="popup-title" x={compact?20:16} y={compact?62:48}>{node.label}</text>
      <text className="popup-description" x={compact?20:16} y={compact?93:72}>{wrap(node.detail,compact?30:35).map((line,i)=><tspan key={line} x={compact?20:16} dy={i===0?0:compact?25:18}>{line}</tspan>)}</text>
     </g>
    </g>
   </g>
  </svg>
  <div className="logic-key" aria-label="Connection evidence" aria-hidden={art>.5} style={{opacity:1-art}}><span><i/>Source matched</span><span><i className="inferred"/>Inferred · review</span></div>
  <div className="activation-status" aria-hidden={activationOpacity<.5} style={{opacity:activationOpacity}}><span className="activation-dot"/>{activated} / 8 component loops active</div>
 </div>
}
