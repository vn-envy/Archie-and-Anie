'use client';
import {useEffect} from 'react';

/** Keyboard interactions stay immediate; pointer feedback can use our short motion tokens. */
export function ProductMotion(){
 useEffect(()=>{
  const root=document.documentElement;
  const pointer=()=>{root.dataset.input='pointer'};
  const keyboard=(event:KeyboardEvent)=>{if(!event.metaKey&&!event.ctrlKey&&!event.altKey)root.dataset.input='keyboard'};
  document.addEventListener('pointerdown',pointer,true);
  document.addEventListener('keydown',keyboard,true);
  return()=>{document.removeEventListener('pointerdown',pointer,true);document.removeEventListener('keydown',keyboard,true);delete root.dataset.input};
 },[]);
 return null;
}
