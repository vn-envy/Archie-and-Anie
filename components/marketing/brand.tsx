/** The approved Archie + Anie handover, with its built-in reduced-motion fallback. */
export function Brand({dark=false}:{dark?:boolean}){
 return <a className="brand aa-brand" href="#" aria-label="Archie and Anie home"><img className="aa-logo" src={`/brand/archie-anie-${dark?'dark':'light'}-animated.svg`} width="54" height="54" alt=""/><span>archie<span className="brand-and">&</span>anie<span className="brand-dot">.</span></span></a>
}
