/** One approved animated master, with an explicit reduced-motion alternative. */
export function Brand({dark=false,href='#',className='brand aa-brand'}:{dark?:boolean;href?:string;className?:string}){
 const theme=dark?'dark':'light';
 return <a className={className} href={href} aria-label="Archie & Anie home"><picture className="aa-mark"><source media="(prefers-reduced-motion: reduce)" srcSet={`/brand/archie-anie-${theme}-static.svg`}/><img className="aa-logo" src={`/brand/archie-anie-${theme}-animated.svg`} width="40" height="40" alt=""/></picture><span>Archie <em>&amp;</em> Anie</span></a>
}
