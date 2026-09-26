'use client';

import {memo} from 'react';
import {BorderBeam} from 'border-beam';

/** Decorative only: the diagram and all controls remain outside the effect layer. */
export const EdgeAccent=memo(function EdgeAccent({theme,radius=24,running=true,strength=.6,compact=false}:{theme:'light'|'dark';radius?:number;running?:boolean;strength?:number;compact?:boolean}){
 return <BorderBeam className="aa-edge-accent" aria-hidden="true" data-running={running} size={compact?'sm':'md'} theme={theme} colorVariant="ocean" staticColors duration={8} strength={strength} brightness={1.05} saturation={.85} glowSize={.6} borderRadius={radius} style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:4}}><span/></BorderBeam>;
});
