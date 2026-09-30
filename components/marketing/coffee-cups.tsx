'use client';
import {useEffect,useState,type ReactNode} from 'react';
import type {TierId} from '@/lib/commerce/offer';

/** The three cups, drawn the way the component library draws everything: isometric ellipses,
 *  1.7 outlines, the same line and fill tokens and eased SMIL loops. Espresso takes a drop and
 *  steams, Latte pours its own heart, Affogato melts under a shot. Still under reduced motion. */
const S='.45 0 .25 1';
const ease=(n:number)=>Array(n).fill(S).join(';');
function useMotion(){const [on,setOn]=useState(false);useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setOn(!m.matches);sync();m.addEventListener('change',sync);return()=>m.removeEventListener('change',sync);},[]);return on;}
const line={stroke:'var(--cup-line)',strokeWidth:1.7,strokeLinejoin:'round' as const,strokeLinecap:'round' as const};

function Steam({x,delay,motion,height=22}:{x:number;delay:number;motion:boolean;height?:number}){
 return <path d={`M${x} -24c-4 -${height/4} 4 -${height/4} 0 -${height/2}c-4 -${height/4} 4 -${height/4} 0 -${height/2}`} fill="none" {...line} strokeWidth={1.5} opacity={motion?0:.55}>
  {motion&&<><animate attributeName="opacity" values="0;.7;0" keyTimes="0;.4;1" dur="3.6s" begin={`${delay}s`} repeatCount="indefinite"/>
  <animateTransform attributeName="transform" type="translate" values="0 6;0 -8" dur="3.6s" begin={`${delay}s`} repeatCount="indefinite"/></>}
 </path>;
}
/** A handle drawn as an outlined band: a thick line in the line colour, a thinner one in the fill. */
function Handle({d}:{d:string}){return <><path d={d} fill="none" stroke="var(--cup-line)" strokeWidth={6.4} strokeLinecap="round"/><path d={d} fill="none" stroke="var(--cup-fill)" strokeWidth={3} strokeLinecap="round"/></>;}

function Espresso({motion}:{motion:boolean}){
 return <>
  <ellipse cx="0" cy="24" rx="36" ry="20.8" fill="var(--cup-shade)" {...line}/>
  <ellipse cx="0" cy="22" rx="23" ry="13.3" fill="var(--cup-fill)" {...line}/>
  <Handle d="M18 2c12 -3 13 11 1 12"/>
  <path d="M-20 -4L-16 18A16 9.2 0 0 0 16 18L20 -4" fill="var(--cup-fill)" {...line}/>
  <ellipse cx="0" cy="-4" rx="20" ry="11.5" fill="var(--cup-fill)" {...line}/>
  <ellipse cx="0" cy="-3" rx="16.5" ry="9.5" fill="var(--cup-crema)"/>
  <ellipse cx="-3" cy="-4" rx="6" ry="3" fill="var(--cup-coffee)" opacity=".35"/>
  {motion&&<>
   <circle cx="0" r="2.4" fill="var(--cup-coffee)"><animate attributeName="cy" values="-54;-4;-4" keyTimes="0;.35;1" dur="3.6s" calcMode="spline" keySplines={ease(2)} repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.34;.36;1" dur="3.6s" repeatCount="indefinite"/></circle>
   <ellipse cx="0" cy="-3" rx="2" ry="1.2" fill="none" stroke="var(--cup-line)" strokeWidth="1.1"><animate attributeName="rx" values="2;2;14" keyTimes="0;.35;.75" dur="3.6s" repeatCount="indefinite"/><animate attributeName="ry" values="1.2;1.2;8" keyTimes="0;.35;.75" dur="3.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;.8;0;0" keyTimes="0;.35;.4;.75;1" dur="3.6s" repeatCount="indefinite"/></ellipse>
  </>}
  <Steam x={-5} delay={0} motion={motion}/><Steam x={6} delay={1.8} motion={motion}/>
 </>;
}

function Latte({motion}:{motion:boolean}){
 return <>
  <ellipse cx="0" cy="30" rx="34" ry="19.6" fill="var(--cup-shade)" {...line}/>
  <Handle d="M22 -2c15 -4 16 16 -1 17"/>
  <path d="M-25 -10L-20 26A20 11.5 0 0 0 20 26L25 -10" fill="var(--cup-fill)" {...line}/>
  <ellipse cx="0" cy="-10" rx="25" ry="14.4" fill="var(--cup-fill)" {...line}/>
  <ellipse cx="0" cy="-9" rx="21.5" ry="12.4" fill="var(--cup-crema)"/>
  {/* The heart is drawn flat and squashed onto the surface, like the library's iso faces. */}
  <g transform="translate(0 -9) scale(1 .577)">
   <path d="M0 11C-15 0 -10 -14 0 -6C10 -14 15 0 0 11Z" fill="var(--cup-milk)" transform={motion?undefined:'scale(1)'}>
    {motion&&<><animateTransform attributeName="transform" type="scale" values="0;1;1;1" keyTimes="0;.35;.85;1" dur="4.8s" calcMode="spline" keySplines={ease(3)} repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.2;.85;1" dur="4.8s" repeatCount="indefinite"/></>}
   </path>
  </g>
  {motion&&<path d="M0 -58L0 -12" stroke="var(--cup-milk)" strokeWidth="3" strokeLinecap="round" strokeDasharray="46" fill="none"><animate attributeName="stroke-dashoffset" values="46;0;-46;-46" keyTimes="0;.15;.35;1" dur="4.8s" repeatCount="indefinite"/></path>}
  <Steam x={-8} delay={.6} motion={motion} height={20}/><Steam x={4} delay={2.2} motion={motion} height={24}/>
 </>;
}

function Affogato({motion}:{motion:boolean}){
 return <>
  <ellipse cx="0" cy="30" rx="32" ry="18.5" fill="var(--cup-shade)" {...line}/>
  <path d="M-27 0C-27 20 -14 28 0 28C14 28 27 20 27 0" fill="var(--cup-fill)" {...line}/>
  <ellipse cx="0" cy="0" rx="27" ry="15.6" fill="var(--cup-fill)" {...line}/>
  <ellipse cx="0" cy="1" rx="23" ry="13.3" fill="var(--cup-coffee)"/>
  {/* The scoop sinks a little into the shot, then the loop starts again. */}
  <g>
   {motion&&<animateTransform attributeName="transform" type="translate" values="0 0;0 5;0 5;0 0" keyTimes="0;.6;.9;1" dur="5.4s" calcMode="spline" keySplines={ease(3)} repeatCount="indefinite"/>}
   <ellipse cx="0" cy="-2" rx="15" ry="6" fill="var(--cup-crema)" opacity=".8"/>
   <circle cx="0" cy="-13" r="14" fill="var(--cup-milk)" {...line}/>
   <path d="M-9 -20c3 -4 9 -4 12 -1" fill="none" stroke="var(--cup-line)" strokeWidth="1.2" opacity=".5"/>
   <path d="M4 -4c1 4 -1 6 -2 8" fill="none" stroke="var(--cup-coffee)" strokeWidth="2.4" strokeLinecap="round" opacity={motion?0:.8}>{motion&&<animate attributeName="opacity" values="0;0;.9;0" keyTimes="0;.35;.6;1" dur="5.4s" repeatCount="indefinite"/>}</path>
  </g>
  {/* The shot: a small tilted glass pouring a ribbon onto the scoop. */}
  <g transform="translate(34 -44) rotate(38)">
   <path d="M-8 -8L-6 8A6 3.4 0 0 0 6 8L8 -8" fill="var(--cup-fill)" {...line}/>
   <ellipse cx="0" cy="-8" rx="8" ry="4.6" fill="var(--cup-coffee)" {...line}/>
  </g>
  <path d="M26 -46C20 -40 12 -34 6 -26" fill="none" stroke="var(--cup-coffee)" strokeWidth="3" strokeLinecap="round" strokeDasharray="30" strokeDashoffset={motion?30:0}>
   {motion&&<animate attributeName="stroke-dashoffset" values="30;0;0;-30;-30" keyTimes="0;.2;.45;.6;1" dur="5.4s" repeatCount="indefinite"/>}
  </path>
 </>;
}

const CUPS:Record<TierId,(p:{motion:boolean})=>ReactNode>={espresso:Espresso,latte:Latte,affogato:Affogato};
export function CoffeeCup({tier,size=88}:{tier:TierId;size?:number}){
 const motion=useMotion(),Cup=CUPS[tier];
 return <svg className="coffee-cup" viewBox="-65 -65 130 130" width={size} height={size} aria-hidden="true" focusable="false"><Cup motion={motion}/></svg>;
}
