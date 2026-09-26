'use client';

import {type ComponentPropsWithoutRef} from 'react';
import {EdgeAccent} from './edge-accent';

type AccentedButtonProps=ComponentPropsWithoutRef<'button'>&{
  theme:'light'|'dark';
  running:boolean;
};

export function AccentedButton({theme,running,className,children,type='button',disabled,...props}:AccentedButtonProps){
  return <div className="v3-cta" data-disabled={disabled||undefined}>
    <button {...props} type={type} disabled={disabled} className={`v3-cta-button ${className||''}`}>{children}</button>
    <div className="v3-cta-glow" aria-hidden="true">
      <EdgeAccent theme={theme} radius={999} running={running&&!disabled} strength={.9} compact/>
    </div>
  </div>;
}
