/** Use the small master for navigation; reserve the full animation for story visuals. */
export function Brand({dark=false,href='#',className='brand aa-brand'}:{dark?:boolean;href?:string;className?:string}){
 return <a className={className} href={href} aria-label="Archie & Anie home"><img className="aa-logo" src={`/brand/archie-anie-${dark?'dark':'light'}-small.svg`} width="36" height="36" alt=""/><span>Archie <em>&amp;</em> Anie</span></a>
}
